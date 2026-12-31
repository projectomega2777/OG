import {browser,bundle,read,page,tag,key,mouse,save,load,check,wait,look,hold} from './flight_base.mjs'
import assert from 'node:assert/strict'
const rows=[],before=tag==='before'
const pos=async()=>{let {p}=await read();return [p.x,p.y,p.vx,p.vy].map(n=>+n.toFixed(4))}
const dist=(a,b)=>+Math.hypot(a[0]-b[0],a[1]-b[1]).toFixed(3)
async function still(test,ms=300){
  const a=await pos();await wait(ms);const b=await pos()
  const s=await read(),r={region:s.region,test,a,b,travel:dist(a,b),mode:s.mode}
  rows.push(r);console.log(JSON.stringify(r))
  save('input',{bundle,rows})
  if(!before){assert.equal(s.mode,'play');assert.deepEqual(b.slice(2),[0,0]);assert.equal(r.travel,0,test)}
}
async function play(){
  if((await read()).mode==='pause')await key.press('Escape')
  await page.waitForFunction(()=>window.ogRead.mode==='play')
}
try{
  for(const [stage,spawn,region] of [['witness',[760,960],'aven'],['lift',[341,464],'neris']]){
    const start=()=>load(stage,spawn,{autoFollow3d:true},{location:region==='aven'?'aven':undefined})
    await start()
    assert.equal((await read()).region,region)
    await still('idle',600)
    for(const c of ['KeyW','KeyS','KeyA','KeyD']){
      const prev=await pos()
      await hold(c,185)
      assert.ok(dist(prev,await pos())>0,c)
      await still(c)
    }
    await key.down('ShiftLeft');await key.down('KeyW');await key.down('KeyD');await wait(240)
    assert.ok((await read()).p.sprinting)
    await key.up('KeyD');await wait(110)
    console.log('released D with W held',await pos())
    if(!before)assert.ok(Math.abs((await read()).p.vx)<.01)
    await key.up('KeyW');await key.up('ShiftLeft');await still('sprint diagonal')
    await key.down('KeyS');await key.down('ArrowDown');await key.up('KeyS');await wait(180)
    if(!before)assert.ok((await read()).p.vy>0)
    await key.up('ArrowDown');await still('alias')
    await key.press('Space');await wait(430);await still('post dodge')
    for(const c of ['Escape','KeyM','Tab','KeyG']){
      await key.down('KeyA');await wait(145);await key.press(c);await key.up('KeyA')
      if((await read()).mode!=='play')await key.press('Escape')
      await play();await still('resume '+c)
    }
    await start()
    await mouse.move(510,320);await key.down('KeyW')
    await mouse.wheel(0,100);await wait(145);await key.up('KeyW')
    await page.locator('#hotbar [data-slot=fists]').click();await look(15,32)
    await still('wheel + right drag')
    await key.down('KeyW');await wait(170);await key.press('KeyV')
    await still('view change without keyup');await key.up('KeyW')
    await key.press('KeyV');await key.press('KeyR')
    await key.down('KeyD');await wait(140)
    await key.press('KeyC');await key.up('KeyD');await key.press('KeyC');await key.press('KeyC')
    await still('camera cycle')
    await start()
    // Chrome supplies real lock events. Delay release beyond unlock to model a lost key-up.
    for(let n=1;n<=2;n++){
      await page.evaluate(()=>document.querySelector('#world3d').requestPointerLock())
      await page.waitForFunction(()=>!!document.pointerLockElement)
      await key.down('KeyS');await wait(110)
      await page.evaluate(()=>document.exitPointerLock())
      await page.waitForFunction(()=>!document.pointerLockElement)
      await still('lock exit '+n+' without keyup')
      await key.up('KeyS')
    }
    await start()
    await key.down('ShiftLeft');await key.down('KeyW');await wait(130)
    const second=await page.context().newPage()
    await second.bringToFront();await second.keyboard.up('KeyW');await second.keyboard.up('ShiftLeft')
    await wait(200);await page.bringToFront()
    console.log('background state', (await read()).mode)
    if((await read()).mode==='play'&&await page.evaluate(()=>document.hasFocus())){
      // Headless Chromium can keep both tabs focused. Exercise the actual focus boundary with an iframe.
      await page.evaluate(()=>{const f=document.createElement('iframe');document.body.append(f);f.contentWindow.focus();window.focus();f.remove()})
    }
    await second.close()
    await play();await still('tab switch, keyup outside')
    await key.up('KeyW');await key.up('ShiftLeft')
    await start()
    await mouse.move(650,370);await mouse.down({button:'right'})
    await key.down('KeyD');await wait(150)
    await key.down('AltLeft');await key.press('Tab');await key.up('AltLeft')
    await mouse.up({button:'right'});await play()
    await still('Alt+Tab interrupted release')
    await key.up('KeyD')
    await key.down('KeyA');await wait(140)
    await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
    await key.up('KeyA');await play();await still('blur resume')
    await key.down('KeyS');await wait(155)
    await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')))
    await play();await still('visibility boundary');await key.up('KeyS')
    for(let n=0;n<4;n++){await key.down('KeyA');await key.press('KeyK');await mouse.wheel(0,-100);await key.up('KeyA');await key.press('KeyV')}
    await wait(500);await still('rapid inputs',1150)
  }
  check()
}finally{await browser.close()}
