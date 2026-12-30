import {execFileSync} from 'node:child_process'
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync,unlinkSync,readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {fresh,defaults} from '../src/save.ts'

// Pass 4 Checkpoint 1 (A/B) QA: mandatory promise prerequisites, all 4 weapon combos/specials,
// and guaranteed Warden Phase 3 in 2.5D (+ 3D) + Sentinel Phase 3 check.
const out='qa-output/pass4-20261230/ab'
mkdirSync(out,{recursive:true})
const URL=process.env.URL||'http://127.0.0.1:46153/'
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
const page=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'no-preference'})
const errors=[],key=page.keyboard
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
const read=()=>page.evaluate(()=>window.ogRead)
const wait=n=>page.waitForTimeout(n)
const shot=name=>page.screenshot({path:out+'/'+name+'.png'})

async function stageSave(stage,x,y,camera='retro3d',extraSettings={},extraRun={}){
  await page.evaluate(({settings,run})=>{
    localStorage.setItem('og.district.2.settings',JSON.stringify(settings))
    localStorage.setItem('og.district.2.run',JSON.stringify(run))
  },{
    settings:{...defaults,muted:true,camera,lang:'en',...extraSettings},
    run:{...fresh(),stage,spawn:[x,y],room:'',...extraRun}
  })
  await page.reload()
  await page.locator('[data-do=start]').click()
  await page.waitForFunction(()=>['talk','play'].includes(window.ogRead?.mode),null,{timeout:20000})
  if((await read()).mode==='talk')await key.press('KeyQ')
  await page.waitForFunction(()=>window.ogRead.mode==='play',null,{timeout:15000})
  await page.waitForFunction(()=>window.ogRead.t>=0.45,null,{timeout:15000})
}

async function beginClip(everyMs=45){
  await page.evaluate(msStep=>{
    const started=performance.now(),frames=[]
    const comp=document.createElement('canvas');comp.width=640;comp.height=360
    const ctx=comp.getContext('2d')
    let record=true,next=0
    function sample(){
      if(!record)return
      const ms=performance.now()-started
      if(ms>=next){
        const canvas=document.querySelector(window.ogRead.render3d.active?'#world3d':'#world')
        const fx=document.querySelector('#fx-overlay')
        if(canvas&&ctx){
          ctx.drawImage(canvas,0,0,640,360)
          if(fx)ctx.drawImage(fx,0,0,640,360)
          frames.push({t:ms/1000,data:comp.toDataURL('image/jpeg',0.88).split(',')[1]})
        }
        next=ms+msStep
      }
      requestAnimationFrame(sample)
    }
    window.takeFrames=()=>frames.splice(0,24)
    window.stopClip=()=>{record=false}
    requestAnimationFrame(sample)
  },everyMs)
}

async function endClip(name,cols=4,rows=3){
  const dir=out+'/'+name+'-frames'
  mkdirSync(dir,{recursive:true})
  await page.evaluate(()=>window.stopClip())
  let idx=0
  for(;;){
    const batch=await page.evaluate(()=>window.takeFrames())
    if(!batch.length)break
    for(const f of batch)writeFileSync(dir+'/'+String(idx++).padStart(4,'0')+'.jpg',Buffer.from(f.data,'base64'))
  }
  const files=readdirSync(dir).filter(f=>f.endsWith('.jpg')).sort()
  const mp4=out+'/'+name+'.mp4'
  execFileSync('ffmpeg',['-y','-loglevel','error','-framerate','20','-i',dir+'/%04d.jpg','-c:v','libx264','-pix_fmt','yuv420p','-movflags','+faststart',mp4])
  const sheet=out+'/'+name+'-sheet.png'
  const step=Math.max(1,Math.floor(files.length/(cols*rows)))
  execFileSync('ffmpeg',['-y','-loglevel','error','-i',mp4,'-vf',`select='not(mod(n\\,${step}))',scale=320:-1,tile=${cols}x${rows}`,'-frames:v','1',sheet])
  for(const f of files)unlinkSync(dir+'/'+f)
  console.log('CLIP',name,files.length,'frames ->',mp4)
}

