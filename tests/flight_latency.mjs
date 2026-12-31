import {page,browser,bundle,mouse,key,load,read,wait,save,check} from './flight_base.mjs'
import assert from 'node:assert/strict'
// Event-to-first-observed-state change for controls that do not change walk speed.
const samples=[]
const click=id=>page.locator('[data-do='+id+']').click()
async function measure(type,name,act){
  await page.evaluate(({type,name})=>{
    window.measured=null
    window.addEventListener(type,()=>{
      const t=performance.now(),s=window.ogRead
      const sample=()=>{
        const r=window.ogRead
        const ok=name==='turn'?r.cam.yaw!==s.cam.yaw:
          name==='door'?r.room!==s.room:
          r.mode==='play'&&r.render3d.active&&r.render3d.texPack===name
        if(!ok){requestAnimationFrame(sample);return}
        window.measured=performance.now()-t
      }
      requestAnimationFrame(sample)
    },{once:true,capture:true})
  },{type,name})
  await act()
  await page.waitForFunction(()=>window.measured!==null,null,{timeout:10000})
  const ms=await page.evaluate(()=>window.measured)
  samples.push({name,ms:+ms.toFixed(2)})
  save('latency',{bundle,samples})
  console.log(name,ms)
}
try{
  await load('witness',[760,960],{texPack3d:'realistic'},{location:'aven'})
  await mouse.move(640,360)
  await mouse.down({button:'right'})
  for(let j=0;j<6;j++)await measure('pointermove','turn',()=>mouse.move(j%2?640:710,360))
  await mouse.up({button:'right'})
  for(const name of ['classic','realistic','classic','realistic']){
    await key.press('Escape');await click('settings');await click('stab-graphics')
    await measure('click',name,async()=>{
      await click('texPack3d')
      await key.press('Escape');await key.press('Escape')
    })
    await wait(400)
  }
  await load('brief',[394,252],{texPack3d:'realistic'})
  for(let j=0;j<4;j++){
    await measure('keydown','door',()=>key.press('KeyE'))
    assert.equal((await read()).room,j%2?'':'Vale Estate')
    await wait(420)
  }
  check()
}finally{await browser.close()}
