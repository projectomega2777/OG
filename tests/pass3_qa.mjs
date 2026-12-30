import {execFileSync} from 'node:child_process'
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync,unlinkSync,readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {fresh,defaults} from '../src/save.ts'

// Pass 3 QA harness: captures genuine Warden Phase 1 -> 2 -> 3 & impact frame evidence.
// Modes: before | after | impacts | toggles
const mode=process.argv[2]||'after'
assert.ok(['before','after','impacts','toggles'].includes(mode))
const base=process.env.OG_PASS3_OUT||'qa-output/pass3-20261230'
const out=base+'/'+mode
mkdirSync(out,{recursive:true})

const URL=process.env.URL||'http://127.0.0.1:46151/'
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
    for(const f of batch){
      writeFileSync(dir+'/'+String(idx++).padStart(4,'0')+'.jpg',Buffer.from(f.data,'base64'))
    }
  }
  const files=readdirSync(dir).filter(f=>f.endsWith('.jpg')).sort()
  assert.ok(files.length>=6,`clip ${name} too few frames: ${files.length}`)
  const mp4=out+'/'+name+'.mp4'
  execFileSync('ffmpeg',['-y','-loglevel','error','-framerate','20','-i',dir+'/%04d.jpg','-c:v','libx264','-pix_fmt','yuv420p','-movflags','+faststart',mp4])
  const sheet=out+'/'+name+'-sheet.png'
  const step=Math.max(1,Math.floor(files.length/(cols*rows)))
  execFileSync('ffmpeg',['-y','-loglevel','error','-i',mp4,'-vf',`select='not(mod(n\\,${step}))',scale=320:-1,tile=${cols}x${rows}`,'-frames:v','1',sheet])
  for(const f of files)unlinkSync(dir+'/'+f)
  console.log('CLIP',name,files.length,'frames ->',mp4)
}

async function fightWardenToPhase(targetPhase,maxMs=22000){
  const end=Date.now()+maxMs
  while(Date.now()<end){
    const s=await read()
    const w=s.foes.find(e=>e.role==='warden')
    if(!w||w.phase>=targetPhase)return w
    const dx=w.x-s.p.x,dy=w.y-s.p.y,d=Math.hypot(dx,dy)
    // Walk close and hit with melee / sidearm to genuinely cross phase threshold via real combat
    if(d>52){
      await key[dx>10?'down':'up']('KeyD');await key[dx<-10?'down':'up']('KeyA')
      await key[dy>10?'down':'up']('KeyS');await key[dy<-10?'down':'up']('KeyW')
    }else{
      await key.up('KeyD');await key.up('KeyA');await key.up('KeyS');await key.up('KeyW')
      await key.press('KeyK')
    }
    if(d>36)await key.press('KeyJ')
    await wait(90)
  }
  await key.up('KeyD');await key.up('KeyA');await key.up('KeyS');await key.up('KeyW')
  return (await read()).foes.find(e=>e.role==='warden')
}

async function runWardenViews(){
  for(const cam of ['exploration','cinematic','retro3d']){
    const tag=cam==='exploration'?'2d':cam==='cinematic'?'25d':'3d'
    await stageSave('arena',1409,549,cam,{},{unlockedBlades:['pulse','sabre','tonfa','pike'],loadout:{blade:'sabre',power:'null',look:'envoy'},activeWeapon:'sabre'})
    await wait(450)
    await shot(`warden-p1-${tag}`)
    const w2=await fightWardenToPhase(2,18000)
    await key.up('KeyD');await key.up('KeyA');await key.up('KeyS');await key.up('KeyW')
    console.log('WARDEN P2',tag,w2?.phase,w2?.hp)
    await wait(250)
    await shot(`warden-p2-${tag}`)
    if(cam==='retro3d')await beginClip(50)
    const w3=await fightWardenToPhase(3,20000)
    await key.up('KeyD');await key.up('KeyA');await key.up('KeyS');await key.up('KeyW')
    console.log('WARDEN P3',tag,w3?.phase,w3?.hp,(await read()).fracture)
    await wait(120)
    await shot(`warden-p3-enter-${tag}`)
    await wait(700)
    await shot(`warden-p3-active-${tag}`)
    if(cam==='retro3d'){
      await wait(800)
      await endClip('warden-p3-transition-3d',4,3)
    }
  }
}

