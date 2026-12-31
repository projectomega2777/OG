import {page,browser,bundle,read,key,wait,hold,shot,check,save,load} from './flight_base.mjs'
import assert from 'node:assert/strict'
const visits=['aven','neris','thalos','veyra']
const route='veyra aven neris aven thalos aven veyra neris thalos neris veyra thalos veyra'.split(' ')
const history=[]
const click=id=>page.locator('[data-do='+id+']').click()
const state=()=>page.evaluate(()=>window.ogRead.ship)
async function land(){
  const pressed=new Set()
  const until=Date.now()+26000
  await hold('KeyD',75)
  while(Date.now()<until){
    const s=await state()
    if(s.aligned)break
    const dx=s.portX-s.x,dy=s.portY-s.y,want=[]
    if(Math.abs(dx)>10)want.push(dx>0?'KeyD':'KeyA')
    if(Math.abs(dy)>10)want.push(dy>0?'KeyS':'KeyW')
    for(const k of pressed)if(!want.includes(k)){await key.up(k);pressed.delete(k)}
    for(const k of want)if(!pressed.has(k)){await key.down(k);pressed.add(k)}
    await wait(42)
  }
  for(const k of pressed)await key.up(k)
  await wait(235)
  assert.ok((await state()).aligned,'manual line-up')
  await key.down('KeyE')
  await page.waitForFunction(()=>window.ogRead.ship.phase==='arrived')
  await key.up('KeyE')
}
async function verify(region){
  await page.waitForFunction(()=>window.ogRead?.mode==='play')
  const s=await read()
  assert.equal(s.region,region)
  assert.equal(s.run.stage,'festival')
  assert.equal(s.run.score,4100)
  assert.equal(s.run.packets,3)
  assert.ok(s.reality.fppLocked)
  assert.equal(s.reality.persp3d,'first')
  await wait(320)
  const p=(await read()).p
  assert.deepEqual([p.x,p.y,p.vx,p.vy],[s.p.x,s.p.y,0,0])
  return [p.x,p.y]
}
try{
  await load('festival',[186,750],{motion:false,quality:0,texPack3d:'classic'},{score:4100,visited:visits,packets:3})
  for(let i=1;i<route.length;i++){
    const from=route[i-1],dest=route[i]
    console.log('launch',from,dest)
    await key.press('KeyG')
    await click('sm-planet-'+dest)
    assert.ok(await page.locator('[data-do=sm-travel]').isVisible())
    await click('sm-pilot')
    await page.waitForFunction(()=>window.ogRead.ship?.phase==='bay')
    const bay=await state()
    assert.deepEqual([bay.from,bay.to],[from,dest])
    await click('ship-launch')
    await wait(220);assert.equal((await state()).progress,0)
    await key.down('ShiftLeft')
    await page.waitForFunction(()=>window.ogRead.ship.boost)
    await key.press('KeyV');await key.press('Space')
    assert.ok((await state()).brace>0)
    await page.waitForFunction(()=>window.ogRead.ship.progress>=40)
    await key.press('KeyV')
    await page.waitForFunction(()=>window.ogRead.ship.progress>=81)
    await key.up('ShiftLeft')
    await wait(480)
    await land()
    const dock=await state()
    assert.equal(dock.progress,100)
    assert.equal(dock.speed,0)
    await shot('dock-'+from+'-'+dest)
    await click('ship-land')
    const spawn=await verify(dest)
    await page.reload();await click('start')
    const reload=await verify(dest)
    assert.deepEqual(reload,spawn)
    history.push({from,dest,spawn,reload,hits:dock.hits,shields:dock.shields})
    save('routes',{bundle,history})
    console.log('PASS',from,dest,spawn)
  }
  assert.equal(new Set(history.map(h=>h.from+h.dest)).size,12)
  check()
}finally{await browser.close()}
