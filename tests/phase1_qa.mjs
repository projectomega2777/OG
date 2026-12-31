import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {fresh,defaults} from '../src/save.ts'
import {allPlayableReality} from '../src/reality.ts'

// Phase 1 QA: scrollable Settings UI (multiple viewports, EN & HI, wheel/scroll/focus persistence,
// clicking last option 3D Texture Pack, no weapon cycling) + independent Sprint vs Dodge across 2D/2.5D/3D.
const out=(process.env.OG_QA_ROOT||'qa-output')+'/phase1-20261231'
mkdirSync(out,{recursive:true})
const URL=process.env.URL||'http://127.0.0.1:46202/'
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
const page=await browser.newPage({viewport:{width:1280,height:720}})
const errors=[],key=page.keyboard
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
const read=()=>page.evaluate(()=>window.ogRead)
const wait=n=>page.waitForTimeout(n)

try{
  await page.goto(URL+'?qa=1')
  console.log('PHASE1 QA',browser.version(),await page.locator('script[src]').first().getAttribute('src'))

  // 1. Test Settings scrolling, sticky header/footer, scroll+focus preservation, EN & HI, across 4 sizes
  for(const [lang,vp] of [['en',{width:1280,height:720}],['hi',{width:1280,height:720}],['en',{width:844,height:390}],['hi',{width:960,height:900}],['en',{width:1920,height:1080}]]){
    await page.setViewportSize(vp)
    await page.evaluate(({s,r})=>{
      localStorage.setItem('og.district.2.settings',JSON.stringify(s))
      localStorage.setItem('og.district.2.run',JSON.stringify(r))
    },{s:{...defaults,muted:true,lang,camera:'exploration'},r:{...fresh(),unlockedBlades:['pulse','sabre'],reality:allPlayableReality()}})
    await page.reload()
    await page.locator('[data-do=settings]').click()
    await wait(150)
    const info=await page.evaluate(()=>{
      const panel=document.querySelector('.panel')
      const game=document.querySelector('#game')
      const sc=document.querySelector('.panel-scroll')
      const back=document.querySelector('[data-do=back]')
      const head=document.querySelector('.panel-head')
      const pR=panel.getBoundingClientRect(),gR=game.getBoundingClientRect(),bR=back.getBoundingClientRect(),hR=head.getBoundingClientRect()
      return {
        fitsGame:pR.top>=gR.top-1&&pR.bottom<=gR.bottom+1,
        headVisible:hR.top>=gR.top-1&&hR.bottom<=gR.bottom+1,
        backVisible:bR.top>=gR.top-1&&bR.bottom<=gR.bottom+1,
        overflows:sc.scrollHeight>sc.clientHeight,
        scrollH:sc.scrollHeight,clientH:sc.clientHeight
      }
    })
    assert.ok(info.fitsGame,`panel overflows #game at ${lang} ${vp.width}x${vp.height}: ${JSON.stringify(info)}`)
    assert.ok(info.headVisible,`header clipped at ${lang} ${vp.width}x${vp.height}`)
    assert.ok(info.backVisible,`Back button clipped at ${lang} ${vp.width}x${vp.height}`)
    // Scroll down to very bottom & click last 3D texture pack option; verify scrollTop & focus preserved!
    await page.locator('[data-do=stab-graphics]').click()
    const last=page.locator('[data-do=texPack3d]')
    await last.scrollIntoViewIfNeeded()
    const beforeScroll=await page.evaluate(()=>document.querySelector('.panel-scroll').scrollTop)
    await last.click()
    await wait(100)
    const after=await page.evaluate(()=>({
      scrollTop:document.querySelector('.panel-scroll').scrollTop,
      focused:document.activeElement?.getAttribute('data-do'),
      pack:window.ogRead.texPack3d
    }))
    assert.equal(after.pack,'realistic',`texPack3d did not toggle at ${lang} ${vp.width}x${vp.height}`)
    assert.equal(after.focused,'texPack3d','focus lost on Settings re-render')
    assert.ok(Math.abs(after.scrollTop-beforeScroll)<=8,`scroll jumped ${beforeScroll} -> ${after.scrollTop}`)
    if(lang==='en'&&vp.width===1280)await page.screenshot({path:out+'/settings-en-1280-bottom.png'})
    if(lang==='hi'&&vp.width===1280)await page.screenshot({path:out+'/settings-hi-1280-bottom.png'})
    if(lang==='en'&&vp.width===844)await page.screenshot({path:out+'/settings-en-844x390-bottom.png'})
    // Check mouse wheel inside Settings scrolls panel and does NOT cycle activeWeapon!
    const w0=(await read()).activeWeapon
    await page.mouse.move(vp.width/2,vp.height/2)
    await page.mouse.wheel(0,-120);await wait(80)
    assert.equal((await read()).activeWeapon,w0,'mouse wheel cycled weapon inside Settings')
    if(!after.scrollTop){
      // On tall displays the category fits. Force an actual overflow, then verify wheel scrolling.
      await page.locator('.panel-scroll').evaluate(el=>{el.style.maxHeight='110px';el.scrollTop=el.scrollHeight})
      after.scrollTop=await page.locator('.panel-scroll').evaluate(el=>el.scrollTop)
      await page.locator('.panel-scroll').hover()
      await page.mouse.wheel(0,-160);await wait(180)
    }
    const afterWheel=await page.evaluate(()=>document.querySelector('.panel-scroll').scrollTop)
    assert.ok(afterWheel<after.scrollTop,`mouse wheel did not scroll Settings: ${after.scrollTop} -> ${afterWheel}`)
    console.log(`PASS settings ${lang} ${vp.width}x${vp.height} scroll=${info.scrollH}/${info.clientH} kept=${after.scrollTop}`)
    await page.locator('[data-do=back]').click()
  }

  // 2. Test Sprint (ShiftLeft) vs Walk vs Dodge (Space) in real browser across all 3 cameras
  await page.setViewportSize({width:1280,height:720})
  for(const cam of ['exploration','cinematic','retro3d']){
    await page.evaluate(({s,r})=>{
      localStorage.setItem('og.district.2.settings',JSON.stringify(s))
      localStorage.setItem('og.district.2.run',JSON.stringify(r))
    },{s:{...defaults,muted:true,lang:'en',camera:cam},r:{...fresh(),spawn:[2160,1520],reality:allPlayableReality()}})
    await page.reload()
    await page.locator('[data-do=start]').click()
    await page.waitForFunction(()=>['talk','play'].includes(window.ogRead?.mode))
    if((await read()).mode==='talk')await key.press('KeyQ')
    await page.waitForFunction(()=>window.ogRead.mode==='play'&&window.ogRead.t>0.2)
    await key.down('KeyD')
    await page.waitForFunction(()=>Math.hypot(window.ogRead.p.vx,window.ogRead.p.vy)>90,null,{timeout:3000})
    const wA=await read()
    await page.waitForFunction(t0=>window.ogRead.t>=t0+0.35,wA.t,{timeout:5000})
    const wB=await read()
    await key.up('KeyD')
    const walkSpd=Math.abs(wB.p.x-wA.p.x)/(wB.t-wA.t)
    await wait(240)
    await key.down('ShiftLeft');await key.down('KeyA')
    await page.waitForFunction(()=>window.ogRead.p.sprinting&&Math.abs(window.ogRead.p.vx)>135,null,{timeout:3000})
    const sA=await read()
    await page.waitForFunction(t0=>window.ogRead.t>=t0+0.35,sA.t,{timeout:5000})
    const mid=await read()
    await key.up('KeyA');await key.up('ShiftLeft')
    const sprSpd=Math.abs(mid.p.x-sA.p.x)/(mid.t-sA.t)
    assert.ok(sprSpd>walkSpd*1.35,`${cam}: sprint ${sprSpd.toFixed(1)} u/s not > 1.35x walk ${walkSpd.toFixed(1)} u/s`)
    assert.ok(mid.p.stamina<98,`${cam}: stamina did not drain during sprint`)
    // Space triggers Dodge (distinct from Sprint)
    await key.press('Space')
    await page.waitForFunction(()=>window.ogRead.p.dodge>0||window.ogRead.p.cool>0,null,{timeout:1500})
    if(cam==='retro3d')await page.screenshot({path:out+'/sprint-3d.png'})
    console.log(`PASS sprint ${cam}: walk=${walkSpd.toFixed(1)}u/s spr=${sprSpd.toFixed(1)}u/s ratio=${(sprSpd/walkSpd).toFixed(2)}x stam=${mid.p.stamina.toFixed(1)}`)
  }

  assert.deepEqual(errors,[],`Browser errors: ${errors.join('; ')}`)
  console.log('DONE PHASE 1 QA — 0 browser errors')
}finally{
  await browser.close()
}
