import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {fresh,defaults} from '../src/save.ts'
import {allPlayableReality} from '../src/reality.ts'

// Priority 5 QA: playable Aven <-> Neris shuttle bay interior, steering, boost, shield brace,
// rear/cockpit camera toggle, corridor arrival, and shared-save landing on Neris.
const out='qa-output/p5-ship-20261231'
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
  console.log('P5 SHIP QA',browser.version(),await page.locator('script[src]').first().getAttribute('src'))

  // Seed post-brief Aven milestone board ready to depart for Neris
  const s={...defaults,muted:true,lang:'en',camera:'retro3d',persp3d:'third',motion:true}
  const r={...fresh(),stage:'brief',board:true,spawn:[782,953],visited:['aven'],score:1200,reality:allPlayableReality()}
  await page.evaluate(({s,r})=>{
    localStorage.setItem('og.district.2.settings',JSON.stringify(s))
    localStorage.setItem('og.district.2.run',JSON.stringify(r))
  },{s,r})
  await page.reload()
  await page.locator('[data-do=start]').click()
  await page.waitForFunction(()=>window.ogRead?.mode==='milestone')
  await page.locator('[data-do=starmap]').click();await wait(200)
  await page.locator('[data-do=sm-planet-neris]').click();await wait(160)
  assert.equal(await page.locator('[data-do=sm-pilot]').isVisible(),true,'Pilot ship button must appear beside Quick travel')
  assert.equal(await page.locator('[data-do=sm-travel]').isVisible(),true,'Quick travel must stay available')
  await page.screenshot({path:out+'/starmap-pilot-option.png'})

  // Enter walkable Shuttle Bay interior
  await page.locator('[data-do=sm-pilot]').click();await wait(220)
  assert.equal((await read()).mode,'ship')
  assert.equal((await read()).ship.phase,'bay')
  await key.down('KeyW');await wait(350);await key.up('KeyW')
  await page.screenshot({path:out+'/ship-bay.png'})

  // Launch into 3D space corridor (Rear View)
  await page.locator('[data-do=ship-launch]').click();await wait(350)
  assert.equal((await read()).ship.phase,'flight')
  assert.equal((await read()).ship.view,'rear')
  await key.down('KeyD');await key.down('ShiftLeft');await wait(650)
  await page.screenshot({path:out+'/ship-flight-rear.png'})
  await key.up('KeyD')
  assert.ok((await read()).ship.x>15,'Steering right must displace shuttle')

  // Switch to Cockpit view & brace shields
  await key.press('KeyV');await wait(160)
  assert.equal((await read()).ship.view,'cockpit')
  await key.press('Space');await wait(220)
  await page.screenshot({path:out+'/ship-flight-cockpit.png'})

  // Boost to orbit arrival
  await key.down('KeyA');await wait(450);await key.up('KeyA')
  await page.waitForFunction(()=>window.ogRead?.ship?.phase==='arrived',{timeout:15000})
  await key.up('ShiftLeft');await wait(150)
  await page.screenshot({path:out+'/ship-arrived.png'})

  // Land on Neris using shared travelToPlanet() state
  await page.locator('[data-do=ship-land]').click();await wait(350)
  for(let i=0;i<10;i++){if((await read()).mode==='play')break;await key.press('KeyQ');await wait(120)}
  await page.waitForFunction(()=>window.ogRead?.mode==='play')
  const landed=await read()
  assert.equal(landed.region,'neris','Must land on Neris')
  assert.equal(landed.run.stage,'quay','Must advance canonical mission to quay')
  assert.equal(landed.run.score,1200,'Manual ship flight must not duplicate rewards')
  await page.screenshot({path:out+'/ship-landed-neris.png'})

  assert.equal(errors.length,0,`Browser errors: ${errors.join(' | ')}`)
  console.log('P5 SHIP QA ALL PASS, 0 browser errors')
}finally{
  await browser.close()
}
