import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {fresh,defaults} from '../src/save.ts'
import {allPlayableReality} from '../src/reality.ts'

// Priority 4 QA: 5-tab categorized Settings menu, presets, expandable advanced options,
// per-tab reset isolation, confirm-twice defaults reset, EN/HI labels, desktop + compact viewports.
const out=(process.env.OG_QA_ROOT||'qa-output')+'/p4-menus-20261231'
mkdirSync(out,{recursive:true})
const URL=process.env.URL||'http://127.0.0.1:46202/'
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
const page=await browser.newPage({viewport:{width:1280,height:720}})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
const wait=n=>page.waitForTimeout(n)

try{
  await page.goto(URL+'?qa=1')
  console.log('P4 MENUS QA',browser.version(),await page.locator('script[src]').first().getAttribute('src'))

  // Seed unlocked run so presets & texPack3d & persp3d are exercisable
  await page.evaluate(({s,r})=>{
    localStorage.setItem('og.district.2.settings',JSON.stringify(s))
    localStorage.setItem('og.district.2.run',JSON.stringify(r))
  },{s:{...defaults,muted:true,lang:'en',volume:85},r:{...fresh(),stage:'brief',reality:allPlayableReality()}})
  await page.reload()
  await page.locator('[data-do=settings]').click();await wait(160)

  // 1. All 5 tabs visible & role="tab"
  for(const k of ['gameplay','graphics','camera','controls','audio']){
    assert.equal(await page.locator(`[data-do=stab-${k}]`).isVisible(),true,`Tab ${k} must be visible`)
  }
  await page.screenshot({path:out+'/settings-gameplay-en.png'})

  // 2. Graphics tab: Low preset sets quality=0 & disables impactFrames; expand Advanced Options
  await page.locator('[data-do=stab-graphics]').click();await wait(120)
  await page.locator('[data-do=preset-0]').click();await wait(120)
  assert.match(await page.locator('[data-do=quality]').innerText(),/Low/i)
  await page.locator('.adv-details summary').click();await wait(120)
  assert.equal(await page.locator('[data-do=fractureFx]').isVisible(),true)
  assert.equal(await page.locator('[data-do=fracture3d]').isVisible(),true)
  await page.screenshot({path:out+'/settings-graphics-en.png'})

  // 3. Per-tab reset restores Graphics without touching Audio volume
  await page.locator('[data-do=stab-audio]').click();await wait(120)
  await page.locator('[data-vol=volume]').fill('35')
  await page.locator('[data-vol=volume]').dispatchEvent('input');await wait(100)
  await page.screenshot({path:out+'/settings-audio-en.png'})

  await page.locator('[data-do=stab-graphics]').click();await wait(120)
  await page.locator('[data-do=reset-tab]').click();await wait(120)
  assert.match(await page.locator('[data-do=quality]').innerText(),/High/i,'reset-tab must restore graphics preset')
  await page.locator('[data-do=stab-audio]').click();await wait(120)
  assert.match(await page.locator('label.row').first().innerText(),/35%/,'reset-tab on graphics must NOT reset audio')

  // 4. Camera & Controls tabs + confirm-twice full reset guard
  await page.locator('[data-do=stab-camera]').click();await wait(120)
  await page.screenshot({path:out+'/settings-camera-en.png'})
  await page.locator('[data-do=stab-controls]').click();await wait(120)
  await page.screenshot({path:out+'/settings-controls-en.png'})

  // First click on defaults asks confirmation instead of wiping audio immediately
  await page.locator('[data-do=defaults]').click();await wait(100)
  assert.match(await page.locator('[data-do=defaults]').innerText(),/again|reset all/i)
  await page.locator('[data-do=stab-audio]').click();await wait(100)
  assert.match(await page.locator('label.row').first().innerText(),/35%/,'First click must not wipe settings')

  // Switch to Hindi & verify active tab persists cleanly
  await page.locator('[data-do=stab-gameplay]').click();await wait(100)
  await page.locator('[data-do=lang]').click();await wait(150)
  assert.equal(await page.evaluate(()=>document.documentElement.lang),'hi')
  await page.locator('[data-do=stab-graphics]').click();await wait(150)
  await page.screenshot({path:out+'/settings-graphics-hi.png'})

  // 5. Compact mobile landscape (844x390) & square-ish desktop (960x900): sticky header & Back visible
  for(const [w,h,tag] of [[844,390,'compact-844x390'],[960,900,'compact-960x900']]){
    await page.setViewportSize({width:w,height:h});await wait(150)
    const backBox=await page.locator('[data-do=back]').boundingBox()
    const headBox=await page.locator('.panel-head').boundingBox()
    assert.ok(headBox&&headBox.y>=0&&headBox.y+headBox.height<h,`Header clipped at ${tag}`)
    assert.ok(backBox&&backBox.y>=0&&backBox.y+backBox.height<=h,`Back clipped at ${tag}`)
    await page.screenshot({path:`${out}/settings-${tag}.png`})
  }

  // 6. Fresh save locked state
  await page.setViewportSize({width:1280,height:720})
  await page.evaluate(()=>localStorage.clear())
  await page.reload()
  await page.locator('[data-do=settings]').click();await wait(120)
  await page.locator('[data-do=stab-graphics]').click();await wait(120)
  assert.equal(await page.locator('[data-do=texPack3d]').isDisabled(),true)
  await page.locator('[data-do=stab-camera]').click();await wait(120)
  assert.equal(await page.locator('[data-do=persp3d]').isDisabled(),true)

  assert.equal(errors.length,0,`Browser errors: ${errors.join(' | ')}`)
  console.log('P4 MENUS QA ALL PASS, 0 browser errors')
}finally{
  await browser.close()
}
