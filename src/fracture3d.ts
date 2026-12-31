// Isolated optional WebGL cel-shaded 3D arena spike for Reality Fracture (Warden Phase 3).
// Zero external dependencies; keeps 2D Reality Fracture fully functional and default.
// Falls back cleanly to 2D if WebGL context or shader compilation is unavailable.
import type {Game} from './game.ts'
import type {Camera} from './camera.ts'
import type {Lang} from './save.ts'
import {blades,fists} from './equipment.ts'
import {
  FRACTURE_ENTER_DUR,FRACTURE_EXIT_DUR,FRACTURE_WINDOW,
  inResonanceWindow,renderFracture,type AssetLookup
} from './fracture.ts'

const VS=`
attribute vec3 aPos;
attribute vec3 aNorm;
uniform mat4 uMVP;
uniform mat4 uModel;
varying vec3 vNorm;
varying vec3 vWorld;
void main(){
  vec4 w=uModel*vec4(aPos,1.0);
  vWorld=w.xyz;
  vNorm=normalize((uModel*vec4(aNorm,0.0)).xyz);
  gl_Position=uMVP*w;
}`

const FS=`
precision mediump float;
uniform vec3 uColor;
uniform vec3 uRimColor;
uniform float uEmit;
varying vec3 vNorm;
varying vec3 vWorld;
void main(){
  vec3 N=normalize(vNorm);
  vec3 L=normalize(vec3(-0.45,-0.55,0.72));
  vec3 V=normalize(vec3(0.0,0.45,0.89));
  float ndl=dot(N,L);
  float band=ndl>0.55?1.08:ndl>0.05?0.84:0.54;
  float rim=pow(1.0-max(0.0,dot(N,V)),2.4)*0.48;
  vec3 col=uColor*band+uRimColor*rim+uColor*uEmit;
  gl_FragColor=vec4(col,1.0);
}`

interface Mesh{buf:WebGLBuffer;count:number}
interface GlCtx{
  canvas:HTMLCanvasElement
  gl:WebGLRenderingContext
  prog:WebGLProgram
  aPos:number;aNorm:number
  uMVP:WebGLUniformLocation|null
  uModel:WebGLUniformLocation|null
  uColor:WebGLUniformLocation|null
  uRimColor:WebGLUniformLocation|null
  uEmit:WebGLUniformLocation|null
  box:Mesh;disc:Mesh;ring:Mesh
}

let cached:GlCtx|null=null
let failed=false

function makeBox():Float32Array{
  const faces:[number[],number[][]][]=[
    [[0,0,1],[[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5]]],
    [[0,0,-1],[[-.5,-.5,-.5],[-.5,.5,-.5],[.5,.5,-.5],[-.5,-.5,-.5],[.5,.5,-.5],[.5,-.5,-.5]]],
    [[1,0,0],[[.5,-.5,-.5],[.5,.5,-.5],[.5,.5,.5],[.5,-.5,-.5],[.5,.5,.5],[.5,-.5,.5]]],
    [[-1,0,0],[[-.5,-.5,-.5],[-.5,-.5,.5],[-.5,.5,.5],[-.5,-.5,-.5],[-.5,.5,.5],[-.5,.5,-.5]]],
    [[0,1,0],[[-.5,.5,-.5],[-.5,.5,.5],[.5,.5,.5],[-.5,.5,-.5],[.5,.5,.5],[.5,.5,-.5]]],
    [[0,-1,0],[[-.5,-.5,-.5],[.5,-.5,-.5],[.5,-.5,.5],[-.5,-.5,-.5],[.5,-.5,.5],[-.5,-.5,.5]]]
  ]
  const out:number[]=[]
  for(const [n,pts] of faces)for(const p of pts)out.push(p[0],p[1],p[2],n[0],n[1],n[2])
  return new Float32Array(out)
}

