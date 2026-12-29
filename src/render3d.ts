// Retro pixel-textured WebGL 3D rear third-person world renderer.
// Read-only consumer of Game & World; shares Camera.view3d matrices 1:1 with ray-to-ground aim.
// Uses its own <canvas id="world3d"> surface so existing 2D/2.5D <canvas id="world"> stays intact.
import type {Game,SlashFx} from './game.ts'
import type {World} from './world.ts'
import type {Region} from './data.ts'
import {buildTextureBank,type TexKey} from './textures3d.ts'
import {buildWorldMesh,VSTRIDE,type WorldMesh} from './mesh3d.ts'
import {timeOfDay,type TimePhase} from './lighting.ts'
import {liveNpcPos,gardenPlots,parcelSpot,observatoryConsole,watchtowerConsole,localInspects} from './daily.ts'
import {blades,coats} from './equipment.ts'
import {armored,shielding} from './enemies.ts'
import {distance} from './physics.ts'
import type {Camera3DState} from './math3d.ts'

// --- GLSL SHADERS (matte pixel-art lighting, crisp nearest-neighbor texels, zero bloom) ---

const SKY_VS=`
attribute vec2 aPos;
varying vec2 vUv;
void main(){vUv=aPos*0.5+0.5;gl_Position=vec4(aPos,0.9999,1.0);}`

const SKY_FS=`
precision mediump float;
varying vec2 vUv;
uniform vec3 uZenith;
uniform vec3 uMid;
uniform vec3 uHorizon;
uniform vec3 uCloudHi;
uniform vec3 uCloudLo;
uniform float uYaw;
uniform float uPitch;
uniform float uTime;
uniform float uStars;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){
  // Shift horizon line according to camera pitch
  float hLine=clamp(0.46+uPitch*0.65,0.22,0.72);
  float t=clamp((vUv.y-hLine)/(1.0-hLine+0.001),0.0,1.0);
  vec3 col=mix(uHorizon,uMid,smoothstep(0.0,0.45,t));
  col=mix(col,uZenith,smoothstep(0.35,1.0,t));
  if(vUv.y<hLine){
    col=mix(uHorizon,uMid*0.62,clamp((hLine-vUv.y)*2.8,0.0,1.0));
  }
  // Flatter, wider layered cumulus clouds drifting horizontally with yaw (matches Image 3 horizon!)
  vec2 px=floor(vec2(vUv.x*160.0+(uYaw*32.0)+uTime*0.45,vUv.y*96.0));
  float band=smoothstep(hLine+0.02,hLine+0.14,vUv.y)*(1.0-smoothstep(hLine+0.28,hLine+0.50,vUv.y));
  if(band>0.01){
    float c1=sin(px.x*0.075+0.6)*0.5+0.5;
    float c2=sin(px.x*0.16+2.1)*cos(px.y*0.42)*0.5+0.5;
    float puffs=(c1*0.62+c2*0.38)*band;
    float mask=step(0.36,puffs);
    float lit=step(0.46,puffs+(vUv.y-hLine)*0.32);
    if(mask>0.5){
      col=mix(col,mix(uCloudLo,uCloudHi,lit),0.78);
    }
  }
  // Subtle pixel stars at night
  if(uStars>0.05&&vUv.y>hLine+0.08){
    vec2 sp=floor(vec2(vUv.x*140.0+uYaw*42.0,vUv.y*80.0));
    float st=step(0.992,hash(sp));
    col+=vec3(0.85,0.92,1.0)*st*uStars;
  }
  // Distant atmospheric mountain ridge silhouettes hugging horizon
  float wx=floor(vUv.x*160.0+uYaw*48.0);
  float ridgeA=hLine+0.015+sin(wx*0.085)*0.05+sin(wx*0.23)*0.02;
  float ridgeB=hLine-0.012+sin(wx*0.13+2.1)*0.04+cos(wx*0.31)*0.018;
  if(vUv.y<ridgeA&&vUv.y>=hLine-0.12)col=mix(uHorizon,uMid*0.72,0.52);
  if(vUv.y<ridgeB&&vUv.y>=hLine-0.16)col=mix(uHorizon,uMid*0.55,0.72);
  gl_FragColor=vec4(col,1.0);
}`

const WORLD_VS=`
attribute vec3 aPos;
attribute vec3 aNorm;
attribute vec2 aUv;
attribute vec3 aCol;
uniform mat4 uViewProj;
varying vec3 vWorld;
varying vec3 vNorm;
varying vec2 vUv;
varying vec3 vCol;
void main(){
  vWorld=aPos;
  vNorm=aNorm;
  vUv=aUv;
  vCol=aCol;
  gl_Position=uViewProj*vec4(aPos,1.0);
}`

const WORLD_FS=`
precision mediump float;
uniform sampler2D uTex;
uniform vec3 uSunDir;
uniform vec3 uSunCol;
uniform vec3 uSkyAmb;
uniform vec3 uGroundAmb;
uniform vec3 uFogCol;
uniform float uFogNear;
uniform float uFogFar;
uniform vec3 uCamEye;
uniform vec3 uPlayerPos;
uniform float uAlphaCut;
uniform float uDoubleSided;
uniform float uEmissive;
uniform float uOccludeFade;
uniform vec2 uUvScroll;
uniform float uTime;
varying vec3 vWorld;
varying vec3 vNorm;
varying vec2 vUv;
varying vec3 vCol;

// Crisp 4x4 ordered Bayer matrix for retro pixel-art occlusion fade
float bayer4(vec2 p){
  vec2 m=mod(floor(p),4.0);
  float i=m.x+m.y*4.0;
  if(i<0.5)return 0.0625; if(i<1.5)return 0.5625; if(i<2.5)return 0.1875; if(i<3.5)return 0.6875;
  if(i<4.5)return 0.8125; if(i<5.5)return 0.3125; if(i<6.5)return 0.9375; if(i<7.5)return 0.4375;
  if(i<8.5)return 0.2500; if(i<9.5)return 0.7500; if(i<10.5)return 0.1250; if(i<11.5)return 0.6250;
  if(i<12.5)return 1.0000; if(i<13.5)return 0.5000; if(i<14.5)return 0.8750;
  return 0.3750;
}

void main(){
  vec4 tex=texture2D(uTex,vUv+uUvScroll);
  if(uAlphaCut>0.1&&tex.a<0.45)discard;
  float dist=length(vWorld-uCamEye);
  // Prevent any tree crown or banner from ever filling the camera lens!
  if(uAlphaCut>0.5&&dist<54.0){
    float keep=clamp((dist-18.0)/36.0,0.0,1.0);
    if(bayer4(gl_FragCoord.xy)>=keep)discard;
  }
  if(uOccludeFade>0.5&&vWorld.y>26.0){
    vec3 seg=uPlayerPos-uCamEye;
    float sl2=dot(seg,seg);
    float proj=clamp(dot(vWorld-uCamEye,seg)/(sl2+0.001),0.0,1.0);
    if(proj>0.14&&proj<0.86){
      vec3 closest=uCamEye+seg*proj;
      float d=length(vWorld.xz-closest.xz);
      float dy=abs(vWorld.y-closest.y);
      if(d<18.0&&dy<42.0){
        if(bayer4(gl_FragCoord.xy)<0.52)discard;
      }
    }
  }
  vec3 N=normalize(vNorm);
  float ndl=dot(N,uSunDir);
  if(uDoubleSided>0.5)ndl=abs(ndl)*0.72+0.28;
  float diff=smoothstep(-0.15,0.85,ndl);
  // Calibrated matte sunlight + cool indigo bounce shadow (zero clipped white awnings, zero specular bloom!)
  vec3 amb=mix(uGroundAmb,uSkyAmb,N.y*0.5+0.5);
  vec3 lit=tex.rgb*vCol*(amb*0.78+uSunCol*diff*0.54);
  if(uEmissive>0.5)lit=tex.rgb*vCol*1.04;
  float fog=clamp((dist-uFogNear)/(uFogFar-uFogNear),0.0,0.92);
  vec3 finalCol=mix(lit,uFogCol,fog*(1.0-uEmissive*0.6));
  gl_FragColor=vec4(finalCol,1.0);
}`

const GROUND_FS=`
precision mediump float;
uniform sampler2D uMask;
uniform sampler2D uCobble;
uniform sampler2D uGrass;
uniform vec2 uWorldSize;
uniform vec3 uSunDir;
uniform vec3 uSunCol;
uniform vec3 uSkyAmb;
uniform vec3 uFogCol;
uniform float uFogNear;
uniform float uFogFar;
uniform vec3 uCamEye;
varying vec3 vWorld;
varying vec3 vNorm;
varying vec2 vUv;
varying vec3 vCol;
void main(){
  vec2 wuv=vWorld.xz/uWorldSize;
  vec3 m=texture2D(uMask,wuv).rgb;
  vec2 tileUv=vWorld.xz/36.0;
  vec3 cob=texture2D(uCobble,tileUv).rgb;
  vec3 grs=texture2D(uGrass,tileUv*0.85).rgb;
  float road=smoothstep(0.28,0.68,m.r);
  vec3 base=mix(grs,cob,road);
  // Soft pale trim at landmark pads (m.g)
  if(m.g>0.25)base=mix(base,vec3(0.86,0.79,0.68),0.26*m.g);
  // Grounded ambient occlusion shadow underneath buildings, walls and tree canopies (m.b)
  base*=mix(1.0,0.60,clamp(m.b,0.0,1.0));
  vec3 lit=base*(uSkyAmb*0.88+uSunCol*0.58);
  float dist=length(vWorld-uCamEye);
  float fog=clamp((dist-uFogNear)/(uFogFar-uFogNear),0.0,0.92);
  gl_FragColor=vec4(mix(lit,uFogCol,fog),1.0);
}`

