import {browser,page,key,mouse,look,read,load,hold,wait,save,bundle,check} from './flight_base.mjs'
import assert from 'node:assert/strict'
const results=[]
await page.addInitScript(()=>{
  let calls=0,triangles=0,uploads=0,shadow=0,off=false,tex=0,shaders=0
  const proto=WebGLRenderingContext.prototype
  for(const k of ['drawArrays','bufferData','texImage2D','compileShader','linkProgram','getShaderParameter','getProgramParameter','bindFramebuffer']){
    const orig=proto[k]
    proto[k]=function(...args){
      if(k==='drawArrays'){calls++;triangles+=args[2]/3;if(off)shadow++}
      if(k==='bindFramebuffer')off=!!args[1]
      if(k==='bufferData')uploads+=args[1].byteLength||0
      if(k==='texImage2D'||k.includes('Shader')||k.includes('Program')){
        const st=performance.now(),r=orig.apply(this,args)
        if(k==='texImage2D')tex+=performance.now()-st
        else shaders+=performance.now()-st
        return r
      }
      return orig.apply(this,args)
    }
  }
  let last=performance.now(),frames=[],pressed=0,latency=[],origin
  addEventListener('keydown',e=>{
    if(['KeyW','KeyD','KeyA','KeyS','KeyK'].includes(e.code)&&window.ogRead?.mode==='play'){
      pressed=performance.now();origin=window.ogRead.p
    }
  },true)
  const sample=()=>{
    const t=performance.now()
    if(pressed){
      const p=window.ogRead.p
      if(p.x!==origin.x||p.y!==origin.y||p.swing>origin.swing){
        latency.push(t-pressed);pressed=0
      }
    }
    frames.push({dt:t-last,calls,shadow,triangles,uploads,tex,shaders})
    last=t;calls=shadow=triangles=uploads=tex=shaders=0
    requestAnimationFrame(sample)
  }
  requestAnimationFrame(sample)
  window.collect=()=>{let r={frames,latency};frames=[];latency=[];pressed=0;return r}
})
const capture=async name=>{
  const {frames,latency}=await page.evaluate(()=>window.collect())
  const s=frames.map(f=>f.dt).sort((a,b)=>a-b),n=s.length
  const round=x=>+x.toFixed(2)
  const sum=k=>round(frames.reduce((a,b)=>a+b[k],0))
  const avg=k=>round(sum(k)/n)
  const r={name,n,fps:round(1000/avg('dt')),p50:round(s[n>>1]),p95:round(s[Math.floor(.95*n)]),max:round(s.at(-1)),eventToMotionMs:latency.map(round),calls:avg('calls'),shadowCalls:avg('shadow'),triangles:avg('triangles'),bufferKB:round(avg('uploads')/1024),textureSubmitMs:sum('tex'),shaderMs:sum('shaders')}
  const measures=await page.evaluate(()=>performance.getEntriesByType('measure').filter(e=>e.name.startsWith('OG ')).map(e=>[e.name,e.duration]))
  if(name.includes('cold')||name.startsWith('switch'))r.measures=measures
  results.push(r);console.log(JSON.stringify(r));save('pacing',{bundle,results})
}
try{
  for(const [name,stage,spawn,extra] of [['aven','witness',[760,960],{location:'aven'}],['neris','lift',[341,464],{}],['low','lift',[341,464],{}]]){
    await load(stage,spawn,{texPack3d:'realistic',quality:name==='low'?0:2},extra)
    await capture(name+' cold')
    await hold('KeyS',650);await hold('KeyW',540);await wait(170);await capture(name+' walk')
    await key.down('ShiftLeft');await hold('KeyS',600);await hold('KeyW',530);await key.up('ShiftLeft');await wait(130);await capture(name+' sprint')
    for(let j=0;j<4;j++){await look(j%2?-90:90,j%2?-38:38);await wait(180)}
    await capture(name+' turn')
    if(name==='aven'){
      for(const pack of ['classic','realistic']){
        await key.press('Escape');await page.locator('[data-do=settings]').click()
        await page.locator('[data-do=stab-graphics]').click()
        await page.evaluate(()=>window.collect())
        await page.locator('[data-do=texPack3d]').click()
        await key.press('Escape');await key.press('Escape');await wait(610)
        assert.equal((await read()).render3d.texPack,pack)
        await capture('switch '+pack)
      }
    }
  }
  await load('quay',[341,464],{texPack3d:'realistic'})
  await capture('depot cold')
  for(let i=0;i<8;i++){await key.press('KeyK');await wait(280)}
  const s=await read()
  console.log('foes',s.foes.length,'impacts',s.impact.counts)
  await capture('depot combat')
  await load('brief',[394,252],{texPack3d:'realistic'})
  await capture('estate cold')
  console.log('door', (await read()).focus)
  await key.press('KeyE');await wait(790)
  console.log('room', (await read()).room)
  await capture('estate entry')
  check()
}finally{await browser.close()}
