import {execFileSync} from 'node:child_process'
import {buildCamera3D,project3d} from '../src/math3d.ts'
import {chromium} from 'playwright-core'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {fresh,defaults} from '../src/save.ts'

const group=process.argv[2]||'after'
assert.ok(['before','after','motion','probe'].includes(group))
const out=(process.env.OG_POLISH_OUT||'qa-output/voxel-20261230')+'/'+group
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
const page=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'no-preference'})
const errors=[],key=page.keyboard
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
const read=()=>page.evaluate(()=>window.ogRead)
const wait=n=>page.waitForTimeout(n)
const shot=name=>page.screenshot({path:out+'/'+name+'.png'})
async function stageSave(stage,x,y,camera='retro3d',lang='en'){
  await page.evaluate(({settings,run})=>{
    localStorage.setItem('og.district.2.settings',JSON.stringify(settings))
    localStorage.setItem('og.district.2.run',JSON.stringify(run))
  },{settings:{...defaults,muted:true,camera,lang},run:{...fresh(),stage,spawn:[x,y],room:''}})
  await page.reload()
  await page.locator('[data-do=start]').click()
  await page.waitForFunction(()=>['talk','play'].includes(window.ogRead?.mode))
  if((await read()).mode==='talk')await key.press('KeyQ')
  await page.waitForFunction(()=>window.ogRead.mode==='play')
  await page.waitForFunction(()=>window.ogRead.t>=.75)
  const s=await read()
  assert.equal(s.id,stage)
  assert.equal(s.render3d.active,camera==='retro3d')
}
async function gallery(){
  const info=[]
  for(const [name,stage,x,y,lang] of [
    ['opening','promise',394,287],['market','promise',1954,635,'hi'],['river','promise',960,400],
    ['night','brief',394,287],['neris','quay',240,680],['thalos','relay',731,490],['veyra','festival',481,535],
    ['garden','promise',630,350],['stall','promise',209,331],['evening','scout',955,330]
  ]){
    await stageSave(stage,x,y,'retro3d',lang)
    const s=await read()
    console.log(name,s.p.x,s.p.y,s.tod)
    info.push({name,stage,tod:s.tod,x:s.p.x,y:s.p.y,yaw:s.cam.view3d.yaw,t:s.t})
    await shot(name)
  }
  writeFileSync(out+'/shots.json',JSON.stringify(info,null,2))
  if(group==='after'){
    const prev=JSON.parse(readFileSync(process.env.OG_POLISH_BEFORE||out+'/../before/shots.json','utf8'))
    const frame=({t,...rest})=>rest
    assert.deepEqual(prev.map(frame),info.map(frame))
    report(info)
  }
}
const views=['exploration','cinematic','retro3d']
function report(info){
  const title=['Vale Estate','Market · Hindi','River and bridge','Estate at night','Neris','Thalos','Veyra','Garden','Stall','Evening']
  const pair=(a,b)=>'<div>'+a+b+'</div>'
  const panel=(src,label)=>'<figure><a href="'+src+'"><img loading="lazy" src="'+src+'" alt="'+label+'"></a><figcaption>'+label+'</figcaption></figure>'
  const clip=(src,label)=>'<figure><video controls preload="metadata" src="'+src+'"></video><figcaption>'+label+' · <a href="'+src.replace('.mp4','.json')+'">Event log</a></figcaption></figure>'
  const html=`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">
    <title>OG · 30 December visual review</title>
    <style>body{background:#171522;color:#f2ebdc;font:16px/1.5 system-ui;margin:3% auto;padding:0 3%;max-width:2000px}
    a{color:#9ddfd6}h2{margin-top:2em;font-weight:600}div{display:grid;grid-template-columns:repeat(2,1fr);gap:1em}
    figure{margin:0}img,video{width:100%;aspect-ratio:16/9;background:#0d0c11;image-rendering:pixelated}figcaption{color:#c5bfd6}
    @media(max-width:680px){div{grid-template-columns:1fr}}</style>
    <h1>OG · Visual review</h1><a href="#combat">Jump to gameplay</a>
    <p>Chrome · 1280 × 720 · Same stage, position and heading in each pair. Open an image to inspect the full capture.</p>`
    +info.map(({name,x,y},j)=>'<h2>'+title[j]+' · '+x+', '+y+'</h2>'+pair(
      panel('before/'+name+'.png','Before · 0f02eaf'),panel('after/'+name+'.png','After · 30 December'))).join('')
    +'<h1 id="combat">Gameplay</h1><p>Muted Chrome recordings of the game canvas. The separate HTML controls and HUD are outside these captures. Each pair shows the training drill and a deliberate collapse-zone defeat followed by checkpoint retry.</p>'
    +views.map((v,j)=>'<h2>'+['2D','2.5D','Retro 3D'][j]+'</h2>'+pair(
      clip('motion/'+v+'-drill.mp4','Training drill'),clip('motion/'+v+'-recovery.mp4','Impact and recovery'))).join('')
  writeFileSync(out+'/../index.html',html)
}
async function beginClip(){
  await page.evaluate(()=>{
    const canvas=document.querySelector(window.ogRead.render3d.active?'#world3d':'#world')
    const started=performance.now(),events=[],frames=[]
    let last='',record=true,next=0
    function sample(){
      if(!record)return
      const ms=performance.now()-started
      const s=window.ogRead
      const state=[s.mode,s.pose.pose,s.p.hp,s.fallen,s.strikes.length,s.foes.length,s.parries].join(' ')
      if(last!==state)events.push([Math.round(ms),state])
      last=state
      if(ms>=next){
        frames.push({t:ms/1000,data:canvas.toDataURL('image/jpeg',.91).split(',')[1]})
        next=ms+30
      }
      requestAnimationFrame(sample)
    }
    window.takeFrames=()=>frames.splice(0,24)
    window.stopClip=()=>{record=false;return events}
    requestAnimationFrame(sample)
  })
}
async function endClip(name){
  const events=await page.evaluate(()=>window.stopClip())
  if((await read()).mode==='play')await key.press('Escape')
  const frames=[]
  while(true){
    const chunk=await page.evaluate(()=>window.takeFrames())
    if(!chunk.length)break
    frames.push(...chunk)
  }
  writeFileSync(out+'/'+name+'.json',JSON.stringify(events,null,2))
  const poses=[...new Set(events.map(([,e])=>e.split(' ')[1]))]
  console.log(name,poses.join(' '),events.at(-1),frames.length,'frames')
  assert.ok(frames.length>20)
  // Resample at 30 Hz using capture times, without speeding up dropped frames.
  // Pipe the frames so a take never waits for hundreds of separate file writes.
  const video=[]
  let i=0
  for(let tick=0;tick/30<=frames.at(-1).t;tick++){
    while(i+1<frames.length&&frames[i+1].t<=tick/30)i++
    video.push(Buffer.from(frames[i].data,'base64'))
  }
  execFileSync('ffmpeg.exe',['-loglevel','error','-y','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','pipe:0',
    '-pix_fmt','yuv420p','-c:v','libx264','-threads','2','-preset','veryfast','-crf','17','-movflags','+faststart',out+'/'+name+'.mp4'],
    {input:Buffer.concat(video)})
  return poses
}
async function motion(){
  for(const v of views){
    if(process.env.ONLY&&process.env.ONLY!==v)continue
    await stageSave('trial',714,528,v)
    await beginClip()
    await key.press('KeyK');await wait(430)
    await key.down('KeyJ');await wait(930);await key.up('KeyJ')
    await key.press('KeyK');await wait(580)
    await key.press('Space');await wait(350)
    await key.down('KeyJ');await wait(1200);await key.up('KeyJ')
    await key.press('KeyK');await wait(620)
    const poses=await endClip(v+'-drill')
    assert.ok(poses.includes('strike')&&poses.includes('recoil'))
    await stageSave('trail',1100,750,v)
    await beginClip()
    await key.press('KeyK');await wait(380)
    await key.down('KeyJ');await wait(430);await key.up('KeyJ')
    await page.waitForFunction(()=>window.ogRead.mode==='lost',null,{timeout:52000})
    await wait(260);await key.press('Enter');await wait(750)
    const s=await read()
    const loss=await endClip(v+'-recovery')
    for(const p of ['hit','fall','rise'])assert.ok(loss.includes(p),p)
    assert.equal(s.mode,'play');assert.equal(s.p.hp,s.p.max);assert.equal(s.id,'trail')
  }
}
async function probe(){
  for(const v of views){
    await stageSave('promise',394,287,v)
    await page.evaluate(()=>{
      const ticks=[],lags=[]
      window.sample={ticks,lags}
      let start=0
      window.addEventListener('keydown',e=>{if(e.code==='KeyK')start=performance.now()})
      const frame=()=>{
        const t=performance.now()
        ticks.push(t)
        if(start&&window.ogRead.p.swing>0){lags.push(t-start);start=0}
        requestAnimationFrame(frame)
      }
      requestAnimationFrame(frame)
    })
    for(let i=0;i<6;i++){
      await page.waitForFunction(()=>window.ogRead.p.swing===0,null,{timeout:2000})
      await key.press('KeyK')
      await page.waitForFunction(()=>window.ogRead.p.swing>0,null,{timeout:1000})
      await wait(690)
    }
    const {ticks,lags}=await page.evaluate(()=>window.sample)
    const ms=ticks.slice(1).map((t,i)=>t-ticks[i]).sort((a,b)=>a-b)
    console.log(v,'fps',(1000*ms.length/(ticks.at(-1)-ticks[0])).toFixed(1),
      'ms p50 / p95',ms[Math.floor(ms.length*.5)].toFixed(1),ms[Math.floor(ms.length*.95)].toFixed(1),
      'keydown to observed swing ms',lags.map(t=>t.toFixed(1)).join(','))
    writeFileSync(out+'/'+v+'.json',JSON.stringify({ticks,lags}))
    assert.equal(lags.length,6)
  }
  await stageSave('range',714,528)
  const {cam,foes}=await read()
  const c=cam.view3d
  const frame=buildCamera3D(c.eye,c.target,c.yaw,c.pitch,c.dist,.96,16/9,6,2600)
  const target=foes.find(e=>e.y<528)
  const hit=project3d(frame,target,13)
  await page.mouse.move(hit.x*1280,hit.y*720);await page.mouse.down()
  await page.waitForFunction(n=>window.ogRead.foes.length<n,foes.length,{timeout:3200})
  await page.mouse.up()
  console.log('PASS pointer-only kill',hit)
  await stageSave('promise',394,260)
  const prev=(await read()).cam.view3d.dist
  await key.press('Equal');await wait(420)
  assert.ok((await read()).cam.view3d.dist<prev-10)
  await key.press('Minus');await wait(430)
  assert.ok(Math.abs((await read()).cam.view3d.dist-prev)<1)
  for(let j=0;j<9;j++)await key.press('BracketRight')
  await wait(660);await shot('wall')
  const tight=(await read()).cam.view3d
  assert.ok(tight.eye[2]>=234&&tight.dist>90)
  await key.press('KeyR');await wait(680)
  await key.down('KeyW');await wait(135);await key.up('KeyW')
  await shot('rear')
  await key.press('KeyK')
  await page.waitForFunction(()=>window.ogRead.p.swing>0,null,{timeout:1000})
  const spin=await read()
  await key.press('KeyC')
  await page.waitForFunction(()=>window.ogRead.cam.mode==='exploration',null,{timeout:1000})
  const next=await read()
  assert.equal(next.cam.mode,'exploration')
  assert.ok(next.p.swing>0&&next.p.swing<spin.p.swing)
  assert.equal(next.p.combo,spin.p.combo)
  // Verify the other two mid-swing switches as well (2D -> 2.5D -> 3D) on fresh swings.
  for(const [from,to] of [['exploration','cinematic'],['cinematic','retro3d']]){
    await wait(620)
    await key.press('KeyK')
    await page.waitForFunction(()=>window.ogRead.p.swing>0,null,{timeout:1000})
    const a=await read()
    assert.equal(a.cam.mode,from)
    await key.press('KeyC')
    await page.waitForFunction(target=>window.ogRead.cam.mode===target,to,{timeout:1000})
    const b=await read()
    assert.equal(b.cam.mode,to)
    assert.ok(b.p.swing>0&&b.p.swing<a.p.swing,`swing preserved ${from}->${to}`)
    assert.equal(b.p.combo,a.p.combo,`combo preserved ${from}->${to}`)
  }
  console.log('PASS zoom, wall, rear, all 3 mid-swing switches',tight.eye,spin.p.swing,next.p.swing)
  // Deterministic live parry verification across all three modes on Counterfire (turrets).
  for(const v of views){
    await stageSave('mirror',714,528,v)
    let parried=false
    const limit=Date.now()+9000
    while(Date.now()<limit&&!parried){
      const s=await read()
      if(s.parries>0){parried=true;break}
      const incoming=s.bolts?.find(b=>!b.good&&Math.hypot(b.x-s.p.x,b.y-s.p.y)<48)
      if(incoming&&!s.p.swing)await key.press('KeyK')
      await wait(16)
    }
    assert.ok(parried,`parry observed in ${v}`)
  }
  console.log('PASS live parry in all three views')
}
try{
  await page.goto((process.env.URL||'http://127.0.0.1:46129/')+'?qa=1')
  console.log(browser.version(),await page.locator('script[src]').first().getAttribute('src'))
  if(group==='before'||group==='after')await gallery()
  if(group==='motion')await motion()
  if(group==='probe')await probe()
  assert.deepEqual(errors,[])
}finally{await browser.close()}