// Dynamic solid color pass (actors, cape-less parts, enemies, slash arcs, bolts, markers, route trail)
const DYN_FS=`
precision mediump float;
uniform vec3 uSunDir;
uniform vec3 uSunCol;
uniform vec3 uSkyAmb;
uniform vec3 uGroundAmb;
uniform vec3 uFogCol;
uniform float uFogNear;
uniform float uFogFar;
uniform vec3 uCamEye;
uniform sampler2D uCapeTex;
uniform float uUseCape;
uniform float uUnlit;
uniform float uAlpha;
varying vec3 vWorld;
varying vec3 vNorm;
varying vec2 vUv;
varying vec3 vCol;
void main(){
  vec3 base=vCol;
  if(uUseCape>0.5){
    vec4 t=texture2D(uCapeTex,vUv);
    if(t.a<0.4)discard;
    base=t.rgb*vCol;
  }
  vec3 N=normalize(vNorm);
  float diff=max(0.0,dot(N,uSunDir))*0.65+max(0.0,-dot(N,uSunDir))*0.12;
  vec3 amb=mix(uGroundAmb,uSkyAmb,N.y*0.5+0.5);
  vec3 lit=uUnlit>0.5?base:base*(amb*1.04+uSunCol*diff*0.72);
  float dist=length(vWorld-uCamEye);
  float fog=clamp((dist-uFogNear)/(uFogFar-uFogNear),0.0,0.90);
  gl_FragColor=vec4(mix(lit,uFogCol,fog*(1.0-uUnlit*0.65)),uAlpha);
}`

interface Palette {
  zenith:[number,number,number]
  mid:[number,number,number]
  horizon:[number,number,number]
  cloudHi:[number,number,number]
  cloudLo:[number,number,number]
  sunDir:[number,number,number]
  sunCol:[number,number,number]
  skyAmb:[number,number,number]
  groundAmb:[number,number,number]
  fogCol:[number,number,number]
  fogNear:number
  fogFar:number
  stars:number
}

function getPalette(region:Region,phase:TimePhase,isRoom:boolean):Palette{
  if(isRoom)return {
    zenith:[.07,.06,.14],mid:[.12,.10,.20],horizon:[.18,.15,.26],
    cloudHi:[.30,.26,.40],cloudLo:[.16,.14,.26],
    sunDir:[.32,.85,.42],sunCol:[1.02,.88,.72],
    skyAmb:[.48,.44,.58],groundAmb:[.28,.24,.36],
    fogCol:[.14,.12,.22],fogNear:320,fogFar:1050,stars:0
  }
  if(region==='neris')return {
    zenith:[.12,.18,.30],mid:[.24,.33,.46],horizon:[.42,.52,.64],
    cloudHi:[.70,.78,.86],cloudLo:[.42,.50,.62],
    sunDir:[-.48,.68,.55],sunCol:[.92,.96,1.04],
    skyAmb:[.48,.56,.70],groundAmb:[.24,.28,.38],
    fogCol:[.40,.50,.62],fogNear:280,fogFar:1220,stars:0.25
  }
  if(region==='thalos')return {
    zenith:[.18,.30,.46],mid:[.38,.56,.70],horizon:[.68,.82,.90],
    cloudHi:[.92,.97,1.0],cloudLo:[.62,.76,.88],
    sunDir:[-.52,.64,.56],sunCol:[.96,1.0,1.08],
    skyAmb:[.58,.68,.82],groundAmb:[.30,.38,.50],
    fogCol:[.62,.76,.86],fogNear:280,fogFar:1260,stars:0.15
  }
  if(region==='veyra')return {
    zenith:[.20,.11,.24],mid:[.48,.24,.34],horizon:[.82,.52,.44],
    cloudHi:[.98,.78,.64],cloudLo:[.64,.38,.46],
    sunDir:[-.58,.52,.62],sunCol:[1.08,.76,.56],
    skyAmb:[.56,.40,.54],groundAmb:[.30,.20,.30],
    fogCol:[.72,.46,.44],fogNear:260,fogFar:1180,stars:0.2
  }
  if(region==='port')return {
    zenith:[.10,.08,.18],mid:[.24,.17,.30],horizon:[.54,.34,.36],
    cloudHi:[.82,.58,.48],cloudLo:[.38,.26,.38],
    sunDir:[-.50,.56,.66],sunCol:[1.04,.74,.52],
    skyAmb:[.42,.36,.52],groundAmb:[.22,.18,.28],
    fogCol:[.38,.28,.36],fogNear:240,fogFar:1120,stars:0.55
  }
  // Aven palettes — default morning matches Image 3 golden-lavender harmony!
  if(phase==='night')return {
    zenith:[.07,.08,.20],mid:[.16,.18,.34],horizon:[.30,.30,.50],
    cloudHi:[.46,.46,.66],cloudLo:[.22,.22,.40],
    sunDir:[-.40,.72,.56],sunCol:[.68,.76,1.0],
    skyAmb:[.34,.36,.54],groundAmb:[.18,.18,.30],
    fogCol:[.26,.28,.46],fogNear:240,fogFar:1150,stars:0.85
  }
  if(phase==='evening')return {
    zenith:[.26,.24,.46],mid:[.54,.42,.58],horizon:[.88,.66,.56],
    cloudHi:[.98,.84,.72],cloudLo:[.68,.52,.64],
    sunDir:[-.64,.48,.60],sunCol:[1.08,.82,.60],
    skyAmb:[.58,.50,.66],groundAmb:[.32,.28,.40],
    fogCol:[.74,.58,.58],fogNear:290,fogFar:1280,stars:0.22
  }
  if(phase==='day')return {
    zenith:[.30,.46,.72],mid:[.54,.68,.84],horizon:[.84,.86,.88],
    cloudHi:[1.0,.97,.92],cloudLo:[.74,.78,.88],
    sunDir:[-.52,.74,.44],sunCol:[1.04,.98,.90],
    skyAmb:[.62,.68,.80],groundAmb:[.34,.36,.40],
    fogCol:[.74,.78,.84],fogNear:330,fogFar:1380,stars:0
  }
  // Morning (signature Image 3 warm apricot-lavender sky!)
  return {
    zenith:[.30,.36,.60],mid:[.58,.54,.72],horizon:[.90,.76,.68],
    cloudHi:[.98,.90,.80],cloudLo:[.70,.60,.72],
    sunDir:[-.58,.58,.56],sunCol:[1.02,.88,.72],
    skyAmb:[.58,.56,.72],groundAmb:[.34,.32,.40],
    fogCol:[.74,.68,.74],fogNear:240,fogFar:1220,stars:0
  }
}

function hexRGB(h:string):[number,number,number]{
  const s=h.startsWith('#')?h.slice(1):h
  const n=parseInt(s.length===3?s.split('').map(c=>c+c).join(''):s.slice(0,6),16)
  return [((n>>16)&255)/255,((n>>8)&255)/255,(n&255)/255]
}

