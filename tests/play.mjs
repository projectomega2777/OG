import {chromium} from 'playwright-core'
import {mkdirSync,readFileSync} from 'node:fs'
import {chapter} from '../src/data.ts'
import assert from 'node:assert/strict'
const out='qa-output'
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true})
const page=await browser.newPage({viewport:{width:1280,height:720}})
const errors=[],seen=new Set(),durations={}
const story=process.argv.includes('--story'),phases=new Set(),readLines=[]
const script=readFileSync('docs/04-Demo-Dialogue-Script.md','utf8')
const approved=[...script.matchAll(/^[A-Za-z ()\:]+: "(.+)"\r?$/gm)].map(m=>m[1])
const key=page.keyboard,wait=n=>page.waitForTimeout(n),read=()=>page.evaluate(()=>window.ogRead)
const shot=async name=>page.screenshot({path:out+'/'+name+'.png'})
const press=async code=>{await key.press(code);await wait(65)}
const held=new Set()
async function hold(code,yes){
  if(yes&&!held.has(code)){held.add(code);await key.down(code)}
  if(!yes&&held.has(code)){held.delete(code);await key.up(code)}
}
async function stop(){for(const k of held)await hold(k,false)}
page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text())}})
try{
  console.log(browser.version())
  await page.goto((process.env.URL||'http://127.0.0.1:46129/')+'?qa=1')
  await page.waitForFunction(()=>window.ogRead?.frames>4)
  await page.evaluate(()=>document.fonts.ready)
  await wait(350)
  await shot('title')
  await page.locator('[data-do="settings"]').click()
  await wait(350)
  await shot('settings')
  await press('Escape')
  const begin=Date.now(),f0=(await read()).frames
  await press('Enter')
  assert.equal((await read()).mode,'talk')
  await wait(1100);await shot('dialogue')
  if(!story){
    await press('KeyQ')
    assert.equal((await read()).mode,'play')
    await shot('garden')
  }
  if(process.argv.includes('--smoke')){
    await key.down('KeyD');await wait(550);await key.up('KeyD')
    assert.ok((await read()).p.x>100)
    await press('Space');assert.ok((await read()).p.y<256)
    await press('ShiftLeft');assert.ok((await read()).p.cool>0)
    await press('Escape');assert.equal((await read()).mode,'pause')
    await shot('pause');await press('Escape');await press('Tab');await shot('log');await press('Tab')
    await page.setViewportSize({width:900,height:760});await shot('resize')
    await page.reload();await page.waitForSelector('.menu')
    await press('Enter');await press('KeyQ')
    assert.equal((await read()).id,'promise')
    console.log('smoke checks passed')
  }else{
    let last='',changed=begin,retries=0,jumped=0,stuck=0,priorX=0
    while(Date.now()-begin<900000){
      const s=await read()
      if(!s)throw Error('no game state')
      if(s.id!==last){
        await stop()
        if(last)durations[last]=Math.round((Date.now()-changed)*.1)/100
        changed=Date.now();last=s.id;seen.add(last);console.log(last,s.run.elapsed.toFixed(2),s.run.packets,s.run.saved)
        await shot(last)
      }
      if(s.mode!=='play'){
        await stop()
        if(s.mode==='talk'&&story){
          const words=approved[readLines.length]
          assert.ok(words,s.line)
          await page.waitForFunction(w=>document.querySelector('.talk p')?.textContent===w,words,{timeout:5000})
          if(['01.5','03.1','04.5','07.9','10.6','11.1','11.10','12.2','12.6','12.8','12.12'].includes(s.line))await shot('line-'+s.line)
          readLines.push(s.line)
          await press('Enter')
        }
        else if(s.mode==='talk')await press('KeyQ')
        else if(s.mode==='upgrade')await press('Enter')
        else if(s.mode==='lost'){
          console.log('lost',s.id,s.p.x,s.p.y,s.p.hp)
          await shot('lost')
          if(++retries>10)throw Error('too many retries')
          await press('Enter')
        }else if(s.mode==='complete'){
          console.log('complete',JSON.stringify(s.run),'wall seconds',(Date.now()-begin)/1000,'fps',Math.round((s.frames-f0)*1000/(Date.now()-begin)),durations)
          assert.equal(s.run.packets,3);assert.equal(s.run.medals.length,4);assert.equal(s.run.saved,10)
          assert.deepEqual([...seen],chapter.map(s=>s.id))
          assert.deepEqual([...phases],[1,2,3])
          if(story)assert.equal(readLines.length,approved.length)
          console.log('Verified stages',seen.size,'boss phases',[...phases],'dialogue matched',readLines.length)
          await wait(390);await shot('complete')
          if(story)await page.locator('[data-do=hard]').click()
          else await press('Enter')
          assert.equal((await read()).id,'promise')
          assert.equal((await read()).run.hard,story)
          break
        }else throw Error('unexpected '+s.mode)
        continue
      }
      const {p,foes,target}=s
      if(s.id==='sentinel'&&foes.length&&!phases.has(foes[0].phase)){
        phases.add(foes[0].phase)
        await shot('boss-'+foes[0].phase)
      }
      if(s.id==='awakening'){await press('KeyF');continue}
      if(s.run.relic&&s.energy>=100&&foes.some(f=>Math.abs(f.x-p.x)<220))await key.press('KeyF')
      if(Date.now()-changed>95000)throw Error(JSON.stringify(s))
      if(s.ready){await press('KeyE');continue}
      const dir=target<p.x-18?-1:1
      await hold('KeyJ',foes.length>0)
      const foe=foes.find(f=>Math.abs(f.x-p.x)<62)
      if(foe&&!p.swing)await key.press('KeyK')
      const gap=s.pits?.find(([x,w])=>dir>0?x-p.x<52&&x-p.x>0:p.x-(x+w)<52&&p.x>x+w)
      if((p.on||p.coyote>0)&&s.height&&Math.abs(target-p.x)<116){await hold('Space',true);jumped=0}
      else if((p.on||p.coyote>0)&&gap&&!held.has('Space')){await hold('Space',true);jumped=s.t}
      else if(p.on)await hold('Space',false)
      if(!p.on&&jumped&&s.t-jumped>.27&&!p.cool){
        await key.press('ShiftLeft');jumped=0
      }
      const moving=!(foes.length&&Math.abs(target-p.x)<34&&p.on)&&!(s.height&&Math.abs(target-p.x)<18)
      await hold('KeyD',moving&&dir>0);await hold('KeyA',moving&&dir<0)
      if(Math.abs(p.x-priorX)<1)stuck++
      else stuck=0
      priorX=p.x
      if(stuck>52){console.log('stuck',s.id,p.x,s.target);stuck=0;await stop()}
      await wait(s.pits?22:38)
    }
    assert.ok(seen.has('brief'))
    assert.equal((await read()).id,'promise')
  }
  assert.deepEqual(errors,[])
}finally{
  await browser.close()
}
