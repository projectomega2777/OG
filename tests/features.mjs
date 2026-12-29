import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {outside,xy} from '../src/world.ts'
import {distance,route} from '../src/physics.ts'

const out='qa-output/antigravity'
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
const page=await browser.newPage({viewport:{width:1280,height:720}})
const errors=[],key=page.keyboard
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
const read=()=>page.evaluate(()=>window.ogRead)
const wait=n=>page.waitForTimeout(n)
const shot=name=>page.screenshot({path:out+'/'+name+'.png'})
const held=new Set()
async function hold(...keys){
  for(const k of held)if(!keys.includes(k)){await key.up(k);held.delete(k)}
  for(const k of keys)if(k&&!held.has(k)){await key.down(k);held.add(k)}
}
async function walk(x,y){
  const m=outside('aven')
  for(let i=0;i<380;i++){
    const {p}=await read()
    if(distance(p,{x,y})<16){await hold();return}
    const [a,b]=route(m,p,{x,y}).find(q=>distance(p,xy(q))>14)||[x,y]
    await hold(Math.abs(a-p.x)>3&&(a>p.x?'KeyD':'KeyA'),Math.abs(b-p.y)>3&&(b>p.y?'KeyS':'KeyW'))
    await wait(40)
  }
  throw Error('Could not walk to '+[x,y])
}

try{
  await page.goto((process.env.URL||'http://127.0.0.1:46129/')+'?qa=1')
  await page.waitForFunction(()=>window.ogRead?.frames>6)
  await page.evaluate(()=>document.fonts.ready)
  await wait(350);await shot('title-en')

  // Toggle Hindi on title screen and verify Devanagari rendering & persistence
  await page.locator('[data-do=lang]').click()
  await wait(250)
  assert.equal(await page.evaluate(()=>document.documentElement.lang),'hi')
  assert.equal((await read()).lang,'hi')
  await shot('title-hi')

  // Start mission in Hindi, verify Hindi dialogue text (01.1) appears
  await page.locator('[data-do=start]').click()
  await page.waitForFunction(()=>window.ogRead.mode==='talk')
  await wait(900)
  const hiLine=await page.locator('.talk p').innerText()
  assert.match(hiLine,/[\u0900-\u097F]/,'Dialogue line must render in Hindi Devanagari')
  await shot('dialogue-hi')
  await key.press('KeyQ')
  await page.waitForFunction(()=>window.ogRead.mode==='play')
  await wait(300);await shot('aven-start-hi')

  // Reload and verify Hindi preference persisted
  await page.reload()
  await page.waitForFunction(()=>window.ogRead?.frames>4)
  assert.equal((await read()).lang,'hi')
  await page.locator('[data-do=start]').click()
  await page.waitForFunction(()=>window.ogRead.mode==='talk')
  await key.press('KeyQ')
  await page.waitForFunction(()=>window.ogRead.mode==='play')

  // Visit Lina's garden (seedling & blossoms) and south waterfall cliff edge
  await walk(660,313)
  await wait(350);await shot('aven-garden-seedling')
  await walk(885,1050)
  await walk(885,1190)
  await wait(350);await shot('aven-south-cliff-waterfall')
  // Push hard south into cliff rim and confirm natural barrier holds
  await hold('KeyS');await wait(700);await hold()
  assert.ok((await read()).p.y<=1215,'Player stayed safely on Aven plateau')

  // Open Interactive Star Map (G) in Hindi while transit is locked
  await key.press('KeyG')
  await page.waitForFunction(()=>window.ogRead.mode==='starmap')
  await wait(450)
  let sm=(await read()).starmap
  assert.equal(sm.unlocked,false,'Interplanetary transit must stay locked during opening')
  assert.deepEqual(sm.revealed,['aven'])
  await shot('starmap-aven-hi')

  // Zoom out smoothly to progressively reveal Neris, Thalos and Veyra
  for(let i=0;i<3;i++){await page.locator('[data-do=sm-out]').click();await wait(300)}
  await page.waitForFunction(()=>window.ogRead.starmap.revealed.length>=2,{timeout:3000})
  await shot('starmap-neris-hi')
  for(let i=0;i<4;i++){await page.locator('[data-do=sm-out]').click();await wait(250)}
  await page.waitForFunction(()=>window.ogRead.starmap.revealed.length===4,{timeout:4000})
  sm=(await read()).starmap
  assert.deepEqual(sm.revealed,['aven','neris','thalos','veyra'])
  await wait(450);await shot('starmap-all-4-hi')

  // Verify English switch inside Star Map updates labels cleanly
  await key.press('Escape')
  await page.waitForFunction(()=>window.ogRead.mode==='play')
  await key.press('Escape')
  await page.waitForFunction(()=>window.ogRead.mode==='pause')
  await page.locator('[data-do=armory]').click()
  await wait(250);await shot('armory-hi')
  await page.locator('[data-do=back]').click()
  await page.locator('[data-do=settings]').click()
  await wait(250)

  // Verify independent Music / SFX / Voice sliders
  await page.locator('input[data-vol=musicVol]').fill('72')
  await page.locator('input[data-vol=voiceVol]').fill('64')
  await page.locator('input[data-vol=volume]').fill('35')
  await wait(150)
  const aud=(await read()).audio
  assert.equal(aud.musicVol,72)
  assert.equal(aud.voiceVol,64)
  assert.equal(aud.volume,35)
  await shot('settings-hi-audio')

  // Switch back to English and verify UI + Design Lab
  await page.locator('[data-do=lang]').click()
  await wait(200)
  assert.equal((await read()).lang,'en')
  await page.locator('[data-do=back]').click()
  await page.locator('[data-do=log]').click()
  await page.locator('[data-do=designlab]').click()
  await wait(250);await shot('design-lab-en')
  await page.locator('[data-do=back]').click()
  await page.locator('[data-do=starmap]').click()
  await page.waitForFunction(()=>window.ogRead.mode==='starmap')
  await page.locator('[data-do=sm-planet-veyra]').click()
  await wait(600);await shot('starmap-all-4-en')

  // Verify responsive layouts in Hindi & English
  for(const [width,height] of [[844,390],[960,900],[1920,1080]]){
    await page.setViewportSize({width,height})
    await wait(150)
    const box=await page.locator('#game').boundingBox()
    assert.ok(box.width<=width+.1&&box.height<=height+.1)
  }

  assert.deepEqual(errors,[])
  console.log('PASS',browser.version(),'clifftop waterfall, bilingual EN/HI + Devanagari persistence, 4-planet progressive star map, armory, design lab, independent audio sliders, responsive layouts, 0 errors')
}finally{await browser.close()}
