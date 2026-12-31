import {browser,bundle,read,page,tag,key,shot,save,load,check,wait,look,blades,record,hold} from './flight_base.mjs'
import assert from 'node:assert/strict'
const poses=[]
try{
  if(!process.env.CLIP_ONLY)for(const texPack3d of ['classic','realistic']){
    for(const [stage,spawn] of [['lift',[341,464]],['relay',[193,774]]]){
      await load(stage,spawn,{texPack3d,motion:false})
      if(stage==='relay'){await key.press('KeyV');await key.press('KeyC')}
      for(const [pose,dy] of [['level',0],['mid',43],['up',100],['down',-200],['recover',0]]){
        if(dy)await look(0,dy)
        else await key.press('KeyR')
        await wait(160)
        const s=await read(),id=stage+'-'+texPack3d+'-'+pose
        console.log(id,s.p.x,s.p.y,s.cam.pitchFpp,s.reality.persp3d,s.activeWeapon)
        assert.equal(s.reality.fppLocked,stage==='relay')
        assert.equal(s.reality.persp3d,'first')
        assert.equal(s.texPack3d,texPack3d)
        assert.equal(s.activeWeapon,'pulse')
        assert.ok(Math.abs(s.cam.pitchFpp-({mid:.258,up:.52,down:-.52}[pose]||0))<.01)
        assert.deepEqual([s.p.x,s.p.y],spawn)
        const label=await page.locator('#camera').innerText()
        poses.push({id,spawn,eye:s.cam.view3d.eye,pitch:s.cam.pitchFpp,label})
        await shot(id)
      }
    }
    await load('witness',[760,960],{texPack3d,motion:false},{location:'aven',activeWeapon:'fists'})
    for(const perspective of ['first','third']){
      if(perspective==='third'){await key.press('KeyV');await key.press('Equal');await key.press('Equal');await wait(200)}
      for(const [i,weapon] of blades.entries()){
        await key.press('Digit'+(i+1));await wait(160)
        const s=await read()
        assert.equal(s.activeWeapon,weapon)
        assert.equal(s.reality.persp3d,perspective)
        console.log(s.region,perspective,s.activeWeapon)
        await shot('aven-'+texPack3d+'-'+perspective+'-'+weapon)
        if(perspective==='first'){
          for(const [dir,dy] of [['up',110],['down',-220]]){
            await look(0,dy);await wait(90)
            await shot('aven-'+texPack3d+'-'+perspective+'-'+weapon+'-'+dir)
          }
          await key.press('KeyR')
        }
      }
    }
  }
  if(poses.length)save('views',{bundle,poses})
  await load('witness',[760,960],{texPack3d:'realistic'},{location:'aven',activeWeapon:'fists'})
  await record('melee','#world3d',async()=>{
    await wait(550);await hold('KeyW',500);await key.press('KeyK');await wait(350)
    await look(0,105)
    for(const k of ['Digit2','Digit3','Digit4','Digit5']){
      await key.press(k);await wait(510);await key.press('KeyK');await wait(420)
      if(k==='Digit2')await look(0,-190)
      if(k==='Digit3')await key.press('KeyR')
    }
    await key.press('KeyV');await key.press('Equal');await wait(450)
    await key.down('ShiftLeft');await hold('KeyD',620);await key.up('ShiftLeft')
    await key.press('Space');await wait(550);await key.press('Digit2')
    for(let i=0;i<3;i++){await key.press('KeyK');await wait(325)}
    await wait(450)
  })
  check()
}finally{await browser.close()}
