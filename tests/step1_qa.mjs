import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {fresh,defaults} from '../src/save.ts'
import {allPlayableReality} from '../src/reality.ts'

// Step 1 QA: Peaceful unarmed start (Fists [1] only, blades & sidearm strictly locked),
// zero bypass via Digit2..6 or KeyJ/mouse, unarmed punch combo in 2D & FPP gloved fists!
const out='qa-output/step1-20261231'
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
  console.log('STEP1 QA',browser.version(),await page.locator('script[src]').first().getAttribute('src'))
  // 1. Fresh run starts strictly unarmed with Fists only
  await page.evaluate(({s,r})=>{
    localStorage.setItem('og.district.2.settings',JSON.stringify(s))
    localStorage.setItem('og.district.2.run',JSON.stringify(r))
  },{s:{...defaults,muted:true,lang:'en',camera:'exploration'},r:fresh()})
  await page.reload()
  await page.locator('[data-do=start]').click()
  await page.waitForFunction(()=>['talk','play'].includes(window.ogRead?.mode))
  if((await read()).mode==='talk')await key.press('KeyQ')
  await page.waitForFunction(()=>window.ogRead.mode==='play'&&window.ogRead.t>0.25)
  const s0=await read()
  assert.equal(s0.activeWeapon,'fists')
  assert.deepEqual(s0.unlockedBlades,[])
  assert.equal(s0.sidearmUnlocked,false)
  // Attempt bypass via Digit2..Digit6 & KeyJ fire
  for(const k of ['Digit2','Digit3','Digit4','Digit5','Digit6']){
    await key.press(k);await wait(60)
    assert.equal((await read()).activeWeapon,'fists',`${k} bypassed weapon lock`)
  }
  await key.press('KeyJ');await wait(120)
  assert.equal((await read()).bolts.length,0,'KeyJ fired while sidearm locked')
  assert.equal((await read()).p.shot,0)
  await page.screenshot({path:out+'/fresh-unarmed-2d.png'})

  // 2. Unarmed FPP gloved fists punching!
  await page.evaluate(({s,r})=>{
    localStorage.setItem('og.district.2.settings',JSON.stringify(s))
    localStorage.setItem('og.district.2.run',JSON.stringify(r))
  },{s:{...defaults,muted:true,lang:'en',camera:'retro3d',persp3d:'first'},r:{...fresh(),stage:'range',spawn:[714,528],reality:allPlayableReality()}})
  await page.reload()
  await page.locator('[data-do=start]').click()
  await page.waitForFunction(()=>window.ogRead?.mode==='play'&&window.ogRead.render3d?.active&&window.ogRead.t>0.25)
  await wait(350)
  await page.screenshot({path:out+'/fpp-fists-idle.png'})
  await key.press('KeyK');await wait(80)
  assert.ok((await read()).p.swing>0,'Unarmed FPP punch triggers swing')
  await page.screenshot({path:out+'/fpp-fists-punch.png'})

  assert.equal(errors.length,0,`Browser errors: ${errors.join(' | ')}`)
  console.log('STEP1 QA ALL PASS, 0 browser errors')
}finally{
  await browser.close()
}