// Reusable dynamic buffer for actors, combat FX, markers, bolts & cape segments.
class DynBuf {
  data=new Float32Array(262144)
  len=0
  reset(){this.len=0}
  private grow(add:number){
    if(this.len+add<=this.data.length)return
    const next=new Float32Array(Math.max(this.data.length*2,this.len+add+4096))
    next.set(this.data.subarray(0,this.len))
    this.data=next
  }
  push(x:number,y:number,z:number,nx:number,ny:number,nz:number,u:number,v:number,c:[number,number,number]){
    this.grow(VSTRIDE)
    const i=this.len
    this.data[i]=x;this.data[i+1]=y;this.data[i+2]=z
    this.data[i+3]=nx;this.data[i+4]=ny;this.data[i+5]=nz
    this.data[i+6]=u;this.data[i+7]=v
    this.data[i+8]=c[0];this.data[i+9]=c[1];this.data[i+10]=c[2]
    this.len+=VSTRIDE
  }
  // Rotated oriented box around pivot (px, py, pz) with yaw heading (angle in XZ where +X is 0, +Z is PI/2).
  obox(
    px:number,py:number,pz:number,yaw:number,
    ox:number,oy:number,oz:number,w:number,h:number,d:number,
    col:[number,number,number],shade=0.80
  ){
    const cs=Math.cos(yaw),sn=Math.sin(yaw)
    // Local +Z = forward (cs, 0, sn); Local +X = right (-sn, 0, cs); Local +Y = up
    const toW=(lx:number,ly:number,lz:number):[number,number,number]=>[
      px+(-sn)*(ox+lx)+cs*(oz+lz),
      py+oy+ly,
      pz+cs*(ox+lx)+sn*(oz+lz)
    ]
    const nW=(nx:number,ny:number,nz:number):[number,number,number]=>[
      (-sn)*nx+cs*nz,ny,cs*nx+sn*nz
    ]
    const hw=w*.5,hd=d*.5,hh=h*.5
    const dark:[number,number,number]=[col[0]*shade,col[1]*shade,col[2]*shade]
    const q=(
      a:[number,number,number],b:[number,number,number],c:[number,number,number],dd:[number,number,number],
      n:[number,number,number],topC=col,botC=dark
    )=>{
      this.push(a[0],a[1],a[2],n[0],n[1],n[2],0,1,botC)
      this.push(b[0],b[1],b[2],n[0],n[1],n[2],1,1,botC)
      this.push(c[0],c[1],c[2],n[0],n[1],n[2],1,0,topC)
      this.push(a[0],a[1],a[2],n[0],n[1],n[2],0,1,botC)
      this.push(c[0],c[1],c[2],n[0],n[1],n[2],1,0,topC)
      this.push(dd[0],dd[1],dd[2],n[0],n[1],n[2],0,0,topC)
    }
    q(toW(-hw,-hh,hd),toW(hw,-hh,hd),toW(hw,hh,hd),toW(-hw,hh,hd),nW(0,0,1))
    q(toW(hw,-hh,-hd),toW(-hw,-hh,-hd),toW(-hw,hh,-hd),toW(hw,hh,-hd),nW(0,0,-1))
    q(toW(hw,-hh,hd),toW(hw,-hh,-hd),toW(hw,hh,-hd),toW(hw,hh,hd),nW(1,0,0))
    q(toW(-hw,-hh,-hd),toW(-hw,-hh,hd),toW(-hw,hh,hd),toW(-hw,hh,-hd),nW(-1,0,0))
    q(toW(-hw,hh,hd),toW(hw,hh,hd),toW(hw,hh,-hd),toW(-hw,hh,-hd),nW(0,1,0),col,col)
    q(toW(-hw,-hh,-hd),toW(hw,-hh,-hd),toW(hw,-hh,hd),toW(-hw,-hh,hd),nW(0,-1,0),dark,dark)
  }
  diamond(x:number,y:number,z:number,r:number,col:[number,number,number]){
    const top:[number,number,number]=[x,y+r*1.3,z],bot:[number,number,number]=[x,y-r*1.3,z]
    const ring:[number,number,number][]=[[x+r,y,z],[x,y,z+r],[x-r,y,z],[x,y,z-r]]
    for(let i=0;i<4;i++){
      const a=ring[i],b=ring[(i+1)%4]
      this.push(a[0],a[1],a[2],a[0]-x,.4,a[2]-z,0,0,col)
      this.push(b[0],b[1],b[2],b[0]-x,.4,b[2]-z,1,0,col)
      this.push(top[0],top[1],top[2],0,1,0,.5,1,col)
      const dc:[number,number,number]=[col[0]*.78,col[1]*.78,col[2]*.78]
      this.push(b[0],b[1],b[2],b[0]-x,-.4,b[2]-z,1,0,dc)
      this.push(a[0],a[1],a[2],a[0]-x,-.4,a[2]-z,0,0,dc)
      this.push(bot[0],bot[1],bot[2],0,-1,0,.5,1,dc)
    }
  }
  ring(x:number,y:number,z:number,r0:number,r1:number,seg:number,col:[number,number,number]){
    for(let i=0;i<seg;i++){
      const a0=(i/seg)*Math.PI*2,a1=((i+1)/seg)*Math.PI*2
      const c0=Math.cos(a0),s0=Math.sin(a0),c1=Math.cos(a1),s1=Math.sin(a1)
      this.push(x+c0*r0,y,z+s0*r0,0,1,0,0,0,col)
      this.push(x+c0*r1,y,z+s0*r1,0,1,0,0,1,col)
      this.push(x+c1*r1,y,z+s1*r1,0,1,0,1,1,col)
      this.push(x+c0*r0,y,z+s0*r0,0,1,0,0,0,col)
      this.push(x+c1*r1,y,z+s1*r1,0,1,0,1,1,col)
      this.push(x+c1*r0,y,z+s1*r0,0,1,0,1,0,col)
    }
  }
  // Articulated quad ribbon for NICRIS's Image-3 flowing violet heraldic cape!
  capeQuad(
    px:number,py:number,pz:number,yaw:number,
    yTop:number,yBot:number,zTop:number,zBot:number,
    wTop:number,wBot:number,swayTop:number,swayBot:number,
    v0:number,v1:number,col:[number,number,number]
  ){
    const cs=Math.cos(yaw),sn=Math.sin(yaw)
    const pt=(lx:number,ly:number,lz:number):[number,number,number]=>[
      px+(-sn)*lx+cs*lz, py+ly, pz+cs*lx+sn*lz
    ]
    const a=pt(-wBot*.5+swayBot,yBot,zBot),b=pt(wBot*.5+swayBot,yBot,zBot)
    const c=pt(wTop*.5+swayTop,yTop,zTop),d=pt(-wTop*.5+swayTop,yTop,zTop)
    const nx=-cs,nz=-sn
    this.push(a[0],a[1],a[2],nx,.2,nz,0,v1,col)
    this.push(b[0],b[1],b[2],nx,.2,nz,1,v1,col)
    this.push(c[0],c[1],c[2],nx,.2,nz,1,v0,col)
    this.push(a[0],a[1],a[2],nx,.2,nz,0,v1,col)
    this.push(c[0],c[1],c[2],nx,.2,nz,1,v0,col)
    this.push(d[0],d[1],d[2],nx,.2,nz,0,v0,col)
  }
  view(){return this.data.subarray(0,this.len)}
}

interface GpuMesh {buf:WebGLBuffer;count:number}
interface CachedWorld {
  batches:Map<TexKey,GpuMesh>
  emissive:GpuMesh
  water:GpuMesh
  waterfall:GpuMesh
  terrain:GpuMesh
  maskTex:WebGLTexture
  w:number;h:number;isRoom:boolean
}

const actorStyles:Record<string,[string,string,string,string]>={
  NICRIS:['#2d2d44','#7b4ea6','#201a2a','#b87556'],
  Lina:['#545276','#c394ff','#a65042','#dc926a'],
  Jan:['#474365','#e5a85e','#e9d7c5','#a8674e'],
  Rook:['#545065','#ffc05a','#412331','#bd7c5f'],
  Ivara:['#353252','#fdb870','#514057','#b87a5f'],
  Sol:['#c9ccdc','#ad8cf8','#f4ede1','#bf7d63'],
  Sera:['#944236','#f19e64','#311b26','#94543e'],
  Survivor:['#564564','#85daca','#4f3a4a','#aa6d55'],
  'Dock operator':['#87584a','#ffcd91','#594363','#bf7858'],
  Resident:['#4b4564','#e898a8','#4e3a46','#c27f62'],
  Florist:['#5a6e43','#e8e0d8','#653f34','#ce8e63'],
  Porter:['#537569','#c89554','#342532','#a46544'],
  Ranger:['#364566','#f5b164','#564050','#b47956'],
  Scholar:['#586793','#f6cd8d','#3d2e35','#d8986c'],
  Tala:['#6b4558','#ffca75','#2d1c30','#bd785d'],
  Bram:['#7d503e','#f8e2b5','#5e4a44','#c98968'],
  Nera:['#2f566c','#7efaf1','#1d182f','#b6725a'],
  Vey:['#3b425c','#ffc572','#8a839e','#a36752']
}

const CUTOUT_KEYS=new Set<TexKey>([
  'bannerPurple','bannerRose','awningAmber','awningTeal','awningRose',
  'awningPlum','awningViolet','foliageBlossom','foliageWisteria',
  'foliageGreen','foliageCypress','flowerBed','mossPatch','capeBack'
])

function compile(gl:WebGLRenderingContext,type:number,src:string){
  const sh=gl.createShader(type)!
  gl.shaderSource(sh,src);gl.compileShader(sh)
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh)||'shader error')
  return sh
}
function link(gl:WebGLRenderingContext,vs:string,fs:string){
  const p=gl.createProgram()!
  gl.attachShader(p,compile(gl,gl.VERTEX_SHADER,vs))
  gl.attachShader(p,compile(gl,gl.FRAGMENT_SHADER,fs))
  gl.linkProgram(p)
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p)||'link error')
  return p
}
function uploadTex(gl:WebGLRenderingContext,src:HTMLCanvasElement,repeat=true,nearest=true):WebGLTexture{
  const tex=gl.createTexture()!
  gl.bindTexture(gl.TEXTURE_2D,tex)
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,0)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,nearest?gl.NEAREST:gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,nearest?gl.NEAREST:gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src)
  return tex
}
function uploadMesh(gl:WebGLRenderingContext,arr:Float32Array):GpuMesh{
  const buf=gl.createBuffer()!
  gl.bindBuffer(gl.ARRAY_BUFFER,buf)
  gl.bufferData(gl.ARRAY_BUFFER,arr,gl.STATIC_DRAW)
  return {buf,count:arr.length/VSTRIDE}
}

