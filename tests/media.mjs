// Build an isolated copy with a deliberately undecodable C01. No creator assets are touched.
import {cpSync, mkdirSync, mkdtempSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const base=resolve('qa-output')
mkdirSync(base,{recursive:true})
const root=mkdtempSync(join(base,'media-'))
for(const name of ['src','index.html','docs/04-Demo-Dialogue-Script.md']){
  cpSync(name,join(root,name),{recursive:true})
}
mkdirSync(join(root,'assets/cutscenes'),{recursive:true})
writeFileSync(join(root,'assets/cutscenes/C01_aven_garden.mp4'),'intentionally invalid test fixture')
const server=await createServer({root,cacheDir:join(root,'.vite'),server:{host:'127.0.0.1',port:46173,open:false},configFile:false})
await server.listen()
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
try{
  for(const test of ['skip','error','timeout']){
    const page=await browser.newPage()
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.route('**/C01_aven_garden.mp4*',async route=>{
      if(route.request().resourceType()!=='media'||test==='error')return route.continue()
      // A stalled transfer must never hold the player hostage.
      await new Promise(resolve=>setTimeout(resolve,3500))
      await route.abort().catch(()=>{})
    })
    await page.goto(server.resolvedUrls.local[0]+'?qa=1')
    await page.locator('[data-do=start]').click()
    await page.keyboard.press('KeyQ')
    await page.keyboard.down('KeyS')
    await page.waitForFunction(()=>window.ogRead.p.y>318)
    await page.keyboard.up('KeyS')
    await page.keyboard.down('KeyD')
    await page.waitForFunction(()=>window.ogRead.focus?.action==='use')
    await page.keyboard.up('KeyD')
    await page.keyboard.press('KeyE')
    if(test!=='error')await page.locator('#cinema').waitFor({state:'visible',timeout:1800})
    const before=Date.now()
    if(test==='skip')await page.locator('#cinema button').click()
    await page.waitForFunction(()=>window.ogRead.mode==='talk',null,{timeout:5500})
    assert.equal(await page.evaluate(()=>window.ogRead.line),'01.3')
    const elapsed=Date.now()-before
    if(test==='skip')assert.ok(elapsed<1200)
    if(test==='timeout')assert.ok(elapsed>2000)
    assert.deepEqual(errors,[])
    console.log('PASS C01',test,elapsed+' ms, resumed at line 01.3')
    await page.close()
  }
}finally{await browser.close();await server.close()}
