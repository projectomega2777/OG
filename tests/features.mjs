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
  for(let i=0;i<720;i++){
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

  // Visit Lina's garden (seedling & blossoms) and expanded south waterfall cliff edge
  await walk(660,313)
  await wait(350);await shot('aven-garden-seedling')
  await walk(885,1720)
  await walk(885,2375)
  await wait(350);await shot('aven-south-cliff-waterfall')
  // Push hard south into cliff rim and confirm natural barrier holds
  await hold('KeyS');await wait(700);await hold()
  assert.ok((await read()).p.y<=2398,'Player stayed safely on expanded Aven plateau')

  // Verify hotbar layout, click-to-select (no fire!), mouse-wheel cycling, locked restriction & melee click
  const hb=await page.locator('#hotbar').boundingBox()
  const tipBox=await page.locator('.tip').boundingBox()
  const camBox=await page.locator('#camera').boundingBox()
  assert.ok(hb.x+hb.width<=tipBox.x+1,'Hotbar must not overlap tip')
  assert.ok(camBox.x>=tipBox.x+tipBox.width-1,'Camera button must not overlap tip')
  assert.equal((await read()).activeWeapon,'sidearm')
  // Click slot 2 (Pulse Blade) — must NOT trigger firing or swing
  await page.locator('#hotbar [data-slot=pulse]').click()
  await wait(80)
  assert.equal((await read()).activeWeapon,'pulse')
  assert.equal((await read()).p.shot,0)
  assert.equal((await read()).p.swing,0)
  // Try clicking locked slot 3 (Vane Sabre) — must stay on pulse
  await page.locator('#hotbar [data-slot=sabre]').click()
  assert.equal((await read()).activeWeapon,'pulse')
  // Mouse wheel in play cycles between unlocked sidearm & pulse
  await page.mouse.move(640,360)
  await page.mouse.wheel(0,120)
  await wait(80)
  assert.equal((await read()).activeWeapon,'sidearm')
  await page.mouse.wheel(0,-120)
  await wait(80)
  assert.equal((await read()).activeWeapon,'pulse')
  // Left-click on world with Pulse Blade triggers directional melee swing
  await page.mouse.down();await wait(60);await page.mouse.up()
  assert.ok((await read()).p.swing>0,'Melee left-click triggers swing')
  await shot('hotbar-melee-hi')

  // Open Interactive Star Map (G) in Hindi while transit is locked; wheel must NOT swap weapon and hotbar must hide!
  await key.press('KeyG')
  await page.waitForFunction(()=>window.ogRead.mode==='starmap')
  assert.equal(await page.locator('#hotbar').isVisible(),false,'Hotbar must stay hidden in Star Map')
  await wait(450)
  await page.mouse.move(640,360);await page.mouse.wheel(0,120)
  assert.equal((await read()).activeWeapon,'pulse','Wheel in star map must not swap weapon')
  let sm=(await read()).starmap
  assert.equal(sm.unlocked,false,'Interplanetary transit must stay locked during opening')
  assert.deepEqual(sm.revealed,['aven'])
  await shot('starmap-aven-hi')

  // Zoom out smoothly to progressively reveal Neris, Thalos and Veyra
  for(let i=0;i<3;i++){await page.locator('[data-do=sm-out]').click();await wait(300)}
  await page.waitForFunction(()=>window.ogRead.starmap.revealed.length>=2,null,{timeout:3000})
  await shot('starmap-neris-hi')
  for(let i=0;i<5;i++){await page.locator('[data-do=sm-out]').click();await wait(250)}
  await page.waitForFunction(()=>window.ogRead.starmap.zoom<0.30&&window.ogRead.starmap.revealed.length===4,null,{timeout:4500})
  sm=(await read()).starmap
  assert.deepEqual(sm.revealed,['aven','neris','thalos','veyra'])
  await wait(450);await shot('starmap-all-4-hi')

  // Verify English switch, Route Guide toggle in Map, Design Lab correction, and Star Map all-4 framing in English
  await key.press('Escape')
  await page.waitForFunction(()=>window.ogRead.mode==='play')
  // Test glowing route trail toggle inside District Map (M)
  await key.press('KeyM')
  await page.waitForFunction(()=>window.ogRead.mode==='atlas')
  assert.equal(await page.locator('#hotbar').isVisible(),false,'Hotbar must stay hidden in District Map')
  await page.locator('[data-do=toggle-trail]').click()
  assert.equal((await read()).trailOn,false)
  await page.locator('[data-do=toggle-trail]').click()
  assert.equal((await read()).trailOn,true)
  await key.press('KeyM')
  await page.waitForFunction(()=>window.ogRead.mode==='play')

  // Walk east to expanded Market Quarter & trigger Tala's in-engine cinematic fallback!
  // Stop just south of Tala (595) so Market Hall's door (563, radius 29) never steals E.
  await walk(1960,608)
  await page.waitForFunction(()=>window.ogRead.focus?.action==='npc',null,{timeout:2000})
  await key.press('KeyE')
  await page.waitForFunction(()=>window.ogRead.mode==='cinematic',null,{timeout:3000})
  await wait(450);await shot('market-cinematic-hi')
  await key.press('KeyQ')
  await page.waitForFunction(()=>window.ogRead.mode==='play')
  assert.ok((await read()).seenScenes.includes('nb:tala'))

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

  // Switch back to English and verify UI + corrected Design Lab + fully zoomed-out Star Map in EN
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
  await page.waitForFunction(()=>window.ogRead.starmap.zoom<0.30&&window.ogRead.starmap.revealed.length===4,null,{timeout:4500})
  await wait(450);await shot('starmap-all-4-en')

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
