import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {fresh,defaults} from '../src/save.ts'
import {outside,exterior} from '../src/world.ts'
const mode=process.argv[2]||'views',before=mode==='before'
const root='qa-output/realistic-20261231'
const out=root+'/'+mode
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
const page=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'no-preference'})
const errors=[],key=page.keyboard,read=()=>page.evaluate(()=>window.ogRead)
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
const shot=async name=>{
  // The real-time CSS arrival fade can still be running after the simulated clock advances.
  await page.evaluate(async()=>{
    const canvas=document.querySelector('#world3d')
    await Promise.all(canvas.getAnimations().filter(a=>a.animationName==='arrival').map(a=>a.finished))
    if(getComputedStyle(canvas).filter!=='none')throw Error('Arrival exposure has not settled')
  })
  await page.screenshot({path:out+'/'+name+'.png'})
}
const wait=ms=>page.waitForTimeout(ms)
const frames=(n=3)=>page.evaluate(n=>new Promise(done=>{
  function tick(){if(--n>0)requestAnimationFrame(tick);else done()}
  requestAnimationFrame(tick)
}),n)
async function start(stage,spawn,pack='realistic',settings={},run={},manual=false){
  await page.evaluate(({settings,run})=>{
    localStorage.setItem('og.district.2.settings',JSON.stringify(settings))
    localStorage.setItem('og.district.2.run',JSON.stringify(run))
  },{settings:{...defaults,muted:true,lang:'en',camera:'retro3d',texPack3d:pack,motion:false,...settings},
    run:{...fresh(),stage,spawn,...run}})
  await page.reload()
  if(manual){
    await page.evaluate(()=>{
      window.advance()
      document.querySelector('[data-do=start]').click()
    })
    if((await read()).mode==='talk')await key.press('KeyQ')
    await page.evaluate(()=>{for(let i=0;i<12;i++)window.advance()})
    assert.equal((await read()).mode,'play')
  }else{
    await page.locator('[data-do=start]').click()
    await page.waitForFunction(()=>['play','talk'].includes(window.ogRead.mode))
    if((await read()).mode==='talk')await key.press('KeyQ')
    await page.waitForFunction(()=>window.ogRead.mode==='play'&&window.ogRead.t>.25)
  }
  const s=await read()
  assert.equal(s.id,stage)
  if(!settings.camera||settings.camera==='retro3d'){
    assert(s.render3d.active);assert.equal(s.render3d.texPack,pack)
  }
}
const turn=async n=>{
  for(let i=0;i<Math.abs(n);i++)await key.press(n>0?'BracketRight':'BracketLeft')
  await frames()
}
const doors=async()=>{
  let visited=0
  for(const [region,stage] of Object.entries({aven:'rook',neris:'witness',veyra:'awakening'})){
    for(const o of outside(region).props.filter(o=>o.kind==='house')){
      const name=o.label
      if(process.env.ONLY&&!name.match(process.env.ONLY))continue
      await start(stage,exterior(o))
      const interact=async room=>{
        const s=await read()
        assert.equal(s.focus?.action,room?'door':'exit',name+JSON.stringify(s.focus))
        await key.press('KeyE')
        await page.waitForFunction(room=>window.ogRead.room===room,room,{timeout:4500})
        await frames()
      }
      await interact(name)
      const slug=name.toLowerCase().replaceAll(' ','-')
      if(!before&&name==='Vale Estate')await shot(slug+'-entry')
      await turn(9)
      const s=await read()
      assert.equal(s.p.x,288);assert.equal(s.p.y,260)
      assert(Math.abs(s.cam.view3d.yaw-1.58)<.02)
      await shot(slug)
      await interact('')
      assert.deepEqual([(await read()).p.x,(await read()).p.y],exterior(o))
      await interact(name)
      await interact('')
      if(!before){
        await interact(name)
        await key.press('KeyR')
        await key.down('KeyW')
        await page.waitForFunction(()=>window.ogRead.p.y<176,null,{timeout:4500})
        await key.up('KeyW')
        await key.press('Minus');await key.press('Minus')
        await frames()
        await shot(slug+'-room')
      }
      console.log('PASS',++visited,region,name,JSON.stringify(s.cam.view3d),s.tod)
    }
  }
  if(!process.env.ONLY)assert.equal(visited,28)
}
const scenes=[
  ['estate','promise',402,337,0],['market','rook',730,450,-1],
  ['river','dispatch',1080,428,2],['falls','rook',1064,269,2],
  ['garden','promise',662,379,0],['night','alarm',412,334,0],
  ['neris','witness',399,401,0],['thalos','relay',705,502,1],
  ['veyra','festival',465,570,0],['port','apron',250,313,0]
]
async function views(){
  // Pin the same input and simulation frames on both builds. Keep real rAF in performance tests.
  await page.addInitScript(()=>{
    let at=0,queue=[]
    window.requestAnimationFrame=cb=>queue.push(cb)
    window.advance=()=>{
      if(!at)at=performance.now()
      at+=1000/30
      const batch=queue
      queue=[]
      for(const cb of batch)cb(at)
    }
  })
  for(const [name,stage,x,y,yaw] of scenes){
    if(process.env.ONLY&&!name.match(process.env.ONLY))continue
    let match
    for(const pack of ['classic','realistic']){
      await start(stage,[x,y],pack,{}, {},true)
      for(let i=0;i<Math.abs(yaw);i++)await key.press(yaw>0?'BracketRight':'BracketLeft')
      await page.evaluate(()=>{for(let i=0;i<3;i++)window.advance()})
      const {cam,p,tod,zone}=await read(), pose=[cam.view3d,p.x,p.y,tod,zone]
      if(match)assert.deepEqual(pose,match)
      match=pose
      await shot(name+'-'+pack)
    }
    console.log(name,JSON.stringify(match))
  }
}
const change=async option=>{
  await key.press('Escape')
  await page.locator('[data-do=settings]').click()
  await page.locator('[data-do='+option+']').click()
  await page.locator('[data-do=back]').click()
  await page.locator('[data-do=resume]').click()
  await frames(4)
}
async function toggle(){
  await start('rook',[401,326],'classic')
  const records=[]
  for(const label of ['off','on','back']){
    if(label!=='off')await change('texPack3d')
    const s=await read(),pack=label==='on'?'realistic':'classic'
    assert.equal(s.render3d.texPack,pack)
    const saved=await page.evaluate(()=>localStorage.getItem('og.district.2.run'))
    const checkpoint={saved,stage:s.id,room:s.room,camera:s.cam.view3d,x:s.p.x,y:s.p.y,hp:s.p.hp,active:s.activeWeapon}
    if(records.length)assert.deepEqual(checkpoint,records[0].checkpoint)
    records.push({pack,checkpoint})
    await shot(label)
  }
  writeFileSync(out+'/state.json',JSON.stringify(records,null,2))
  console.log('OFF/ON/OFF preserves the serialized run byte for byte, including quests, spawn, loadout and camera pose')
  for(const pack of ['realistic','classic']){
    await change('texPack3d')
    await page.reload()
    await page.locator('[data-do=start]').click()
    await page.waitForFunction(pack=>window.ogRead.render3d.active&&window.ogRead.render3d.texPack===pack,pack)
    assert.equal((await read()).texPack3d,pack)
    console.log('restored',pack)
  }
}
async function portraits(){
  const names=['NICRIS','Lina','Jan','Ivara','Rook','Sol','Sera','Tala','Bram','Nera','Vey','Miller','Gardener','Innkeeper','Carpenter','Guard','Artisan','Florist','Porter','Scholar','Ranger','Resident','Survivor','Dock operator']
  await start('promise',[630,352],'classic')
  for(const pack of ['classic','realistic']){
    if(pack==='realistic')await change('texPack3d')
    else for(let i=0;i<3;i++)await key.press('Equal')
    await frames()
    await shot('nicris-lina-'+pack)
    for(let i=0;i<names.length;i+=10){
      const data=await page.evaluate(n=>window.ogRenderLineup3D(n),names.slice(i,i+10))
      writeFileSync(out+'/faces-'+i+'-'+pack+'.png',Buffer.from(data.split(',')[1],'base64'))
    }
  }
  await start('rook',[394,257],'classic')
  await key.press('KeyE')
  await page.waitForFunction(()=>window.ogRead.room==='Vale Estate')
  await turn(9)
  await shot('door-classic')
  for(const mode of ['exploration','cinematic']){
    await key.press('KeyC')
    await frames()
    assert.equal((await read()).cam.mode,mode)
    await shot('door-'+mode)
  }
}
async function bench(){
  await start('rook',[730,450],'classic',{motion:true})
  const rows=[]
  const measure=async name=>{
    await frames(22)
    const s=await read()
    const times=await page.evaluate(()=>new Promise(resolve=>{
      const dt=[]
      let prev,first
      function sample(t){
        if(prev!==undefined)dt.push(t-prev)
        else first=t
        prev=t
        if(t-first>=4000)resolve(dt)
        else requestAnimationFrame(sample)
      }
      requestAnimationFrame(sample)
    }))
    const sorted=[...times].sort((a,b)=>a-b)
    const sum=times.reduce((a,b)=>a+b,0),max=sorted.at(-1)
    const row={name,view:s.cam.mode,quality:s.render3d.texQuality,buffer:s.render3d.active?[s.render3d.w,s.render3d.h]:[s.cam.width,s.cam.height],
      frames:times.length,meanFPS:1000*times.length/sum,minInstantFPS:1000/max,p50:sorted[Math.floor(times.length*.5)],p95:sorted[Math.floor(times.length*.95)],max,over33:times.filter(t=>t>33.34).length}
    console.log(JSON.stringify(row))
    rows.push({...row,times})
    writeFileSync(out+'/bench.json',JSON.stringify(rows,null,2))
  }
  await measure('Classic High')
  for(const view of ['exploration','cinematic','retro3d']){
    await key.press('KeyC');await wait(750)
    assert.equal((await read()).cam.mode,view)
    if(view!=='retro3d')await measure(view)
  }
  const t=Date.now()
  await change('texPack3d')
  console.log('First Settings switch including menu and texture generation ms',Date.now()-t)
  for(const [i,tier] of [[2,'High'],[0,'Low'],[1,'Medium']]){
    if(i!==2)await change('quality')
    const s=await read()
    assert.equal(s.render3d.texPack,'realistic')
    assert.equal(s.render3d.texQuality,i)
    await measure('Realistic '+tier)
  }
}
try{
  await page.goto((process.env.URL||(before?'http://127.0.0.1:46201/':'http://127.0.0.1:46202/'))+'?qa=1')
  console.log(mode,browser.version(),await page.locator('script[src]').first().getAttribute('src'))
  if(before||mode==='doors')await doors()
  else if(mode==='views'||mode==='baseline-scenes')await views()
  else if(mode==='bench')await bench()
  else if(mode==='toggle')await toggle()
  else if(mode==='portraits')await portraits()
  else throw Error(mode)
  assert.deepEqual(errors,[])
  console.log('PASS',mode,'zero browser errors')
}finally{await browser.close()}
