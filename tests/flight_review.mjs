import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const dir='qa-output/flight-20261231/'
const b=await chromium.launch({channel:'chrome'})
try{
  const page=await b.newPage({viewport:{width:1440,height:940}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const target=process.env.OG_REVIEW||pathToFileURL(dir+'review.html').href
  await page.goto(target)
  if(target.startsWith('http://127.0.0.1:')){
    const links=await page.locator('a[href]').evaluateAll(a=>[...new Set(a.map(x=>x.href.split('#')[0]))])
    for(const url of links){
      assert.equal(new URL(url).hostname,'127.0.0.1')
      const res=await page.request.head(url)
      assert.equal(res.status(),200,url)
    }
    console.log('Local links',links.length)
  }
  const images=await page.evaluate(async()=>{
    const files=[...new Set([...document.images].map(i=>i.src))]
    for(const src of files){
      const i=new Image()
      i.src=src
      await i.decode()
      if(i.naturalHeight!==720||i.naturalWidth!==1280)throw Error(src)
    }
    return files.length
  })
  console.log('Decoded unique screenshots',images)
  assert.ok(images>=120)
  for(const clip of await page.locator('video').all()){
    const result=await clip.evaluate(async v=>{
      v.muted=true
      await v.play()
      await new Promise(resolve=>v.requestVideoFrameCallback(resolve))
      v.pause()
      return [v.src.split('/').at(-1),v.videoWidth,v.videoHeight,v.duration]
    })
    console.log(...result)
    assert.ok(result[1]>=640&&result[3]>2)
  }
  await page.screenshot({path:dir+'after/gallery.png'})
  await page.setViewportSize({width:390,height:844})
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await page.setViewportSize({width:1392,height:860})
  for(const clip of await page.locator('video').all()){
    const name=await clip.evaluate(async v=>{
      const grid=document.createElement('div')
      grid.id='review-frames'
      grid.style='display:grid;grid-template-columns:repeat(3,1fr);gap:3px;background:#111'
      for(let i=0;i<12;i++){
        const seeked=new Promise(resolve=>v.addEventListener('seeked',resolve,{once:true}))
        v.currentTime=(i+.35)/12*v.duration
        await seeked
        const c=document.createElement('canvas')
        c.width=460;c.height=259
        c.getContext('2d').drawImage(v,0,0,c.width,c.height)
        grid.append(c)
      }
      document.body.prepend(grid)
      return v.src.split('/').slice(-2).join('-').split('.')[0]
    })
    const grid=page.locator('#review-frames')
    await grid.screenshot({path:dir+'after/'+name+'-frames.png'})
    await grid.evaluate(el=>el.remove())
  }
  for(const tag of ['before','after']){
    for(const kind of ['sky','first','third','flight']){
      await page.evaluate(({tag,kind})=>{
        const imgs=[...new Set([...document.images].map(i=>i.src))]
        const groups={sky:/\/(relay|lift)-.*(level|up|mid|down|recover)\.png$/,first:/-first-/,third:/-third-/,flight:/\/(interior|cockpit|takeoff|rear|boost|asteroid|approach|landing|docked|fight.*|thalos-.*|veyra-.*)\.png$/}
        const list=imgs.filter(x=>x.includes('/'+tag+'/')&&groups[kind].test(x)).sort()
        const grid=document.createElement('div')
        grid.id='review-grid'
        grid.style='display:grid;grid-template-columns:repeat('+(list.length>20?5:4)+',1fr);gap:3px;background:#111'
        for(const src of list){
          const img=new Image()
          img.src=src
          grid.append(img)
        }
        document.body.prepend(grid)
      },{tag,kind})
      const grid=page.locator('#review-grid')
      await grid.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(i=>i.decode())))
      await grid.screenshot({path:dir+'after/'+tag+'-'+kind+'-grid.png'})
      await grid.evaluate(el=>el.remove())
    }
  }
  assert.deepEqual(errors,[])
  console.log('PASS desktop, narrow viewport, playback and contact sheets')
}finally{await b.close()}
