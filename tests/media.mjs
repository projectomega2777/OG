// Build an isolated copy with a deliberately undecodable C01. No creator assets are touched.
import {cpSync, mkdirSync, mkdtempSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {outside,xy} from '../src/world.ts'
import {distance,route} from '../src/physics.ts'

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
async function walkToLina(page){
  const m=outside('aven'),key=page.keyboard,held=new Set()
  const hold=async(...keys)=>{
    for(const k of held)if(!keys.includes(k)){await key.up(k);held.delete(k)}
    for(const k of keys)if(k&&!held.has(k)){await key.down(k);held.add(k)}
  }
  for(let i=0;i<320;i++){
    const s=await page.evaluate(()=>({p:window.ogRead.p,focus:window.ogRead.focus}))
    if(s.focus?.action==='use'){await hold();return}
    const [a,b]=route(m,s.p,{x:660,y:313}).find(q=>distance(s.p,xy(q))>12)||[660,313]
    await hold(Math.abs(a-s.p.x)>3&&(a>s.p.x?'KeyD':'KeyA'),Math.abs(b-s.p.y)>3&&(b>s.p.y?'KeyS':'KeyW'))
    await page.waitForTimeout(38)
  }
  await hold();throw Error('Could not reach Lina')
}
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
    // Satisfy opening morning prerequisites in staged save so C01 outro fallback can trigger at Lina.
    await page.evaluate(()=>{
      const run={version:2,stage:'promise',hard:false,elapsed:0,deaths:0,score:0,saved:0,kills:0,medals:[],
        packets:0,upgrade:'',relic:false,done:false,spawn:[620,313],room:'',finds:[],
        loadout:{blade:'pulse',power:'null',look:'envoy'},board:false,orders:[],unlockedBlades:['pulse'],
        visited:['aven'],activeWeapon:'sidearm',seenScenes:[],tasks:[],tutSteps:[],
        watered:['plot-west','plot-south','plot-seedling'],parcel:'tala',observed:false,
        watchtowerChecked:false,supplies:[],inspected:['estate-seal']}
      localStorage.setItem('og.district.2.run',JSON.stringify(run))
    })
    await page.reload()
    await page.locator('[data-do=start]').click()
    await page.waitForFunction(()=>window.ogRead?.mode==='talk')
    await page.keyboard.press('KeyQ')
    await page.waitForFunction(()=>window.ogRead?.mode==='play')
    await walkToLina(page)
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