function makeDisc(seg=32):Float32Array{
  const out:number[]=[]
  for(let i=0;i<seg;i++){
    const a0=(i/seg)*Math.PI*2,a1=((i+1)/seg)*Math.PI*2
    const x0=Math.cos(a0),y0=Math.sin(a0),x1=Math.cos(a1),y1=Math.sin(a1)
    // Top face
    out.push(0,0,.5,0,0,1, x0,y0,.5,0,0,1, x1,y1,.5,0,0,1)
    // Side rim
    out.push(x0,y0,.5,x0,y0,0, x0,y0,-.5,x0,y0,0, x1,y1,-.5,x1,y1,0)
    out.push(x0,y0,.5,x0,y0,0, x1,y1,-.5,x1,y1,0, x1,y1,.5,x1,y1,0)
  }
  return new Float32Array(out)
}

function makeRing(seg=24,thick=0.14):Float32Array{
  const out:number[]=[],r0=1-thick,r1=1
  for(let i=0;i<seg;i++){
    const a0=(i/seg)*Math.PI*2,a1=((i+1)/seg)*Math.PI*2
    const c0=Math.cos(a0),s0=Math.sin(a0),c1=Math.cos(a1),s1=Math.sin(a1)
    out.push(c0*r0,s0*r0,0,0,0,1, c0*r1,s0*r1,0,0,0,1, c1*r1,s1*r1,0,0,0,1)
    out.push(c0*r0,s0*r0,0,0,0,1, c1*r1,s1*r1,0,0,0,1, c1*r0,s1*r0,0,0,0,1)
  }
  return new Float32Array(out)
}

function upload(gl:WebGLRenderingContext,data:Float32Array):Mesh{
  const buf=gl.createBuffer()!
  gl.bindBuffer(gl.ARRAY_BUFFER,buf)
  gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW)
  return {buf,count:data.length/6}
}

function initGl(w:number,h:number):GlCtx|null{
  if(failed)return null
  if(cached){
    if(cached.canvas.width!==w||cached.canvas.height!==h){
      cached.canvas.width=w;cached.canvas.height=h
    }
    return cached
  }
  try{
    const canvas=document.createElement('canvas')
    canvas.width=w;canvas.height=h
    const gl=canvas.getContext('webgl',{alpha:true,antialias:true})
    if(!gl){failed=true;return null}
    const comp=(type:number,src:string)=>{
      const s=gl.createShader(type)!
      gl.shaderSource(s,src);gl.compileShader(s)
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s)||'shader')
      return s
    }
    const prog=gl.createProgram()!
    gl.attachShader(prog,comp(gl.VERTEX_SHADER,VS))
    gl.attachShader(prog,comp(gl.FRAGMENT_SHADER,FS))
    gl.linkProgram(prog)
    if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error('link')
    cached={
      canvas,gl,prog,
      aPos:gl.getAttribLocation(prog,'aPos'),
      aNorm:gl.getAttribLocation(prog,'aNorm'),
      uMVP:gl.getUniformLocation(prog,'uMVP'),
      uModel:gl.getUniformLocation(prog,'uModel'),
      uColor:gl.getUniformLocation(prog,'uColor'),
      uRimColor:gl.getUniformLocation(prog,'uRimColor'),
      uEmit:gl.getUniformLocation(prog,'uEmit'),
      box:upload(gl,makeBox()),
      disc:upload(gl,makeDisc(36)),
      ring:upload(gl,makeRing(24,0.16))
    }
    return cached
  }catch{
    failed=true
    return null
  }
}

function mul(a:number[],b:number[]){
  const r=new Array(16).fill(0)
  for(let col=0;col<4;col++)for(let row=0;row<4;row++){
    for(let k=0;k<4;k++)r[col*4+row]+=a[k*4+row]*b[col*4+k]
  }
  return r
}

function modelMat(x:number,y:number,z:number,sx:number,sy:number,sz:number,rz=0){
  const c=Math.cos(rz),s=Math.sin(rz)
  return [
    c*sx, s*sx, 0, 0,
    -s*sy, c*sy, 0, 0,
    0, 0, sz, 0,
    x, y, z, 1
  ]
}

function hex(h:string):[number,number,number]{
  const n=parseInt(h.slice(1),16)
  return [((n>>16)&255)/255,((n>>8)&255)/255,(n&255)/255]
}

export function isFracture3DAvailable(){
  return !failed
}

