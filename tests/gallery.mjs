// Reproducible screenshot fixtures rendered by the compiled game in isolated Chrome profiles.
import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import {fresh,defaults} from '../src/save.ts'
const batch=process.argv[2]
if(!['before','after'].includes(batch))throw Error('Use before or after')
const folder='qa-output/astra-visual-20261229/'+batch
mkdirSync(folder,{recursive:true})
const samples=[
  ['estate','promise',[394,287],'cinematic'],
  ['estate-wide','promise',[394,287],'exploration'],
  ['garden','promise',[619,325],'cinematic'],
  ['market','promise',[1960,610],'exploration'],
  ['bridge','promise',[974,735],'cinematic'],
  ['falls','promise',[1050,1484],'exploration'],
  ['evening','scout',[394,287],'cinematic'],
  ['night','brief',[394,287],'cinematic'],
  ['portrait','promise',[394,287],'cinematic'],
  ['combat','trial',[714,528],'cinematic']
]
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
try{
  for(const [name,stage,spawn,camera] of samples){
    const page=await browser.newPage({viewport:{width:1280,height:720}})
    const run={...fresh(),stage,spawn}
    const settings={...defaults,camera,motion:false,muted:true,type:false}
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.addInitScript(({run,settings})=>{
      localStorage.setItem('og.district.2.run',JSON.stringify(run))
      localStorage.setItem('og.district.2.settings',JSON.stringify(settings))
    },{run,settings})
    await page.goto((process.env.URL||'http://127.0.0.1:46129/')+'?qa=1')
    await page.locator('[data-do=start]').click()
    if(name==='portrait'){await page.keyboard.press('Enter')}
    else if(await page.locator('.talk').count())await page.keyboard.press('KeyQ')
    await page.evaluate(()=>document.fonts.ready)
    await page.waitForTimeout(520)
    await page.screenshot({path:folder+'/'+name+'.png'})
    if(errors.length)throw Error(errors.join(', '))
    console.log(name,await page.evaluate(()=>window.ogRead.mode))
    await page.close()
  }
}finally{await browser.close()}
