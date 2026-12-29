// Matched actual-browser before/after showcase:
// NICRIS close/wide, walking/stopping/turning, interacting, melee combat, and all 5 locales.
import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import {fresh,defaults} from '../src/save.ts'

const batch=process.argv[2]
if(!['before','after'].includes(batch))throw Error('Use before or after')
const out='qa-output/visual-v2/'+batch
mkdirSync(out,{recursive:true})

async function setup(browser,run,settings,s={}){
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.addInitScript(({run,settings})=>{
    localStorage.setItem('og.district.2.run',JSON.stringify(run))
    localStorage.setItem('og.district.2.settings',JSON.stringify(settings))
  },{run,settings})
  await page.goto((process.env.URL||'http://127.0.0.1:46129/')+'?qa=1')
  await page.locator('[data-do=start]').click()
  await page.evaluate(()=>document.fonts.ready)
  if(s.action==='portrait'){
    await page.waitForFunction(()=>window.ogRead?.mode==='talk')
    await page.keyboard.press('Enter')
    await page.waitForTimeout(300)
    return {page,errors}
  }
  if(await page.locator('.talk').count())await page.keyboard.press('KeyQ')
  await page.waitForFunction(()=>window.ogRead?.mode==='play')
  await page.waitForTimeout(320)
  return {page,errors}
}

const shots=[
  // Aven character & camera showcase
  {name:'01-aven-close',stage:'promise',spawn:[394,287],cam:'cinematic'},
  {name:'02-aven-wide',stage:'promise',spawn:[394,287],cam:'exploration'},
  {name:'03-aven-portrait',stage:'promise',spawn:[394,287],cam:'cinematic',action:'portrait'},
  {name:'04-aven-walk-turn',stage:'promise',spawn:[394,300],cam:'cinematic',action:'walk'},
  {name:'05-aven-interact-water',stage:'promise',spawn:[276,296],cam:'cinematic',action:'water'},
  {name:'06-aven-melee-fight',stage:'trial',spawn:[714,528],cam:'cinematic',action:'melee'},
  {name:'07-aven-bridge-falls',stage:'promise',spawn:[974,1320],cam:'exploration'},
  {name:'08-aven-interior',stage:'promise',spawn:[288,180],room:'Vale Estate',cam:'cinematic'},
  // All other locales (matched standard!)
  {name:'09-neris-docks',stage:'quay',spawn:[310,545],cam:'exploration'},
  {name:'10-neris-close',stage:'quay',spawn:[310,545],cam:'cinematic'},
  {name:'11-thalos-array',stage:'relay',spawn:[640,480],cam:'exploration'},
  {name:'12-thalos-close',stage:'relay',spawn:[640,480],cam:'cinematic'},
  {name:'13-veyra-festival',stage:'festival',spawn:[460,515],cam:'exploration'},
  {name:'14-veyra-close',stage:'festival',spawn:[460,515],cam:'cinematic'},
  {name:'15-port-evac',stage:'apron',spawn:[420,620],cam:'exploration'},
  {name:'16-port-close',stage:'apron',spawn:[420,620],cam:'cinematic'}
]

const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
try{
  const report=[]
  for(const s of shots){
    const run={...fresh(),stage:s.stage,spawn:s.spawn,room:s.room||'',unlockedBlades:['pulse','sabre'],activeWeapon:s.action==='melee'?'pulse':'sidearm'}
    const settings={...defaults,camera:s.cam,motion:true,muted:true,type:false}
    const {page,errors}=await setup(browser,run,settings,s)
    if(s.action==='portrait'){
      // portrait already open on NICRIS line 01.2!
    }else if(s.action==='walk'){
      await page.keyboard.down('KeyD')
      await page.waitForTimeout(380)
      await page.keyboard.up('KeyD')
      await page.keyboard.down('KeyS')
      await page.waitForTimeout(220)
      await page.screenshot({path:out+'/04b-aven-midstep.png'})
      await page.keyboard.up('KeyS')
      await page.waitForTimeout(160)
    }else if(s.action==='water'){
      await page.keyboard.press('KeyE')
      await page.waitForTimeout(160)
    }else if(s.action==='melee'){
      await page.keyboard.press('KeyK')
      await page.waitForTimeout(90)
    }
    await page.screenshot({path:out+'/'+s.name+'.png'})
    if(errors.length)throw Error(s.name+': '+errors.join(', '))
    const state=await page.evaluate(()=>({mode:window.ogRead.mode,p:window.ogRead.p,zone:window.ogRead.zone,fpsFrames:window.ogRead.frames}))
    report.push({name:s.name,...state})
    console.log(s.name,state.zone,state.mode)
    await page.close()
  }
  console.log('DONE',batch,report.length)
}finally{await browser.close()}
