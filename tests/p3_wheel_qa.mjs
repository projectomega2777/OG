import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {fresh,defaults} from '../src/save.ts'
import {allPlayableReality} from '../src/reality.ts'

// Priority 3 QA: circular radial weapon wheel, locked-item guard, mouse-wheel cycling,
// no wheel leak in overlays, and immediate distinct weapon mesh switching in TPP, FPP & 2.5D.
const out=(process.env.OG_QA_ROOT||'qa-output')+'/p3-wheel-20261231'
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
  console.log('P3 WHEEL QA',browser.version(),await page.locator('script[src]').first().getAttribute('src'))

  // Seed Aven daytime/evening with fists+pulse+sabre+tonfa+pike unlocked, sidearm LOCKED
  const s={...defaults,muted:true,lang:'en',camera:'retro3d',persp3d:'third',motion:false,texPack3d:'classic'}
  const r={...fresh(),stage:'brief',spawn:[760,960],visited:['aven'],unlockedBlades:['pulse','sabre','tonfa','pike'],sidearmUnlocked:false,activeWeapon:'fists',reality:allPlayableReality()}
  await page.evaluate(({s,r})=>{
    localStorage.setItem('og.district.2.settings',JSON.stringify(s))
    localStorage.setItem('og.district.2.run',JSON.stringify(r))
  },{s,r})
  await page.reload()
  await page.locator('[data-do=start]').click()
  await page.waitForFunction(()=>['play','talk','clip'].includes(window.ogRead?.mode))
  for(let i=0;i<10;i++){if((await read()).mode==='play')break;await key.press('KeyQ');await wait(100)}
  await page.waitForFunction(()=>window.ogRead?.mode==='play'&&window.ogRead.render3d?.active)
  await wait(300)

  // 1. Verify radial circular geometry (square bounding box, 6 wheel slots)
  const hb=await page.locator('#hotbar').boundingBox()
  assert.ok(hb&&Math.abs(hb.width-hb.height)<4,`Wheel must be circular (w=${hb?.width}, h=${hb?.height})`)
  assert.equal(await page.locator('#hotbar .wheel-slot').count(),6)
  assert.equal(await page.locator('#hotbar .wheel-hub').isVisible(),true)

  // Locked sidearm [6] must NOT equip via click or Digit6
  await page.locator('#hotbar [data-slot=sidearm]').click();await wait(100)
  assert.equal((await read()).activeWeapon,'fists','Clicking locked sidearm must not equip it')
  await key.press('Digit6');await wait(100)
  assert.equal((await read()).activeWeapon,'fists','Digit6 on locked sidearm must not equip it')

  // Mouse wheel scroll cycles unlocked slots (fists -> pulse) & expands wheel
  await page.mouse.move(640,360)
  await page.mouse.wheel(0,120);await wait(220)
  assert.equal((await read()).activeWeapon,'pulse','Wheel scroll must advance to pulse')
  assert.equal(await page.locator('#hotbar.expanded').count(),1,'Wheel scroll must trigger expanded ring')

  // Scroll backward skips locked sidearm cleanly (pulse -> fists)
  await page.mouse.wheel(0,-120);await wait(180)
  assert.equal((await read()).activeWeapon,'fists')

  // 2. Capture TPP screenshots for fists, pulse, sabre, tonfa, pike
  for(const slot of ['fists','pulse','sabre','tonfa','pike']){
    await page.locator(`#hotbar [data-slot=${slot}]`).click()
    await wait(260)
    assert.equal((await read()).activeWeapon,slot)
    await page.screenshot({path:`${out}/wheel-tpp-${slot}.png`})
  }

  // 3. Switch to FPP & capture all 5 weapons
  await key.press('KeyV');await wait(260)
  assert.equal((await read()).reality.persp3d,'first')
  for(const slot of ['fists','pulse','sabre','tonfa','pike']){
    const idx=['fists','pulse','sabre','tonfa','pike'].indexOf(slot)+1
    await key.press(`Digit${idx}`);await wait(260)
    assert.equal((await read()).activeWeapon,slot)
    await page.screenshot({path:`${out}/wheel-fpp-${slot}.png`})
  }

  // 4. Switch to 2.5D & confirm sabre visible
  await key.press('KeyV');await wait(120)
  await key.press('KeyC');await wait(120)
  await key.press('KeyC');await wait(240)
  assert.equal((await read()).cam.mode,'cinematic')
  await key.press('Digit3');await wait(260)
  await page.screenshot({path:`${out}/wheel-25d-sabre.png`})

  // 5. Verify wheel stays hidden & ignores scroll inside Settings / Star Map / Map
  await key.press('KeyM');await wait(150)
  assert.equal(await page.locator('#hotbar').isVisible(),false)
  await page.mouse.wheel(0,120);await wait(100)
  assert.equal((await read()).activeWeapon,'sabre','Map scroll must not cycle weapons')
  await key.press('Escape');await wait(120)

  await key.press('Escape');await wait(120)
  await page.locator('[data-do=settings]').click();await wait(150)
  assert.equal(await page.locator('#hotbar').isVisible(),false)
  await page.mouse.wheel(0,120);await wait(100)
  assert.equal((await read()).activeWeapon,'sabre','Settings scroll must not cycle weapons')

  assert.equal(errors.length,0,`Browser errors: ${errors.join(' | ')}`)
  console.log('P3 WHEEL QA ALL PASS, 0 browser errors')
}finally{
  await browser.close()
}
