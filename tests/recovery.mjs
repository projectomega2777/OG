import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
mkdirSync('qa-output',{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
const page=await browser.newPage({viewport:{width:1366,height:768}})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
const key=page.keyboard
const read=()=>page.evaluate(()=>window.ogRead)
const click=id=>page.locator('[data-do="'+id+'"]').click()
const snap=async name=>{
  await page.waitForTimeout(340)
  await page.screenshot({path:'qa-output/'+name+'.png'})
}
try{
  await page.goto((process.env.URL||'http://127.0.0.1:46129/')+'?qa=1')
  await click('settings')
  await click('key-jump')
  await key.press('KeyX')
  await click('large');await click('motion');await click('quality');await click('type')
  await snap('accessibility')
  await key.press('Escape');await click('start')
  assert.equal((await read()).line,'01.1')
  await key.press('Enter');assert.equal((await read()).line,'01.2')
  await key.press('Enter');await key.down('KeyX');await page.waitForTimeout(150);await key.up('KeyX')
  assert.ok((await read()).p.y<240)
  await key.down('KeyD');await page.waitForFunction(()=>window.ogRead.ready)
  await key.up('KeyD');await key.press('KeyE')
  await snap('garden-promise');await key.press('KeyQ')
  assert.equal((await read()).id,'flight')
  await page.reload();await click('start')
  assert.equal((await read()).id,'flight')
  assert.equal((await read()).line,'02.1')
  await key.press('KeyQ');await key.down('KeyD')
  await page.waitForFunction(()=>window.ogRead.mode==='lost')
  await key.up('KeyD');await snap('fall')
  await click('retry')
  let state=await read()
  assert.equal(state.mode,'play');assert.equal(state.run.deaths,1)
  assert.equal(state.p.hp,100);assert.equal(state.p.x,64)
  await key.press('Escape')
  const t=(await read()).t
  await page.waitForTimeout(280);assert.equal((await read()).t,t)
  await click('retry')
  assert.equal((await read()).run.deaths,2)
  await key.press('Tab');assert.equal((await read()).mode,'log')
  await key.press('Tab');await key.press('Escape');await click('home')
  await click('new');await click('home');await click('new');await click('replay')
  state=await read();assert.equal(state.id,'promise');assert.equal(state.run.deaths,0)
  await key.press('KeyQ')
  for(const [width,height] of [[844,390],[960,900],[1920,1080]]){
    await page.setViewportSize({width,height})
    const box=await page.locator('#game').boundingBox()
    assert.ok(box.width<=width+.1&&box.height<=height+.1&&Math.abs(box.width/box.height-16/9)<.002)
  }
  assert.deepEqual(errors,[])
  console.log('PASS',browser.version(),'remap, assist UI, dialogue, reload into flight, pit failure, retry, pause, restart, journal, clean reset, 3 viewport sizes, 0 errors')
}finally{await browser.close()}
