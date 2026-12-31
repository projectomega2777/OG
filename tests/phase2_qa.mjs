import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {fresh,defaults} from '../src/save.ts'
import {allPlayableReality} from '../src/reality.ts'

// Phase 2 QA: Progressive Reality Evolution (strict locking via every button/key/Settings option,
// canonical milestone unlocks, migration) + FPP in both Classic Voxel & Realistic Voxel!
const out=(process.env.OG_QA_ROOT||'qa-output')+'/phase2-20261231'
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
  console.log('PHASE2 QA',browser.version(),await page.locator('script[src]').first().getAttribute('src'))

  // 1. Fresh game starts strictly in 2D Classic and locks 2.5D, 3D, Realistic & FPP across ALL entry points!
  await page.evaluate(({s,r})=>{
    localStorage.setItem('og.district.2.settings',JSON.stringify(s))
    localStorage.setItem('og.district.2.run',JSON.stringify(r))
  },{s:{...defaults,muted:true,lang:'en',camera:'retro3d',texPack3d:'realistic',persp3d:'first'},r:fresh()})
  await page.reload()
  await page.locator('[data-do=start]').click()
  await page.waitForFunction(()=>['talk','play'].includes(window.ogRead?.mode))
  if((await read()).mode==='talk')await key.press('KeyQ')
  await page.waitForFunction(()=>window.ogRead.mode==='play'&&window.ogRead.t>0.25)
  const s0=await read()
  assert.equal(s0.cam.mode,'exploration','fresh game MUST start in 2D Classic even if stale settings asked for retro3d')
  assert.equal(s0.render3d.texPack,'classic','realistic pack must stay locked on fresh save')
  assert.equal(s0.reality.persp3d,'third','FPP must stay locked on fresh save')
  // Attempt bypass via KeyC, #camera button, and KeyV
  await key.press('KeyC');await wait(100);assert.equal((await read()).cam.mode,'exploration','KeyC bypassed lock')
  await page.locator('#camera').click();await wait(100);assert.equal((await read()).cam.mode,'exploration','#camera bypassed lock')
  await key.press('KeyV');await wait(100);assert.equal((await read()).reality.persp3d,'third','KeyV bypassed FPP lock')
  await page.screenshot({path:out+'/fresh-2d-locked.png'})
  // Check Settings locks 3D view & 3D texture pack clearly
  await key.press('Escape');await wait(120)
  await page.locator('[data-do=settings]').click();await wait(120)
  await page.locator('[data-do=stab-camera]').click()
  assert.equal(await page.locator('[data-do=persp3d]').isDisabled(),true,'persp3d must be disabled when locked')
  await page.locator('[data-do=stab-graphics]').click()
  assert.equal(await page.locator('[data-do=texPack3d]').isDisabled(),true,'texPack3d must be disabled when locked')
  await page.locator('[data-do=stab-camera]').click()
  await page.locator('[data-do=camera]').click();await wait(80)
  assert.equal((await read()).cam.mode,'exploration','Settings camera button bypassed lock')
  await page.locator('[data-do=stab-graphics]').click()
  await page.locator('.reality-list').scrollIntoViewIfNeeded();await wait(100)
  await page.screenshot({path:out+'/settings-reality-locked.png'})
  console.log('PASS fresh save strictly locked across KeyC, #camera, KeyV, Settings camera/persp3d/texPack3d')

  // 2. Old save at dispatch migrates to 2D + 2.5D + 3D Classic + FPP (Realistic still locked)
  await page.evaluate(({s,r})=>{
    localStorage.setItem('og.district.2.settings',JSON.stringify(s))
    localStorage.setItem('og.district.2.run',JSON.stringify(r))
  },{s:{...defaults,muted:true,lang:'en',camera:'retro3d',texPack3d:'realistic',persp3d:'third'},r:{...fresh(),stage:'dispatch',spawn:[394,338],reality:undefined}})
  await page.reload()
  await page.locator('[data-do=start]').click()
  await page.waitForFunction(()=>['talk','play'].includes(window.ogRead?.mode))
  if((await read()).mode==='talk')await key.press('KeyQ')
  await page.waitForFunction(()=>window.ogRead.mode==='play'&&window.ogRead.t>0.3)
  const sm=await read()
  assert.deepEqual(sm.reality.unlocked,['classic2d','cinematic25d','voxel3d'])
  assert.equal(sm.cam.mode,'retro3d')
  assert.equal(sm.render3d.texPack,'classic','realistic3d stays locked until quay')
  // Toggle FPP via KeyV in Classic Voxel!
  await key.press('KeyV');await wait(250)
  const fppC=await read()
  assert.equal(fppC.reality.persp3d,'first')
  assert.equal(await page.locator('#fpp-reticle').isVisible(),true,'FPP reticle must show')
  await page.screenshot({path:out+'/fpp-classic-aven.png'})
  // Move/sprint & swing in FPP!
  const fx0=fppC.p.y
  await key.down('ShiftLeft');await key.down('KeyW');await wait(350);await key.up('KeyW');await key.up('ShiftLeft')
  const fppAfter=await read()
  assert.ok(fppAfter.p.y<fx0-15,'FPP W+Shift should move forward (North)')
  await key.press('KeyK');await page.waitForFunction(()=>window.ogRead.p.swing>0,null,{timeout:2000})
  await wait(80);await page.screenshot({path:out+'/fpp-combat-swing.png'})
  // Turn right with ] and back to third-person with KeyV
  await key.press('BracketRight');await wait(120)
  await key.press('KeyV');await wait(200)
  assert.equal((await read()).reality.persp3d,'third')
  assert.equal(await page.locator('#fpp-reticle').isVisible(),false,'reticle must hide in third-person')
  console.log('PASS migration at dispatch -> 3D Classic + FPP walk/sprint/swing/turn/toggle')

  // 3. Full unlocked state (quay+) -> Realistic Voxel + FPP outdoors & indoors!
  await page.evaluate(({s,r})=>{
    localStorage.setItem('og.district.2.settings',JSON.stringify(s))
    localStorage.setItem('og.district.2.run',JSON.stringify(r))
  },{s:{...defaults,muted:true,lang:'en',camera:'retro3d',texPack3d:'realistic',persp3d:'first',fov3d:82,comfort3d:false},r:{...fresh(),stage:'quay',spawn:[399,401],reality:allPlayableReality()}})
  await page.reload()
  await page.locator('[data-do=start]').click()
  await page.waitForFunction(()=>['talk','play'].includes(window.ogRead?.mode))
  if((await read()).mode==='talk')await key.press('KeyQ')
  await page.waitForFunction(()=>window.ogRead.mode==='play'&&window.ogRead.render3d?.active&&window.ogRead.t>0.35)
  await wait(450)
  assert.equal((await read()).render3d.texPack,'realistic')
  await page.screenshot({path:out+'/fpp-realistic-neris.png'})
  // Also Aven Realistic FPP looking at Vale Estate facade!
  await page.evaluate(({s,r})=>{
    localStorage.setItem('og.district.2.settings',JSON.stringify(s))
    localStorage.setItem('og.district.2.run',JSON.stringify(r))
  },{s:{...defaults,muted:true,lang:'en',camera:'retro3d',texPack3d:'realistic',persp3d:'first',fov3d:80},r:{...fresh(),stage:'quay',location:'aven',visited:['aven','neris'],spawn:[394,338],reality:allPlayableReality()}})
  await page.reload()
  await page.locator('[data-do=start]').click()
  await page.waitForFunction(()=>['talk','play'].includes(window.ogRead?.mode))
  if((await read()).mode==='talk')await key.press('KeyQ')
  await page.waitForFunction(()=>window.ogRead.mode==='play'&&window.ogRead.render3d?.active&&window.ogRead.t>0.35)
  await wait(450)
  assert.equal((await read()).region,'aven')
  await page.screenshot({path:out+'/fpp-realistic-aven.png'})
  // Open Settings to verify unlocked Reality list + Ultra-realistic still honestly marked in-development
  await key.press('Escape');await wait(120)
  await page.locator('[data-do=settings]').click();await wait(120)
  await page.locator('[data-do=stab-camera]').click()
  assert.equal(await page.locator('[data-do=persp3d]').isDisabled(),false)
  await page.locator('[data-do=stab-graphics]').click()
  assert.equal(await page.locator('[data-do=texPack3d]').isDisabled(),false)
  await page.locator('.reality-list').scrollIntoViewIfNeeded();await wait(100)
  await page.screenshot({path:out+'/settings-reality-unlocked.png'})
  console.log('PASS Realistic Voxel + FPP outdoors & unlocked Reality Settings panel')

  assert.deepEqual(errors,[],`Browser errors: ${errors.join('; ')}`)
  console.log('DONE PHASE 2 QA — 0 browser errors')
}finally{
  await browser.close()
}