// Renders optional cel-shaded 3D WebGL arena; returns true if 3D rendered, false if 2D fallback used.
export function renderFracture3D(
  c:CanvasRenderingContext2D,g:Game,cam:Camera,lang:Lang,motion:boolean,getAsset?:AssetLookup
){
  const S=2,W=cam.width*S,H=cam.height*S
  const ctx=initGl(W,H)
  if(!ctx){
    renderFracture(c,g,cam,lang,motion,getAsset)
    return false
  }
  const {gl,prog}=ctx
  const f=g.fracture,t=motion?f.t:0
  if(c.canvas.width!==W)c.canvas.width=W
  if(c.canvas.height!==H)c.canvas.height=H
  c.imageSmoothingEnabled=true

  // 2D theatrical backdrop behind transparent 3D WebGL pass
  const bg=c.createLinearGradient(0,0,0,H)
  bg.addColorStop(0,'#0c0820');bg.addColorStop(0.5,'#251845');bg.addColorStop(0.8,'#5a2548');bg.addColorStop(1,'#140e26')
  c.fillStyle=bg;c.fillRect(0,0,W,H)

  gl.viewport(0,0,W,H)
  gl.clearColor(0,0,0,0)
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  gl.enable(gl.DEPTH_TEST)
  gl.useProgram(prog)

  // Elevated angled 3D orthographic projection aligned 1:1 with cam.x, cam.top, cam.pitch
  const sx=2/cam.width,sy=-2/cam.height
  const viewProj=[
    sx, 0, 0, 0,
    0, sy*cam.pitch, -0.0012, 0,
    0, -sy*0.72, -0.002, 0,
    -1-cam.x*sx, 1-cam.top*sy, 0, 1
  ]
  gl.uniformMatrix4fv(ctx.uMVP,false,new Float32Array(viewProj))

  const draw=(mesh:Mesh,x:number,y:number,z:number,mx:number,my:number,mz:number,color:string,rim:string,emit=0,rz=0)=>{
    gl.bindBuffer(gl.ARRAY_BUFFER,mesh.buf)
    gl.enableVertexAttribArray(ctx.aPos)
    gl.vertexAttribPointer(ctx.aPos,3,gl.FLOAT,false,24,0)
    gl.enableVertexAttribArray(ctx.aNorm)
    gl.vertexAttribPointer(ctx.aNorm,3,gl.FLOAT,false,24,12)
    gl.uniformMatrix4fv(ctx.uModel,false,new Float32Array(modelMat(x,y,z,mx,my,mz,rz)))
    const [r,gr,b]=hex(color),[rr,rg,rb]=hex(rim)
    gl.uniform3f(ctx.uColor,r,gr,b)
    gl.uniform3f(ctx.uRimColor,rr,rg,rb)
    gl.uniform1f(ctx.uEmit,emit)
    gl.drawArrays(gl.TRIANGLES,0,mesh.count)
  }

  // 3D Arena disc & gold rim
  draw(ctx.disc,g.center.x,g.center.y,-10,175,175,18,'#2c244b','#7efaf1',0.05)
  draw(ctx.ring,g.center.x,g.center.y,1,176,176,1,'#ffc572','#fff4cf',0.35)

  // 3D Corner Pylons
  for(const [px,py] of [[1332,490],[1597,490],[1331,736],[1600,736]]){
    draw(ctx.box,px,py,22,18,18,46,'#453863','#7efaf1',0.05)
    draw(ctx.box,px,py,26,8,8,34,'#7efaf1','#f2f6ff',0.6)
    draw(ctx.box,px,py,47,20,20,5,'#ffc572','#fff4cf',0.3)
  }

  // 3D NICRIS (coat, cape, head, weapon)
  const p=g.p
  const active=g.run.activeWeapon
  const bladeCol=active&&active!=='sidearm'?(active==='fists'?fists.color:blades[active].color):'#7efaf1'
  draw(ctx.box,p.x,p.y,16,18,14,24,'#303049','#8e66fe',0.05,p.dir)
  draw(ctx.box,p.x-Math.cos(p.dir)*11,p.y-Math.sin(p.dir)*11,16,16,6,22,'#8e66fe','#c394ff',0.15,p.dir)
  draw(ctx.box,p.x,p.y,34,13,13,13,'#c88163','#f2f6ff',0.05,p.dir)
  draw(ctx.box,p.x+Math.cos(p.dir)*18,p.y+Math.sin(p.dir)*18,20,22,4,4,bladeCol,'#f2f6ff',0.55,p.dir)

  // 3D Warden (halo, armored chest, raised pylons, core, helm)
  const beatHot=inResonanceWindow(f)
  for(const e of g.foes){
    const hover=e.warning>0?5:Math.sin(t*4)*3
    const col=e.flash?'#f2f6ff':e.warning>0?'#ffc572':beatHot?'#7efaf1':'#ff5f69'
    draw(ctx.box,e.x,e.y,26+hover,32,22,36,'#5b527a','#7efaf1',0.06,e.dir)
    draw(ctx.box,e.x,e.y,52+hover,22,20,18,'#d7d3e3','#ffc572',0.1,e.dir)
    draw(ctx.box,e.x,e.y,30+hover,12,26,18,col,'#f2f6ff',0.75,e.dir)
    draw(ctx.ring,e.x,e.y,40+hover,36,36,1,beatHot?'#7efaf1':'#ffc572','#f2f6ff',0.45,t*.8)
    for(const s of [-1,1]){
      const lift=e.warning>0?18:0
      draw(ctx.box,e.x+Math.cos(e.dir+Math.PI/2)*s*22,e.y+Math.sin(e.dir+Math.PI/2)*s*22,36+hover+lift,14,14,24,'#4c4366',col,0.2,e.dir)
    }
  }

  // 3D Bolts & Strikes
  for(const b of g.bolts){
    draw(ctx.box,b.x,b.y,18,10,10,10,b.good?'#7efaf1':'#ff5f69','#ffc572',0.8)
  }
  for(const s of g.strikes){
    if(s.t<=0)draw(ctx.box,s.x,s.y,80,30,30,160,'#ffc572','#f2f6ff',0.85)
    else draw(ctx.ring,s.x,s.y,2,28,28,1,'#ff6253','#ffc572',0.6)
  }

  // Composite WebGL 3D scene onto main 2D canvas
  c.drawImage(ctx.canvas,0,0,W,H)

  // Crisp 2D Rhythm Bar + 3D Spike badge + Skip hint
  c.save()
  const barW=220,barH=10,bx=W/2-barW/2,by=H-122
  c.fillStyle='rgba(12,9,28,0.82)';c.fillRect(bx-3,by-3,barW+6,barH+6)
  c.fillStyle='#3b3158';c.fillRect(bx,by,barW,barH)
  c.fillStyle='rgba(126,250,241,0.45)';c.fillRect(bx+barW*FRACTURE_WINDOW,by,barW*(1-FRACTURE_WINDOW),barH)
  c.fillStyle=beatHot?'#7efaf1':'#ffc572'
  c.fillRect(bx+f.beat*barW-4,by-4,8,barH+8)
  c.font='bold 16px "Space Grotesk", "Nirmala UI", sans-serif'
  c.textAlign='center'
  const label=f.breakFlash>0
    ?(lang==='hi'?`फ़्रैक्चर 3D ब्रेक ×${f.chain}`:`FRACTURE 3D BREAK ×${f.chain}`)
    :beatHot
      ?(lang==='hi'?'रेज़ोनेंस 3D! प्रहार / पैरी':'RESONANCE 3D! STRIKE / PARRY')
      :(lang==='hi'?'रियलिटी फ़्रैक्चर 3D (बीटा) · ताल पर वार करें':'REALITY FRACTURE 3D (BETA) · TIME YOUR STRIKE')
  c.fillText(label,W/2,by-10)
  if(f.phase==='entering'||f.phase==='exiting'){
    c.fillStyle='rgba(12,9,28,0.86)'
    c.fillRect(W/2-82,by-64,164,32)
    c.strokeStyle='#7efaf1';c.lineWidth=2;c.strokeRect(W/2-82,by-64,164,32)
    c.font='bold 14px "Space Grotesk", "Nirmala UI", sans-serif'
    c.fillStyle='#ffc572';c.fillText(lang==='hi'?'[Q] FX छोड़ें':'[Q] Skip FX',W/2,by-43)
  }
  c.restore()
  void FRACTURE_ENTER_DUR;void FRACTURE_EXIT_DUR;void mul
  return true
}
