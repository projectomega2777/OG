import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {fresh,defaults} from '../src/save.ts'
import {allPlayableReality} from '../src/reality.ts'

// Phase 3 QA: 3-Floor Aven Command Headquarters (~5.8x ordinary house footprint)
// Exterior captures across 2D, 2.5D, 3D Classic, 3D Realistic & FPP, plus live stair
// climbing F1 -> F2 -> F3 -> reload persistence on F3 -> exit back to plaza, south-door check!
const out='qa-output/phase3-20261231'
mkdirSync(out,{recursive:true})
const URL=process.env.URL||'http://127.0.0.1:46202/'
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
const page=await browser.newPage({viewport:{width:1280,height:720}})
const errors=[],key=page.keyboard
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
const read=()=>page.evaluate(()=>window.ogRead)
const wait=n=>page.waitForTimeout(n)
async function startRun(settings,run){
  await page.evaluate(({s,r})=>{
    localStorage.setItem('og.district.2.settings',JSON.stringify(s))
    localStorage.setItem('og.district.2.run',JSON.stringify(r))
  },{s:settings,r:run})
  await page.reload()
  await page.locator('[data-do=start]').click()
  await page.waitForFunction(()=>['talk','play'].includes(window.ogRead?.mode))
  if((await read()).mode==='talk')await key.press('KeyQ')
  await page.waitForFunction(()=>window.ogRead.mode==='play'&&window.ogRead.t>0.25)
  await wait(450)
}
async function walkTo(tx,ty,maxMs=4500){
  const t0=Date.now()
  let held=new Set()
  const setKeys=async want=>{
    for(const k of held)if(!want.has(k)){await key.up(k);held.delete(k)}
    for(const k of want)if(!held.has(k)){await key.down(k);held.add(k)}
  }
  while(Date.now()-t0<maxMs){
    const s=await read(),dx=tx-s.p.x,dy=ty-s.p.y
    if(Math.hypot(dx,dy)<18)break
    const want=new Set(['ShiftLeft'])
    if(dx>8)want.add('KeyD');else if(dx<-8)want.add('KeyA')
    if(dy>8)want.add('KeyS');else if(dy<-8)want.add('KeyW')
    await setKeys(want)
    await wait(60)
  }
  await setKeys(new Set())
  await wait(120)
}

