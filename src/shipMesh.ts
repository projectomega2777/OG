import {cross3,norm3,sub3,type Vec3 as V} from './math3d.ts'
import type {ShipSession} from './spaceship.ts'

// Ship coordinates are in metres, with positive Z into the viewport. Vertex normals
// are generated from the actual bevels. Hull, field and cabin share a depth buffer.
const gun=0x27344c,pale=0xc5d3df,slate=0x617895,dark=0x101624,gold=0xf19643,cyan=0x62fff3
const bevel=[[-1,-.52],[-.64,-1],[.64,-1],[1,-.52],[1,.52],[.64,1],[-.64,1],[-1,.52]]
export function random(seed:number){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}
class Model{
  a:number[]=[]
  face(a:V,b:V,c:V,color:number,emit=0,d?:V){
    const n=norm3(cross3(sub3(b,a),sub3(c,a)))
    const rgb=[(color>>16)/255,((color>>8)&255)/255,(color&255)/255]
    for(const p of d?[a,b,c,a,c,d]:[a,b,c])this.a.push(...p,...n,...rgb,emit)
  }
  section(x:number,y:number,z:number,w:number,h:number,l:number,color:number,scale=1,dx=0,dy=0,em=0){
    const ring=(s:number,b:number)=>bevel.map(([u,v]):V=>[x+dx*b+u*w*s/2,y+dy*b+v*h*s/2,z+l*b])
    const A=ring(1,0),B=ring(scale,1)
    for(let i=0;i<8;i++){
      const j=(i+1)%8
      this.face(A[i],A[j],B[j],color,em,B[i])
      if(i>0&&i<7){
        this.face(A[0],A[j],A[i],color,em)
        this.face(B[0],B[i],B[j],color,em)
      }
    }
  }
}
function shuttle(){
  const m=new Model(),part=m.section.bind(m)
  // Stepped pressure hull, heat shield, raised cockpit and segmented glazing
  part(0,0,-3.4,4.25,1.9,5.4,gun,.86)
  part(0,.15,-2.8,4.17,1.86,4.7,pale,.94)
  part(0,.12,1.85,3.86,1.64,4.9,pale,.29,0,-.32)
  part(0,-.25,2.4,3.72,1.04,4.1,slate,.34,0,-.27)
  part(0,1,-1.25,2.8,1.17,2.5,slate,.95,0,.15)
  part(0,1.34,-.8,2.56,1.1,2.2,0x21557c,.97,0,.02)
  part(0,1.34,1.37,2.49,1.09,2.25,0x326889,.49,0,-.74)
  part(0,1.91,-.6,1.4,.07,1.96,gun)
  part(0,1.91,1.36,.15,.08,2.38,slate,.8,0,-1.04)
  part(0,1.1,-3.1,1.1,.4,2.2,gold,.85)
  part(0,0,-3.69,2.9,1.17,.37,slate)
  part(0,0,-3.74,2.42,.82,.1,dark)
  for(let i=-4;i<=4;i++)part(i*.247,0,-3.79,.11,.52,.1,i%3?slate:cyan,1,0,0,i%3?0:1)
  for(const s of [-1,1]){
    part(s*2,0,-2.66,2.4,.63,6.4,slate,.5,-s*.45)
    // Swept, split delta wings with ivory armour and amber recognition strips
    for(let i=0;i<5;i++){
      const x=2+i*.85
      part(s*x,-.13+i*.08,-3.24-i*.26,1.21,.5,6.55-i*.91,i===3?gold:pale,.71,-s*.6,.08)
      part(s*x,-.13+i*.08,-3.45-i*.26,1.24,.58,.47,gun)
    }
    part(s*5.86,.24,-4.86,.45,.65,2.3,slate,.76,-s*.28,.7)
    part(s*5.93,.37,-4.94,.22,.21,.23,s===1?cyan:0xff4856,1,0,0,1)
    part(s*3.07,.18,-4.09,2.16,2,6.3,gun,.74)
    part(s*3.07,.45,-3.95,2.15,1.8,4.8,pale,.91)
    part(s*3.07,.41,.82,1.95,1.61,2.95,slate,.46,0,-.38)
    part(s*3.07,1.27,-3.07,.84,.16,3.85,gold,.71)
    part(s*3.54,1.78,-4.85,.26,2.25,3.76,gun,.38,-s*.37,-.92)
    part(s*3.54,2.79,-4.8,.27,.21,1.06,gold,.78,0,-.43)
    for(let i=0;i<5;i++)part(s*2.77,1.41,-2.71+i*.39,.57,.08,.18,gun)
    for(const [z,r,c,em] of [[-4.31,2.04,slate,0],[-4.48,1.82,dark,0],[-4.53,1.59,0x2bdff1,1],[-4.58,1.37,0x24619d,0],[-4.61,1.12,cyan,1],[-4.64,.74,0xf6ffff,1]]){
      part(s*3.07,.17,z,r,r,.33,c,1,0,0,em)
    }
  }
  return m
}
function rock(seed:number){
  const rng=random(seed),m=new Model(),rings:V[][]=[]
  const n=11
  for(let j=0;j<=7;j++){
    const ring:V[]=[]
    for(let i=0;i<n;i++){
      const a=(i+j*.39)*2*Math.PI/n,b=j*Math.PI/7,r=.72+rng()*.37
      ring.push([Math.cos(a)*Math.sin(b)*r,Math.cos(b)*(j===0||j===7?.82:r*.88),Math.sin(a)*Math.sin(b)*r*.82])
    }
    rings.push(ring)
  }
  for(let j=0;j<7;j++)for(let i=0;i<n;i++){
    const k=(i+1)%n,A=rings[j],B=rings[j+1],c=[0x9d8076,0x7f7483,0x877b81,0x767287,0x6e6474][Math.floor(rng()*5)]
    if(j)m.face(A[i],A[k],B[i],c,-1)
    if(j<6)m.face(A[k],B[k],B[i],c,-1)
  }
  return m
}
function deck(){
  const m=new Model(),p=m.section.bind(m)
  for(let i=-5;i<=5;i++)for(let j=0;j<10;j++){
    p(i*1.95,-2.06,j*1.98,1.94,.16,1.95,(i+j)%2?0x45516a:0x3d4964)
  }
  for(const s of [-1,1]){
    p(s*9.1,.8,-1,.6,7.2,22,gun)
    p(s*1.35,-1.96,0,.085,.04,18,cyan,1,0,0,.87)
    for(let i=0;i<7;i++){
      p(s*8.69,.72,i*3,.5,6.47,.51,slate)
      p(s*8.38,1.55,i*3,.16,2.16,.37,cyan,1,0,0,1)
      p(0,3.8,i*3,17.6,.55,.46,slate)
      p(s*2.9,3.44,i*3,3.7,.12,.26,0xffdeb5,1,0,0,1)
    }
    p(s*5.9,-.97,7.48,3.6,2.2,4,gun)
    p(s*5.9,.1,7.45,3.18,.64,3.86,slate)
    p(s*5.9,.48,7.47,2.85,.08,3.65,s<0?cyan:gold,1,0,0,.88)
    for(let i=0;i<3;i++){
      p(s*5.87,-.81,7.4+i*1.3,3.83,1.43,1.2,dark)
      p(s*5.92,-.72,7.45+i*1.3,3.85,1.11,1,slate)
      p(s*5.86,-.38,7.54+i*1.3,3.99,.09,.76,gold)
      p(s*5.88,.95,8.14+i*1.1,3.4,1.2,.98,gun)
      for(let j=0;j<4;j++)p(s*5.86,1.33-j*.18,8.3+i*1.1,3.52,.062,.46+j*.1,j===3?gold:cyan,1,0,0,.98)
    }
    // Pilot and engineer crash seats with harness, headrest and arm rests
    const x=s===-1?0:3.25
    p(x,-1.24,12.55,.77,1.6,.92,slate)
    p(x,-.49,12.03,1.77,.49,1.71,dark)
    p(x,.24,11.86,1.62,1.93,.49,gun,.91)
    p(x,.17,11.79,1.11,1.29,.21,slate)
    p(x,.49,11.66,.82,.36,.16,dark)
    p(x,.5,11.64,.51,.09,.12,cyan,1,0,0,.85)
    p(x,1.19,11.92,1.22,.56,.55,slate)
    for(const k of [-1,1]){
      p(x+k*.66,.19,11.77,.13,1.61,.25,gold)
      p(x+k*.92,-.12,12.01,.27,.34,1.12,slate)
    }
    p(s*4.54,.99,17.5,.42,6.8,1.09,gun)
    for(let i=0;i<8;i++){
      const x=s*(.55+i*1.01)
      p(x,-1.17,15.22,1,1.71,2.5,slate)
      p(x,-.22,15.2,.96,.52,1.14,gun)
      p(x,-.14,15.15,.77,.23,.1,i%3?cyan:gold,1,0,0,1)
    }
  }
  p(0,4,-1,18,.28,22,gun)
  return m
}
// Perspective windscreen. Layer rubber seals, the armoured spars and the
// forward lip at distinct depths so the seat can move inside this frame.
function windscreen(){
  const m=new Model(),p=m.section.bind(m)
  for(const side of [-1,1]){
    for(const [x,w,h,color] of [[2.75,.55,.67,dark],[2.76,.42,.52,slate],[2.61,.084,.44,pale],[2.94,.06,.67,gun]]){
      p(side*x,-.41,2.54,w,h,2.55,color,.92,side*.52,3.32)
    }
    for(let i=0;i<6;i++){
      const t=i/6
      p(side*(2.72+t*.52),-.41+3.32*t,2.54+2.55*t,.56,.12,.098,gun)
      p(side*(2.61+t*.52),-.41+3.32*t,2.48+2.55*t,.064,.07,.068,i===1?gold:pale)
    }
    p(side*2.16,-.96,2.75,1.7,.85,1.7,gun,.96,side*.25,.31)
    p(side*1.98,-.84,2.62,1.5,.15,1.25,slate,.91,side*.25,.38)
    for(let i=0;i<10;i++)p(side*(1.43+.11*i),-.72,2.78,.064,.056,.77,i===3?cyan:dark,1,side*.08,.24,i===3?.9:0)
    p(side*.9,-.87,2.78,.16,.12,1.12,gun,.7,side*.35,.36)
  }
  p(0,-1.35,2.78,5.62,.62,1.42,dark,1.3,0,.15)
  p(0,-.89,3.82,3.36,.19,.53,slate,1,0,.04)
  p(0,2.92,4.91,6.84,.36,.45,gun)
  return m
}
function dock(world='neris'){
  const m=new Model(),p=m.section.bind(m)
  for(const s of [-1,1]){
    for(let i=0;i<8;i++){
      p(s*24,-4,i*13,16,6,12.9,slate)
      p(s*15,-.73,i*13,1,.47,10,cyan,1,0,0,1)
      const ice=world==='thalos',garden=world==='aven',sun=world==='veyra'
      const lamp=ice?0x86efff:garden?0x89f5c1:sun?0xff7261:gold
      const h=ice?18+(i%3)*8:sun?14+(i%2)*14:garden?12:21
      p(s*28,h*.5-4,i*13,6,h,8,ice?pale:garden?0x477269:gun,ice?.29:1,ice?s*2:0,0)
      p(s*24,3,i*13,1,10,3,lamp,1,0,0,.89)
      if(ice){
        p(s*37,14,i*13,11,28,11,0x7ca1bf,.13,s*4,9)
        p(s*24,13,i*13,1,19,4,pale,.23,-s*8,9)
      }else if(garden){
        p(s*26,11,i*13,13,7,10,0x327764,.46,0,4)
        p(s*30,10,i*13,11,6,9,0x609960,.66,0,3)
        if(i%2===0)p(s*15,16,i*13,30,1.1,2,0xd3be88)
      }else if(sun){
        p(s*31,h-4,i*13,17,2,12,0xb35640,.7,0,1)
        for(let j=0;j<3;j++)p(s*22,h-6-j*2,i*13,1,.33,10,lamp,1,0,0,1)
      }else if(i%3===0){
        p(s*23,18,i*13,20,2,2,slate)
        p(s*15,14,i*13,1,9,1,gold)
      }
    }
  }
  p(0,-7,-12,70,2,128,gun)
  for(let i=0;i<14;i++){
    p(0,-5.87,i*8-10,29,.22,7.72,i%2?slate:gun)
    p(0,-5.71,i*8-9,.6,.12,4,gold)
    for(const side of [-1,1]){
      p(10*side,-5.68,i*8-8,1.25,.25,4,cyan,1,0,0,.86)
      p(24*side,-.78,i*8-10,8,.41,5,dark)
      for(let r=0;r<4;r++)p((21+r*2)*side,-.54,i*8-10,.93,.18,4,pale)
    }
  }
  return m
}
const vs=`attribute vec3 p,n,c;
attribute float mat;
uniform vec3 shift,rot;
uniform float scale;
varying vec3 col,N,pos;
varying float m;
vec3 turn(vec3 a){
  vec3 s=sin(rot),k=cos(rot);
  a.xy=mat2(k.z,s.z,-s.z,k.z)*a.xy;
  a.yz=mat2(k.x,s.x,-s.x,k.x)*a.yz;
  a.xz=mat2(k.y,s.y,-s.y,k.y)*a.xz;
  return a;
}
void main(){
  vec3 v=shift+turn(p)*scale;
  N=turn(n);col=c;m=mat;pos=p;
  gl_Position=vec4(v.x*.952,v.y*1.692,v.z*1.0001-.2,v.z);
}`
const fs=`precision highp float;
varying vec3 col,N,pos;
varying float m;
float h(vec3 p){
  p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);
}
void main(){
  vec3 a=normalize(N);
  if(a.z>0.)a=-a;
  float lit=max(0.,dot(a,normalize(vec3(-.69,.67,-.44))));
  float rim=max(0.,dot(a,vec3(.64,.54,.37)));
  vec3 tex=col;
  if(m<0.){
    tex*=.72+.29*h(floor(pos*6.))+.22*h(floor(pos*31.))+.17*h(floor(pos*100.));
  }
  if(m>=0.&&m<.45){
    float grain=h(floor(pos*55.));
    vec2 panel=fract(vec2(pos.x+pos.y*.5,pos.z)*1.16);
    float joint=step(.981,max(panel.x,panel.y));
    tex*=.94+.12*grain-.19*joint;
    tex+=vec3(.12,.21,.26)*pow(1.-abs(a.z),4.)*.48;
  }
  vec3 result=tex*(vec3(.22,.26,.41)+vec3(1.16,1.02,.9)*lit)+vec3(.11,.27,.44)*rim;
  gl_FragColor=vec4(mix(result,tex,clamp(m,0.,1.)),1.);
}`
class Hangar{
  canvas=document.createElement('canvas')
  gl=this.canvas.getContext('webgl',{alpha:true,premultipliedAlpha:false,antialias:true})
  models:{start:number,count:number}[]=[]
  draw!:(model:number,x:number,y:number,z:number,scale?:number,pitch?:number,yaw?:number,roll?:number)=>void
  constructor(){
    const gl=this.gl
    if(!gl)return
    const program=gl.createProgram()!
    for(const [kind,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]] as const){
      const sh=gl.createShader(kind)!
      gl.shaderSource(sh,src);gl.compileShader(sh);gl.attachShader(program,sh)
    }
    gl.linkProgram(program)
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)){this.gl=null;return}
    gl.useProgram(program)
    const data:number[]=[]
    for(const model of [shuttle(),deck(),dock(),rock(131),rock(344),rock(509),rock(17),windscreen(),dock('aven'),dock('thalos'),dock('veyra')]){
      this.models.push({start:data.length/10,count:model.a.length/10})
      for(const v of model.a)data.push(v)
    }
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW)
    for(const [i,name] of ['p','n','c','mat'].entries()){
      const l=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(l)
      gl.vertexAttribPointer(l,i===3?1:3,gl.FLOAT,false,40,i*12)
    }
    const shift=gl.getUniformLocation(program,'shift'),rot=gl.getUniformLocation(program,'rot'),k=gl.getUniformLocation(program,'scale')
    this.draw=(i,x,y,z,s=1,a=0,b=0,c=0)=>{
      gl.uniform3f(shift,x,y,z);gl.uniform3f(rot,a,b,c);gl.uniform1f(k,s)
      gl.drawArrays(gl.TRIANGLES,this.models[i].start,this.models[i].count)
    }
    gl.enable(gl.DEPTH_TEST)
    this.canvas.addEventListener('webglcontextrestored',()=>{renderer=undefined})
  }
  paint(ctx:CanvasRenderingContext2D,s:ShipSession,quality:number,motion:boolean){
    const gl=this.gl
    if(!gl||gl.isContextLost())return false
    const w=[576,768,960][quality]||960
    if(this.canvas.width!==w){this.canvas.width=w;this.canvas.height=w*9/16}
    gl.viewport(0,0,w,w*9/16)
    gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT)
    const rear=s.view==='rear',dock=s.leg==='docked'
    if(s.phase==='bay')this.draw(1,(200-s.bx)/17,-.37,(s.by-208)/13+2.7)
    else{
      const behind=rear?19:0,dy=rear?-3.3:0
      const port=(id:string)=>id==='aven'?8:id==='thalos'?9:id==='veyra'?10:2
      if(s.z<160)this.draw(port(s.from),-s.sx,dy+s.sy,behind-s.z)
      // The capture rail seats the ship only after the pilot lines up and powers down the strip.
      const final=Math.max(0,(s.z-1670)/130)
      if(s.z>1040)this.draw(port(s.to),(s.portX-s.sx)*(1-final),(s.sy-s.portY)*(1-final)+dy+3.8*final,behind+1750-s.z)
      for(const [i,m] of s.meteors.entries()){
        const z=m.z-s.z+behind
        if(z<0||z>(quality?1150:675)||m.hit)continue
        this.draw(3+i%4,m.x-s.sx,s.sy-m.y+dy,z,m.r,m.rot*.3,m.rot,i)
      }
      if(!rear){
        gl.clear(gl.DEPTH_BUFFER_BIT)
        this.draw(7,motion?-s.vx*.00074:0,motion?s.vy*.00049:0,0,1,0,0,motion?s.vx*.0003:0)
      }
      if(rear)this.draw(0,0,dy,behind,1,dock?-.08:-.31+s.vy*.0016,dock?1.06:motion?s.vx*.003:0,motion?-s.vx*.006:0)
    }
    ctx.drawImage(this.canvas,0,0,960,540)
    return true
  }
}
let renderer:Hangar|undefined
export function drawMesh(c:CanvasRenderingContext2D,s:ShipSession,q:number,motion:boolean){
  return (renderer??=new Hangar()).paint(c,s,q,motion)
}