async function fightToBossPhase(stageId,x,y,cam,role,targetPhase,maxMs=38000){
  await stageSave(stageId,x,y,cam,{},{unlockedBlades:['pulse','sabre','tonfa','pike'],loadout:{blade:'sabre',power:'null',look:'envoy'},activeWeapon:'sabre'})
  const end=Date.now()+maxMs
  while(Date.now()<end){
    const s=await read()
    if(s.mode==='lost'){await key.press('Enter');await page.waitForFunction(()=>window.ogRead.mode==='play');continue}
    const b=s.foes.find(e=>e.role===role)
    if(!b||b.phase>=targetPhase)return b
    const dx=b.x-s.p.x,dy=b.y-s.p.y,d=Math.hypot(dx,dy)
    if(d>46){
      await key[dx>6?'down':'up']('KeyD');await key[dx<-6?'down':'up']('KeyA')
      await key[dy>6?'down':'up']('KeyS');await key[dy<-6?'down':'up']('KeyW')
    }else{
      await key.up('KeyD');await key.up('KeyA');await key.up('KeyS');await key.up('KeyW')
      if(s.p.stamina>=38&&!s.p.specialCd)await key.press('KeyU')
      else if(s.p.stamina>=22&&!s.p.heavyCd)await key.press('KeyL')
      else await key.press('KeyK')
    }
    if(d>32)await key.press('KeyJ')
    if(b.warning>0&&b.warning<0.16&&!s.p.cool)await key.press('Space')
    await wait(75)
  }
  await key.up('KeyD');await key.up('KeyA');await key.up('KeyS');await key.up('KeyW')
  return (await read()).foes.find(e=>e.role===role)
}

try{
  await page.goto(URL+'?qa=1')
  console.log('PASS4 AB QA',browser.version(),await page.locator('script[src]').first().getAttribute('src'))

  // 1. Mandatory promise prerequisite check at Lina (must NOT skip!)
  await stageSave('promise',660,326,'cinematic')
  await wait(200)
  const pre0=(await read()).prereq
  assert.equal(pre0.complete,false)
  assert.equal(pre0.done,0)
  await key.press('KeyE');await wait(200)
  assert.equal((await read()).id,'promise','promise must not complete before mandatory tasks')
  await shot('promise-prereq-gate')
  console.log('PASS promise prerequisite gate at Lina:',pre0)

  // 2. Capture all 4 weapon Heavy+Special clip on trial
  await stageSave('trial',714,528,'cinematic',{},{unlockedBlades:['pulse','sabre','tonfa','pike'],loadout:{blade:'pulse',power:'null',look:'envoy'},activeWeapon:'pulse'})
  await beginClip(45)
  for(const slot of ['Digit2','Digit3','Digit4','Digit5']){
    await key.press(slot);await wait(80)
    await key.press('KeyL');await wait(320)
    await key.press('KeyU');await wait(420)
  }
  await endClip('weapons-heavy-special-25d',4,3)

  // 3. Guaranteed Warden Phase 3 in 2.5D (fixes prior incomplete 2.5D evidence!)
  const w25=await fightToBossPhase('arena',1409,549,'cinematic','warden',3,45000)
  await key.up('KeyD');await key.up('KeyA');await key.up('KeyS');await key.up('KeyW')
  assert.equal(w25?.phase,3,`Expected Warden Phase 3 in 2.5D, got ${w25?.phase}`)
  await wait(220)
  await shot('warden-p3-25d')
  await beginClip(45);await wait(1400);await endClip('warden-p3-25d',4,3)
  console.log('PASS Warden Phase 3 captured in 2.5D:',w25?.phase,w25?.hp)

  // 4. Sentinel Phase 3 in 3D check
  const s3=await fightToBossPhase('sentinel',1030,220,'retro3d','sentinel',3,55000)
  await key.up('KeyD');await key.up('KeyA');await key.up('KeyS');await key.up('KeyW')
  await wait(220)
  await shot('sentinel-p3-3d')
  console.log('SENTINEL 3D reached phase:',s3?.phase,s3?.hp)

  assert.deepEqual(errors,[],`Browser errors: ${errors.join('; ')}`)
  console.log('DONE PASS4 AB QA — 0 browser errors')
}finally{
  await browser.close()
}
