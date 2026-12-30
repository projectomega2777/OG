import {execFileSync} from 'node:child_process'
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync,unlinkSync,readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {fresh,defaults} from '../src/save.ts'

// Pass 4 Checkpoint 2 (Part C) QA: matched Classic vs Realistic 3D voxel texture pack comparisons,
// runtime Settings toggle state preservation, biome reuse stability, FPS/p50/p95 across tiers, and clip.
const out='qa-output/pass4-20261230/c'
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

async function stageSave(stage,x,y,texPack3d='classic',quality=2,extraRun={}){
  await page.evaluate(({settings,run})=>{
    localStorage.setItem('og.district.2.settings',JSON.stringify(settings))
    localStorage.setItem('og.district.2.run',JSON.stringify(run))
  },{
    settings:{...defaults,muted:true,camera:'retro3d',lang:'en',texPack3d,quality,motion:false},
    run:{...fresh(),stage,spawn:[x,y],room:'',...extraRun}
  })
  await page.reload()
  await page.locator('[data-do=start]').click()
  await page.waitForFunction(()=>['talk','play'].includes(window.ogRead?.mode),null,{timeout:20000})
  if((await read()).mode==='talk')await key.press('KeyQ')
  await page.waitForFunction(()=>window.ogRead.mode==='play',null,{timeout:15000})
  await page.waitForFunction(()=>window.ogRead.render3d?.active&&window.ogRead.t>=0.45,null,{timeout:15000})
  await wait(320)
}

async function togglePackViaSettings(expectedPack){
  await key.press('Escape')
  await page.waitForFunction(()=>window.ogRead.mode==='pause',null,{timeout:10000})
  await page.locator('[data-do=settings]').click()
  await page.waitForFunction(()=>window.ogRead.mode==='settings',null,{timeout:10000})
  await page.locator('[data-do=texPack3d]').click()
  await wait(120)
  const s=await read()
  assert.equal(s.texPack3d,expectedPack,`Expected texPack3d=${expectedPack}, got ${s.texPack3d}`)
  await page.locator('[data-do=back]').click()
  await page.waitForFunction(()=>window.ogRead.mode==='pause',null,{timeout:10000})
  await page.locator('[data-do=resume]').click()
  await page.waitForFunction(()=>window.ogRead.mode==='play',null,{timeout:10000})
  await wait(600)
}

