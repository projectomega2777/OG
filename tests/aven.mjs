import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {fresh,defaults} from '../src/save.ts'
import {allPlayableReality} from '../src/reality.ts'
const out='qa-output/aven-district'
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
const errors=[]
const locations=[
  ['opening',394,287],['garden',732,337,'exploration','rook'],['bridge',950,305],
  ['market',1954,635],['cascade',974,1320],['square',400,748],
  ['angled',394,287,'cinematic'],['dusk',975,308,'exploration','scout'],
  ['watch',1344,1320],['bakery',1950,990],['hall',784,965],['counter',209,331],
]
try{
  const page=await browser.newPage({viewport:{width:1536,height:864}})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.goto((process.env.URL||'http://127.0.0.1:46129/')+'?qa=1')
  for(const [name,x,y,camera='exploration',stage='promise'] of locations){
    if(process.argv.length>2&&!process.argv.slice(2).includes(name))continue
    await page.evaluate(({settings,run})=>{
      localStorage.setItem('og.district.2.settings',JSON.stringify(settings))
      localStorage.setItem('og.district.2.run',JSON.stringify(run))
    },{settings:{...defaults,muted:true,camera,lang:name==='market'?'hi':'en'},run:{...fresh(),stage,spawn:[x,y],reality:allPlayableReality()}})
    await page.reload()
    await page.locator('[data-do=start]').click()
    if(await page.locator('.talk').count())await page.keyboard.press('KeyQ')
    await page.waitForFunction(()=>window.ogRead?.mode==='play')
    await page.evaluate(()=>document.fonts.ready)
    await page.waitForFunction(()=>window.ogRead.t>.65)
    await page.waitForTimeout(1100)
    await page.screenshot({path:out+'/'+name+'.png'})
    const state=await page.evaluate(()=>window.ogRead)
    assert.equal(state.cam.mode,camera)
    assert.equal(state.cam.pitch===1,camera==='exploration')
    assert.deepEqual([state.p.x,state.p.y],[x,y])
    assert.ok(await page.locator('#camera small').isVisible())
    if(name==='opening'){
      await page.keyboard.down('KeyS')
      await page.keyboard.down('KeyD')
      await page.waitForFunction(()=>window.ogRead.p.y>304)
      await page.keyboard.up('KeyS')
      await page.keyboard.up('KeyD')
      const moved=await page.evaluate(()=>window.ogRead.p)
      assert.ok(moved.x>x+8&&moved.y>y+8)
    }
    if(name==='counter'){
      assert.equal(state.focus?.action,'browse')
      await page.keyboard.press('KeyE')
      await page.getByText(/Orchard fruit/).waitFor()
      await page.keyboard.press('KeyC')
      await page.waitForFunction(()=>window.ogRead.cam.width===448)
      const switched=await page.evaluate(()=>window.ogRead)
      assert.equal(switched.id,state.id)
      assert.deepEqual(switched.run.loadout,state.run.loadout)
      assert.deepEqual(switched.run.supplies,state.run.supplies)
      assert.equal(switched.tod,state.tod)
      assert.equal(switched.run.score,state.run.score)
    }
    if(name==='bridge'){
      const start=Date.now()
      await page.waitForTimeout(1500)
      const frames=await page.evaluate(()=>window.ogRead.frames)
      console.log('Bridge FPS sample',Math.round((frames-state.frames)*1000/(Date.now()-start)))
      await page.keyboard.down('KeyD')
      await page.waitForFunction(()=>window.ogRead.p.x>1050)
      await page.keyboard.up('KeyD')
    }
    console.log('PASS',name)
  }
  assert.deepEqual(errors,[])
  console.log(browser.version(),'zero errors')
}finally{await browser.close()}
