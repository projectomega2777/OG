// Matched before/after screenshot & animation-strip driver for the Final Polish & Playability Pass.
import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import {fresh,defaults} from '../src/save.ts'

const batch=process.argv[2]
if(!['before','after'].includes(batch))throw Error('Use before or after')
const out='qa-output/polish-20261229/'+batch
mkdirSync(out,{recursive:true})

async function open(browser,run,settings){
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
  if(await page.locator('.talk').count())await page.keyboard.press('KeyQ')
  await page.waitForFunction(()=>window.ogRead?.mode==='play')
  await page.waitForTimeout(380)
  return {page,errors}
}

const shots=[
  {name:'01-aven-morning',stage:'promise',spawn:[394,287],cam:'cinematic'},
  {name:'02-aven-morning-wide',stage:'promise',spawn:[394,287],cam:'exploration'},
  {name:'03-aven-evening',stage:'scout',spawn:[394,287],cam:'cinematic'},
  {name:'04-aven-night',stage:'brief',spawn:[394,287],cam:'cinematic'},
  {name:'05-aven-interior',stage:'promise',spawn:[288,180],room:'Vale Estate',cam:'cinematic'},
  {name:'06-aven-melee',stage:'trial',spawn:[714,528],cam:'cinematic',action:'melee'},
  {name:'07-neris',stage:'quay',spawn:[310,545],cam:'exploration'},
  {name:'08-thalos',stage:'relay',spawn:[640,480],cam:'exploration'},
  {name:'09-veyra',stage:'festival',spawn:[460,515],cam:'exploration'},
  {name:'10-port',stage:'apron',spawn:[420,620],cam:'exploration'},
  {name:'11-aven-market-hi',stage:'promise',spawn:[1915,625],cam:'exploration',lang:'hi'},
  {name:'12-aven-anim-strip',stage:'promise',spawn:[394,300],cam:'cinematic',action:'strip'}
]

const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
try{
  for(const s of shots){
    const run={...fresh(),stage:s.stage,spawn:s.spawn,room:s.room||'',unlockedBlades:['pulse','sabre'],activeWeapon:s.action==='melee'?'pulse':'sidearm'}
    const settings={...defaults,camera:s.cam,lang:s.lang||'en',motion:true,muted:true,type:false}
    const {page,errors}=await open(browser,run,settings)
    if(s.action==='melee'){
      await page.keyboard.press('KeyK')
      await page.waitForTimeout(85)
    }else if(s.action==='strip'){
      await page.screenshot({path:out+'/12a-idle.png'})
      await page.keyboard.down('KeyD');await page.waitForTimeout(260)
      await page.screenshot({path:out+'/12b-walk-east.png'})
      await page.keyboard.down('KeyS');await page.waitForTimeout(220)
      await page.screenshot({path:out+'/12c-diag-se.png'})
      await page.keyboard.up('KeyD');await page.keyboard.up('KeyS')
      await page.waitForTimeout(55)
      await page.screenshot({path:out+'/12d-stop-brake.png'})
      await page.keyboard.down('KeyA');await page.waitForTimeout(90)
      await page.screenshot({path:out+'/12e-turn-west.png'})
      await page.keyboard.up('KeyA')
      await page.waitForTimeout(220)
    }
    await page.screenshot({path:out+'/'+s.name+'.png'})
    if(errors.length)throw Error(s.name+': '+errors.join(', '))
    const fpsStart=await page.evaluate(()=>window.ogRead.frames)
    await page.waitForTimeout(500)
    const fpsEnd=await page.evaluate(()=>window.ogRead.frames)
    console.log(s.name,'fps~'+Math.round((fpsEnd-fpsStart)*2))
    await page.close()
  }
  console.log('DONE',batch)
}finally{await browser.close()}