async function runImpacts(){
  // Capture genuine combat impact moments: light shot, heavy combo finisher, parry, miss, knockdown/rise, live view switch during hit
  await stageSave('trial',744,538,'retro3d',{impactFrames:true},{unlockedBlades:['pulse','sabre','tonfa','pike'],loadout:{blade:'sabre',power:'null',look:'envoy'},activeWeapon:'sabre'})
  await beginClip(40)
  // Swing into empty air (miss -> zero impact frame!)
  await key.down('KeyW');await wait(160);await key.up('KeyW')
  await key.press('KeyK');await wait(280)
  // Move onto drone & combo
  const end=Date.now()+4000
  while(Date.now()<end){
    const s=await read()
    const foe=s.foes[0]
    if(!foe)break
    const dx=foe.x-s.p.x,dy=foe.y-s.p.y,d=Math.hypot(dx,dy)
    if(d>48){
      await key[dx>8?'down':'up']('KeyD');await key[dx<-8?'down':'up']('KeyA')
      await key[dy>8?'down':'up']('KeyS');await key[dy<-8?'down':'up']('KeyW')
    }else{
      await key.up('KeyD');await key.up('KeyA');await key.up('KeyS');await key.up('KeyW')
      await key.press('KeyK')
      if(s.p.combo===2)await key.press('KeyC') // live view switch mid-combo!
    }
    await wait(60)
  }
  await key.up('KeyD');await key.up('KeyA');await key.up('KeyS');await key.up('KeyW')
  await endClip('combat-impact-switch',4,3)

  // Parry verification on mirror
  await stageSave('mirror',714,528,'cinematic',{impactFrames:true})
  await beginClip(40)
  const pend=Date.now()+6000
  let parried=false
  while(Date.now()<pend&&!parried){
    const s=await read()
    if(s.parries>0){parried=true;await shot('parry-impact-25d');break}
    const incoming=s.bolts?.find(b=>!b.good&&Math.hypot(b.x-s.p.x,b.y-s.p.y)<48)
    if(incoming&&!s.p.swing)await key.press('KeyK')
    await wait(16)
  }
  await wait(300)
  await endClip('parry-impact-25d',4,3)
  console.log('PARRY IMPACT OBSERVED:',parried)
}

async function runToggles(){
  // Compare fractureFx OFF vs ON (opt-in) and reduced motion / impactFrames OFF
  await stageSave('arena',1409,549,'retro3d',{fractureFx:true,impactFrames:true,motion:true},{unlockedBlades:['pulse','sabre','tonfa','pike'],loadout:{blade:'sabre',power:'null',look:'envoy'},activeWeapon:'sabre'})
  const w3=await fightWardenToPhase(3,22000)
  await key.up('KeyD');await key.up('KeyA');await key.up('KeyS');await key.up('KeyW')
  await wait(600)
  await shot('warden-p3-optin-fracture-3d')
  console.log('OPT-IN FRACTURE STATE',w3?.phase,(await read()).fracture,(await read()).render3d.active)

  await stageSave('arena',1409,549,'retro3d',{fractureFx:false,impactFrames:false,motion:false},{unlockedBlades:['pulse','sabre','tonfa','pike'],loadout:{blade:'sabre',power:'null',look:'envoy'},activeWeapon:'sabre'})
  const w3b=await fightWardenToPhase(3,22000)
  await key.up('KeyD');await key.up('KeyA');await key.up('KeyS');await key.up('KeyW')
  await wait(600)
  await shot('warden-p3-reduced-motion-3d')
  console.log('REDUCED MOTION STATE',w3b?.phase,(await read()).fracture,(await read()).render3d.active)

  // Sentinel boss phase check in 3D
  await stageSave('sentinel',1030,220,'retro3d',{impactFrames:true},{unlockedBlades:['pulse','sabre','tonfa','pike'],loadout:{blade:'pike',power:'null',look:'envoy'},activeWeapon:'pike'})
  await wait(400);await shot('sentinel-p1-3d')
}

try{
  await page.goto(URL+'?qa=1')
  console.log('PASS3 QA',mode,browser.version(),await page.locator('script[src]').first().getAttribute('src'))
  if(mode==='before'||mode==='after')await runWardenViews()
  if(mode==='impacts')await runImpacts()
  if(mode==='toggles')await runToggles()
  assert.deepEqual(errors,[],`Browser errors: ${errors.join('; ')}`)
  console.log('DONE',mode,'0 browser errors')
}finally{
  await browser.close()
}
