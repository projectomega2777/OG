import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {fresh} from '../src/save.ts'
import {outside,xy} from '../src/world.ts'
import {route,distance} from '../src/physics.ts'
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
const page=await browser.newPage({viewport:{width:1280,height:720}})
const errors=[],out=(process.env.OG_QA_ROOT||'qa-output')+'/district'
mkdirSync(out,{recursive:true})
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
const wait=n=>page.waitForTimeout(n),key=page.keyboard
const read=()=>page.evaluate(()=>window.ogRead)
const shot=async n=>{await wait(360);await page.screenshot({path:out+'/'+n+'.png'})}
const tap=async k=>{await key.press(k);await wait(100)}
const held=new Set()
async function hold(...keys){
  for(const k of held)if(!keys.includes(k)){await key.up(k);held.delete(k)}
  for(const k of keys)if(k&&!held.has(k)){await key.down(k);held.add(k)}
}
async function walk(x,y,world=outside('aven')){
  for(let n=0;n<960;n++){
    const s=await read(),p=s.p
    if(distance(p,{x,y})<13){await hold();return}
    const path=s.room?[[x,y]]:route(world,p,{x,y})
    const [a,b]=path.find(t=>distance(p,xy(t))>15)||[x,y]
    await hold(Math.abs(a-p.x)>4&&(a>p.x?'KeyD':'KeyA'),Math.abs(b-p.y)>4&&(b>p.y?'KeyS':'KeyW'))
    await wait(48)
  }
  throw Error('unreachable '+x+','+y)
}
try{
  await page.goto((process.env.URL||'http://127.0.0.1:46129/')+'?qa=1')
  // Legacy mouse firing + training recovery fixture. Normal progression is tested from a fresh save by play.mjs.
  await page.evaluate(run=>localStorage.setItem('og.district.2.run',JSON.stringify(run)),{...fresh(),sidearmUnlocked:true,activeWeapon:'sidearm'})
  await page.reload()
  await page.locator('[data-do=settings]').click()
  await page.locator('[data-do=stab-controls]').click()
  await shot('controls')
  await page.locator('[data-do=key-strike]').click();await tap('KeyX')
  await tap('Escape');await tap('Enter');await tap('KeyQ')
  const initial=await read()
  await hold('ArrowUp');await page.waitForFunction(t0=>window.ogRead.t>=t0+0.8,initial.t,{timeout:5000});await hold()
  let s=await read();assert.ok(s.p.y>=240&&s.p.y<245)
  await tap('Space');assert.ok((await read()).p.y>=240)
  await tap('KeyE');assert.equal((await read()).room,'Vale Estate');await shot('estate')
  await tap('KeyE');assert.equal((await read()).room,'')
  const tOut=(await read()).t
  await hold('ArrowDown','ArrowRight');await page.waitForFunction(t0=>window.ogRead.t>=t0+0.5,tOut,{timeout:5000});await hold()
  s=await read();assert.ok(s.cam.x>initial.cam.x+10&&s.p.y>278)
  await key.press('KeyX');await page.waitForFunction(()=>window.ogRead.p.swing>0,null,{timeout:3000})
  await page.waitForFunction(()=>!window.ogRead.p.swing)
  await page.mouse.move(800,245);await page.mouse.down();await page.waitForFunction(()=>window.ogRead.p.shot>0,null,{timeout:2000})
  assert.ok((await read()).p.shot>0);await page.mouse.up()
  await tap('KeyM');assert.equal((await read()).mode,'atlas');await shot('map');await tap('KeyM')
  await walk(139,351);await page.waitForFunction(()=>window.ogRead.focus?.action==='find',null,{timeout:2000});await tap('KeyE');await page.waitForFunction(()=>window.ogRead.run.finds.length===1,null,{timeout:2000})
  await walk(192,571);await tap('KeyE');assert.equal((await read()).room,'Iris Row');await tap('KeyE')
  // Explore across all three bridges before accepting the first objective.
  for(const [x,y] of [[1086,305],[858,735],[1088,1050]]){
    await walk(974,y)
    const mid=await read()
    assert.ok(mid.p.x>921&&mid.p.x<1025&&Math.abs(mid.p.y-y)<24)
    await walk(x,y)
    const state=await read()
    assert.equal(state.id,'promise')
    assert.ok(x<921?state.p.x<921:state.p.x>1025)
    assert.ok(state.cam.y>initial.cam.y)
    if(y===735)await shot('middle-bridge')
  }
  await walk(660,313);await tap('KeyE')
  assert.equal((await read()).id,'promise','cannot skip morning prerequisites')
  // Complete morning prerequisites in staged save to test promise -> rook reload & combat recovery
  await page.evaluate(()=>{
    const r=JSON.parse(localStorage.getItem('og.district.2.run')||'{}')
    r.inspected=['estate-seal'];r.parcel='tala';r.watered=['plot-west','plot-south','plot-seedling']
    r.spawn=[660,313];r.room=''
    localStorage.setItem('og.district.2.run',JSON.stringify(r))
  })
  await page.reload();await page.locator('[data-do=start]').click();await tap('KeyQ')
  await tap('KeyE');await tap('KeyQ')
  await page.reload();await page.locator('[data-do=start]').click()
  s=await read();assert.equal(s.id,'rook');assert.equal(s.run.finds.length,1)
  await tap('Escape');assert.equal((await read()).mode,'pause')
  const time=(await read()).t;await wait(320);assert.equal((await read()).t,time)
  await page.locator('[data-do=retry]').click()
  assert.equal((await read()).run.deaths,1)
  await walk(448,736);await tap('KeyE');await tap('KeyQ')
  await walk(714,528)
  await hold('KeyJ');await page.waitForFunction(()=>window.ogRead.id==='trial')
  await hold();await page.waitForFunction(()=>window.ogRead.mode==='lost',null,{timeout:51000})
  await shot('defeat');await tap('Enter')
  s=await read();assert.equal(s.mode,'play');assert.equal(s.p.hp,s.p.max);assert.equal(s.id,'trial')
  await tap('Tab');await shot('log');await tap('Tab')
  for(const [width,height] of [[844,390],[960,900],[1920,1080]]){
    await page.setViewportSize({width,height})
    const box=await page.locator('#game').boundingBox()
    assert.ok(box.width<=width+.1&&box.height<=height+.1&&Math.abs(box.width/box.height-16/9)<.002)
  }
  await tap('Escape');await page.locator('[data-do=home]').click()
  await page.locator('[data-do=new]').click();await page.locator('[data-do=replay]').click()
  assert.equal((await read()).run.deaths,0);assert.deepEqual(errors,[])
  console.log('PASS',browser.version(),'collision, doors, three bridges, camera, movement, mouse, map, discovery, reload, combat defeat/retry, resize, reset. 0 errors')
}finally{await browser.close()}
