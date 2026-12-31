import {browser,page,read,key,load,shot,check,wait,save,record,bundle} from './flight_base.mjs'
import assert from 'node:assert/strict'
import {fieldwork} from '../src/districts.ts'
import {planetIds} from '../src/starmap.ts'

const report={bundle,visits:[],stations:[],fights:[]}
const commit=()=>save('field',report)
const click=id=>page.locator('[data-do='+id+']').click()
const until=f=>page.waitForFunction(f)
const late={score:4100,visited:[...planetIds],packets:3}
async function inspect(dest){
  const s=await read()
  assert.equal(s.mode,'play')
  assert.equal(s.run.stage,'festival')
  assert.equal(s.region,dest)
  assert.equal(s.run.score,late.score)
  assert.equal(s.run.packets,late.packets)
  assert.equal(s.reality.fppLocked,true)
  assert.equal(s.reality.persp3d,'first')
  await wait(460)
  const p=(await read()).p
  assert.deepEqual([p.x,p.y,p.vx,p.vy],[s.p.x,s.p.y,0,0])
  return [s.p.x,s.p.y]
}

try{
  if(!process.env.VISITS_ONLY)for(const pack of ['realistic','classic']){
    await load('quay',[341,464],{texPack3d:pack},{activeWeapon:'pulse',sidearmUnlocked:false})
    const start=await read(),name=pack==='realistic'?'fight':'fight-classic'
    assert.ok(start.foes.length)
    let hits=0
    await record(name,'#world3d',async()=>{
      for(let i=0;i<19;i++){
        const s=await read()
        if(s.mode!=='play'||s.id!=='quay')break
        hits=Math.max(hits,Object.values(s.impact.counts).reduce((a,b)=>a+b,0))
        if(i===3)await shot(name)
        if(i===6)await key.press('KeyV')
        if(i===9)await key.press('Digit3')
        if(i===10)await key.press('Space')
        if(i===12)await shot(name+'-third')
        if(i===14)await key.press('Digit4')
        await key.press(i===7?'KeyL':'KeyK')
        await wait(265)
      }
    })
    const end=await read()
    console.log(pack,'events',hits,'foes',start.foes.length,end.foes.length)
    assert.ok(hits>0||end.foes.length<start.foes.length)
    report.fights.push({pack,hits,start:start.foes.length,end:end.foes.length})
    commit()
  }
  await load('festival',[186,750],{motion:false},late)
  for(const dest of ['aven','neris','thalos','veyra']){
    await key.down('KeyW')
    await wait(110);await key.press('KeyG');await key.up('KeyW')
    await until(()=>window.ogRead.mode==='starmap')
    await click('sm-planet-'+dest)
    assert.ok(await page.locator('[data-do=sm-pilot]').isVisible())
    await click('sm-travel');await wait(240)
    if((await read()).mode==='starmap')await key.press('KeyQ')
    await until(()=>window.ogRead.mode==='play')
    const spawn=await inspect(dest)
    await page.reload();await click('start')
    await until(()=>['play','talk'].includes(window.ogRead.mode))
    if((await read()).mode==='talk')await key.press('KeyQ')
    await until(()=>window.ogRead.mode==='play')
    const reloaded=await inspect(dest)
    console.log('stationary',dest,spawn,reloaded)
    report.visits.push({dest,spawn,reloaded})
    commit()
  }
  for(const [stage,job] of [['relay',fieldwork[0]],['festival',fieldwork[4]]]){
    const id=job.region
    await load(stage,[job.x,job.y+23],{motion:false,texPack3d:'realistic'},late)
    assert.equal((await read()).focus.id,job.room)
    await shot(id+'-station')
    await key.press('KeyM');await wait(280);await shot(id+'-map')
    await key.press('Escape');await until(()=>window.ogRead.mode==='play')
    await key.press('Tab');await wait(280);await shot(id+'-journal')
    await key.press('Escape');await until(()=>window.ogRead.mode==='play')
    await key.press('KeyE');await wait(650)
    assert.equal((await read()).room,job.room)
    await shot(id+'-inside')
    report.stations.push(job.room);commit()
  }
  check();console.log('PASS districts and four revisits with reload')
}finally{await browser.close()}
