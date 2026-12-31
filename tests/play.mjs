import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync} from 'node:fs'
const out=process.env.OG_STORY_DIR||'qa-output/district'
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
const page=await browser.newPage({viewport:{width:1280,height:720}})
const errors=[],story=process.argv.includes('--story')
const field=process.argv.includes('--field')
const orders=['walk','express','mirror','lifeline','recon','overdrive']
const words=Array.from(readFileSync('docs/04-Demo-Dialogue-Script.md','utf8').matchAll(/^[A-Za-z ():]+: "(.+)"\r?$/gm),m=>m[1])
page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text())}})
page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
const read=()=>page.evaluate(()=>window.ogRead)
const key=page.keyboard,wait=ms=>page.waitForTimeout(ms)
const shot=name=>page.screenshot({path:out+'/'+name+'.png'})
const tap=async code=>{await key.press(code);await wait(85)}
const held=new Set()
async function keys(...codes){
  for(const k of held)if(!codes.includes(k)){await key.up(k);held.delete(k)}
  for(const k of codes)if(k&&!held.has(k)){await key.down(k);held.add(k)}
}
try{
  console.log(browser.version())
  await page.goto((process.env.URL||'http://127.0.0.1:46129/')+'?qa=1')
  console.log('Bundle',await page.locator('script[src]').first().getAttribute('src'))
  await page.waitForFunction(()=>window.ogRead?.frames>8)
  await page.evaluate(()=>document.fonts.ready)
  await wait(400);await shot('title')
  const then=Date.now(),first=(await read()).frames
  await tap('Enter')
  assert.equal((await read()).mode,'talk')
  if(!story){await tap('KeyQ');await wait(390);await shot('start')}
  let count=0,seen=new Set(),phases=new Set(),last='',changed=then,lost=0,done=false,samples=0
  while(Date.now()-then<1200000){
    const s=await read()
    if(!s||errors.length)throw Error('invalid game state')
    if(last!==s.id){
      await keys();changed=Date.now();last=s.id;seen.add(last)
      console.log(last,s.run.elapsed.toFixed(2),s.run.packets,s.run.saved)
      await shot(last)
    }
    if(s.mode!=='play'){
      await keys()
      if(s.mode==='fall'){await wait(50);continue}
      if(s.mode==='talk'){
        if(story){
          await page.waitForFunction(w=>document.querySelector('.talk p')?.textContent===w,words[count],{timeout:12000}).catch(async e=>{
            const got=await page.evaluate(()=>({line:window.ogRead?.line,text:document.querySelector('.talk p')?.textContent}))
            console.error('Dialogue mismatch/timeout at',count,'expected',JSON.stringify(words[count]),'got',JSON.stringify(got))
            throw e
          })
          count++
          if(['01.5','03.1','11.1','12.8'].includes(s.line))await shot('line-'+s.line)
          await tap('Enter')
        }else await tap('KeyQ')
      }else if(s.mode==='lost'){
        console.log('retry',s.id);await shot('lost')
        if(++lost>5)throw Error('too many defeats')
        await tap('Enter')
      }else if(s.mode==='upgrade')await tap('Enter')
      else if(s.mode==='milestone'||s.mode==='complete'){
        await wait(370);await shot(s.mode)
        if(s.mode==='milestone'&&await page.locator('[data-do=continue]').count()){
          const n=s.run.orders.length
          if(n===0&&!seen.has('walk'))console.log('Mandatory Aven wall seconds',(Date.now()-then)/1000,'game clock',s.run.elapsed.toFixed(2))
          if(field){
            assert.deepEqual(s.run.orders,orders.slice(0,n))
            if(n<orders.length){
              await page.locator('[data-do=field-'+orders[n]+']').click()
              assert.equal((await read()).id,orders[n])
              continue
            }
            await shot('field-clear')
            const wall=(Date.now()-then)/1000
            console.log('Field complete',seen.size,'wall',wall,'fps',Math.round((s.frames-first)/wall),'dialogue',count,JSON.stringify(s.run))
            await page.reload()
            await page.locator('[data-do=start]').click()
            assert.deepEqual((await read()).run.orders,orders)
            await page.locator('[data-do=continue]').click()
            assert.equal((await read()).id,'quay')
            console.log('Board reload and Neris departure passed')
            done=true;break
          }
          await tap('Enter');continue
        }
        const wall=(Date.now()-then)/1000
        console.log(s.mode,seen.size,'wall',wall,'fps',Math.round((s.frames-first)/wall),'dialogue',count,'phases',[...phases],JSON.stringify(s.run))
        if(s.mode==='complete'&&story){
          assert.equal(count,words.length);assert.equal(seen.size,43)
          assert.deepEqual([...phases].sort(),['sentinel1','sentinel2','sentinel3','warden1','warden2','warden3'])
        }
        await tap('Enter')
        assert.equal((await read()).id,'promise')
        done=true;break
      }else throw Error('unexpected '+s.mode)
      continue
    }
    if(Date.now()-changed>(['walk','promise'].includes(s.id)?180000:95000))throw Error('timeout '+JSON.stringify(s))
    if(s.focus&&(['door','exit','use','inspect','parcel-pick','parcel-deliver','water'].includes(s.focus.action)||s.id==='walk'&&s.focus.action==='find')&&Math.hypot(s.focus.x-s.target.x,s.focus.y-s.target.y)<45){
      await keys();await tap('KeyE');continue
    }
    const {p,foes,target}=s
    const dist=Math.hypot(p.x-target.x,p.y-target.y)
    const boss=foes.find(e=>e.boss)
    if(boss&&!phases.has(boss.role+boss.phase)){
      phases.add(boss.role+boss.phase);await shot(boss.role+boss.phase)
    }
    if(s.id==='awakening'&&dist<72){await tap('KeyF');continue}
    const [x,y]=s.path.find(([x,y])=>Math.hypot(p.x-x,p.y-y)>13)||[target.x,target.y]
    const meleeDist=s.activeWeapon==='fists'?36:47
    const dx=x-p.x,dy=y-p.y,move=!foes.length||dist>(s.activeWeapon==='fists'?28:42)
    let kX='',kY=''
    if(move){
      if(s.cam?.mode==='retro3d'&&s.render3d?.active){
        const cs=Math.cos(s.cam.yaw),sn=Math.sin(s.cam.yaw)
        const fwd=dx*cs+dy*sn,rgt=-dx*sn+dy*cs
        kY=Math.abs(fwd)>3?(fwd>0?'KeyW':'KeyS'):''
        kX=Math.abs(rgt)>3?(rgt>0?'KeyD':'KeyA'):''
      }else{
        kX=Math.abs(dx)>3?(dx>0?'KeyD':'KeyA'):''
        kY=Math.abs(dy)>3?(dy>0?'KeyS':'KeyW'):''
      }
    }
    await keys(foes.length&&s.sidearmUnlocked&&'KeyJ',kX,kY)
    if(foes.length){
      if(!p.swing&&(s.id==='mirror'?s.bolts.some(b=>!b.good&&Math.hypot(b.x-p.x,b.y-p.y)<47):dist<meleeDist)){
        if(boss&&p.stamina>=44&&!p.specialCd)await key.press('KeyU')
        else if(p.stamina>=26&&!p.heavyCd&&foes.some(f=>f.role==='guard'&&!f.open))await key.press('KeyL')
        else await key.press('KeyK')
      }
      if(s.run.relic&&s.energy>=100&&dist<135)await key.press('KeyF')
      if(s.id!=='mirror'&&!p.cool&&foes.some(f=>f.warning>0&&f.warning<.14))await key.press('Space')
    }
    if(++samples%110===0)console.log('at',s.id,p.x.toFixed(),p.y.toFixed(),s.room,'towards',target.x,target.y)
    await wait(40)
  }
  assert.equal(done,true);assert.deepEqual(errors,[])
}finally{await browser.close()}
