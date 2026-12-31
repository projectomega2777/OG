import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {fresh,defaults} from '../src/save.ts'
import {allPlayableReality} from '../src/reality.ts'

// Priority 2 QA: bidirectional unlocked planet travel, roaming preserves run.stage/rewards/fppLocked,
// direct 4-planet Star Map selection without zooming, reload while roaming, and Boundary 01 lock.
const out=(process.env.OG_QA_ROOT||'qa-output')+'/p2-travel-20261231'
mkdirSync(out,{recursive:true})
const URL=process.env.URL||'http://127.0.0.1:46202/'
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
const page=await browser.newPage({viewport:{width:1280,height:720}})
const errors=[],key=page.keyboard
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
const read=()=>page.evaluate(()=>window.ogRead)
const wait=n=>page.waitForTimeout(n)

async function seedAndStart(settings,run){
  await page.evaluate(({s,r})=>{
    localStorage.setItem('og.district.2.settings',JSON.stringify(s))
    localStorage.setItem('og.district.2.run',JSON.stringify(r))
  },{s:settings,r:run})
  await page.reload()
  await page.locator('[data-do=start]').click()
  await page.waitForFunction(()=>['play','talk','clip'].includes(window.ogRead?.mode))
  for(let i=0;i<12;i++){
    const m=(await read()).mode
    if(m==='play')break
    await key.press('KeyQ');await wait(120)
  }
  await page.waitForFunction(()=>window.ogRead?.mode==='play')
}

