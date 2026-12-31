import {browser,page,bundle,load,key,wait,check,save} from './flight_base.mjs'
import assert from 'node:assert/strict'

const samples=[]
const click=id=>page.locator('[data-do='+id+']').click()
try{
  await load('witness',[760,960],{texPack3d:'realistic'},{location:'aven'})
  for(const pack of ['classic','realistic','classic','realistic','classic','realistic']){
    await key.press('Escape')
    await click('settings')
    await click('stab-graphics')
    await page.evaluate(pack=>{
      window.packSample=null
      window.addEventListener('click',()=>{
        const start=performance.now(),frames=window.ogRead.render3d.frames
        let resume=0
        function onKey(e){
          if(e.code!=='Escape'||window.ogRead.mode!=='pause')return
          window.removeEventListener('keydown',onKey,true)
          resume=performance.now()
        }
        window.addEventListener('keydown',onKey,true)
        function measure(){
          const s=window.ogRead
          if(!resume||s.mode!=='play'||s.render3d.frames<=frames||s.render3d.texPack!==pack){
            requestAnimationFrame(measure);return
          }
          const end=performance.now()
          window.packSample={pack,clickThroughMenuMs:end-start,afterResumeMs:end-resume}
        }
        requestAnimationFrame(measure)
      },{once:true,capture:true})
    },pack)
    await click('texPack3d')
    await key.press('Escape')
    await page.waitForFunction(()=>window.ogRead.mode==='pause')
    await key.press('Escape')
    await page.waitForFunction(()=>!!window.packSample,null,{timeout:12000})
    const row=await page.evaluate(()=>window.packSample)
    assert.ok(row.afterResumeMs<=row.clickThroughMenuMs)
    samples.push(row);console.log(row)
    save('switch',{bundle,samples})
    await wait(400)
  }
  check()
}finally{await browser.close()}