export class Render3D {
  canvas:HTMLCanvasElement
  private gl:WebGLRenderingContext|null=null
  private unavailable=false
  private lost=false
  private skyProg!:WebGLProgram
  private worldProg!:WebGLProgram
  private groundProg!:WebGLProgram
  private dynProg!:WebGLProgram
  private skyQuad!:WebGLBuffer
  private dynBuf!:WebGLBuffer
  private capeBuf!:WebGLBuffer
  private whiteTex!:WebGLTexture
  private texBank=new Map<Region,Map<TexKey,WebGLTexture>>()
  private worldCache=new WeakMap<World,CachedWorld>()
  private dyn=new DynBuf()
  private dynShadow=new DynBuf()
  private dynGlow=new DynBuf()
  private dynUnlit=new DynBuf()
  private cape=new DynBuf()
  private onLost:(e:Event)=>void
  private onRestored:()=>void
  frameCount=0

  constructor(canvas:HTMLCanvasElement){
    this.canvas=canvas
    this.onLost=(e:Event)=>{e.preventDefault();this.lost=true}
    this.onRestored=()=>{
      this.lost=false
      this.texBank.clear()
      this.worldCache=new WeakMap()
      this.init()
    }
    canvas.addEventListener('webglcontextlost',this.onLost)
    canvas.addEventListener('webglcontextrestored',this.onRestored)
    this.init()
  }

  get available(){return Boolean(this.gl)&&!this.unavailable&&!this.lost}

  // Test hook helper to verify graceful context loss recovery without mutating gameplay.
  forceContextLoss(){this.lost=true}
  restoreContext(){this.onRestored()}

