import {chromium} from 'playwright-core'
import {fresh,defaults} from '../src/save.ts'
import {mkdirSync,writeFileSync,readFileSync,existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'

// Drive the real Vite bundle and its fixed-step loop via keyboard input.
// Render at 24 Hz to capture short hits, without writing to the game or
// modifying a stage, enemy or clock inside OG. Never used for benchmarks.
const dir='qa-output/realistic-20261231/combat'
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome'})
const page=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'no-preference'})
const errors=[]
page.on('pageerror',err=>errors.push(err.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
const url=(process.env.URL||'http://127.0.0.1:46202/')+'?qa=1'
await page.addInitScript(()=>{
  let now=0,queue=[]
  window.requestAnimationFrame=cb=>queue.push(cb)
  window.tickFrame=(advance=true)=>{
    if(!now)now=Math.ceil(performance.now())+1
    if(advance)now+=1000/24+.00001
    const batch=queue
    queue=[]
    for(const cb of batch)cb(now)
  }
})
async function load(stage,spawn,pack){
  await page.evaluate(({prefs,run})=>{
    localStorage.setItem('og.district.2.settings',JSON.stringify(prefs))
    localStorage.setItem('og.district.2.run',JSON.stringify(run))
  },{prefs:{...defaults,texPack3d:pack,camera:'retro3d',muted:true,lang:'en',motion:true,quality:2},
    run:{...fresh(),stage,spawn,upgrade:'shell',activeWeapon:'pulse'}})
  await page.reload({timeout:90000})
  await page.evaluate(()=>{
    window.tickFrame(false)
    document.querySelector('[data-do=start]').click()
    if(window.ogRead.mode==='talk'){
      window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyQ'}))
      window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyQ'}))
    }
    window.tickFrame(false)
    const c=document.createElement('canvas')
    c.width=960;c.height=540
    const pen=c.getContext('2d')
    window.captureFrame=()=>{
      pen.drawImage(document.querySelector('#world3d'),0,0,960,540)
      pen.drawImage(document.querySelector('#fx-overlay'),0,0,960,540)
      return c.toDataURL('image/jpeg',.94).split(',')[1]
    }
  })
  assert.equal(await page.evaluate(()=>window.ogRead.mode),'play')
}
const clip=(name,source,start,end)=>{
  const frames=source.slice(Math.max(0,start),end)
  assert(frames.length>=8,name)
  execFileSync('ffmpeg',['-loglevel','error','-y','-framerate','24','-f','image2pipe','-vcodec','mjpeg','-i','-',
    '-c:v','libx264','-threads','2','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',dir+'/'+name+'.mp4'],
    {input:Buffer.concat(frames)})
  console.log(name,frames.length,'frames')
}
async function battle(stage,spawn,pack='realistic'){
  await load(stage==='miss'?'rook':stage==='light'?'trial':stage,spawn,pack)
  const frames=[],events=[],snaps={},record=pack==='realistic',boss=['arena','sentinel'].includes(stage)
  const label=stage==='arena'?'warden':stage
  for(let j=0;j<(boss?700:stage==='miss'?32:stage==='light'?36:167);j++){
    const result=await page.evaluate(({stage,j,record})=>{
      const s=window.ogRead,p=s.p,dist=e=>Math.hypot(e.x-p.x,e.y-p.y)
      const e=s.foes.sort((a,b)=>dist(a)-dist(b))[0]
      const keys=[]
      if(stage==='trial'&&j===1||e?.boss&&j===16)for(let i=0;i<5;i++)keys.push('BracketRight')
      if(stage==='trial'&&j===55||e?.boss&&j===28)keys.push('KeyR')
      if(e?.boss&&j===80)for(let i=0;i<3;i++)keys.push('BracketRight')
      if(stage==='miss'&&j===7)keys.push('KeyK')
      if(e){
        const dx=e.x-p.x,dy=e.y-p.y,d=dist(e)
        const steer=limit=>{
          if(Math.abs(dx)>limit)keys.push(dx>0?'KeyD':'KeyA')
          if(Math.abs(dy)>limit)keys.push(dy>0?'KeyS':'KeyW')
        }
        if(stage==='light'){
          if(j<11&&d>40)steer(8)
          else if(j===12)keys.push('KeyK')
          if(j===9)for(let i=0;i<5;i++)keys.push('BracketRight')
        }else if(!e.boss){
          if(!p.swing&&d<42&&e.charge>0)keys.push('KeyK')
          else if(!p.swing&&d<49&&!e.charge)keys.push(j>40&&p.stamina>25&&!p.heavyCd?'KeyL':'KeyK')
          else if(!p.swing&&s.bolts.some(b=>!b.good&&dist(b)<47))keys.push('KeyK')
          else if(j>72&&d>42)steer(10)
        }else if(!s.bossShift){
          if(d>48)steer(12)
          if(e.warning<=0&&e.charge<=0){
            if(!p.swing&&e.shift<=0&&d<52)keys.push(p.stamina>42&&!p.specialCd?'KeyU':p.stamina>25&&!p.heavyCd?'KeyL':'KeyK')
            keys.push('KeyJ')
          }
        }
      }
      const fire=(kind,code)=>window.dispatchEvent(new KeyboardEvent(kind,{code,cancelable:true}))
      for(const k of keys)fire('keydown',k)
      window.tickFrame()
      for(const k of keys)fire('keyup',k)
      const a=window.ogRead,b=a.foes.find(f=>f.boss)
      const phase=b?.phase||0
      return {image:record?window.captureFrame():null,keys,phase,pose:a.pose.pose,mode:a.mode,health:a.p.hp,
        counts:a.impact.counts,hit:a.impact.active,shift:!!a.bossShift,warn:b?.warning,attack:b?.release,
        camera:b?[a.cam.view3d,b.x,b.y,b.hp,a.tod]:null,pack:a.render3d.texPack,active:a.render3d.active}
    },{stage,j,record})
    const {image,...ev}=result
    if(ev.mode!=='play')break
    assert.equal(ev.pack,pack);assert(ev.active)
    if(record)frames.push(Buffer.from(image,'base64'))
    events.push(ev)
    if(ev.phase&&ev.warn>0&&ev.warn<.52&&!snaps[ev.phase]){
      snaps[ev.phase]=[j,ev.camera]
      await page.screenshot({path:dir+'/'+label+'-p'+ev.phase+'-'+pack+'.png'})
      console.log(label,ev.phase,pack,j,ev.health)
    }
    if(ev.phase===3&&snaps[3]&&j>snaps[3][0]+29)break
  }
  const name=label+'-'+pack
  writeFileSync(dir+'/'+name+'.json',JSON.stringify({snaps,events}))
  console.log(name,events.length,events.at(-1)?.counts)
  if(boss){
    for(const phase of [1,2,3]){
      assert(snaps[phase],name+' phase '+phase)
      if(record){
        const j=snaps[phase][0]
        clip(label+'-p'+phase,frames,Math.max(0,j-21),j+29)
      }
    }
    const prev=dir+'/'+label+'-realistic.json'
    if(!record&&existsSync(prev))assert.deepEqual(snaps,JSON.parse(readFileSync(prev)).snaps)
  }else if(stage==='miss'){
    assert(events.some(e=>e.pose==='strike'))
    assert(events.every(e=>!e.hit&&Object.values(e.counts).every(n=>n===0)))
    clip('miss',frames,0,frames.length)
  }else{
    const shot=(name,i,pre=14,post=15)=>{
      assert(i>=0,name)
      clip(name,frames,i-pre,i+post)
    }
    if(stage==='light'){
      shot('normal-hit',events.findIndex(e=>e.hit?.kind==='light'&&!e.counts.parry))
      return
    }
    shot('parry',events.findIndex(e=>e.hit?.kind==='parry'))
    shot('enemy-attack',events.findIndex(e=>e.health<events[0].health),28,10)
    shot('heavy-combo',events.findIndex(e=>e.keys.includes('KeyL')&&e.hit),20,27)
  }
}
try{
  await page.goto(url)
  console.log(browser.version(),await page.locator('script[src]').first().getAttribute('src'))
  for(const [stage,pos] of Object.entries({miss:[710,493],light:[714,528],trial:[714,528],arena:[1470,612],sentinel:[1120,232]})){
    if(process.env.ONLY&&!stage.match(process.env.ONLY))continue
    await battle(stage,pos)
    if(stage==='arena'||stage==='sentinel')await battle(stage,pos,'classic')
  }
  assert.deepEqual(errors,[])
  console.log('PASS clips screens and events')
}finally{await browser.close()}