try{
  await page.goto(URL+'?qa=1')
  console.log('P2 TRAVEL QA',browser.version(),await page.locator('script[src]').first().getAttribute('src'))

  // 1. Neris (quay) -> Star Map shows all 4 planets immediately -> quick travel back to Aven
  const baseSet={...defaults,muted:true,lang:'en',camera:'retro3d',persp3d:'third',motion:false}
  const nerisRun={...fresh(),stage:'quay',spawn:[1090,224],visited:['aven','neris'],score:2400,packets:0,unlockedBlades:['pulse','sabre'],reality:allPlayableReality()}
  await seedAndStart(baseSet,nerisRun)
  assert.equal((await read()).region,'neris')
  assert.equal((await read()).roaming,false)

  await key.press('KeyG');await wait(250)
  assert.equal((await read()).mode,'starmap')
  for(const id of ['aven','neris','thalos','veyra']){
    assert.equal(await page.locator(`[data-do=sm-planet-${id}]`).isVisible(),true,`Planet pill ${id} must be visible`)
  }
  await page.locator('[data-do=sm-planet-aven]').click();await wait(200)
  const ctaAven=await page.locator('[data-do=sm-travel]').innerText()
  assert.match(ctaAven,/Quick travel/i,'Revisiting Aven must label Quick travel')
  await page.screenshot({path:out+'/starmap-all-4-visible.png'})

  await page.locator('[data-do=sm-travel]').click();await wait(250)
  // With motion:false warp completes right away; if still warping skip it
  if((await read()).mode==='starmap'){await key.press('KeyQ');await wait(250)}
  await page.waitForFunction(()=>window.ogRead?.mode==='play')
  const roamed=await read()
  assert.equal(roamed.region,'aven','Must land in Aven')
  assert.equal(roamed.roaming,true,'Must be in roaming mode')
  assert.equal(roamed.run.stage,'quay','Canonical run.stage must NOT rewind')
  assert.equal(roamed.run.score,2400,'Score must not change or duplicate')
  assert.equal(roamed.foes.length,0,'Roaming Aven must stay peaceful with 0 enemies')
  await wait(300)
  await page.screenshot({path:out+'/aven-roaming.png'})

  // 2. Reload while roaming on Aven -> stays roaming on Aven -> Resume Neris!
  await page.reload()
  await page.locator('[data-do=start]').click()
  await page.waitForFunction(()=>window.ogRead?.mode==='play')
  const reloaded=await read()
  assert.equal(reloaded.region,'aven')
  assert.equal(reloaded.roaming,true)
  assert.equal(reloaded.run.stage,'quay')
  assert.equal(reloaded.run.location,'aven')

  await key.press('KeyG');await wait(200)
  await page.locator('[data-do=sm-planet-neris]').click();await wait(150)
  assert.match(await page.locator('[data-do=sm-travel]').innerText(),/Resume/i,'Returning to canonical planet must say Resume')
  await page.locator('[data-do=sm-travel]').click();await wait(250)
  if((await read()).mode==='starmap'){await key.press('KeyQ');await wait(250)}
  await page.waitForFunction(()=>window.ogRead?.mode==='play')
  const back=await read()
  assert.equal(back.region,'neris')
  assert.equal(back.roaming,false)
  assert.equal(back.run.stage,'quay')

  // 3. Thalos (relay) locked FPP -> Veyra locked -> revisit Aven (FPP lock preserved!) -> resume Thalos
  const thalosRun={...fresh(),stage:'relay',spawn:[193,774],visited:['aven','neris','thalos'],packets:1,score:5100,unlockedBlades:['pulse','sabre','tonfa'],sidearmUnlocked:true,reality:allPlayableReality()}
  await seedAndStart(baseSet,thalosRun)
  assert.equal((await read()).reality.fppLocked,true)
  await key.press('KeyG');await wait(200)
  await page.locator('[data-do=sm-planet-veyra]').click();await wait(120)
  assert.equal(await page.locator('[data-do=sm-travel]').count(),0,'Locked Veyra must not allow travel')
  await page.locator('[data-do=sm-planet-aven]').click();await wait(120)
  await page.locator('[data-do=sm-travel]').click();await wait(250)
  if((await read()).mode==='starmap'){await key.press('KeyQ');await wait(250)}
  await page.waitForFunction(()=>window.ogRead?.mode==='play')
  const tf=await read()
  assert.equal(tf.region,'aven')
  assert.equal(tf.roaming,true)
  assert.equal(tf.run.stage,'relay')
  assert.equal(tf.run.packets,1)
  assert.equal(tf.foes.length,0)
  assert.equal(tf.reality.fppLocked,true,'Thalos FPP lock must survive revisit to Aven')
  assert.equal(tf.reality.persp3d,'first')
  await wait(300)
  await page.screenshot({path:out+'/thalos-to-aven-fpp-locked.png'})

  await key.press('KeyG');await wait(200)
  await page.locator('[data-do=sm-planet-thalos]').click();await wait(120)
  await page.locator('[data-do=sm-travel]').click();await wait(250)
  if((await read()).mode==='starmap'){await key.press('KeyQ');await wait(250)}
  await page.waitForFunction(()=>window.ogRead?.mode==='play')
  const resTh=await read()
  assert.equal(resTh.region,'thalos')
  assert.equal(resTh.roaming,false)
  assert.equal(resTh.run.stage,'relay')

  // 4. Boundary 01 cliffhanger (chart): Veyra NO RECORD & cannot travel
  const chartRun={...fresh(),stage:'chart',spawn:[640,360],visited:['aven','neris','thalos','veyra'],packets:3,reality:allPlayableReality()}
  await seedAndStart(baseSet,chartRun)
  await key.press('KeyG');await wait(200)
  await page.locator('[data-do=sm-planet-veyra]').click();await wait(150)
  assert.equal(await page.locator('[data-do=sm-travel]').count(),0,'Boundary 01 must block Veyra')
  const infoText=await page.locator('.starmap-info').innerText()
  assert.match(infoText,/NO RECORD|missing|Boundary 01/i)
  await page.screenshot({path:out+'/starmap-boundary01.png'})

  assert.equal(errors.length,0,`Browser errors: ${errors.join(' | ')}`)
  console.log('P2 TRAVEL QA ALL PASS, 0 browser errors')
}finally{
  await browser.close()
}
