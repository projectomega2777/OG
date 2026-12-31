import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
import {fresh,defaults} from '../src/save.ts'
import {allPlayableReality} from '../src/reality.ts'
import assert from 'node:assert/strict'
export const tag=process.env.TAG||'after',out=(process.env.OG_EVIDENCE||'qa-output/flight-20261231')+'/'+tag
mkdirSync(out,{recursive:true})
export const browser=await chromium.launch({channel:'chrome'})
const context=await browser.newContext({viewport:{width:1280,height:720}})
export const page=await context.newPage()
export const errors=[],key=page.keyboard,mouse=page.mouse
page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text())}})
export const read=()=>page.evaluate(()=>window.ogRead),wait=n=>page.waitForTimeout(n)
export const shot=name=>page.screenshot({path:out+'/'+name+'.png'})
export const save=(name,data)=>writeFileSync(out+'/'+name+'.json',JSON.stringify(data,null,2))
export const check=()=>assert.deepEqual(errors,[])
await page.goto((process.env.URL||'http://127.0.0.1:46203/')+'?qa=1')
export const bundle=await page.locator('script[src]').first().getAttribute('src')
console.log(tag,browser.version(),bundle)
export const blades=['fists','pulse','sabre','tonfa','pike']
export async function load(stage,spawn,settings={},run={}){
  await page.evaluate(({s,r})=>{
    localStorage.setItem('og.district.2.settings',JSON.stringify(s))
    localStorage.setItem('og.district.2.run',JSON.stringify(r))
  },{s:{...defaults,muted:true,lang:'en',camera:'retro3d',persp3d:'first',cinematics:false,...settings},
    r:{...fresh(),stage,spawn,visited:['aven','neris'],unlockedBlades:blades.slice(1),activeWeapon:'pulse',reality:allPlayableReality(),...run}})
  await page.reload()
  await page.locator('[data-do=start]').click()
  await page.waitForFunction(()=>['play','talk','milestone'].includes(window.ogRead?.mode))
  if(run.board)return
  for(let i=0;i<8&&(await read()).mode!=='play';i++){await key.press('KeyQ');await wait(90)}
  await page.waitForFunction(()=>window.ogRead?.mode==='play'&&window.ogRead.render3d.active&&window.ogRead.t>.3)
  await wait(180)
}
export async function look(dx,dy){
  await mouse.move(640,360)
  await mouse.down({button:'right'})
  await mouse.move(640+dx,360-dy,{steps:3})
  await mouse.up({button:'right'})
}
export async function hold(k,ms){await key.down(k);await wait(ms);await key.up(k)}
export async function record(name,canvasSelector,fn){
  const cdp=await page.context().newCDPSession(page)
  const frames=[]
  cdp.on('Page.screencastFrame',({data,sessionId,metadata})=>{
    frames.push({data,t:metadata.timestamp})
    cdp.send('Page.screencastFrameAck',{sessionId}).catch(()=>{})
  })
  await cdp.send('Page.startScreencast',{format:'jpeg',quality:86,maxWidth:960,maxHeight:540,everyNthFrame:1})
  await fn()
  await cdp.send('Page.stopScreencast')
  await cdp.detach()
  assert.ok(frames.length>8,'No video')
  const {spawnSync}=await import('node:child_process')
  const stream=[]
  let i=0
  for(let t=frames[0].t;t<=frames.at(-1).t;t+=1/24){
    while(i+1<frames.length&&frames[i+1].t<=t)i++
    stream.push(Buffer.from(frames[i].data,'base64'))
  }
  const res=spawnSync('ffmpeg',['-y','-loglevel','error','-framerate','24','-f','image2pipe','-vcodec','mjpeg','-i','-','-an','-vcodec','libx264','-preset','veryfast','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',out+'/'+name+'.mp4'],{input:Buffer.concat(stream)})
  if(res.status!==0)throw Error(res.stderr?.toString()||res.error)
  save(name+'-frames',{frames:frames.length,seconds:stream.length/24})

}
