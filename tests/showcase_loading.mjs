import {browser,page,read,key,check,shot,save,bundle} from './flight_base.mjs'
import {defaults,fresh} from '../src/save.ts'
import {allPlayableReality} from '../src/reality.ts'
import assert from 'node:assert/strict'

try{
  // Isolated test profile. Exercise the shipped title screen and let the real
  // worker finish after cancellation, so a stale callback cannot resume play.
  await page.evaluate(({settings,run})=>{
    localStorage.setItem('og.district.2.settings',JSON.stringify(settings))
    localStorage.setItem('og.district.2.run',JSON.stringify(run))
  },{settings:{...defaults,camera:'retro3d',persp3d:'first',texPack3d:'realistic',muted:true},
    run:{...fresh(),stage:'lift',spawn:[341,464],reality:allPlayableReality()}})
  await page.reload()
  const start=page.locator('[data-do=start]')
  await start.click()
  await page.locator('.prep progress').waitFor({state:'visible',timeout:8000})
  await shot('preparation')
  await key.down('KeyW')
  const when=performance.now()
  await key.press('Escape')
  await start.waitFor()
  const cancel=performance.now()-when
  await key.up('KeyW')
  await page.waitForFunction(()=>performance.getEntriesByType('measure').some(e=>e.name.includes('worker')),null,{timeout:60000})
  assert.equal((await read()).mode,'title')
  const then=performance.now()
  await start.click()
  await page.waitForFunction(()=>window.ogRead.mode==='play'&&window.ogRead.render3d.active)
  const resume=performance.now()-then
  await page.waitForTimeout(800)
  const s=await read()
  assert.deepEqual([s.p.x,s.p.y,s.p.vx,s.p.vy],[341,464,0,0])
  assert.equal(s.render3d.texPack,'realistic')
  const result={bundle,cancelMs:Math.round(cancel),preparedResumeMs:Math.round(resume),x:s.p.x,y:s.p.y}
  save('preparation',result)
  console.log('PASS Escape while preparing, stay on title, resume without drift',result)
  check()
}finally{await browser.close()}
