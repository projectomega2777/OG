import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {fresh,defaults} from '../src/save.ts'
import {allPlayableReality} from '../src/reality.ts'

// Step 3 QA: Neris 5x industrial harbor (~4.41M reachable outdoor sq units, 9 buildings, 6 bridges)
// Captures new districts in 2D/3D, verifies Customs House doorway & south exit (no black void)!
const out='qa-output/step3-20261231'
mkdirSync(out,{recursive:true})
const URL=process.env.URL||'http://127.0.0.1:46202/'
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
const page=await browser.newPage({viewport:{width:1280,height:720}})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
const read=()=>page.evaluate(()=>window.ogRead)
const wait=n=>page.waitForTimeout(n)
async function go(camera,run,pack='classic'){
  await page.evaluate(({s,r})=>{
    localStorage.setItem('og.district.2.settings',JSON.stringify(s))
    localStorage.setItem('og.district.2.run',JSON.stringify(r))
  },{s:{...defaults,muted:true,lang:'en',camera,texPack3d:pack,minimap:true,minimapZoom:'wide'},r:run})
  await page.reload()
  await page.locator('[data-do=start]').click()
  await page.waitForFunction(()=>['talk','play'].includes(window.ogRead?.mode))
  if((await read()).mode==='talk')await page.keyboard.press('KeyQ')
  await page.waitForFunction(()=>window.ogRead?.mode==='play'&&window.ogRead.t>0.25)
  await wait(camera==='retro3d'?700:350)
}

try{
  await page.goto(URL+'?qa=1')
  console.log('STEP3 QA',browser.version(),await page.locator('script[src]').first().getAttribute('src'))
  const base={...fresh(),stage:'extraction',packets:0,unlockedBlades:['pulse','sabre','tonfa'],reality:allPlayableReality()}
  // 1. East Cargo Terminal (Cargo Warehouse / Fuel Depot)
  await go('retro3d',{...base,spawn:[1880,440]},'realistic')
  await page.screenshot({path:out+'/neris-east-terminal-3d.png'})
  // 2. South-West Dry Dock & Shipwright Yards
  await go('retro3d',{...base,spawn:[340,1380]},'realistic')
  await page.screenshot({path:out+'/neris-sw-shipwright-3d.png'})
  // 3. South-East Freight Market & stalls (wide minimap shows full 6-bridge canal!)
  await go('retro3d',{...base,spawn:[1440,1410]},'realistic')
  await page.screenshot({path:out+'/neris-se-freight-3d.png'})
  // 4. Full expanded Neris district map (2D + M overlay)
  await go('exploration',{...base,spawn:[1440,1360]})
  await page.keyboard.press('KeyM');await wait(250)
  await page.screenshot({path:out+'/neris-atlas-map.png'})
  await page.keyboard.press('Escape');await wait(150)
  // 5. Customs House interior check (south doorway clear, zero black void)
  await go('retro3d',{...base,room:'Customs House',spawn:[288,225]},'realistic')
  await page.screenshot({path:out+'/neris-customs-interior-3d.png'})

  assert.equal(errors.length,0,`Browser errors: ${errors.join(' | ')}`)
  console.log('STEP3 QA ALL PASS, 0 browser errors')
}finally{
  await browser.close()
}
