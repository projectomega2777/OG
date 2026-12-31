import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await page.goto('http://127.0.0.1:46208/review.html')
  const result=await page.evaluate(async()=>{
    const urls=[...new Set([...document.querySelectorAll('a[href],video[src],img[src]')].map(a=>a.href||a.src))]
    for(const url of urls){
      if(url.includes('#'))continue
      const res=await fetch(url,{method:'HEAD',mode:'no-cors'})
      if(!res.ok&&res.type!=='opaque')throw Error('missing '+url)
    }
    const clips=[]
    for(const v of document.querySelectorAll('video')){
      v.muted=true
      await v.play()
      await new Promise(ok=>v.requestVideoFrameCallback(ok))
      v.pause()
      if(!v.videoWidth)throw Error('undecodable '+v.src)
      clips.push([v.src.split('/').at(-1),v.videoWidth,v.videoHeight,v.duration])
    }
    return {urls:urls.length,clips}
  })
  console.log(result)
  assert.equal(result.clips.length,10)
  for(const width of [1280,390]){
    await page.setViewportSize({width,height:720})
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+width)
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
