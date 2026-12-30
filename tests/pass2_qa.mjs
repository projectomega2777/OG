import {execFileSync} from 'node:child_process'
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync,unlinkSync,readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {fresh,defaults} from '../src/save.ts'

// Pass 2 QA & visual evidence harness (isolated under qa-output/pass2-20261230/).
// Modes: before | after | motion | features
const mode=process.argv[2]||'after'
assert.ok(['before','after','motion','features'].includes(mode))
const base=process.env.OG_PASS2_OUT||'qa-output/pass2-20261230'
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

async function samplePerf(label,framesMs=1800){
  const res=await page.evaluate(ms=>new Promise(resolve=>{
    const ticks=[]
    const end=performance.now()+ms
    function step(now){
      ticks.push(now)
      if(now>=end)return resolve(ticks)
      requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }),framesMs)
  const diffs=res.slice(1).map((t,i)=>t-res[i]).sort((a,b)=>a-b)
  const total=res.at(-1)-res[0]
  const fps=Number((1000*diffs.length/total).toFixed(1))
  const p50=Number(diffs[Math.floor(diffs.length*.5)].toFixed(1))
  const p95=Number(diffs[Math.floor(diffs.length*.95)].toFixed(1))
  const worst=Number(diffs.at(-1).toFixed(1))
  const entry={label,fps,p50,p95,worst,samples:diffs.length}
  console.log('PERF',label,entry)
  return entry
}

async function beginClip(){
  await page.evaluate(()=>{
    const started=performance.now(),frames=[]
    let record=true,next=0
    function sample(){
      if(!record)return
      const ms=performance.now()-started
      if(ms>=next){
        const canvas=document.querySelector(window.ogRead.render3d.active?'#world3d':'#world')
        if(canvas)frames.push({t:ms/1000,data:canvas.toDataURL('image/jpeg',0.88).split(',')[1]})
        next=ms+45
      }
      requestAnimationFrame(sample)
    }
    window.takeFrames=()=>frames.splice(0,24)
    window.stopClip=()=>{record=false}
    requestAnimationFrame(sample)
  })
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
  assert.ok(files.length>=8,`clip ${name} too few frames: ${files.length}`)
  const mp4=out+'/'+name+'.mp4'
  execFileSync('ffmpeg',['-y','-loglevel','error','-framerate','20','-i',dir+'/%04d.jpg','-c:v','libx264','-pix_fmt','yuv420p','-movflags','+faststart',mp4])
  const sheet=out+'/'+name+'-sheet.png'
  const step=Math.max(1,Math.floor(files.length/(cols*rows)))
  execFileSync('ffmpeg',['-y','-loglevel','error','-i',mp4,'-vf',`select='not(mod(n\\,${step}))',scale=320:-1,tile=${cols}x${rows}`,'-frames:v','1',sheet])
  for(const f of files)unlinkSync(dir+'/'+f)
  console.log('CLIP',name,files.length,'frames ->',mp4)
}

async function runGallery(){
  const perf=[]
  const shots=[
    ['estate','promise',394,287,['retro3d']],
    ['market','promise',1954,635,['exploration','cinematic','retro3d']],
    ['residential','promise',2820,1480,['exploration','cinematic','retro3d']],
    ['windmill','promise',2780,680,['retro3d']],
    ['garden','promise',640,340,['retro3d']],
    ['gatehouse','promise',1440,2180,['retro3d']]
  ]
  for(const [name,stage,x,y,cams] of shots){
    for(const cam of cams){
      const tag=cam==='exploration'?'2d':cam==='cinematic'?'25d':'3d'
      await stageSave(stage,x,y,cam)
      await wait(120)
      await shot(`${name}-${tag}`)
      if(name==='market'||name==='residential'||(name==='estate'&&cam==='retro3d')){
        perf.push(await samplePerf(`${name}-${tag}`))
      }
    }
  }
  writeFileSync(out+'/perf.json',JSON.stringify(perf,null,2))
  console.log('SAVED',mode,perf.length,'perf entries')
}

async function runFeatures(){
  // 1. Minimap ON / OFF / Large / 2D / 2.5D / 3D / Interior
  await stageSave('promise',1954,635,'retro3d',{minimap:true,minimapSize:'sm'})
  await wait(180)
  assert.ok(await page.locator('#minimap').isVisible(),'minimap visible when ON')
  await shot('minimap-on-3d')
  await page.locator('#minimap').click();await wait(180)
  await shot('minimap-wide-3d')

  await stageSave('promise',1954,635,'exploration',{minimap:true,minimapSize:'md'})
  await wait(180)
  await shot('minimap-large-2d')

  await stageSave('promise',1954,635,'cinematic',{minimap:true,minimapSize:'sm'})
  await wait(180)
  await shot('minimap-25d')

  await stageSave('promise',1954,635,'retro3d',{minimap:false})
  await wait(180)
  assert.ok(!(await page.locator('#minimap').isVisible()),'minimap hidden when OFF')
  await shot('minimap-off-3d')

  // Interior transition + minimap check
  await stageSave('promise',394,262,'retro3d',{minimap:true})
  await wait(150);await key.press('KeyE')
  await page.waitForFunction(()=>window.ogRead.room==='Vale Estate',null,{timeout:8000})
  await wait(240)
  await shot('minimap-interior-3d')

  // 2. Auto-follow 3D camera ON vs OFF + right-click manual override + stationary aim stability
  await stageSave('promise',1954,635,'retro3d',{autoFollow3d:false})
  const offStart=(await read()).cam.view3d.yaw
  await key.down('KeyD');await wait(550);await key.up('KeyD')
  const offAfter=(await read()).cam.view3d.yaw
  assert.ok(Math.abs(offAfter-offStart)<0.02,`autoFollow OFF must not rotate camera (${offStart} -> ${offAfter})`)
  console.log('PASS autoFollow OFF yaw stable:',offStart.toFixed(3),'->',offAfter.toFixed(3))

  await stageSave('promise',1954,635,'retro3d',{autoFollow3d:true,followSmooth:2})
  const onStart=(await read()).cam.view3d.yaw
  await key.down('KeyD');await wait(700);await key.up('KeyD')
  const onAfter=(await read()).cam.view3d.yaw
  assert.ok(Math.abs(onAfter-onStart)>0.15,`autoFollow ON should smoothly rotate toward east travel (${onStart} -> ${onAfter})`)
  await shot('autofollow-on-turned')
  // Right-click manual override should hold yaw without fighting player
  const preDrag=(await read()).cam.view3d.yaw
  await page.mouse.move(640,360)
  await page.mouse.down({button:'right'})
  await page.mouse.move(500,360,{steps:6})
  await page.mouse.up({button:'right'})
  await wait(260)
  const postDrag=(await read()).cam.view3d.yaw
  assert.ok(Math.abs(postDrag-preDrag)>0.2,`right-click orbit overrides (${preDrag} -> ${postDrag})`)
  await key.down('KeyW');await wait(350);await key.up('KeyW')
  const duringOverride=(await read()).cam.view3d.yaw
  assert.ok(Math.abs(duringOverride-postDrag)<0.05,`manual override stays active briefly`)
  await shot('autofollow-manual-override')
  // Press R to clear override and recenter north
  await key.press('KeyR');await wait(550)
  await shot('autofollow-recenter')
  console.log('PASS autoFollow ON + manual override + R recenter:',{onStart:onStart.toFixed(2),onAfter:onAfter.toFixed(2),postDrag:postDrag.toFixed(2)})

  // Verify settings reload persistence
  await page.reload()
  await page.locator('[data-do=start]').click()
  await page.waitForFunction(()=>['talk','play'].includes(window.ogRead?.mode),null,{timeout:20000})
  if((await read()).mode==='talk')await key.press('KeyQ')
  const persisted=await page.evaluate(()=>JSON.parse(localStorage.getItem('og.district.2.settings')))
  assert.equal(persisted.autoFollow3d,true)
  assert.equal(persisted.minimap,true)
  console.log('PASS minimap & autoFollow3d settings persist across reload')
}

async function runMotion(){
  // 1. NICRIS locomotion, melee combo, parry, dodge, hit/fall/rise & live camera switches
  await stageSave('range',714,528,'retro3d',{minimap:true})
  await beginClip()
  await key.down('KeyD');await wait(360);await key.up('KeyD')
  await key.down('KeyA');await wait(260);await key.up('KeyA')
  await key.press('KeyK');await wait(220)
  await key.press('KeyC');await wait(260) // live switch mid-action to 2D
  await key.press('KeyK');await wait(220)
  await key.press('KeyC');await wait(260) // live switch to 2.5D
  await key.press('Space');await wait(280)
  await key.press('KeyC');await wait(280) // back to 3D
  await key.press('KeyJ');await wait(240)
  await endClip('nicris-motion',4,3)

  // 3. Bosses: Warden (Aven arena) & Sentinel (Aven port)
  if(process.env.ONLY_RECLIP!=='1'){
    await stageSave('promise',2780,680,'cinematic',{minimap:true})
    await beginClip();await wait(2400);await endClip('npcs-east-25d',4,3)
    await stageSave('promise',1954,635,'retro3d',{minimap:true})
    await beginClip()
    await key.down('KeyW');await wait(280);await key.up('KeyW')
    await wait(1600)
    await endClip('npcs-market-3d',4,3)
    await stageSave('sentinel',1030,220,'retro3d',{minimap:true})
    await beginClip()
    await key.press('KeyK');await wait(550)
    await key.down('KeyA');await wait(450);await key.up('KeyA')
    await key.press('KeyJ');await wait(900)
    await endClip('sentinel-motion-3d',4,3)
  }
  await stageSave('arena',1409,549,'retro3d',{minimap:true})
  await beginClip()
  await key.press('KeyK');await wait(550)
  await key.down('KeyD');await wait(450);await key.up('KeyD')
  await key.press('KeyJ');await wait(900)
  await endClip('warden-motion-3d',4,3)
}

try{
  await page.goto(URL+'?qa=1')
  console.log('PASS2 QA',mode,browser.version(),await page.locator('script[src]').first().getAttribute('src'))
  if(mode==='before'||mode==='after')await runGallery()
  if(mode==='features')await runFeatures()
  if(mode==='motion')await runMotion()
  assert.deepEqual(errors,[],`Browser errors: ${errors.join('; ')}`)
  console.log('DONE',mode,'0 browser errors')
}finally{
  await browser.close()
}