async function sampleFps(ms=3200){
  return page.evaluate(duration=>new Promise(resolve=>{
    const dts=[]
    let last=performance.now(),end=last+duration
    function tick(now){
      const dt=now-last;last=now
      if(dt>0&&dt<250)dts.push(dt)
      if(now>=end){
        dts.sort((a,b)=>a-b)
        const sum=dts.reduce((a,b)=>a+b,0)
        const p50=dts[Math.floor(dts.length*0.5)]||0
        const p95=dts[Math.floor(dts.length*0.95)]||0
        const worst=dts[dts.length-1]||0
        resolve({frames:dts.length,fps:dts.length/(sum/1000),p50,p95,worst})
      }else requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }),ms)
}

function pairShot(label){
  execFileSync('ffmpeg',['-y','-loglevel','error',
    '-i',`${out}/${label}-classic.png`,
    '-i',`${out}/${label}-realistic.png`,
    '-filter_complex','hstack=inputs=2',
    '-frames:v','1',`${out}/pair-${label}.png`])
}

async function beginClip(everyMs=50){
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
        if(canvas&&ctx){
          ctx.drawImage(canvas,0,0,640,360)
          frames.push(comp.toDataURL('image/jpeg',0.88).split(',')[1])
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
    for(const f of batch)writeFileSync(dir+'/'+String(idx++).padStart(4,'0')+'.jpg',Buffer.from(f,'base64'))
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

try{
  await page.goto(URL+'?qa=1')
  console.log('PASS4 C QA',browser.version(),await page.locator('script[src]').first().getAttribute('src'))

  // 1. Matched Classic vs Realistic screenshots across Aven landmarks + Night
  const views=[
    {label:'estate',stage:'promise',x:402,y:318,orbit:0},
    {label:'market',stage:'rook',x:730,y:450,orbit:-0.35},
    {label:'bridge-river',stage:'dispatch',x:1080,y:428,orbit:0.55},
    {label:'night',stage:'alarm',x:412,y:334,orbit:-0.15}
  ]
  for(const v of views){
    await stageSave(v.stage,v.x,v.y,'classic',2)
    if(v.orbit){
      await page.evaluate(dy=>{},0)
      const steps=Math.round(Math.abs(v.orbit)/0.35)
      for(let i=0;i<steps;i++)await key.press(v.orbit>0?'BracketRight':'BracketLeft')
      await wait(160)
    }
    const before=await read()
    await shot(`${v.label}-classic`)
    // Toggle through REAL Settings UI (proves instant swap & state preservation!)
    await togglePackViaSettings('realistic')
    const after=await read()
    assert.equal(after.render3d.texPack,'realistic')
    assert.equal(after.id,before.id)
    assert.ok(Math.abs(after.p.x-before.p.x)<0.5&&Math.abs(after.p.y-before.p.y)<0.5,'player moved on pack toggle')
    assert.ok(Math.abs(after.cam.view3d.yaw-before.cam.view3d.yaw)<0.02,'camera yaw changed on pack toggle')
    assert.equal(after.p.hp,before.p.hp,'player HP changed on pack toggle')
    await shot(`${v.label}-realistic`)
    pairShot(v.label)
    console.log('PAIR',v.label,'tod='+after.tod,'buf='+before.render3d.w+'x'+before.render3d.h+'->'+after.render3d.w+'x'+after.render3d.h,'cache='+after.render3d.texCache)
  }

  // Toggle back to Classic on night to confirm reverse toggle + state preservation
  const preBack=await read()
  await togglePackViaSettings('classic')
  const postBack=await read()
  assert.equal(postBack.render3d.texPack,'classic')
  assert.equal(postBack.p.x,preBack.p.x)
  assert.equal(postBack.p.y,preBack.p.y)
  assert.equal(postBack.cam.view3d.yaw,preBack.cam.view3d.yaw)
  console.log('PASS runtime toggle Classic -> Realistic -> Classic preserves player, camera, HP, stage')

  // 2. Biome reuse stability smoke check (Neris, Thalos, Veyra in Realistic High)
  for(const b of [
    {name:'neris',stage:'quay',x:320,y:420},
    {name:'thalos',stage:'relay',x:320,y:420},
    {name:'veyra',stage:'festival',x:320,y:420}
  ]){
    await stageSave(b.stage,b.x,b.y,'realistic',2)
    const st=await read()
    assert.equal(st.render3d.texPack,'realistic')
    await shot(`biome-${b.name}-realistic`)
    console.log('BIOME',b.name,'OK cache='+st.render3d.texCache)
  }

  // 3. Honest FPS / p50 / p95 benchmark across Classic High & Realistic Low/Med/High
  const benchRows=[]
  for(const cfg of [
    {name:'classic-high',pack:'classic',q:2},
    {name:'realistic-high',pack:'realistic',q:2},
    {name:'realistic-med',pack:'realistic',q:1},
    {name:'realistic-low',pack:'realistic',q:0}
  ]){
    await stageSave('walk',730,450,cfg.pack,cfg.q)
    await page.evaluate(()=>localStorage.setItem('og.district.2.settings',JSON.stringify({...JSON.parse(localStorage.getItem('og.district.2.settings')),motion:true})))
    await wait(500)
    const r=await sampleFps(3200)
    const st=await read()
    benchRows.push({...cfg,res:`${st.render3d.w}x${st.render3d.h}`,...r})
    console.log(`BENCH ${cfg.name} (${st.render3d.w}x${st.render3d.h}): ${r.fps.toFixed(1)} FPS | p50 ${r.p50.toFixed(1)} ms | p95 ${r.p95.toFixed(1)} ms | worst ${r.worst.toFixed(1)} ms`)
  }
  writeFileSync(out+'/bench.json',JSON.stringify(benchRows,null,2))

  // 4. Short gameplay clip moving through Aven market toward bridge in Realistic High
  await stageSave('walk',730,450,'realistic',2)
  await beginClip(50)
  await key.down('KeyD');await wait(1100);await key.up('KeyD')
  await key.down('KeyW');await wait(900);await key.up('KeyW')
  await key.press('BracketRight');await wait(600)
  await endClip('realistic-aven-3d',4,3)

  assert.deepEqual(errors,[],`Browser errors: ${errors.join('; ')}`)
  console.log('DONE PASS4 C QA — 0 browser errors')
}finally{
  await browser.close()
}