try{
  await page.goto(URL+'?qa=1')
  console.log('PHASE3 QA',browser.version(),await page.locator('script[src]').first().getAttribute('src'))
  const baseRun={...fresh(),stage:'return',spawn:[2290,1510],reality:allPlayableReality()}
  const baseSet={...defaults,muted:true,lang:'en',minimap:true,texPack3d:'classic',persp3d:'third'}

  // 1. Exterior views of Command HQ (2D, 2.5D, 3D Classic, 3D Realistic, FPP)
  await startRun({...baseSet,camera:'exploration'},baseRun)
  await page.screenshot({path:out+'/hq-ext-2d.png'})

  await key.press('KeyC');await wait(350)
  assert.equal((await read()).cam.mode,'cinematic')
  await page.screenshot({path:out+'/hq-ext-25d.png'})

  await key.press('KeyC')
  await page.waitForFunction(()=>window.ogRead.cam.mode==='retro3d'&&window.ogRead.render3d?.active)
  await wait(600)
  await page.screenshot({path:out+'/hq-ext-3d-classic.png'})

  // Switch to FPP standing on the plaza looking north at Command HQ facade & dome!
  await key.press('KeyV');await wait(350)
  assert.equal((await read()).reality.persp3d,'first')
  await page.screenshot({path:out+'/hq-ext-fpp.png'})
  await key.press('KeyV');await wait(250)

  // Exterior Realistic 3D (fresh reload keeps lighting/pack crisp)
  await startRun({...baseSet,camera:'retro3d',texPack3d:'realistic'},baseRun)
  await page.waitForFunction(()=>window.ogRead.render3d?.active)
  await wait(800)
  assert.equal((await read()).render3d.texPack,'realistic')
  await page.screenshot({path:out+'/hq-ext-3d-realistic.png'})
  console.log('PASS HQ exterior captures (2D, 2.5D, 3D Classic, 3D Realistic, FPP)')

  // 2. Walk north to Command HQ front door & enter Floor 1 (in 2D for exact screen-space WASD)
  await startRun({...baseSet,camera:'exploration'},{...baseRun,spawn:[2290,1455]})
  await walkTo(2290,1433,1800)
  const preDoor=await read()
  assert.equal(preDoor.focus?.action,'door',`Expected HQ door focus, got ${JSON.stringify(preDoor.focus)}`)
  assert.equal(preDoor.focus?.id,'Command HQ')
  await key.press('KeyE')
  await page.waitForFunction(()=>window.ogRead.room==='Command HQ')
  await wait(300)
  await page.screenshot({path:out+'/hq-f1-2d.png'})

  // Switch to 3D Classic inside Floor 1 & capture room + stairs!
  await startRun({...baseSet,camera:'retro3d'},{...baseRun,room:'Command HQ',spawn:[288,238]})
  await page.waitForFunction(()=>window.ogRead.render3d?.active)
  await wait(600)
  await page.screenshot({path:out+'/hq-f1-3d.png'})
  // Verify south doorway view (rotate yaw to face south +Z, confirm no black void!)
  await page.evaluate(()=>window.ogCam?null:null)
  for(let i=0;i<16;i++)await key.press('BracketRight')
  await wait(350)
  await page.screenshot({path:out+'/hq-f1-door-3d.png'})

  // 3. Climb F1 -> F2 -> F3 using real WASD + KeyE!
  await startRun({...baseSet,camera:'exploration'},{...baseRun,room:'Command HQ',spawn:[430,202]})
  await walkTo(486,202,2200)
  assert.equal((await read()).focus?.action,'stair','Expected F1->F2 stair focus')
  await key.press('KeyE')
  await page.waitForFunction(()=>window.ogRead.room==='Command HQ F2')
  await wait(250)
  await page.screenshot({path:out+'/hq-f2-2d.png'})
  await key.press('KeyC');await key.press('KeyC')
  await page.waitForFunction(()=>window.ogRead.cam.mode==='retro3d'&&window.ogRead.render3d?.active)
  await wait(600)
  await page.screenshot({path:out+'/hq-f2-3d.png'})

  // Climb F2 -> F3 in 2D (allow generous time for full room traversal)
  await key.press('KeyC');await wait(200)
  await walkTo(486,202,6500)
  const preF3=await read()
  assert.equal(preF3.focus?.action,'stair',`Expected F2->F3 stair focus at ${preF3.p.x},${preF3.p.y}, got ${JSON.stringify(preF3.focus)}`)
  await key.press('KeyE')
  await page.waitForFunction(()=>window.ogRead.room==='Command HQ F3')
  await wait(250)
  await key.press('KeyC');await key.press('KeyC')
  await page.waitForFunction(()=>window.ogRead.cam.mode==='retro3d'&&window.ogRead.render3d?.active)
  await wait(600)
  await page.screenshot({path:out+'/hq-f3-3d.png'})
  await key.press('KeyV');await wait(300)
  await page.screenshot({path:out+'/hq-f3-fpp.png'})
  console.log('PASS climbed F1 -> F2 -> F3 & captured all 3 floors')

  // 3b. Capture Realistic 3D interiors showing full furnishings, ascending stairs & star orrery!
  // First verify live climb persistence on Floor 3 before overwriting localStorage!
  const climbedRoom=await page.evaluate(()=>JSON.parse(localStorage.getItem('og.district.2.run')||'{}').room)
  assert.equal(climbedRoom,'Command HQ F3',`Expected persisted room Command HQ F3 after climb, got ${climbedRoom}`)
  await startRun({...baseSet,camera:'retro3d',texPack3d:'realistic'},{...baseRun,room:'Command HQ',spawn:[360,210]})
  await page.waitForFunction(()=>window.ogRead.render3d?.active)
  await wait(700);await page.screenshot({path:out+'/hq-f1-stairs-up-realistic.png'})
  await startRun({...baseSet,camera:'retro3d',texPack3d:'realistic'},{...baseRun,room:'Command HQ F2',spawn:[288,225]})
  await page.waitForFunction(()=>window.ogRead.render3d?.active)
  await wait(700);await page.screenshot({path:out+'/hq-f2-3d-realistic.png'})
  await startRun({...baseSet,camera:'retro3d',texPack3d:'realistic'},{...baseRun,room:'Command HQ F3',spawn:[288,225]})
  await page.waitForFunction(()=>window.ogRead.render3d?.active)
  await wait(700);await page.screenshot({path:out+'/hq-f3-3d-realistic.png'})
  // Also exterior from further south so full twin wings + rotunda dome + spire show!
  await startRun({...baseSet,camera:'retro3d',texPack3d:'realistic'},{...baseRun,spawn:[2290,1590]})
  await page.waitForFunction(()=>window.ogRead.render3d?.active)
  await wait(700);await page.screenshot({path:out+'/hq-ext-dome-realistic.png'})
  console.log('PASS Realistic 3D HQ interiors & ascending stairs captures')

  // 4. Verify reload persistence on Floor 3 + clean exit back to Command HQ plaza!
  await startRun({...baseSet,camera:'retro3d'},{...baseRun,room:'Command HQ F3',spawn:[288,225]})
  const savedRoom=await page.evaluate(()=>JSON.parse(localStorage.getItem('og.district.2.run')||'{}').room)
  assert.equal(savedRoom,'Command HQ F3',`Expected persisted room Command HQ F3, got ${savedRoom}`)
  await page.reload()
  await page.locator('[data-do=start]').click()
  await page.waitForFunction(()=>window.ogRead?.mode==='play'&&window.ogRead.room==='Command HQ F3')
  await wait(250)
  // Switch to 2D, walk down to exit mat (288,260), press E -> lands on HQ plaza (2290,1433)!
  await key.press('KeyC');await wait(200)
  await walkTo(288,260,3000)
  assert.equal((await read()).focus?.action,'exit','Expected exit focus on F3')
  await key.press('KeyE')
  await page.waitForFunction(()=>window.ogRead.room==='')
  await wait(200)
  const exited=await read()
  assert.ok(Math.hypot(exited.p.x-2290,exited.p.y-1433)<12,`Expected exit on HQ plaza, got ${exited.p.x},${exited.p.y}`)
  console.log('PASS reload persistence on F3 + exit straight to Command HQ plaza',exited.p.x,exited.p.y)

  assert.equal(errors.length,0,`Browser errors: ${errors.join(' | ')}`)
  console.log('PHASE3 QA ALL PASS, 0 browser errors')
}finally{
  await browser.close()
}
