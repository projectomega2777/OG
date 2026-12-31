import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {outside,xy} from '../src/world.ts'
import {distance,route} from '../src/physics.ts'
import {views,otherView} from '../src/camera.ts'
import {defaults,fresh} from '../src/save.ts'
import {allPlayableReality} from '../src/reality.ts'

const out=(process.env.OG_QA_ROOT||'qa-output')+'/camera'
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
const page=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'no-preference'})
const errors=[],key=page.keyboard,button=page.locator('#camera')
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
    if(distance(p,{x,y})<10){await hold();return}
    const [a,b]=route(m,p,{x,y}).find(q=>distance(p,xy(q))>14)||[x,y]
    await hold(Math.abs(a-p.x)>3&&(a>p.x?'KeyD':'KeyA'),Math.abs(b-p.y)>3&&(b>p.y?'KeyS':'KeyW'))
    await wait(42)
  }
  throw Error('Could not walk to '+[x,y])
}
async function mode(name){
  await page.waitForFunction(n=>window.ogRead.mode===n,name,{timeout:3500})
}
async function check(view){
  await page.waitForFunction(view=>{
    const {cam,foes,room,render3d}=window.ogRead
    if(view==='retro3d')return cam.mode==='retro3d'&&render3d.active
    const w=view==='exploration'?(room?576:768):(foes.length?512:448)
    return cam.mode===view&&cam.width===w&&document.querySelector('#world').width===w
  },view,{timeout:3000})
  assert.equal(await button.locator('span').innerText(),views[view])
  assert.ok((await button.getAttribute('aria-label')).includes(views[view]))
  assert.ok((await button.getAttribute('title')).includes(views[otherView(view)]))
  if(view!=='retro3d')assert.equal(await page.locator('#world').evaluate(c=>c.getContext('2d').imageSmoothingEnabled),false)
}
async function change(view,how='KeyC'){
  const before=await read()
  for(let step=0;step<3;step++){
    const cur=(await read()).cam.mode
    if(cur===view)break
    if(how==='button')await button.click()
    else await key.press(how)
    await page.waitForFunction(prev=>window.ogRead.cam.mode!==prev,cur,{timeout:2000})
  }
  await check(view)
  const after=await read()
  assert.equal(after.id,before.id);assert.equal(after.room,before.room)
  assert.equal(after.run.deaths,before.run.deaths)
  assert.deepEqual(after.run.finds,before.run.finds)
  assert.deepEqual(after.run.spawn,before.run.spawn)
  assert.ok(after.t>=before.t)
}
async function skip(){
  await mode('talk');await key.press('KeyQ');await mode('play')
}
async function assertAim(){
  const {p,cam}=await read()
  const angle=Math.atan2((cam.top+cam.height*.73+13)/cam.pitch-p.y,cam.x+cam.width*.69-p.x)
  assert.ok(Math.abs(angle-p.dir)<.015,'held pointer tracks viewport')
}
try{
  await page.goto((process.env.URL||'http://127.0.0.1:46129/')+'?qa=1')
  // Use a private unlocked sidearm fixture for the legacy pointer accuracy checks.
  // Stage pre-unlocked reality tiers so multi-view camera switching tests run cleanly
  // (fresh-save strict locks are tested in tests/phase2_qa.mjs).
  await page.evaluate(r=>localStorage.setItem('og.district.2.run',JSON.stringify(r)),{...fresh(),reality:allPlayableReality(),sidearmUnlocked:true,activeWeapon:'sidearm'})
  await page.reload()
  await page.locator('[data-do=start]').click()
  await skip();await wait(400)
  const before=await read()
  const first=defaults.camera,second=otherView(first)
  await check(first);await shot(first)
  // Start watching before sending the key. A busy runner can deliver
  // the key-up acknowledgement after the 360 ms transition has ended.
  await Promise.all([
    page.waitForFunction(()=>window.ogRead.cam.width>448&&window.ogRead.cam.width<768),
    key.press('KeyC')
  ])
  await change(second)
  await change('retro3d','button');await shot('retro3d')
  await change(first,'button')
  const after=await read()
  assert.equal(after.p.x,before.p.x);assert.equal(after.p.y,before.p.y)
  assert.equal(after.run.score,before.run.score)
  await key.press('Enter');assert.ok(await button.evaluate(b=>b===document.activeElement))
  await key.press('Enter');await check(second)
  assert.deepEqual((await read()).p,before.p)
  await page.mouse.move(1280*.69,720*.73);await page.mouse.down()
  await wait(250);await assertAim()
  await change(first);await page.mouse.up()
  // Camera transitions deliberately cancel stale input. Reacquire at the same location.
  await page.mouse.down();await wait(450);await assertAim();await page.mouse.up()
  console.log('PASS',browser.version(),'C, button, keyboard focus, intermediate frames and held pointer aim')

  await hold('ArrowUp');await change(second);await hold()
  const stopped=(await read()).p.y;await wait(300);assert.equal((await read()).p.y,stopped)
  await hold('ArrowUp');await wait(650);await hold()
  assert.ok(Math.abs((await read()).p.y-241)<2)
  await key.press('KeyE');await page.waitForFunction(()=>window.ogRead.room==='Vale Estate')
  await change('cinematic');await shot('estate-close')
  await change('exploration','button');await shot('estate-wide')
  await key.press('KeyE');await page.waitForFunction(()=>!window.ogRead.room)
  await walk(394,134);await wait(300);await shot('roof-wide')
  await change('cinematic');await shot('roof-close')
  await walk(514,185);await wait(300);await shot('foliage-close')
  await change('exploration');await shot('foliage-wide')
  console.log('PASS switching while walking against the estate, indoors, behind roof and tree')

  // Satisfy opening morning prerequisites in staged save before testing promise -> rook progression
  await page.evaluate(()=>{
    const r=JSON.parse(localStorage.getItem('og.district.2.run')||'{}')
    r.inspected=['estate-seal'];r.parcel='tala';r.watered=['plot-west','plot-south','plot-seedling']
    r.spawn=[660,313];r.room=''
    localStorage.setItem('og.district.2.run',JSON.stringify(r))
  })
  await page.reload();await page.locator('[data-do=start]').click()
  await skip();await key.press('KeyE');await skip()
  assert.equal((await read()).id,'rook')
  await page.reload();await page.locator('[data-do=start]').click()
  await mode('play');await check('exploration');assert.equal((await read()).id,'rook')
  await walk(448,736);await key.press('KeyE');await skip()
  await walk(714,528);await wait(500);await check('exploration')
  assert.equal((await read()).foes.length,5)
  await shot('range-wide')
  // Hit a stationary target by its projected screen position in each view.
  for(const view of ['exploration','cinematic']){
    await change(view);await wait(400)
    const {p,foes,cam}=await read()
    const f=foes.sort((a,b)=>distance(p,a)-distance(p,b))[0]
    await page.mouse.move((f.x-cam.x)/cam.width*1280,(Math.round(f.y*cam.pitch)-cam.top-13)/cam.height*720)
    await page.mouse.down()
    await page.waitForFunction(n=>window.ogRead.foes.length<n,foes.length,{timeout:2500})
    await page.mouse.up()
    assert.equal((await read()).id,'range')
  }
  assert.equal((await read()).foes.length,3)
  await shot('range-close')
  await hold('KeyJ');await page.waitForFunction(()=>window.ogRead.id==='trial');await hold()
  await page.waitForFunction(()=>window.ogRead.foes.some(f=>f.warning>0))
  await shot('combat-close')
  await change('exploration','button');await shot('combat-wide')
  await change('cinematic');await key.press('KeyK');await key.press('Space')
  // A dodge can end against the north wall. Close on the next drone
  // and parry as in the chapter driver instead of firing into its shield.
  const limit=Date.now()+18000
  while(Date.now()<limit){
    const {id,p,foes,mode}=await read()
    if(id==='dispatch')break
    assert.equal(mode,'play')
    const enemy=foes.sort((a,b)=>distance(p,a)-distance(p,b))[0]
    const move=enemy&&distance(p,enemy)>37
    await hold('KeyJ',move&&Math.abs(enemy.x-p.x)>5&&(enemy.x>p.x?'KeyD':'KeyA'),
      move&&Math.abs(enemy.y-p.y)>5&&(enemy.y>p.y?'KeyS':'KeyW'))
    if(enemy&&!p.swing&&distance(p,enemy)<47)await key.press('KeyK')
    await wait(40)
  }
  assert.equal((await read()).id,'dispatch')
  await hold();await check('cinematic')
  assert.equal((await read()).run.deaths,0)
  console.log('PASS reload, pointer hits in both modes, live drone switches, blade, dodge and next quest')

  await key.press('Escape');await page.locator('[data-do=settings]').click()
  await page.locator('[data-do=stab-controls]').click()
  await page.locator('[data-do=key-camera]').click();await key.press('KeyV')
  // Cycle twice in settings: cinematic -> retro3d -> exploration
  await page.locator('[data-do=stab-camera]').click()
  await page.locator('[data-do=camera]').click()
  await page.locator('[data-do=camera]').click()
  await page.locator('[data-do=stab-gameplay]').click()
  await page.locator('[data-do=motion]').click()
  await key.press('Escape');await key.press('Escape');await check('exploration')
  assert.equal(await button.getAttribute('aria-keyshortcuts'),'V')
  await change('cinematic','KeyV')
  for(const [width,height] of [[844,390],[960,900],[1920,1080]]){
    await page.setViewportSize({width,height})
    for(const view of ['exploration','cinematic','retro3d']){
      await change(view,'KeyV')
      const b=await button.boundingBox(),tip=await page.locator('.tip').boundingBox()
      assert.ok(b.x>=tip.x+tip.width&&b.x+b.width<=width+.1&&b.y+b.height<=height+.1)
    }
  }
  assert.deepEqual(errors,[])
  console.log('PASS settings, remapping, reduced motion, three window sizes, zero browser errors')
}catch(e){
  await shot('failure')
  const s=await read();console.log(s.id,s.mode,s.room,s.p,s.cam)
  throw e
}finally{await browser.close()}
