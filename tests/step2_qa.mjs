import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {fresh,defaults} from '../src/save.ts'
import {allPlayableReality} from '../src/reality.ts'

// Step 2 QA: Neris remains unlocked; entering Thalos (relay) deliberately locks FPP,
// disables KeyC/#camera/KeyV/Settings camera & persp3d, persists across reload,
// and shows Cosmic/Neon honestly marked In Development!
const out=(process.env.OG_QA_ROOT||'qa-output')+'/step2-20261231'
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
  console.log('STEP2 QA',browser.version(),await page.locator('script[src]').first().getAttribute('src'))

  // 1. Neris (extraction) keeps camera & TPP/FPP free
  await page.evaluate(({s,r})=>{
    localStorage.setItem('og.district.2.settings',JSON.stringify(s))
    localStorage.setItem('og.district.2.run',JSON.stringify(r))
  },{s:{...defaults,muted:true,lang:'en',camera:'retro3d',persp3d:'third'},r:{...fresh(),stage:'extraction',spawn:[1090,224],packets:0,reality:allPlayableReality()}})
  await page.reload()
  await page.locator('[data-do=start]').click()
  await page.waitForFunction(()=>window.ogRead?.mode==='play'&&window.ogRead.render3d?.active)
  assert.equal((await read()).reality.fppLocked,false)
  assert.equal((await read()).reality.persp3d,'third')

  // 2. Thalos (relay) forces & locks FPP across KeyC, #camera, KeyV, Settings & reload!
  await page.evaluate(({s,r})=>{
    localStorage.setItem('og.district.2.settings',JSON.stringify(s))
    localStorage.setItem('og.district.2.run',JSON.stringify(r))
  },{s:{...defaults,muted:true,lang:'en',camera:'exploration',persp3d:'third'},r:{...fresh(),stage:'relay',spawn:[193,774],packets:1,unlockedBlades:['pulse','sabre','tonfa'],sidearmUnlocked:true,reality:allPlayableReality()}})
  await page.reload()
  await page.locator('[data-do=start]').click()
  await page.waitForFunction(()=>window.ogRead?.mode==='play'&&window.ogRead.render3d?.active&&window.ogRead.t>0.25)
  await wait(450)
  const locked=await read()
  assert.equal(locked.reality.fppLocked,true,'Thalos must set fppLocked=true')
  assert.equal(locked.cam.mode,'retro3d','Thalos must force retro3d')
  assert.equal(locked.reality.persp3d,'first','Thalos must force FPP')
  for(const action of [()=>key.press('KeyC'),()=>page.locator('#camera').click(),()=>key.press('KeyV')]){
    await action();await wait(120)
    const chk=await read()
    assert.equal(chk.cam.mode,'retro3d','Camera escaped FPP lock')
    assert.equal(chk.reality.persp3d,'first','TPP escaped FPP lock')
  }
  await page.screenshot({path:out+'/thalos-fpp-locked.png'})

  // Settings locks both Camera & 3D View and lists Cosmic/Neon as In Development
  await key.press('Escape');await wait(120)
  await page.locator('[data-do=settings]').click();await wait(120)
  await page.locator('[data-do=stab-camera]').click()
  assert.equal(await page.locator('[data-do=camera]').isDisabled(),true)
  assert.equal(await page.locator('[data-do=persp3d]').isDisabled(),true)
  await page.locator('[data-do=stab-graphics]').click()
  await page.locator('.reality-list').scrollIntoViewIfNeeded();await wait(100)
  await page.screenshot({path:out+'/settings-thalos-locked.png'})
  const txt=await page.locator('.reality-list').innerText()
  assert.match(txt,/Cosmic Anime FPP \(In Development\)/)
  assert.match(txt,/Neon Anime FPP \(In Development\)/)

  // Reload persistence while locked
  await page.reload()
  await page.locator('[data-do=start]').click()
  await page.waitForFunction(()=>window.ogRead?.mode==='play'&&window.ogRead.render3d?.active)
  assert.equal((await read()).reality.fppLocked,true)
  assert.equal((await read()).reality.persp3d,'first')
  assert.equal(errors.length,0,`Browser errors: ${errors.join(' | ')}`)
  console.log('STEP2 QA ALL PASS, 0 browser errors')
}finally{
  await browser.close()
}
