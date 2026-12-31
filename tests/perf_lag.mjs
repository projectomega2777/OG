import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
import {fresh,defaults} from '../src/save.ts'
import {allPlayableReality} from '../src/reality.ts'

// Real movement-lag & frame-pacing profiler across Aven streets, HQ, Neris & all 5 earned views.
const out=process.env.OG_QA_ROOT||'qa-output/polish-20261231'
mkdirSync(out,{recursive:true})
const URL=process.env.URL||'http://127.0.0.1:46202/'
const TAG=process.env.TAG||'before'
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
const page=await browser.newPage({viewport:{width:1280,height:720}})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})

async function probe(name,settings,run,actions=[['KeyD',600],['ShiftLeft+KeyW',600],['KeyA+KeyS',500]]){
  await page.evaluate(({s,r})=>{
    localStorage.setItem('og.district.2.settings',JSON.stringify(s))
    localStorage.setItem('og.district.2.run',JSON.stringify(r))
  },{s:{...defaults,muted:true,lang:'en',...settings},r:{...fresh(),reality:allPlayableReality(),...run}})
  await page.reload()
  await page.locator('[data-do=start]').click()
  await page.waitForFunction(()=>['talk','play'].includes(window.ogRead?.mode))
  if((await page.evaluate(()=>window.ogRead.mode))==='talk')await page.keyboard.press('KeyQ')
  await page.waitForFunction(()=>window.ogRead?.mode==='play'&&window.ogRead.t>0.25)
  await page.waitForTimeout(450)
  await page.evaluate(()=>{
    window.__dts=[];let prev=performance.now()
    window.__stop=false
    const f=now=>{window.__dts.push(now-prev);prev=now;if(!window.__stop)requestAnimationFrame(f)}
    requestAnimationFrame(f)
  })
  // Measure input-to-motion latency on first KeyD press
  const x0=await page.evaluate(()=>window.ogRead.p.x)
  const tDown=Date.now()
  await page.keyboard.down('KeyD')
  await page.waitForFunction(a=>Math.abs(window.ogRead.p.x-a)>2,x0,{timeout:3000})
  const inputLatencyMs=Date.now()-tDown
  await page.keyboard.up('KeyD')
  for(const [combo,ms] of actions){
    const keys=combo.split('+')
    for(const k of keys)await page.keyboard.down(k)
    await page.waitForTimeout(ms)
    for(const k of keys)await page.keyboard.up(k)
  }
  const dts=await page.evaluate(()=>{window.__stop=true;return window.__dts.slice(2)})
  const s=[...dts].sort((a,b)=>a-b)
  const avg=dts.reduce((a,b)=>a+b,0)/Math.max(1,dts.length)
  const res={
    name,frames:dts.length,fps:Math.round(1000/avg*10)/10,
    p50:+s[Math.floor(s.length*.5)].toFixed(1),
    p95:+s[Math.floor(s.length*.95)].toFixed(1),
    max:+s[s.length-1].toFixed(1),
    over33:dts.filter(x=>x>33.3).length,
    over50:dts.filter(x=>x>50).length,
    inputLatencyMs
  }
  console.log(JSON.stringify(res))
  return res
}

try{
  await page.goto(URL+'?qa=1')
  const baseRun={stage:'return',spawn:[394,338]}
  const results=[
    await probe('aven-2d',{camera:'exploration'},baseRun),
    await probe('aven-25d',{camera:'cinematic'},baseRun),
    await probe('aven-3d-classic',{camera:'retro3d',texPack3d:'classic',persp3d:'third'},baseRun),
    await probe('aven-3d-realistic',{camera:'retro3d',texPack3d:'realistic',persp3d:'third'},baseRun),
    await probe('aven-fpp-realistic',{camera:'retro3d',texPack3d:'realistic',persp3d:'first'},baseRun),
    await probe('aven-hq-f1-real',{camera:'retro3d',texPack3d:'realistic',persp3d:'third'},{...baseRun,room:'Command HQ',spawn:[288,225]}),
    await probe('neris-3d-real',{camera:'retro3d',texPack3d:'realistic',persp3d:'third'},{stage:'extraction',spawn:[1440,1410]})
  ]
  writeFileSync(`${out}/perf-${TAG}.json`,JSON.stringify({tag:TAG,bundle:await page.locator('script[src]').first().getAttribute('src'),errors,results},null,2))
  console.log('ERRORS:',errors.length)
}finally{await browser.close()}