  private init(){
    if(this.unavailable)return
    try{
      const gl=this.canvas.getContext('webgl',{
        alpha:false,antialias:false,depth:true,powerPreference:'high-performance'
      })
      if(!gl){this.unavailable=true;return}
      this.gl=gl
      this.skyProg=link(gl,SKY_VS,SKY_FS)
      this.worldProg=link(gl,WORLD_VS,WORLD_FS)
      this.groundProg=link(gl,WORLD_VS,GROUND_FS)
      this.dynProg=link(gl,WORLD_VS,DYN_FS)
      this.skyQuad=gl.createBuffer()!
      gl.bindBuffer(gl.ARRAY_BUFFER,this.skyQuad)
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,-1,1,1,-1,1]),gl.STATIC_DRAW)
      this.dynBuf=gl.createBuffer()!
      this.capeBuf=gl.createBuffer()!
      const wc=document.createElement('canvas');wc.width=wc.height=1
      const wx=wc.getContext('2d')!;wx.fillStyle='#fff';wx.fillRect(0,0,1,1)
      this.whiteTex=uploadTex(gl,wc,false,true)
    }catch{
      this.unavailable=true
      this.gl=null
    }
  }

  private getTextures(region:Region):Map<TexKey,WebGLTexture>{
    let map=this.texBank.get(region)
    if(map)return map
    const gl=this.gl!
    const bank=buildTextureBank(region)
    map=new Map()
    for(const [k,canvas] of Object.entries(bank) as [TexKey,HTMLCanvasElement][]){
      map.set(k,uploadTex(gl,canvas,!CUTOUT_KEYS.has(k),true))
    }
    this.texBank.set(region,map)
    return map
  }

  private getWorld(m:World):CachedWorld{
    let cw=this.worldCache.get(m)
    if(cw)return cw
    const gl=this.gl!
    const built:WorldMesh=buildWorldMesh(m)
    const batches=new Map<TexKey,GpuMesh>()
    for(const [k,arr] of built.batches.entries()){
      batches.set(k,uploadMesh(gl,arr))
    }
    cw={
      batches,
      emissive:uploadMesh(gl,built.emissive),
      water:uploadMesh(gl,built.water),
      waterfall:uploadMesh(gl,built.waterfall),
      terrain:uploadMesh(gl,built.terrain),
      maskTex:uploadTex(gl,built.roadMask,false,false),
      w:built.w,h:built.h,isRoom:built.isRoom
    }
    this.worldCache.set(m,cw)
    return cw
  }

  private bindAttrib(prog:WebGLProgram){
    const gl=this.gl!,stride=VSTRIDE*4
    const aPos=gl.getAttribLocation(prog,'aPos')
    const aNorm=gl.getAttribLocation(prog,'aNorm')
    const aUv=gl.getAttribLocation(prog,'aUv')
    const aCol=gl.getAttribLocation(prog,'aCol')
    if(aPos>=0){gl.enableVertexAttribArray(aPos);gl.vertexAttribPointer(aPos,3,gl.FLOAT,false,stride,0)}
    if(aNorm>=0){gl.enableVertexAttribArray(aNorm);gl.vertexAttribPointer(aNorm,3,gl.FLOAT,false,stride,12)}
    if(aUv>=0){gl.enableVertexAttribArray(aUv);gl.vertexAttribPointer(aUv,2,gl.FLOAT,false,stride,24)}
    if(aCol>=0){gl.enableVertexAttribArray(aCol);gl.vertexAttribPointer(aCol,3,gl.FLOAT,false,stride,32)}
  }

  // Draws articulated low-poly NICRIS with violet cape, heraldic diamond crest, silver hair streak & cyan Iris prism!
  private emitHero(g:Game,t:number,motion:boolean){
    const p=g.p,d=this.dyn,u=this.dynUnlit
    const style=coats[g.run.loadout?.look||'envoy']
    const cloth=hexRGB(p.hit?'#f5948c':style.cloth)
    const hair=hexRGB(style.hair)
    const skin=hexRGB('#b87556')
    const silver=hexRGB('#cfd2de')
    const silverHi=hexRGB('#f2eef6')
    const leather=hexRGB('#694534')
    const boot=hexRGB('#302634')
    const trousers=hexRGB('#2c2838')
    const prism=hexRGB('#5cf6f4')
    const flash=Boolean(p.hit)

    const moving=Math.hypot(p.vx||0,p.vy||0)>8
    const walk=moving?Math.sin(p.run):0
    const bob=moving?Math.abs(Math.sin(p.run))*2.0:(motion?Math.sin(t*2.4)*0.45:0)
    const lean=p.dodge?0.25:moving?0.08:0
    const yaw=p.dir
    const stride=p.dodge?5.5:moving?4.2:0
    const liftL=moving?Math.max(0,walk)*2.8:0
    const liftR=moving?Math.max(0,-walk)*2.8:0

    // Soft translucent ground contact shadow (rendered in alpha-blended shadow pass!)
    this.dynShadow.ring(p.x,0.35,p.y,0,9.5,14,[.10,.08,.18])

    // Boots & banded silver straps + slim heroic trousers (alternating stride!)
    d.obox(p.x,3.8+liftL,p.y,yaw,-2.6,0,walk*stride,3.6,7.6,4.4,boot)
    d.obox(p.x,6.2+liftL,p.y,yaw,-2.6,0,walk*stride,4.0,1.2,4.8,silver)
    d.obox(p.x,11+liftL*.5,p.y,yaw,-2.6,0,walk*stride*.5,3.8,9,4.2,trousers)
    d.obox(p.x,3.8+liftR,p.y,yaw,2.6,0,-walk*stride,3.6,7.6,4.4,boot)
    d.obox(p.x,6.2+liftR,p.y,yaw,2.6,0,-walk*stride,4.0,1.2,4.8,silver)
    d.obox(p.x,11+liftR*.5,p.y,yaw,2.6,0,-walk*stride*.5,3.8,9,4.2,trousers)

    // Tapered charcoal envoy tunic + brown belt + hip pouch + diagonal envoy strap
    d.obox(p.x,20.5+bob,p.y,yaw,0,0,lean*3,10.2,11.5,6.6,cloth,0.78)
    d.obox(p.x,16.0+bob,p.y,yaw,0,0,lean*1.5,10.8,2.2,7.2,leather)
    d.obox(p.x,15.6+bob,p.y,yaw,5.8,0,-1.0,3.2,4.8,3.6,leather)
    d.obox(p.x,16.2+bob,p.y,yaw,0,0,3.7,2.8,2.4,1.0,silver)
    // High violet scarf wrap
    d.obox(p.x,26.8+bob,p.y,yaw,0,0,lean*3,9.6,3.0,7.2,hexRGB('#5c397f'))

    // Silver angled shoulder pauldrons with crisp trim
    d.obox(p.x,26.0+bob,p.y,yaw,-6.5,0,lean*3,4.4,3.4,5.8,silver)
    d.obox(p.x,26.9+bob,p.y,yaw,-6.9,0,lean*3,3.0,1.2,3.0,silverHi)
    d.obox(p.x,26.0+bob,p.y,yaw,6.5,0,lean*3,4.4,3.4,5.8,silver)
    d.obox(p.x,26.9+bob,p.y,yaw,6.9,0,lean*3,3.0,1.2,3.0,silverHi)

    // Slimmer arms with cuffed sleeves + swinging blade/recoil pose!
    const armSwing=moving?walk*3.8:0
    const rightFwd=p.swing>0?6.5:p.shot>0?5.5:-armSwing
    const rightUp=p.swing>0?2.5:p.shot>0?1.8:0
    d.obox(p.x,19.8+bob,p.y,yaw,-6.8,0,armSwing,3.2,8.8,3.4,cloth)
    d.obox(p.x,14.5+bob,p.y,yaw,-6.8,0,armSwing,2.8,3.2,2.8,skin)
    d.obox(p.x,19.8+bob+rightUp,p.y,yaw,6.8,0,rightFwd,3.2,8.8,3.4,cloth)
    d.obox(p.x,14.5+bob+rightUp,p.y,yaw,6.8,0,rightFwd,2.8,3.2,2.8,skin)

    // Glowing cyan crystalline Iris prism mounted on NICRIS's right wrist (Image 3 landmark!)
    const cs=Math.cos(yaw),sn=Math.sin(yaw)
    const wx=p.x+(-sn)*8.6+cs*(rightFwd+0.4)
    const wz=p.y+cs*8.6+sn*(rightFwd+0.4)
    u.diamond(wx,16.2+bob+rightUp,wz,2.2,prism)

    // Active blade weapon silhouette during melee swing or when selected
    const activeW=g.run.activeWeapon
    if(p.swing>0||activeW&&activeW!=='sidearm'){
      const bCol=hexRGB(blades[g.run.loadout?.blade||'pulse'].color)
      const len=p.swing>0?22:13
      const sx=p.x+(-sn)*8.4+cs*(rightFwd+len*.45)
      const sz=p.y+cs*8.4+sn*(rightFwd+len*.45)
      u.obox(sx,17.2+bob+rightUp,sz,yaw+(p.swing>0?0.6:0.1),0,0,0,2.0,2.0,len,bCol)
    }

    // Neck, slightly slimmer heroic head, expressive eyes & swept multi-tuft hair with silver streak!
    d.obox(p.x,29.0+bob,p.y,yaw,0,0,lean*3,3.6,3.0,3.6,skin)
    d.obox(p.x,33.6+bob,p.y,yaw,0,0,lean*3,7.8,7.8,7.6,skin)
    d.obox(p.x,33.8+bob,p.y,yaw,-1.9,0,3.9+lean*3,1.4,1.8,0.6,hexRGB('#1b1626'))
    d.obox(p.x,33.8+bob,p.y,yaw,1.9,0,3.9+lean*3,1.4,1.8,0.6,hexRGB('#1b1626'))
    // Swept multi-tuft dark spiky hair fanning behind nape (Image 3 silhouette!)
    d.obox(p.x,37.0+bob,p.y,yaw,0,0,-.8+lean*3,9.2,4.4,9.2,hair)
    d.obox(p.x,35.6+bob,p.y,yaw,-2.2,0,-5.0+lean*3,5.2,3.4,5.4,hair)
    d.obox(p.x,37.6+bob,p.y,yaw,-3.4,0,-6.6+lean*3,3.8,2.6,5.2,hair)
    d.obox(p.x,33.0+bob,p.y,yaw,-1.4,0,-5.4+lean*3,4.8,3.0,4.8,hair)
    d.obox(p.x,31.2+bob,p.y,yaw,0.8,0,-4.4+lean*3,4.4,2.4,3.8,hair)
    // Signature sweeping SILVER-WHITE hair streak on right temple & fringe!
    d.obox(p.x,36.6+bob,p.y,yaw,3.6,0,0.4+lean*3,2.4,4.2,6.8,silverHi)
    d.obox(p.x,33.6+bob,p.y,yaw,4.0,0,-0.4+lean*3,1.8,3.2,5.0,silver)

    // Animated 4-segment flowing violet heraldic cape with pale lilac diamond crest!
    const swayBase=(motion?Math.sin(t*3.0)*2.2:0)+(p.sway||0)*5.2
    const billow=(moving?9.0+Math.abs(walk)*3.6:4.2)+(p.dodge?6.5:0)
    const cTint:[number,number,number]=flash?[1.25,.85,.85]:[1,1,1]
    const segs=4
    for(let i=0;i<segs;i++){
      const f0=i/segs,f1=(i+1)/segs
      const yTop=27.2+bob-f0*21,yBot=27.2+bob-f1*21
      const zTop=-3.0-f0*f0*billow,zBot=-3.0-f1*f1*billow
      const wTop=9.6+f0*7.5,wBot=9.6+f1*7.5
      const sw0=swayBase*f0*f0,sw1=swayBase*f1*f1
      this.cape.capeQuad(p.x,0,p.y,yaw,yTop,yBot,zTop,zBot,wTop,wBot,sw0,sw1,f0,f1,cTint)
    }
  }

  private emitNpc(name:string,x:number,y:number,yaw:number,t:number,walking:boolean){
    const d=this.dyn,u=this.dynUnlit
    const pal=actorStyles[name]||actorStyles.Resident
    const cloth=hexRGB(pal[0]),trim=hexRGB(pal[1]),hair=hexRGB(pal[2]),skin=hexRGB(pal[3])
    const sw=walking?Math.sin(t*9)*3.4:0
    const bob=walking?Math.abs(Math.sin(t*9))*1.4:Math.sin(t*1.9+x*.05)*.3
    this.dynShadow.ring(x,0.3,y,0,8.5,12,[.10,.08,.18])
    // Legs / skirt
    if(name==='Florist'||name==='Scholar'||name==='Lina'||name==='Tala'){
      d.obox(x,9+bob,y,yaw,0,0,0,10.5,16,8.0,name==='Florist'?hexRGB('#63417a'):cloth)
      d.obox(x,2.5,y,yaw,-2.4,0,sw*.4,3.6,5,4.2,hexRGB('#332836'))
      d.obox(x,2.5,y,yaw,2.4,0,-sw*.4,3.6,5,4.2,hexRGB('#332836'))
    }else{
      d.obox(x,6.5,y,yaw,-2.8,0,sw,4.2,13,4.6,hexRGB('#3a3646'))
      d.obox(x,6.5,y,yaw,2.8,0,-sw,4.2,13,4.6,hexRGB('#3a3646'))
    }
    // Torso & distinctive accent vest/apron/pack
    d.obox(x,19.5+bob,y,yaw,0,0,0,11.2,11.5,7.2,cloth)
    if(name==='Bram'||name==='Florist'){
      d.obox(x,18+bob,y,yaw,0,0,2.8,9.2,12,2.6,hexRGB('#efe4d4'))
    }else if(name==='Porter'){
      d.obox(x,20+bob,y,yaw,0,0,-5.8,9.8,11,5.2,hexRGB('#a2683e'))
    }else if(name==='Jan'||name==='Ivara'||name==='Vey'){
      d.obox(x,19.5+bob,y,yaw,0,0,0,12.2,3.0,7.8,trim)
    }
    // Arms
    d.obox(x,19+bob,y,yaw,-7.2,0,-sw*.6,3.4,9,3.6,skin)
    d.obox(x,19+bob,y,yaw,7.2,0,sw*.6,3.4,9,3.6,skin)
    // Head + hair + hats/headscarves
    d.obox(x,31.2+bob,y,yaw,0,0,0,8.6,8.6,8.4,skin)
    d.obox(x,34.8+bob,y,yaw,0,0,-.4,9.6,4.8,9.4,hair)
    if(name==='Florist'){
      d.obox(x,35.8+bob,y,yaw,0,0,-.6,10.4,3.4,10.0,hexRGB('#e6e2e8'))
    }else if(name==='Bram'){
      d.obox(x,38.4+bob,y,yaw,0,0,0,9.8,5.6,9.4,hexRGB('#f5ebda'))
    }else if(name==='Tala'){
      d.obox(x,36.2+bob,y,yaw,0,0,0,10.4,4.2,10.0,hexRGB('#d47f5d'))
    }else if(name==='Nera'||name==='Vey'){
      d.obox(x,36.5+bob,y,yaw,0,0,1.2,10.0,3.2,10.6,name==='Nera'?hexRGB('#2b5268'):hexRGB('#343c56'))
    }else if(name==='Lina'){
      d.obox(x,29+bob,y,yaw,-4.8,0,-2.0,3.0,10,3.0,hair)
    }else if(name==='Ranger'){
      d.obox(x,20+bob,y,yaw,7.8,0,0,1.8,36,1.8,hexRGB('#664638'))
    }
  }

  private emitEnemy(g:Game,t:number){
    const d=this.dyn,u=this.dynUnlit
    for(const e of g.foes){
      const boss=Boolean(e.boss),sc=boss?1.85:1
      const hot=hexRGB(e.warning>0?'#ffca6a':e.role==='warden'?'#66f6f6':'#ff5c66')
      const armor=hexRGB(e.flash?'#fff4ea':e.role==='warden'?'#424a6e':e.role==='sentinel'?'#593151':'#473c5c')
      const plate=hexRGB(e.flash?'#fffaf2':e.role==='warden'?'#6c7aa0':e.role==='sentinel'?'#8a4e73':'#786c8c')
      const bob=e.role==='target'?0:Math.sin(t*(e.role==='scout'?6:4)+e.x*.05)*2.0
      const yaw=e.dir
      this.dynShadow.ring(e.x,0.3,e.y,0,(boss?22:12),14,[.10,.08,.18])
      if(e.warning>0){
        if(boss&&e.step%3===2){
          for(let k=1-e.phase;k<e.phase;k++){
            u.ring(e.aim.x+k*45,0.5,e.aim.y,22,27,16,hexRGB('#ff8b5a'))
          }
        }else{
          const len=boss?186:e.role==='rusher'?128:192
          for(let s=18;s<len;s+=16){
            const lx=e.x+Math.cos(yaw)*s,lz=e.y+Math.sin(yaw)*s
            u.obox(lx,0.8,lz,yaw,0,0,0,3.5,1.2,9,hexRGB(s%32<16?'#ffb261':'#ff6d5a'))
          }
        }
      }
      if(e.role==='target'){
        d.obox(e.x,8,e.y,yaw,0,0,0,4,16,4,hexRGB('#7c5a52'))
        d.obox(e.x,22,e.y,yaw,0,0,0,20,20,4,hexRGB('#e8d5bd'))
        u.obox(e.x,22,e.y,yaw,0,0,2.2,13,13,1.2,hot)
        u.obox(e.x,22,e.y,yaw,0,0,2.8,6,6,1.2,hexRGB('#2b223d'))
      }else if(e.role==='scout'){
        d.obox(e.x,20+bob,e.y,yaw,0,0,0,15,12,15,armor)
        d.obox(e.x,22+bob,e.y,yaw,-12,0,0,12,5,8,plate)
        d.obox(e.x,22+bob,e.y,yaw,12,0,0,12,5,8,plate)
        u.obox(e.x,20+bob,e.y,yaw,0,0,7.8,9,4,2,hot)
      }else if(e.role==='turret'){
        d.obox(e.x,8,e.y,yaw,0,0,0,18,16,18,armor)
        d.obox(e.x,20,e.y,yaw,0,0,0,16,12,16,plate)
        d.obox(e.x,20,e.y,yaw,0,0,10,5,5,14,armor)
        u.diamond(e.x,29,e.y,3.5,hot)
      }else{
        d.obox(e.x,8*sc,e.y,yaw,-5*sc,0,0,5*sc,14*sc,6*sc,plate)
        d.obox(e.x,8*sc,e.y,yaw,5*sc,0,0,5*sc,14*sc,6*sc,plate)
        d.obox(e.x,21*sc+bob,e.y,yaw,0,0,0,16*sc,18*sc,12*sc,armor)
        d.obox(e.x,26*sc+bob,e.y,yaw,-11*sc,0,0,8*sc,9*sc,10*sc,plate)
        d.obox(e.x,26*sc+bob,e.y,yaw,11*sc,0,0,8*sc,9*sc,10*sc,plate)
        d.obox(e.x,34*sc+bob,e.y,yaw,0,0,0,11*sc,9*sc,10*sc,plate)
        u.obox(e.x,22*sc+bob,e.y,yaw,0,0,6.4*sc,5*sc,6*sc,1.6*sc,hot)
        u.obox(e.x,34*sc+bob,e.y,yaw,0,0,5.2*sc,8*sc,2.5*sc,1.4*sc,hot)
        if(shielding(e)){
          d.obox(e.x,20*sc+bob,e.y,yaw,0,0,11*sc,18*sc,22*sc,3.5,hexRGB('#c95e36'))
        }
        if(boss){
          if(e.role==='warden')u.diamond(e.x,46*sc+bob,e.y,5.5,hexRGB('#74f6f6'))
          else{
            u.obox(e.x,43*sc+bob,e.y,yaw,-6*sc,0,0,4*sc,12*sc,4*sc,hexRGB('#ffca75'))
            u.obox(e.x,43*sc+bob,e.y,yaw,6*sc,0,0,4*sc,12*sc,4*sc,hexRGB('#ffca75'))
          }
        }
      }
      if(armored(e)){
        u.ring(e.x,boss?28:18,e.y,boss?31:19,boss?34:21,16,hexRGB('#ffcc72'))
      }
      if(!boss&&e.hp<e.max){
        const frac=Math.max(0,e.hp/e.max)
        u.obox(e.x,44,e.y,g.cam.yaw+Math.PI*.5,0,0,0,22,2.4,1,hexRGB('#1a1428'))
        u.obox(e.x,44,e.y,g.cam.yaw+Math.PI*.5,-(1-frac)*10,0,.4,20*frac,1.6,1,hexRGB('#ff8068'))
      }
    }
  }

  private emitSlash(s:SlashFx){
    const spec=blades[s.blade],p=1-s.t/s.max
    const col=hexRGB(s.step===3?'#ffcb79':spec.color)
    const u=this.dynUnlit
    const sweep=spec.arc*(s.step===3?1.15:1)
    const flip=s.step===2?-1:1
    const start=s.a-sweep*.5*flip,end=start+sweep*(.35+.65*p)*flip
    const segs=10
    for(let i=0;i<segs;i++){
      const f0=i/segs,f1=(i+1)/segs
      const a0=start+(end-start)*f0,a1=start+(end-start)*f1
      const rOuter=s.r*(.76+.22*Math.sin(((f0+f1)*.5)*Math.PI))
      const rInner=rOuter-(s.blade==='sabre'?5:9)
      u.push(s.x+Math.cos(a0)*rInner,15,s.y+Math.sin(a0)*rInner,0,1,0,0,0,col)
      u.push(s.x+Math.cos(a0)*rOuter,15,s.y+Math.sin(a0)*rOuter,0,1,0,0,1,col)
      u.push(s.x+Math.cos(a1)*rOuter,15,s.y+Math.sin(a1)*rOuter,0,1,0,1,1,col)
      u.push(s.x+Math.cos(a0)*rInner,15,s.y+Math.sin(a0)*rInner,0,1,0,0,0,col)
      u.push(s.x+Math.cos(a1)*rOuter,15,s.y+Math.sin(a1)*rOuter,0,1,0,1,1,col)
      u.push(s.x+Math.cos(a1)*rInner,15,s.y+Math.sin(a1)*rInner,0,1,0,1,0,col)
    }
  }

  private emitDynamic(g:Game,t:number,motion:boolean,phase:TimePhase){
    const d=this.dyn,u=this.dynUnlit,c=this.cape
    d.reset();this.dynShadow.reset();this.dynGlow.reset();u.reset();c.reset()
    const a=motion?t:0
    const m=g.m

    // Hero NICRIS
    this.emitHero(g,a,motion)

    // NPCs & Residents using exact liveNpcPos()
    const actors=[...m.npcs]
    if(g.here&&g.stage.actor&&!actors.some(o=>o.label===g.stage.actor)&&!g.escort){
      actors.push({...g.center,label:g.stage.actor,line:''})
    }
    for(const o of actors){
      const lp=liveNpcPos(o,g.t,g.p,g.foes.length>0)
      if(distance(lp,g.p)>680)continue
      const earlier=liveNpcPos(o,g.t-.15,g.p,g.foes.length>0)
      const walking=lp.x!==earlier.x||lp.y!==earlier.y
      const yaw=walking?Math.atan2(lp.y-earlier.y,lp.x-earlier.x):distance(lp,g.p)<93?Math.atan2(g.p.y-lp.y,g.p.x-lp.x):1.4
      this.emitNpc(o.outfit||o.label,lp.x,lp.y,yaw,a,walking)
      if(o.line.startsWith('nb:')&&!g.run.seenScenes.includes(o.line)&&!g.foes.length){
        u.diamond(lp.x,49+Math.sin(a*3)*3,lp.y,4.5,hexRGB('#6ef0d8'))
      }
    }

    // Escort unit
    if(g.escort){
      const unit=g.escort
      if(g.stage.id==='escort'||g.stage.ambush){
        u.diamond(unit.x,14+Math.sin(a*4)*2,unit.y,7,hexRGB('#7efaf1'))
      }else{
        this.emitNpc('Survivor',unit.x,unit.y,g.steer,a,distance(unit,g.p)>27)
      }
      u.ring(unit.x,0.6,unit.y,11,14,14,hexRGB('#7efaf1'))
    }

    // Enemies, telegraphs, strikes, hazards
    if(!m.room){
      this.emitEnemy(g,a)
      for(const b of g.boxes)if(b.hp>0){
        d.obox(b.x,8,b.y,0,0,0,0,16,16,16,hexRGB('#a06f4e'))
        d.obox(b.x,14,b.y,0,0,0,0,17,2.4,17,hexRGB('#f2c06b'))
      }
      for(const orb of g.orbs){
        u.diamond(orb.x,10+Math.sin(a*5)*2.5,orb.y,5.0,hexRGB('#65ffcc'))
      }
      for(const st of g.strikes){
        u.ring(st.x,0.8,st.y,22,28,16,hexRGB(st.t>0?'#ff6253':'#f0fafc'))
        if(st.t<=0)u.obox(st.x,48,st.y,0,0,0,0,22,96,22,hexRGB('#ff9a6a'))
      }
      if(g.here)for(const [hx,hy] of g.stage.hazards||[]){
        const ph=(g.t+hx*.02)%3
        u.ring(hx,0.7,hy,36,42,16,hexRGB(ph<.8?'#ff6755':ph>2.15?'#ffcc79':'#805670'))
      }
      if(g.stage.guard&&g.here)u.ring(g.center.x,0.6,g.center.y,42,46,20,hexRGB('#74f6f6'))
    }

    // Garden planters & courier parcel (1:1 from daily.ts!)
    if(m.region==='aven'&&!m.room){
      const watered=g.run.watered||[]
      for(const plot of gardenPlots){
        const wet=watered.includes(plot.id)
        d.obox(plot.x,6,plot.y,0,0,0,0,18,12,14,hexRGB('#9c574e'))
        d.obox(plot.x,13,plot.y,0,0,0,0,14,4,10,hexRGB(wet?'#52b86d':'#8b6d50'))
        if(wet)u.diamond(plot.x,19,plot.y,3.2,hexRGB('#ff96ba'))
        else u.diamond(plot.x,30+Math.sin(a*3)*3,plot.y,4.0,hexRGB('#7efaf1'))
      }
      const ps=g.run.parcel||'none'
      if(ps==='none'){
        d.obox(parcelSpot.x,6,parcelSpot.y,0,0,0,0,12,10,10,hexRGB('#c68c54'))
        d.obox(parcelSpot.x,6,parcelSpot.y,0,0,0,0,12.8,10.6,2.2,hexRGB('#e8d8c0'))
        d.obox(parcelSpot.x,6,parcelSpot.y,0,0,0,0,2.2,10.6,10.8,hexRGB('#e8d8c0'))
        u.obox(parcelSpot.x,11.6,parcelSpot.y,0,0,0,0,3.2,1.2,3.2,hexRGB('#c93c46'))
        u.diamond(parcelSpot.x,28+Math.sin(a*3)*3,parcelSpot.y,3.6,hexRGB('#ffcc79'))
      }
    }
    if(m.room==='Observatory'&&!g.run.observed)u.diamond(observatoryConsole.x,44+Math.sin(a*3)*3,observatoryConsole.y,4.5,hexRGB('#74f6f6'))
    if(m.room==='Watchtower'&&!g.run.watchtowerChecked)u.diamond(watchtowerConsole.x,44+Math.sin(a*3)*3,watchtowerConsole.y,4.5,hexRGB('#ffcc79'))
    if(m.region==='aven'&&m.room){
      const insp=localInspects.find(x=>x.room===m.room&&!(g.run.inspected||[]).includes(x.id))
      if(insp)u.diamond(insp.x,38+Math.sin(a*3)*3,insp.y,4.2,hexRGB('#d4bfff'))
    }

    // Discoveries & active quest target rings/beacons
    for(const f of m.finds)if(!g.run.finds.includes(f.label)){
      u.ring(f.x,0.6,f.y,11,15,14,hexRGB('#cb91fe'))
      u.diamond(f.x,26+Math.sin(a*3)*3,f.y,4.8,hexRGB('#da90ff'))
    }
    const target=g.target
    if(target&&!g.foes.length){
      for(const dest of g.stage.survey?[target]:g.targets){
        u.ring(dest.x,0.7,dest.y,15,20,16,hexRGB('#ffcc79'))
        u.diamond(dest.x,54+Math.sin(a*3)*3.5,dest.y,4.2,hexRGB(g.stage.relic?'#7efaf1':'#ffcc79'))
      }
    }

    // Subtle walkable BFS route trail diamonds on ground
    if(g.trailOn&&target&&!g.foes.length&&distance(g.p,target)>42){
      let prev={x:g.p.x,y:g.p.y},travel=0
      for(const [rx,ry] of g.path){
        const seg=Math.hypot(rx-prev.x,ry-prev.y)
        for(let l=0;l<seg;l+=22){
          const ds=travel+l
          if(ds>30&&ds<320){
            const xx=prev.x+(rx-prev.x)*l/seg,zz=prev.y+(ry-prev.y)*l/seg
            const pul=0.55+0.45*Math.sin(ds*.06-a*5)
            u.diamond(xx,2.0,zz,2.3*pul,hexRGB('#ffd88a'))
          }
        }
        travel+=seg;prev={x:rx,y:ry}
        if(travel>320)break
      }
    }

    // Projectiles at exact Y = 13 (matching Camera.aim(pointer, 13)!)
    for(const b of g.bolts){
      u.diamond(b.x,13,b.y,b.good?3.2:4.6,hexRGB(b.good?'#6cfbf8':'#ff663d'))
    }
    // Sparks
    for(const s of g.sparks){
      u.obox(s.x,Math.max(2,14-s.vy*.08),s.y,0,0,0,0,2.4,2.4,2.4,hexRGB(s.c))
    }
    // Melee slash arcs & parry rings
    for(const s of g.slashFx)this.emitSlash(s)
    for(const pf of g.parryFx){
      const r=(1-pf.t/.26)*38+10
      u.ring(pf.x,14,pf.y,r-3,r+3,18,hexRGB('#b8fffa'))
    }
    // Relic awakening pulse
    if(g.pulse>0){
      const r=(.52-g.pulse)*310
      u.ring(g.p.x,12,g.p.y,Math.max(1,r-5),r+5,24,hexRGB('#c689ff'))
    }
    // Soft translucent warm lantern ground pools ONLY at evening/night!
    if(!m.room&&(phase==='evening'||phase==='night')){
      for(const o of m.props){
        if(o.kind!=='lamp'||distance(o,g.p)>420)continue
        this.dynGlow.ring(o.x,0.38,o.y+6,0,22,12,hexRGB('#ffbd70'))
        this.dynGlow.ring(o.x,0.40,o.y+6,0,10,10,hexRGB('#ffe2a6'))
      }
    }
  }

  play(g:Readonly<Game>,quality:number,motion:boolean):boolean{
    if(!this.available)return false
    const gl=this.gl!,cam3d:Camera3DState|undefined=g.cam.view3d
    if(!cam3d)return false
    const t=motion?g.t:0
    // Low-res retro crisp pixel rendering buffer (scaled nearest-neighbor by CSS!)
    const targetW=quality===0?480:quality===1?576:640
    const targetH=Math.round(targetW*9/16)
    if(this.canvas.width!==targetW||this.canvas.height!==targetH){
      this.canvas.width=targetW;this.canvas.height=targetH
    }
    const m=g.m,cw=this.getWorld(m),texs=this.getTextures(m.region)
    const phase=timeOfDay(g.stage.region,g.stage.id,g.run.board)
    const pal=getPalette(m.region,phase,cw.isRoom)

    gl.viewport(0,0,targetW,targetH)
    gl.clearColor(pal.horizon[0],pal.horizon[1],pal.horizon[2],1)
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)

    // 1. Sky + pixel clouds + distant mountain ridges
    gl.disable(gl.DEPTH_TEST)
    gl.disable(gl.CULL_FACE)
    gl.useProgram(this.skyProg)
    gl.bindBuffer(gl.ARRAY_BUFFER,this.skyQuad)
    const sa=gl.getAttribLocation(this.skyProg,'aPos')
    gl.enableVertexAttribArray(sa);gl.vertexAttribPointer(sa,2,gl.FLOAT,false,0,0)
    gl.uniform3fv(gl.getUniformLocation(this.skyProg,'uZenith'),pal.zenith)
    gl.uniform3fv(gl.getUniformLocation(this.skyProg,'uMid'),pal.mid)
    gl.uniform3fv(gl.getUniformLocation(this.skyProg,'uHorizon'),pal.horizon)
    gl.uniform3fv(gl.getUniformLocation(this.skyProg,'uCloudHi'),pal.cloudHi)
    gl.uniform3fv(gl.getUniformLocation(this.skyProg,'uCloudLo'),pal.cloudLo)
    gl.uniform1f(gl.getUniformLocation(this.skyProg,'uYaw'),cam3d.yaw)
    gl.uniform1f(gl.getUniformLocation(this.skyProg,'uPitch'),cam3d.pitch)
    gl.uniform1f(gl.getUniformLocation(this.skyProg,'uTime'),t)
    gl.uniform1f(gl.getUniformLocation(this.skyProg,'uStars'),pal.stars)
    gl.drawArrays(gl.TRIANGLES,0,6)

    // 2. Ground Splat Terrain (exact World roads + plazas + AO)
    gl.enable(gl.DEPTH_TEST)
    gl.depthFunc(gl.LEQUAL)
    gl.depthMask(true)
    const vp=new Float32Array(cam3d.viewProj)
    if(cw.terrain.count>0){
      gl.useProgram(this.groundProg)
      gl.bindBuffer(gl.ARRAY_BUFFER,cw.terrain.buf)
      this.bindAttrib(this.groundProg)
      gl.uniformMatrix4fv(gl.getUniformLocation(this.groundProg,'uViewProj'),false,vp)
      gl.uniform2f(gl.getUniformLocation(this.groundProg,'uWorldSize'),cw.w,cw.h)
      gl.uniform3fv(gl.getUniformLocation(this.groundProg,'uSunDir'),pal.sunDir)
      gl.uniform3fv(gl.getUniformLocation(this.groundProg,'uSunCol'),pal.sunCol)
      gl.uniform3fv(gl.getUniformLocation(this.groundProg,'uSkyAmb'),pal.skyAmb)
      gl.uniform3fv(gl.getUniformLocation(this.groundProg,'uFogCol'),pal.fogCol)
      gl.uniform1f(gl.getUniformLocation(this.groundProg,'uFogNear'),pal.fogNear)
      gl.uniform1f(gl.getUniformLocation(this.groundProg,'uFogFar'),pal.fogFar)
      gl.uniform3fv(gl.getUniformLocation(this.groundProg,'uCamEye'),cam3d.eye)
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,cw.maskTex)
      gl.uniform1i(gl.getUniformLocation(this.groundProg,'uMask'),0)
      gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,texs.get('cobble')!)
      gl.uniform1i(gl.getUniformLocation(this.groundProg,'uCobble'),1)
      gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,texs.get('grass')!)
      gl.uniform1i(gl.getUniformLocation(this.groundProg,'uGrass'),2)
      gl.drawArrays(gl.TRIANGLES,0,cw.terrain.count)
    }

    // 3. Textured Low-Poly World Batches (houses, cliffs, bridges, stalls, trees, banners)
    gl.useProgram(this.worldProg)
    gl.uniformMatrix4fv(gl.getUniformLocation(this.worldProg,'uViewProj'),false,vp)
    gl.uniform3fv(gl.getUniformLocation(this.worldProg,'uSunDir'),pal.sunDir)
    gl.uniform3fv(gl.getUniformLocation(this.worldProg,'uSunCol'),pal.sunCol)
    gl.uniform3fv(gl.getUniformLocation(this.worldProg,'uSkyAmb'),pal.skyAmb)
    gl.uniform3fv(gl.getUniformLocation(this.worldProg,'uGroundAmb'),pal.groundAmb)
    gl.uniform3fv(gl.getUniformLocation(this.worldProg,'uFogCol'),pal.fogCol)
    gl.uniform1f(gl.getUniformLocation(this.worldProg,'uFogNear'),pal.fogNear)
    gl.uniform1f(gl.getUniformLocation(this.worldProg,'uFogFar'),pal.fogFar)
    gl.uniform3fv(gl.getUniformLocation(this.worldProg,'uCamEye'),cam3d.eye)
    gl.uniform3f(gl.getUniformLocation(this.worldProg,'uPlayerPos'),g.p.x,22,g.p.y)
    gl.uniform1f(gl.getUniformLocation(this.worldProg,'uTime'),t)
    const uTex=gl.getUniformLocation(this.worldProg,'uTex')
    const uCut=gl.getUniformLocation(this.worldProg,'uAlphaCut')
    const uDS=gl.getUniformLocation(this.worldProg,'uDoubleSided')
    const uEm=gl.getUniformLocation(this.worldProg,'uEmissive')
    const uOcc=gl.getUniformLocation(this.worldProg,'uOccludeFade')
    const uScroll=gl.getUniformLocation(this.worldProg,'uUvScroll')
    gl.activeTexture(gl.TEXTURE0);gl.uniform1i(uTex,0)

    for(const [k,mesh] of cw.batches.entries()){
      const cut=CUTOUT_KEYS.has(k)
      gl.bindTexture(gl.TEXTURE_2D,texs.get(k)!)
      gl.bindBuffer(gl.ARRAY_BUFFER,mesh.buf)
      this.bindAttrib(this.worldProg)
      gl.uniform1f(uCut,cut?1:0)
      gl.uniform1f(uDS,cut?1:0)
      gl.uniform1f(uEm,0)
      gl.uniform1f(uOcc,cw.isRoom?0:1)
      gl.uniform2f(uScroll,0,0)
      gl.drawArrays(gl.TRIANGLES,0,mesh.count)
    }
    // Emissive warm lantern glass, consoles & exit mats
    if(cw.emissive.count>0){
      gl.bindTexture(gl.TEXTURE_2D,this.whiteTex)
      gl.bindBuffer(gl.ARRAY_BUFFER,cw.emissive.buf)
      this.bindAttrib(this.worldProg)
      gl.uniform1f(uCut,0);gl.uniform1f(uDS,1);gl.uniform1f(uEm,1);gl.uniform1f(uOcc,0);gl.uniform2f(uScroll,0,0)
      gl.drawArrays(gl.TRIANGLES,0,cw.emissive.count)
    }
    // Scrolling river water
    if(cw.water.count>0){
      gl.bindTexture(gl.TEXTURE_2D,texs.get('water')!)
      gl.bindBuffer(gl.ARRAY_BUFFER,cw.water.buf)
      this.bindAttrib(this.worldProg)
      gl.uniform1f(uCut,0);gl.uniform1f(uDS,0);gl.uniform1f(uEm,0);gl.uniform1f(uOcc,0)
      gl.uniform2f(uScroll,Math.sin(t*.3)*.06,t*.18)
      gl.drawArrays(gl.TRIANGLES,0,cw.water.count)
    }
    // Cascading waterfalls
    if(cw.waterfall.count>0){
      gl.bindTexture(gl.TEXTURE_2D,texs.get('waterfall')!)
      gl.bindBuffer(gl.ARRAY_BUFFER,cw.waterfall.buf)
      this.bindAttrib(this.worldProg)
      gl.uniform1f(uCut,0);gl.uniform1f(uDS,1);gl.uniform1f(uEm,0.2);gl.uniform1f(uOcc,0)
      gl.uniform2f(uScroll,0,-t*.92)
      gl.drawArrays(gl.TRIANGLES,0,cw.waterfall.count)
    }

    // 4. Dynamic Characters, Cape, NPCs, Enemies, Combat Bolts & Quest Markers
    this.emitDynamic(g as Game,t,motion,phase)
    gl.useProgram(this.dynProg)
    gl.uniformMatrix4fv(gl.getUniformLocation(this.dynProg,'uViewProj'),false,vp)
    gl.uniform3fv(gl.getUniformLocation(this.dynProg,'uSunDir'),pal.sunDir)
    gl.uniform3fv(gl.getUniformLocation(this.dynProg,'uSunCol'),pal.sunCol)
    gl.uniform3fv(gl.getUniformLocation(this.dynProg,'uSkyAmb'),pal.skyAmb)
    gl.uniform3fv(gl.getUniformLocation(this.dynProg,'uGroundAmb'),pal.groundAmb)
    gl.uniform3fv(gl.getUniformLocation(this.dynProg,'uFogCol'),pal.fogCol)
    gl.uniform1f(gl.getUniformLocation(this.dynProg,'uFogNear'),pal.fogNear)
    gl.uniform1f(gl.getUniformLocation(this.dynProg,'uFogFar'),pal.fogFar)
    gl.uniform3fv(gl.getUniformLocation(this.dynProg,'uCamEye'),cam3d.eye)
    const uUseCape=gl.getUniformLocation(this.dynProg,'uUseCape')
    const uUnlit=gl.getUniformLocation(this.dynProg,'uUnlit')
    const uAlpha=gl.getUniformLocation(this.dynProg,'uAlpha')
    gl.activeTexture(gl.TEXTURE0)
    gl.uniform1i(gl.getUniformLocation(this.dynProg,'uCapeTex'),0)

    // Lit actors/enemies/props
    if(this.dyn.len>0){
      gl.bindBuffer(gl.ARRAY_BUFFER,this.dynBuf)
      gl.bufferData(gl.ARRAY_BUFFER,this.dyn.view(),gl.DYNAMIC_DRAW)
      this.bindAttrib(this.dynProg)
      gl.uniform1f(uUseCape,0);gl.uniform1f(uUnlit,0);gl.uniform1f(uAlpha,1)
      gl.drawArrays(gl.TRIANGLES,0,this.dyn.len/VSTRIDE)
    }
    // NICRIS's textured flowing violet heraldic cape
    if(this.cape.len>0){
      gl.bindTexture(gl.TEXTURE_2D,texs.get('capeBack')!)
      gl.bindBuffer(gl.ARRAY_BUFFER,this.capeBuf)
      gl.bufferData(gl.ARRAY_BUFFER,this.cape.view(),gl.DYNAMIC_DRAW)
      this.bindAttrib(this.dynProg)
      gl.uniform1f(uUseCape,1);gl.uniform1f(uUnlit,0);gl.uniform1f(uAlpha,1)
      gl.drawArrays(gl.TRIANGLES,0,this.cape.len/VSTRIDE)
    }
    // Soft alpha-blended translucent ground shadows & evening lantern pools
    if(this.dynShadow.len>0||this.dynGlow.len>0){
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
      gl.depthMask(false)
      if(this.dynShadow.len>0){
        gl.bindBuffer(gl.ARRAY_BUFFER,this.dynBuf)
        gl.bufferData(gl.ARRAY_BUFFER,this.dynShadow.view(),gl.DYNAMIC_DRAW)
        this.bindAttrib(this.dynProg)
        gl.uniform1f(uUseCape,0);gl.uniform1f(uUnlit,1);gl.uniform1f(uAlpha,0.32)
        gl.drawArrays(gl.TRIANGLES,0,this.dynShadow.len/VSTRIDE)
      }
      if(this.dynGlow.len>0){
        gl.bindBuffer(gl.ARRAY_BUFFER,this.dynBuf)
        gl.bufferData(gl.ARRAY_BUFFER,this.dynGlow.view(),gl.DYNAMIC_DRAW)
        this.bindAttrib(this.dynProg)
        gl.uniform1f(uUseCape,0);gl.uniform1f(uUnlit,1);gl.uniform1f(uAlpha,0.16)
        gl.drawArrays(gl.TRIANGLES,0,this.dynGlow.len/VSTRIDE)
      }
      gl.depthMask(true)
      gl.disable(gl.BLEND)
    }
    // Unlit combat slashes, bolts, Iris prism, telegraph rings & quest markers
    if(this.dynUnlit.len>0){
      gl.bindBuffer(gl.ARRAY_BUFFER,this.dynBuf)
      gl.bufferData(gl.ARRAY_BUFFER,this.dynUnlit.view(),gl.DYNAMIC_DRAW)
      this.bindAttrib(this.dynProg)
      gl.uniform1f(uUseCape,0);gl.uniform1f(uUnlit,1);gl.uniform1f(uAlpha,1)
      gl.drawArrays(gl.TRIANGLES,0,this.dynUnlit.len/VSTRIDE)
    }

    this.frameCount++
    return true
  }
}
