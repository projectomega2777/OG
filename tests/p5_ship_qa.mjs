import {browser,page,read,key,load,shot,check,wait,save,record,bundle,hold} from './flight_base.mjs'
import assert from 'node:assert/strict'

const click=id=>page.locator('[data-do='+id+']').click()
const until=async predicate=>page.waitForFunction(predicate,null,{timeout:60000})
const state=async()=> (await read()).ship
async function align(){
  const held=new Set()
  if(!(await state()).aligned)await hold('KeyD',60)
  for(let i=0;i<140;i++){
    const s=await state()
    if(s.aligned&&Math.hypot(s.x-s.portX,s.y-s.portY)<14)break
    const want=[]
    if(Math.abs(s.portX-s.x)>11)want.push(s.portX>s.x?'KeyD':'KeyA')
    if(Math.abs(s.portY-s.y)>11)want.push(s.portY>s.y?'KeyS':'KeyW')
    for(const k of held)if(!want.includes(k)){await key.up(k);held.delete(k)}
    for(const k of want)if(!held.has(k)){await key.down(k);held.add(k)}
    await wait(48)
  }
  for(const k of held)await key.up(k)
  await wait(300);console.log('aligned',await state())
  assert.ok((await state()).aligned)
}
async function flight(){
  await key.down('KeyW');await until(()=>window.ogRead.ship.focus==='pilot');await key.up('KeyW')
  await key.press('KeyE')
  await wait(330)
  assert.equal((await state()).progress,0)
  await shot('takeoff')
  await key.down('KeyE')
  await until(()=>window.ogRead.ship.progress>=9)
  await key.down('KeyD');await wait(260);await shot('rear')
  await key.up('KeyD')
  assert.ok((await state()).x>2)
  await key.press('KeyV');await wait(185)
  assert.equal((await state()).view,'cockpit')
  await shot('cockpit')
  await key.press('Space')
  assert.ok((await state()).brace>0)
  await until(()=>window.ogRead.ship.progress>=27)
  await shot('asteroid')
  await key.up('KeyE');await key.press('KeyV')
  await key.down('ShiftLeft');await until(()=>window.ogRead.ship.progress>=47)
  await shot('boost')
  await until(()=>window.ogRead.ship.progress>=81)
  await key.up('ShiftLeft');await wait(340)
  await shot('approach')
  await align()
  await key.down('KeyE')
  await until(()=>window.ogRead.ship.progress>=95)
  await shot('landing')
  await until(()=>window.ogRead.ship.phase==='arrived')
  await key.up('KeyE');await wait(460);await shot('docked')
}
try{
  await load('brief',[782,953],{muted:false,volume:10},{board:true,score:1200,visited:['aven']})
  await click('starmap');await click('sm-planet-neris')
  assert.ok(await page.locator('[data-do=sm-travel]').isVisible())
  await click('sm-pilot');await wait(400);assert.equal((await state()).phase,'bay')
  await key.press('Escape');assert.equal((await read()).mode,'starmap')
  await click('sm-pilot');await wait(490);await shot('interior')
  await page.evaluate(()=>{const a=window.flightDts=[];let prev=performance.now();function f(t){a.push(t-prev);prev=t;if(document.querySelector('#ship-canvas'))requestAnimationFrame(f)}requestAnimationFrame(f)})
  if(process.env.NO_RECORD)await flight()
  else await record('flight','#ship-canvas',flight)
  const d=await page.evaluate(()=>window.flightDts.slice(2).sort((a,b)=>a-b))
  const stats={bundle,frames:d.length,fps:1000*d.length/d.reduce((a,b)=>a+b,0),p50:d[d.length>>1],p95:d[Math.floor(d.length*.95)],max:d.at(-1),ship:await state()}
  console.log(stats);save('ship',stats)
  await click('ship-land');await wait(380)
  for(let i=0;i<8&&(await read()).mode!=='play';i++){await key.press('KeyQ');await wait(150)}
  const s=await read()
  assert.equal(s.region,'neris');assert.equal(s.run.stage,'quay');assert.equal(s.run.score,1200)
  await wait(700);const p=(await read()).p
  assert.deepEqual([p.x,p.y,p.vx,p.vy],[s.p.x,s.p.y,0,0])
  await shot('landed-neris')
  await page.reload();await click('start');await wait(500)
  assert.equal((await read()).run.stage,'quay')
  check();console.log('PASS manual flight, score, stationary arrival and reload')
}finally{await browser.close()}
