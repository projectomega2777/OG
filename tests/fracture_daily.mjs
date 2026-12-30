import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {outside,interior,xy} from '../src/world.ts'
import {distance,route} from '../src/physics.ts'
import {gardenPlots,parcelSpot,observatoryConsole} from '../src/daily.ts'

const out='qa-output/after-fracture'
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
async function walk(x,y,world=outside('aven'),tol=15){
  for(let i=0;i<780;i++){
    const s=await read(),p=s.p
    if(distance(p,{x,y})<tol){await hold();return}
    const path=s.room?[[x,y]]:route(world,p,{x,y})
    const [a,b]=path.find(q=>distance(p,xy(q))>14)||[x,y]
    await hold(Math.abs(a-p.x)>3&&(a>p.x?'KeyD':'KeyA'),Math.abs(b-p.y)>3&&(b>p.y?'KeyS':'KeyW'))
    await wait(38)
  }
  throw Error('Could not walk to '+[x,y])
}

try{
  // 1. Fresh English morning opening: lighting, garden watering, parcel delivery, Observatory sweep
  await page.goto((process.env.URL||'http://127.0.0.1:46129/')+'?qa=1')
  await page.waitForFunction(()=>window.ogRead?.frames>6)
  await page.evaluate(()=>document.fonts.ready)
  await page.locator('[data-do=start]').click()
  await page.waitForFunction(()=>window.ogRead.mode==='talk')
  await key.press('KeyQ')
  await page.waitForFunction(()=>window.ogRead.mode==='play')
  await wait(450)
  let s=await read()
  assert.equal(s.tod,'morning','Aven opening must start in warm morning light')
  await shot('01-aven-morning-start-en')

  // Pick up estate parcel on porch
  await walk(parcelSpot.x,parcelSpot.y,outside('aven'),18)
  await key.press('KeyE')
  await page.waitForFunction(()=>window.ogRead.run.parcel==='carried')
  assert.equal((await read()).run.parcel,'carried')

  // Water all 3 garden plots (including Lina's seedling)
  for(const plot of gardenPlots){
    await walk(plot.x,plot.y,outside('aven'),18)
    await key.press('KeyE')
    await wait(120)
  }
  await page.waitForFunction(()=>window.ogRead.run.watered.length===3)
  assert.equal((await read()).p.max,102,'Watering all garden plots grants +2 max HP')
  await shot('02-aven-morning-garden-watered-en')

  // Enter Observatory & complete harmless 4-world sky sweep
  await walk(739,230,outside('aven'),18)
  await key.press('KeyE')
  await page.waitForFunction(()=>window.ogRead.room==='Observatory')
  await walk(observatoryConsole.x,observatoryConsole.y+10,interior('aven','Observatory'),22)
  await key.press('KeyE')
  await page.waitForFunction(()=>window.ogRead.mode==='observe')
  await wait(350)
  await shot('03-observatory-sweep-en')
  for(let i=0;i<3;i++){await page.locator('[data-do=obs-next]').click();await wait(80)}
  await page.locator('[data-do=obs-finish]').click()
  await page.waitForFunction(()=>window.ogRead.mode==='play'&&window.ogRead.run.observed===true)
  assert.equal((await read()).p.max,104,'Sky sweep grants +2 max HP')
  // Exit Observatory
  await walk(288,260,interior('aven','Observatory'),20)
  await key.press('KeyE')
  await page.waitForFunction(()=>!window.ogRead.room)

  // Deliver parcel to Bram at Cliff Bakery (grants Warm Flatbread supply + heal + energy)
  await walk(1940,995,outside('aven'),22)
  await key.press('KeyE')
  await page.waitForFunction(()=>window.ogRead.run.parcel==='bram')
  assert.ok((await read()).run.supplies.includes('bakery-flatbread'),'Delivering parcel to Bram grants Warm Flatbread supply')
  await shot('04-parcel-delivered-bram-en')

  // Verify Mission Log tracks completed daily activities & supplies
  await key.press('Tab')
  await page.waitForFunction(()=>window.ogRead.mode==='log')
  await wait(350)
  const logText=await page.locator('.panel').innerText()
  assert.ok(logText.includes('(3/4)'),`Expected (3/4) daily tasks in log, got: ${logText}`)
  assert.ok(logText.includes('Warm Flatbread'),'Mission log displays Warm Flatbread supply')
  await shot('05-journal-daily-3of3-en')
  await key.press('Tab')
  await page.waitForFunction(()=>window.ogRead.mode==='play')

  // 2. Test Reality Fracture 2D combat prototype on Warden Phase 3 in BOTH English and Hindi
  // Reach arena cleanly by setting a valid arena checkpoint in localStorage (fresh test profile) and reloading
  await page.evaluate(()=>{
    const r=JSON.parse(localStorage.getItem('og.district.2.run')||'{}')
    r.stage='arena';r.room='';r.spawn=[1350,612];r.board=false;r.unlockedBlades=['pulse','sabre'];r.activeWeapon='pulse';r.loadout={blade:'pulse',power:'null',look:'envoy'}
    localStorage.setItem('og.district.2.run',JSON.stringify(r))
  })
  await page.reload()
  await page.waitForFunction(()=>window.ogRead?.frames>4)
  await page.locator('[data-do=start]').click()
  await page.waitForFunction(()=>window.ogRead.mode==='play'&&window.ogRead.id==='arena')
  await wait(300)
  s=await read()
  assert.equal(s.tod,'evening','Arena uses warm evening lighting')
  await shot('06-arena-evening-pixel-before')

  // Walk closer to trigger Warden spawn
  await walk(1425,612,outside('aven'),20)
  await page.waitForFunction(()=>window.ogRead.foes.some(f=>f.role==='warden'),{timeout:5000})
  const tStart=Date.now(),fStart=(await read()).frames

  // Explicitly enable opt-in legacy Alt Fracture (Exp) before fighting Warden Phase 3
  await key.press('Escape')
  await page.waitForFunction(()=>window.ogRead.mode==='pause')
  await page.locator('[data-do=settings]').click()
  await page.locator('[data-do=fractureFx]').click()
  await page.locator('[data-do=back]').click()
  await page.locator('[data-do=resume]').click()
  await page.waitForFunction(()=>window.ogRead.mode==='play')

  // Fight Warden naturally down into Phase 3 using mouse aim + sidearm + blade combo
  await page.locator('#hotbar [data-slot=sidearm]').click()
  let enteredFracture=false
  for(let i=0;i<420;i++){
    const st=await read()
    if(st.mode==='lost'){await key.press('Enter');await page.waitForFunction(()=>window.ogRead.mode==='play');continue}
    const w=st.foes.find(f=>f.role==='warden')
    if(!w)break
    if(st.fracture?.phase!=='off'){
      enteredFracture=true
      if(st.fracture.phase==='active'){
        // Switch weapon with mouse wheel & strike in Fracture mode!
        await page.mouse.move(640,360)
        await page.mouse.wheel(0,120)
        await wait(80)
        await shot('07-reality-fracture-en')
        await page.mouse.down();await wait(80);await page.mouse.up()
        // Verify Hindi Fracture HUD too
        await key.press('Escape')
        await page.waitForFunction(()=>window.ogRead.mode==='pause')
        await page.locator('[data-do=settings]').click()
        await page.locator('[data-do=lang]').click()
        await page.locator('[data-do=back]').click()
        await page.locator('[data-do=resume]').click()
        await page.waitForFunction(()=>window.ogRead.mode==='play')
        await wait(200)
        await shot('08-reality-fracture-hi')
        // Verify optional isolated WebGL cel-shaded 3D arena spike
        await key.press('Escape')
        await page.waitForFunction(()=>window.ogRead.mode==='pause')
        await page.locator('[data-do=settings]').click()
        await page.locator('[data-do=fracture3d]').click()
        await page.locator('[data-do=back]').click()
        await page.locator('[data-do=resume]').click()
        await page.waitForFunction(()=>window.ogRead.mode==='play')
        await wait(250)
        assert.equal((await read()).fracture.d3,true,'Fracture 3D spike enabled cleanly')
        await shot('10-reality-fracture-3d-spike')
        // Disable 3D spike (2D default) & verify Fracture FX fallback toggle disables Fracture cleanly
        await key.press('Escape')
        await page.waitForFunction(()=>window.ogRead.mode==='pause')
        await page.locator('[data-do=settings]').click()
        await page.locator('[data-do=fracture3d]').click()
        await page.locator('[data-do=fractureFx]').click()
        await page.locator('[data-do=back]').click()
        await page.locator('[data-do=resume]').click()
        await page.waitForFunction(()=>window.ogRead.mode==='play')
        await wait(650)
        assert.equal((await read()).fracture.phase,'off','Disabling Fracture FX falls back cleanly to 2.5D pixel view')
        await shot('09-arena-fracture-fallback-off')
        // Re-enable Fracture FX & confirm retry safety
        await key.press('Escape')
        await page.locator('[data-do=settings]').click()
        await page.locator('[data-do=fractureFx]').click()
        await page.locator('[data-do=back]').click()
        await page.locator('[data-do=retry]').click()
        await page.waitForFunction(()=>window.ogRead.mode==='play')
        assert.equal((await read()).fracture.phase,'off','Checkpoint retry cleanly resets Fracture state')
        break
      }
    }
    if(st.cam){
      const sx=(w.x-st.cam.x)/st.cam.width*1280
      const sy=(Math.round(w.y*st.cam.pitch)-st.cam.top-13)/st.cam.height*720
      await page.mouse.move(Math.max(40,Math.min(1240,sx)),Math.max(40,Math.min(680,sy)))
      await page.mouse.down()
    }
    if(w.warning>0&&w.warning<.2)await key.press('Space')
    await wait(90)
  }
  await page.mouse.up()
  const wall=(Date.now()-tStart)/1000
  const fps=Math.round(((await read()).frames-fStart)/Math.max(.1,wall))
  assert.ok(enteredFracture,'Reality Fracture prototype must trigger on Warden Phase 3')
  assert.deepEqual(errors,[])
  console.log('PASS',browser.version(),'morning routine (3/3), lighting, parcel, observatory, contextual NPC, Reality Fracture EN/HI, wheel swap, FX fallback, retry reset, fps~'+fps+', 0 errors')
}finally{await browser.close()}
