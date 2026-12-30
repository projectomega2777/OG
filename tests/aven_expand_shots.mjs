import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {fresh,defaults} from '../src/save.ts'

const phase=process.argv[2]||'before'
assert.ok(['before','after','roster'].includes(phase))
const out='qa-output/aven-expand-20261230/'+phase
mkdirSync(out,{recursive:true})
const url=(process.env.URL||'http://127.0.0.1:46151/')+'?qa=1'
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
const page=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'no-preference'})
const errors=[],key=page.keyboard
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
const read=()=>page.evaluate(()=>window.ogRead)
const shot=name=>page.screenshot({path:out+'/'+name+'.png'})

async function stage(id,x,y,camera='retro3d',lang='en',room=''){
  await page.evaluate(({settings,run})=>{
    localStorage.setItem('og.district.2.settings',JSON.stringify(settings))
    localStorage.setItem('og.district.2.run',JSON.stringify(run))
  },{settings:{...defaults,muted:true,camera,lang},run:{...fresh(),stage:id,spawn:[x,y],room}})
  await page.reload()
  await page.locator('[data-do=start]').click()
  await page.waitForFunction(()=>['talk','play'].includes(window.ogRead?.mode),null,{timeout:10000})
  if((await read()).mode==='talk')await key.press('KeyQ')
  await page.waitForFunction(()=>window.ogRead.mode==='play'&&window.ogRead.t>=0.7,null,{timeout:10000})
  await page.waitForTimeout(260)
}

async function measureFps(label,ms=1600){
  const res=await page.evaluate(ms=>new Promise(resolve=>{
    const ticks=[]
    const t0=performance.now()
    const step=()=>{
      const now=performance.now()
      ticks.push(now)
      if(now-t0>=ms){
        const deltas=ticks.slice(1).map((v,i)=>v-ticks[i]).sort((a,b)=>a-b)
        resolve({
          fps:Number((1000*deltas.length/(ticks.at(-1)-ticks[0])).toFixed(1)),
          p50:Number((deltas[Math.floor(deltas.length*.5)]||0).toFixed(1)),
          p95:Number((deltas[Math.floor(deltas.length*.95)]||0).toFixed(1)),
          samples:deltas.length
        })
        return
      }
      requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }),ms)
  console.log('FPS',label,res)
  return {label,...res}
}

try{
  await page.goto(url)
  const perf=[]
  const core=[
    ['estate','promise',394,287,'en'],
    ['garden','promise',630,350,'en'],
    ['market','promise',1954,635,'hi'],
    ['river','promise',960,400,'en'],
    ['bridge','promise',892,305,'en'],
    ['night','brief',394,287,'en']
  ]
  for(const [name,id,x,y,lang] of core){
    for(const [tag,cam] of [['2d','exploration'],['25d','cinematic'],['3d','retro3d']]){
      await stage(id,x,y,cam,lang)
      await shot(name+'-'+tag)
      if(name==='estate'||name==='market')perf.push(await measureFps(name+'-'+tag))
    }
  }
  if(phase==='after'){
    const extra=[
      ['windmill','promise',2760,575,'en'],
      ['greenhouse','promise',3240,560,'en'],
      ['tavern','promise',3180,1095,'en'],
      ['chapel','promise',3340,1980,'en'],
      ['residential','promise',520,1960,'en'],
      ['south-bridge','promise',890,1720,'en'],
      ['gatehouse','promise',1440,2315,'en']
    ]
    for(const [name,id,x,y,lang] of extra){
      for(const [tag,cam] of [['2d','exploration'],['25d','cinematic'],['3d','retro3d']]){
        await stage(id,x,y,cam,lang)
        await shot(name+'-'+tag)
      }
      perf.push(await measureFps(name+'-3d'))
    }
    // Capture enlarged District Map overview (M) showing expanded Aven!
    await stage('promise',1500,1150,'exploration','en')
    await key.press('KeyM')
    await page.waitForFunction(()=>window.ogRead.mode==='atlas')
    await page.waitForTimeout(300)
    await shot('district-map-after')
    await key.press('KeyM')
    // Capture Windmill interior cutaway check
    await stage('promise',288,255,'retro3d','en','Windmill')
    await shot('windmill-interior-3d')
  }
  writeFileSync(out+'/perf.json',JSON.stringify(perf,null,2))
  assert.deepEqual(errors,[])
  console.log('DONE',phase,perf.length,'perf samples, 0 browser errors')
}finally{await browser.close()}
