import {cinematicLevel,crest,shock,contact,bossMarks} from './impact3d.ts'
import {rooms} from './rooms3d.ts'
import {SunTarget,sunMatrix,sunVertex,sunFragment,sunlight} from './sun3d.ts'
import {Rig,firstPerson} from './rig3d.ts'
import {impacts,topple} from './combatMotion.ts'
import {heroAnim,npcAnim,bossAnim} from './anim.ts'
import {getIdentity} from './characterStyle.ts'
// Retro pixel-textured WebGL 3D rear third-person world renderer.
// Read-only consumer of Game & World; shares Camera.view3d matrices 1:1 with ray-to-ground aim.
// Uses its own <canvas id="world3d"> surface so existing 2D/2.5D <canvas id="world"> stays intact.
import type {Game,SlashFx} from './game.ts'
import type {World} from './world.ts'
import type {Region} from './data.ts'
import {buildTextureBank,type TexKey,type TexPack3D} from './textures3d.ts'
import {buildWorldMesh,VSTRIDE,type WorldMesh} from './mesh3d.ts'
import {timeOfDay,type TimePhase} from './lighting.ts'
import {liveNpcPos,gardenPlots,parcelSpot,observatoryConsole,watchtowerConsole,localInspects} from './daily.ts'
import {blades,fists,coats,activeMeleeKey} from './equipment.ts'
import {armored,shielding} from './enemies.ts'
import {distance} from './physics.ts'
import type {Camera3DState} from './math3d.ts'
import {buildCamera3D} from './math3d.ts'

// --- GLSL SHADERS (matte pixel-art lighting, crisp nearest-neighbor texels, zero bloom) ---

const SKY_VS=`
attribute vec2 aPos;
varying vec2 vUv;
void main(){vUv=aPos*0.5+0.5;gl_Position=vec4(aPos,0.9999,1.0);}`

const SKY_FS=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 vUv;
uniform vec3 uZenith,uMid,uHorizon,uCloudHi,uCloudLo;
uniform mat3 uRays;
uniform float uTime,uStars;
float hash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+31.32);
  return fract((q.x+q.y)*q.z);
}
void main(){
  // The view basis includes the actual signed elevation, FOV and aspect in both cameras.
  vec3 ray=normalize(uRays*vec3(2.*vUv-1.,1.));
  float h=ray.y;
  vec3 col=mix(uHorizon,uMid,smoothstep(-.02,.36,h));
  col=mix(col,uZenith,smoothstep(.24,.97,h));
  if(h>0.){
    // Stereographic sky coordinates remain continuous through north and over the pole.
    vec2 dome=ray.xz/(1.+h);
    vec2 px=floor(dome*325.+uTime*vec2(.63,.21));
    float w=px.y+sin(px.x*.034)*4.+sin(px.x*.011)*6.;
    float v=sin(px.x*.051+w*.042)*.28+cos(px.x*.018+w*.18)*.29+
       sin(w*.44+px.x*.068)*.14+hash(floor(px/3.))*.17+hash(px)*.07;
    float cloud=smoothstep(.29,.77,v)*smoothstep(.015,.18,h);
    col=mix(col,mix(uCloudLo,uCloudHi,smoothstep(.30,.84,v)),cloud*.62);
    if(uStars>.01){
      vec2 cell=dome*126.;
      float id=hash(floor(cell));
      float radius=.09+.13*hash(floor(cell)+7.);
      float star=step(.974,id)*(1.-smoothstep(.035,radius,length(fract(cell)-.5)));
      col+=vec3(.82,.91,1.)*star*uStars*smoothstep(.04,.21,h)*(1.-cloud);
    }
  }
  if(h<.16){
    float a=floor(atan(ray.z,ray.x)*114.59156)*.008726646;
    float farRidge=.060+.043*sin(a*11.)+.023*sin(a*26.)+.009*sin(a*69.);
    float nearRidge=.012+.036*sin(a*17.+2.1)+.019*cos(a*35.);
    if(h<farRidge)col=mix(uHorizon,uMid*.72,.52);
    if(h<nearRidge)col=mix(uHorizon,uMid*.55,.72);
    col=mix(col,uMid*.52,smoothstep(.015,.42,-h));
  }
  gl_FragColor=vec4(col,1.);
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
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
${sunlight}
#else
precision mediump float;
float shade(vec3 p,vec3 n){return 0.;}
#endif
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
uniform float uRealism;
uniform float uSpec;
uniform float uTexStep;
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
  if(abs(uUvScroll.y)>.001){
    bool falls=uEmissive>.1;
    vec2 uv=vUv+uUvScroll;
    uv.x+=.022*sin(vUv.y*7.0+uTime*2.0+vWorld.x*.08);
    tex.rgb=mix(texture2D(uTex,uv).rgb,texture2D(uTex,uv*1.64+vec2(.31,uTime*.19)).rgb,.36);
    if(!falls&&vWorld.y<0.0)tex.rgb*=.93+.07*sin(vWorld.x*.12+sin(vWorld.z*.06));
    if(falls)tex.rgb=mix(tex.rgb,vec3(.8,.93,1.),.62*(1.-smoothstep(-52.,-37.,vWorld.y)));
  }
  if(uAlphaCut>0.1&&tex.a<0.45)discard;
  float dist=length(vWorld-uCamEye);
  // Clear the entire near sightline, including feet behind a parapet. Keep
  // the aperture narrow near the lens and leave the ground below it intact.
  if(uOccludeFade>0.5&&vWorld.y>1.5){
    vec3 line=uPlayerPos-uCamEye;
    float f=dot(vWorld-uCamEye,line)/dot(line,line);
    float front=dot(vWorld.xz-uPlayerPos.xz,uCamEye.xz-uPlayerPos.xz);
    if(f>0.0&&f<1.0&&front>0.0){
      vec3 off=vWorld-uCamEye-line*f;
      float width=uOccludeFade>1.5?29.0+25.0*f:10.0+10.0*f;
      float edge=length(off*vec3(1.0,.62,1.0))/width;
      if(edge<.88||dist<19.0)discard;
      if(edge<1.32&&bayer4(gl_FragCoord.xy)>smoothstep(.88,1.32,edge))discard;
    }
    if(uAlphaCut>0.5&&dist<(uOccludeFade>1.5?100.0:58.0))discard;
  }
  vec3 N=normalize(vNorm);
  if(uRealism>0.5&&uEmissive<0.5){
    // Two-tap height/luma gradient gives subtle tactile relief without WebGL derivatives or extra maps.
    vec2 bUv=vUv+uUvScroll;
    float h0=dot(tex.rgb,vec3(0.299,0.587,0.114));
    float hx=dot(texture2D(uTex,bUv+vec2(uTexStep,0.0)).rgb,vec3(0.299,0.587,0.114));
    float hy=dot(texture2D(uTex,bUv+vec2(0.0,uTexStep)).rgb,vec3(0.299,0.587,0.114));
    float bump=(abs(uUvScroll.y)>0.001?1.15:uAlphaCut>0.5?0.6:1.35);
    vec3 pert=vec3((h0-hx)*bump,0.0,(h0-hy)*bump);
    if(abs(N.y)<0.6)pert=vec3((h0-hx)*bump*N.z,(h0-hy)*bump*0.8,(hx-h0)*bump*N.x);
    float grain=clamp((abs(hx-h0)+abs(hy-h0))*3.8,0.,1.);
    vec3 patch=texture2D(uTex,bUv*.31+vec2(.38,.11)).rgb;
    float stain=clamp(dot(patch,vec3(.27,.58,.15)),0.,1.);
    if(uAlphaCut<.5&&uSpec<.23){
      tex.rgb*=mix(vec3(.84,.86,.89),vec3(1.16,1.14,1.08),stain);
      tex.rgb*=1.-grain*.065;
    }
    N=normalize(N+pert*(.88+.52*grain));
  }
  if(uRealism>.5 && uSpec>.3){
    vec2 water=vWorld.xz;
    vec2 wave=vec2(sin(dot(water,vec2(.24,.13))+uTime*1.63),
                   cos(dot(water,vec2(-.11,.43))-uTime*2.3));
    vec3 bed=texture2D(uTex,water/81.+wave*.017-vec2(0.,uTime*.04)).rgb;
    tex.rgb=mix(tex.rgb,bed*vec3(.59,.91,.92),.54);
    vec2 crossWave=vec2(sin(dot(water,vec2(.43,-.27))-uTime*1.35),cos(dot(water,vec2(.36,.51))+uTime*1.67));
    N=normalize(vec3(wave.x*.075+crossWave.x*.046,1.,wave.y*.11+crossWave.y*.053));
    vec3 ray=reflect(normalize(vWorld-uCamEye),N);
    float ridge=smoothstep(.06,.29,ray.y+.07*sin(ray.x*20.));
    vec3 reflected=mix(uGroundAmb*.53,uFogCol,ridge);
    tex.rgb=mix(tex.rgb,reflected,.16+.42*pow(1.-max(0.,ray.y),3.));
  }
  float ndl=dot(N,uSunDir);
  if(uDoubleSided>0.5)ndl=abs(ndl)*0.72+0.28;
  float diff=smoothstep(-0.15,0.85,ndl);
  // Calibrated matte sunlight + cool indigo bounce shadow (zero clipped white awnings, zero specular bloom!)
  vec3 amb=mix(uGroundAmb,uSkyAmb,N.y*0.5+0.5);
  vec3 lit=tex.rgb*vCol*(amb*.94+uSunCol*diff*.55);
  float shadow=0.;
  if(uRealism>.5 && uEmissive<.5){
    shadow=shade(vWorld,normalize(vNorm));
    float ao=mix(.73,1.,smoothstep(0.,16.,abs(vWorld.y)));
    float cloud=.96+.04*sin(vWorld.x*.026+sin(vWorld.z*.046)*1.7);
    vec3 direct=uSunCol*(.78*max(ndl,0.)+.07)*cloud;
    vec3 bounce=amb*mix(.86,1.0,N.y*.5+.5)+vec3(.055,.042,.052);
    lit=tex.rgb*vCol*(bounce*ao+direct*(1.-shadow*.94));
    if(uAlphaCut>.5){
      float through=pow(max(0.,dot(normalize(vWorld-uCamEye),uSunDir)),3.);
      lit+=tex.rgb*vec3(.19,.16,.075)*(1.-shadow)*(.72+through*1.4);
      lit*=.84+.2*smoothstep(4.,38.,vWorld.y);
    }
    if(uSpec>.23 && uSpec<.25){
      vec3 ray=reflect(normalize(vWorld-uCamEye),N);
      float skyGlass=smoothstep(-.22,.45,ray.y+sin(ray.x*13.)*.06);
      lit=mix(lit,uFogCol*skyGlass,skyGlass*.22);
      lit+=tex.rgb*max(tex.r-tex.b,0.)*.85;
    }
  }
  if(uRealism>0.5&&uSpec>0.01&&uEmissive<0.5){
    vec3 V=normalize(uCamEye-vWorld);
    vec3 H=normalize(uSunDir+V);
    float metal=1.-smoothstep(.002,.012,abs(uSpec-.22));
    float rough=clamp(.88-.48*metal-.27*tex.g,.24,.92);
    float spec=pow(max(dot(N,H),0.0),mix(68.,12.,rough))*uSpec;
    lit+=metal*uSkyAmb*.105*pow(1.-clamp(dot(N,V),0.,1.),2.);
    lit+=uSunCol*spec*(1.-shadow)*.66;
    if(abs(uUvScroll.y)>0.001){
      float fres=pow(1.0-max(dot(N,V),0.0),3.0)*0.22;
      lit=mix(lit,mix(uFogCol,uSkyAmb*1.25,0.5),fres);
    }
  }
  if(abs(uUvScroll.y)>.001)lit=mix(lit,tex.rgb*vCol,.29);
  if(uAlphaCut<.5&&vWorld.y>0.)lit*=.86+.14*smoothstep(.0,12.,vWorld.y);
  if(uEmissive>0.5)lit=tex.rgb*vCol*(.96-.15*smoothstep(.43,.63,uSkyAmb.g));
  float fog=clamp((dist-uFogNear)/(uFogFar-uFogNear),0.0,0.92);
  vec3 finalCol=mix(lit,uFogCol,fog*(1.0-uEmissive*0.6));
  gl_FragColor=vec4(finalCol,1.0);
}`

const GROUND_FS=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
${sunlight}
#else
precision mediump float;
float shade(vec3 p,vec3 n){return 0.;}
#endif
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
uniform float uRealism;
uniform float uTexStep;
varying vec3 vWorld;
varying vec3 vNorm;
varying vec2 vUv;
varying vec3 vCol;
void main(){
  vec2 wuv=vWorld.xz/uWorldSize;
  vec3 m=texture2D(uMask,wuv).rgb;
  vec2 tileUv=vWorld.xz/172.0;
  vec3 cob=texture2D(uCobble,tileUv).rgb;
  vec3 grs=texture2D(uGrass,tileUv*1.14).rgb;
  vec3 patch=texture2D(uGrass,tileUv.yx*.36).rgb;
  grs=mix(grs,patch,.25);
  cob=mix(cob,texture2D(uCobble,tileUv*0.61+.13).rgb,.16);
  float road=uRealism>0.5
    ?smoothstep(.26,.72,m.r+(dot(cob,vec3(0.33))-dot(grs,vec3(0.33)))*0.95+(grs.g-patch.g)*0.85)
    :smoothstep(.14,.79,m.r+(grs.g-patch.g)*1.18);
  vec3 base=mix(grs,cob,road);
  // Soft pale trim at landmark pads (m.g)
  if(m.g>0.25)base=mix(base,vec3(0.86,0.79,0.68),0.26*m.g);
  // Grounded ambient occlusion shadow underneath buildings, walls and tree canopies (m.b)
  float daylight=.28+.38*max(uSunDir.y,0.);
  float microRelief=1.0;
  if(uRealism>0.5){
    float h0=dot(base,vec3(0.299,0.587,0.114));
    vec3 cX=texture2D(uCobble,tileUv+vec2(uTexStep,0.0)).rgb;
    vec3 gX=texture2D(uGrass,tileUv*1.14+vec2(uTexStep,0.0)).rgb;
    float hX=dot(mix(gX,cX,road),vec3(0.299,0.587,0.114));
    vec3 cY=texture2D(uCobble,tileUv+vec2(0.0,uTexStep)).rgb;
    vec3 gY=texture2D(uGrass,tileUv*1.14+vec2(0.0,uTexStep)).rgb;
    float hY=dot(mix(gY,cY,road),vec3(0.299,0.587,0.114));
    vec3 nG=normalize(vec3((h0-hX)*1.4,1.0,(h0-hY)*1.4));
    microRelief=0.86+0.26*clamp(dot(nG,uSunDir)/max(0.25,uSunDir.y),0.4,1.35);
    float tuft=smoothstep(.10,.48,patch.g+(grs.r-grs.b)*.4);
    vec3 dry=mix(vec3(.78,.88,.91),vec3(1.16,1.07,.87),tuft);
    float verge=smoothstep(.15,.48,road)*(1.-smoothstep(.49,.88,road));
    base*=mix(dry,vec3(1.03,1.,.97),road)*(1.-verge*.18);
    base*=1.-.11*clamp((abs(h0-hX)+abs(h0-hY))*3.,0.,1.);
  }
  vec3 lit=base*(uSkyAmb*.83+uSunCol*daylight*(1.-m.b*.84)*microRelief);
  lit*=1.-m.b*.16;
  if(uRealism>.5){
    float occlusion=shade(vWorld,vec3(0.,1.,0.));
    float damp=sin(vWorld.x*.071+sin(vWorld.z*.035)*2.)*sin(vWorld.z*.048);
    vec3 dirt=mix(vec3(.72,.70,.62),vec3(1.04,1.,.95),smoothstep(-.95,.4,damp+road*.44));
    vec3 key=uSunCol*daylight*(1.-occlusion*.91)*(1.-m.b*.42)*microRelief;
    lit=base*dirt*(uSkyAmb*.83+key)*(1.-m.b*.24);
  }
  float dist=length(vWorld-uCamEye);
  float fog=clamp((dist-uFogNear)/(uFogFar-uFogNear),0.0,0.92);
  gl_FragColor=vec4(mix(lit,uFogCol,fog),1.0);
}`

// Dynamic solid color pass (actors, cape-less parts, enemies, slash arcs, bolts, markers, route trail)
const DYN_FS=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
${sunlight}
#else
precision mediump float;
float shade(vec3 p,vec3 n){return 0.;}
#endif
uniform vec3 uSunDir;
uniform vec3 uSunCol;
uniform vec3 uSkyAmb;
uniform vec3 uGroundAmb;
uniform vec3 uFogCol;
uniform float uFogNear;
uniform float uFogFar;
uniform vec3 uCamEye;
uniform sampler2D uCapeTex;
uniform float uRealism;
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
  vec3 lit=uUnlit>0.5?base:base*(amb*1.08+uSunCol*diff*.75+vec3(.105,.085,.085));
  float dist=length(vWorld-uCamEye);
  if(uRealism>.5&&uUnlit<.5){
    float sun=1.-shade(vWorld,N)*.85;
    vec3 V=normalize(uCamEye-vWorld);
    float rim=pow(1.-abs(dot(N,V)),3.);
    vec2 edge=min(vUv,1.-vUv);
    float piping=1.-smoothstep(.008,.055,min(edge.x,edge.y));
    float weave=sin(vUv.x*57.)*sin(vUv.y*73.);
    float alloy=smoothstep(.32,.76,base.b)*smoothstep(.21,.52,base.g);
    float glint=pow(max(0.,dot(N,normalize(V+uSunDir))),15.);
    vec3 face=base*(.98+.035*weave+(.11+.09*alloy)*piping);
    lit=face*(amb*1.07+uSunCol*diff*sun+vec3(.125,.101,.11));
    lit+=vec3(.6,.76,1.)*rim*(.045+.07*alloy)+alloy*sun*glint*.14;
  }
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
    sunDir:[.32,.85,.42],sunCol:[1.02,.94,.82],
    skyAmb:[.48,.44,.58],groundAmb:[.28,.24,.36],
    fogCol:[.14,.12,.22],fogNear:320,fogFar:1050,stars:0
  }
  if(region==='neris')return {
    zenith:[.12,.18,.30],mid:[.24,.33,.46],horizon:[.42,.52,.64],
    cloudHi:[.70,.78,.86],cloudLo:[.42,.50,.62],
    sunDir:[-.48,.68,.55],sunCol:[.67,.76,.92],
    skyAmb:[.48,.56,.70],groundAmb:[.24,.28,.38],
    fogCol:[.40,.50,.62],fogNear:280,fogFar:1220,stars:0.25
  }
  if(region==='thalos')return {
    zenith:[.18,.30,.46],mid:[.38,.56,.70],horizon:[.68,.82,.90],
    cloudHi:[.92,.97,1.0],cloudLo:[.62,.76,.88],
    sunDir:[-.52,.64,.56],sunCol:[.66,.8,.94],
    skyAmb:[.58,.68,.82],groundAmb:[.30,.38,.50],
    fogCol:[.62,.76,.86],fogNear:280,fogFar:1260,stars:0.15
  }
  if(region==='veyra')return {
    zenith:[.20,.11,.24],mid:[.48,.24,.34],horizon:[.82,.52,.44],
    cloudHi:[.98,.78,.64],cloudLo:[.64,.38,.46],
    sunDir:[-.58,.52,.62],sunCol:[.94,.78,.69],
    skyAmb:[.46,.48,.62],groundAmb:[.30,.20,.30],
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
    sunDir:[-.40,.72,.56],sunCol:[.49,.58,.82],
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
    zenith:[.30,.36,.60],mid:[.62,.65,.83],horizon:[.9,.82,.78],
    cloudHi:[.98,.90,.80],cloudLo:[.70,.60,.72],
    sunDir:[-.58,.58,.56],sunCol:[1.02,.88,.72],
    skyAmb:[.59,.61,.71],groundAmb:[.39,.37,.46],
    fogCol:[.60,.64,.77],fogNear:245,fogFar:1420,stars:0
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
    col:[number,number,number],shade=0.84,pitch=0
  ){
    const cs=Math.cos(yaw),sn=Math.sin(yaw)
    const cp=Math.cos(pitch),sp=Math.sin(pitch)
    // Local +Z = forward (cs, 0, sn); Local +X = right (-sn, 0, cs); Local +Y = up
    const toW=(lx:number,ly:number,lz:number):[number,number,number]=>[
      px+(-sn)*(ox+lx)+cs*(oz+lz*cp+ly*sp),
      py+oy+ly*cp-lz*sp,
      pz+cs*(ox+lx)+sn*(oz+lz*cp+ly*sp)
    ]
    const nW=(nx:number,ny:number,nz:number):[number,number,number]=>[
      (-sn)*nx+cs*(nz*cp+ny*sp),ny*cp-nz*sp,cs*nx+sn*(nz*cp+ny*sp)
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
  // Rotate only vertices written since the joint marker. Use the same basis
  // for the normals, the lit body, the weapon and the cloth ribbon.
  bend(start:number,x:number,y:number,z:number,yaw:number,angle:number,lift=0){
    if(!angle&&!lift)return
    const c=Math.cos(yaw),s=Math.sin(yaw),a=Math.cos(angle),b=Math.sin(angle)
    const v=this.data
    for(let i=start;i<this.len;i+=VSTRIDE){
      for(let j=i;j<=i+3;j+=3){
        const pos=i===j,up=v[j+1]-(pos?y:0)
        const f=(v[j]-(pos?x:0))*c+(v[j+2]-(pos?z:0))*s
        const df=f*(a-1)+up*b
        v[j]+=c*df;v[j+1]+=up*(a-1)-f*b+(pos?lift:0);v[j+2]+=s*df
      }
    }
  }
  view(){return this.data.subarray(0,this.len)}
}

interface GpuMesh {buf:WebGLBuffer;count:number;lo:number[];hi:number[]}
// Reject a whole material only when its most inclusive corner lies outside a clip plane.
// Compute this in homogeneous coordinates for both the orthographic sun and either camera.
function inFrame(mesh:GpuMesh,v:Float32Array){
  for(let i=0;i<3;i++)for(let sign=-1;sign<=1;sign+=2){
    let far=v[15]+sign*v[12+i]
    for(let j=0;j<3;j++){
      const n=v[4*j+3]+sign*v[4*j+i]
      far+=n*(n>0?mesh.hi[j]:mesh.lo[j])+Math.abs(n)*3
    }
    if(far<0)return false
  }
  return true
}
interface GpuChunk {
  minX:number;minZ:number;maxX:number;maxZ:number
  batches:Map<TexKey,GpuMesh>
  emissive:GpuMesh;water:GpuMesh;waterfall:GpuMesh;terrain:GpuMesh
}
interface CachedWorld {
  batches:Map<TexKey,GpuMesh>
  emissive:GpuMesh
  water:GpuMesh
  waterfall:GpuMesh
  terrain:GpuMesh
  chunks:GpuChunk[]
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
  Vey:['#3b425c','#ffc572','#8a839e','#a36752'],
  Miller:['#8a755b','#c85a4a','#523a2c','#c68a65'],
  Gardener:['#4c6e4b','#e8c77a','#5c3f31','#b57758'],
  Innkeeper:['#783948','#f2cf94','#3a242c','#c88868'],
  Carpenter:['#6e5038','#d4a86a','#422e24','#a66849'],
  Guard:['#384460','#f2b866','#2d2534','#bd8262'],
  Artisan:['#474b78','#92d8e0','#5a3832','#cc8d6e']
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
const maxAnisotropy=new WeakMap<WebGLRenderingContext,number>()
function uploadTex(
  gl:WebGLRenderingContext,src:HTMLCanvasElement|ImageData,repeat=true,nearest=true,anisoExt?:{TEXTURE_MAX_ANISOTROPY_EXT:number;MAX_TEXTURE_MAX_ANISOTROPY_EXT:number}|null
):WebGLTexture{
  const tex=gl.createTexture()!
  gl.bindTexture(gl.TEXTURE_2D,tex)
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,0)
  if(nearest){
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,repeat&&src.width>1?gl.NEAREST_MIPMAP_LINEAR:gl.NEAREST)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST)
  }else{
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,repeat&&src.width>1?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
    if(repeat&&anisoExt){
      let maxA=maxAnisotropy.get(gl)
      if(maxA===undefined){
        maxA=Math.min(4,gl.getParameter(anisoExt.MAX_TEXTURE_MAX_ANISOTROPY_EXT)||1)
        maxAnisotropy.set(gl,maxA)
      }
      if(maxA>1)gl.texParameterf(gl.TEXTURE_2D,anisoExt.TEXTURE_MAX_ANISOTROPY_EXT,maxA)
    }
  }
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src)
  if(repeat&&src.width>1)gl.generateMipmap(gl.TEXTURE_2D)
  return tex
}
function uploadMesh(gl:WebGLRenderingContext,arr:Float32Array):GpuMesh{
  const buf=gl.createBuffer()!
  gl.bindBuffer(gl.ARRAY_BUFFER,buf)
  gl.bufferData(gl.ARRAY_BUFFER,arr,gl.STATIC_DRAW)
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity]
  for(let i=0;i<arr.length;i+=VSTRIDE)for(let j=0;j<3;j++){
    const x=arr[i+j];if(x<lo[j])lo[j]=x;if(x>hi[j])hi[j]=x
  }
  return {buf,count:arr.length/VSTRIDE,lo,hi}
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
  private sun?:SunTarget
  private shadowProg?:WebGLProgram
  private noShadow=false
  private uCache=new WeakMap<WebGLProgram,Map<string,WebGLUniformLocation|null>>()
  private aCache=new WeakMap<WebGLProgram,[number,number,number,number]>()
  private vpBuf=new Float32Array(16)
  private visChunks:GpuChunk[]=[]
  private uLoc(prog:WebGLProgram,name:string):WebGLUniformLocation|null{
    let map=this.uCache.get(prog)
    if(!map){map=new Map();this.uCache.set(prog,map)}
    let loc=map.get(name)
    if(loc===undefined){loc=this.gl!.getUniformLocation(prog,name);map.set(name,loc)}
    return loc
  }
  private aLocs(prog:WebGLProgram):[number,number,number,number]{
    let hit=this.aCache.get(prog)
    if(!hit){
      const gl=this.gl!
      hit=[gl.getAttribLocation(prog,'aPos'),gl.getAttribLocation(prog,'aNorm'),gl.getAttribLocation(prog,'aUv'),gl.getAttribLocation(prog,'aCol')]
      this.aCache.set(prog,hit)
    }
    return hit
  }
  private skyQuad!:WebGLBuffer
  private dynBuf!:WebGLBuffer
  private capeBuf!:WebGLBuffer
  private whiteTex!:WebGLTexture
  private texBank=new Map<string,Map<TexKey,WebGLTexture>>()
  private anisoExt:{TEXTURE_MAX_ANISOTROPY_EXT:number;MAX_TEXTURE_MAX_ANISOTROPY_EXT:number}|null=null
  private packFailed=false
  texPack:TexPack3D='classic'
  texQuality=2
  private roomCache=new WeakMap<World,CachedWorld>()
  private worldCache=new WeakMap<World,CachedWorld>()
  private arms=new DynBuf()
  private trim=new DynBuf()
  private armView=buildCamera3D([0,0,0],[0,0,-1],-Math.PI/2,0,1,1.26,16/9,.3,80)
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
      this.sun=undefined;this.shadowProg=undefined;this.noShadow=false
      this.texBank.clear()
      this.roomCache=new WeakMap()
      this.worldCache=new WeakMap()
      this.init()
    }
    canvas.addEventListener('webglcontextlost',this.onLost)
    canvas.addEventListener('webglcontextrestored',this.onRestored)
    this.init()
  }

  get available(){return Boolean(this.gl)&&!this.unavailable&&!this.lost}
  get effectivePack():TexPack3D{return this.texPack==='realistic'&&!this.packFailed?'realistic':'classic'}
  get texCacheSize(){return this.texBank.size}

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
      this.anisoExt=gl.getExtension('EXT_texture_filter_anisotropic')
        ||gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic')
        ||gl.getExtension('MOZ_EXT_texture_filter_anisotropic')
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

  private workerFailed=false
  private pending=new Map<string,Promise<void>>()
  private worker?:Worker
  private queue=Promise.resolve()
  private install(key:string,built:Map<TexKey,WebGLTexture>){
    const gl=this.gl!
    while(this.texBank.size>=6){
      const first=this.texBank.keys().next().value!
      const old=this.texBank.get(first)!
      this.texBank.delete(first)
      for(const [k,t] of old)if(built.get(k)!==t&&![...this.texBank.values()].some(m=>m.get(k)===t))gl.deleteTexture(t)
    }
    this.texBank.set(key,built)
  }
  // One worker per renderer. A second region only needs its road and ground.
  prepare(region:Region,q:number){
    const key=region+':realistic:'+q
    if(this.workerFailed||!this.available||this.texBank.has(key)||this.packFailed||typeof OffscreenCanvas==='undefined')return
    const existing=this.pending.get(key)
    if(existing)return existing
    const cook=async()=>{
      const gl=this.gl!
      const ref=[...this.texBank].find(([k])=>k.endsWith(':realistic:'+q))?.[1]
      const w=this.worker??=new Worker(new URL('./materials.worker.ts',import.meta.url),{type:'module'})
      const start=performance.now()
      const bank=await new Promise<Record<TexKey,ImageData>>((resolve,reject)=>{
        const timeout=setTimeout(()=>reject(Error('Texture timeout')),15000)
        w.onmessage=e=>{clearTimeout(timeout);resolve(e.data)}
        w.onerror=e=>{e.preventDefault();clearTimeout(timeout);reject(e)}
        w.postMessage({region,quality:q,groundOnly:!!ref})
      })
      performance.measure('OG materials · worker',{start})
      if(!this.available||this.texBank.has(key)||ref&&![...this.texBank.values()].includes(ref))return
      const built=new Map(ref),upload=performance.now()
      for(const [k,c] of Object.entries(bank) as [TexKey,ImageData][]){
        built.set(k,uploadTex(gl,c,!CUTOUT_KEYS.has(k),false,this.anisoExt))
      }
      performance.measure('OG materials · upload',{start:upload})
      this.install(key,built)
    }
    const task=this.queue=this.queue.then(cook).catch(()=>{this.workerFailed=true;this.worker?.terminate();this.worker=undefined}).finally(()=>{this.pending.delete(key)})
    this.pending.set(key,task)
    return task
  }
  primeClassic(region:Region){
    if(this.available&&!this.texBank.has(region+':classic:2'))this.getTextures(region,'classic')
  }
  private getTextures(region:Region,pack=this.effectivePack):Map<TexKey,WebGLTexture>{
    const q=pack==='realistic'?Math.max(0,Math.min(2,Math.round(this.texQuality))):2
    const key=region+':'+pack+':'+q
    const map=this.texBank.get(key)
    if(map)return map
    const gl=this.gl!
    try{
      const bank=buildTextureBank(region,pack,q)
      const built=new Map<TexKey,WebGLTexture>()
      const nearest=pack==='classic'
      for(const [k,canvas] of Object.entries(bank) as [TexKey,HTMLCanvasElement][]){
        built.set(k,uploadTex(gl,canvas,!CUTOUT_KEYS.has(k),nearest,nearest?null:this.anisoExt))
      }
      this.install(key,built)
      return built
    }catch{
      if(pack==='realistic'){this.packFailed=true;return this.getTextures(region)}
      throw new Error('classic texture upload failed')
    }
  }

  private getWorld(m:World):CachedWorld{
    const rich=!!m.room&&this.effectivePack==='realistic'
    const cache=rich?this.roomCache:this.worldCache
    let cw=cache.get(m)
    if(cw)return cw
    const gl=this.gl!
    const built:WorldMesh=buildWorldMesh(m,rich)
    const batches=new Map<TexKey,GpuMesh>()
    for(const [k,arr] of built.batches.entries()){
      batches.set(k,uploadMesh(gl,arr))
    }
    const chunks:GpuChunk[]=built.chunks.map(ch=>{
      const cb=new Map<TexKey,GpuMesh>()
      for(const [k,arr] of ch.batches.entries())cb.set(k,uploadMesh(gl,arr))
      return {
        minX:ch.minX,minZ:ch.minZ,maxX:ch.maxX,maxZ:ch.maxZ,batches:cb,
        emissive:uploadMesh(gl,ch.emissive),water:uploadMesh(gl,ch.water),
        waterfall:uploadMesh(gl,ch.waterfall),terrain:uploadMesh(gl,ch.terrain)
      }
    })
    cw={
      batches,
      emissive:uploadMesh(gl,built.emissive),
      water:uploadMesh(gl,built.water),
      waterfall:uploadMesh(gl,built.waterfall),
      terrain:uploadMesh(gl,built.terrain),
      chunks,
      maskTex:uploadTex(gl,built.roadMask,false,false),
      w:built.w,h:built.h,isRoom:built.isRoom
    }
    cache.set(m,cw)
    return cw
  }

  private directionalLight(cw:CachedWorld,texs:Map<TexKey,WebGLTexture>,g:Readonly<Game>,pal:Palette,quality:number){
    const gl=this.gl!,x=g.p.x,z=g.p.y
    let size=quality>=2?1536:quality===1?768:0
    const matrix=sunMatrix(x,z,pal.sunDir,size||1)
    if(size&&!this.noShadow){
      try{
        const prog=this.shadowProg??=link(gl,sunVertex,sunFragment)
        const target=this.sun??=new SunTarget(gl)
        gl.activeTexture(gl.TEXTURE0)
        target.begin(size)
        gl.useProgram(prog)
        gl.uniformMatrix4fv(this.uLoc(prog,'uViewProj'),false,matrix)
        const cut=this.uLoc(prog,'uCut')
        gl.uniform1i(this.uLoc(prog,'uTex'),0)
        const draw=(batches:Map<TexKey,GpuMesh>)=>{
          for(const [k,mesh] of batches){
            if(!inFrame(mesh,matrix))continue
            const alpha=CUTOUT_KEYS.has(k)
            gl.bindTexture(gl.TEXTURE_2D,alpha?texs.get(k)!:this.whiteTex)
            gl.uniform1f(cut,alpha?1:0)
            gl.bindBuffer(gl.ARRAY_BUFFER,mesh.buf)
            this.bindAttrib(prog)
            gl.drawArrays(gl.TRIANGLES,0,mesh.count)
          }
        }
        draw(cw.batches)
        for(const ch of cw.chunks){
          if(x>ch.maxX+510||x<ch.minX-510||z>ch.maxZ+510||z<ch.minZ-510)continue
          draw(ch.batches)
        }
        gl.bindTexture(gl.TEXTURE_2D,this.whiteTex)
        gl.uniform1f(cut,0)
        gl.bindBuffer(gl.ARRAY_BUFFER,this.dynBuf)
        this.bindAttrib(prog)
        gl.drawArrays(gl.TRIANGLES,0,this.dyn.len/VSTRIDE)
      }catch{
        this.noShadow=true
      }finally{
        gl.bindFramebuffer(gl.FRAMEBUFFER,null)
      }
    }
    if(this.noShadow)size=0
    gl.activeTexture(gl.TEXTURE3)
    gl.bindTexture(gl.TEXTURE_2D,size?this.sun!.tex:this.whiteTex)
    gl.activeTexture(gl.TEXTURE0)
    for(const prog of [this.groundProg,this.worldProg,this.dynProg]){
      gl.useProgram(prog)
      gl.uniform1i(this.uLoc(prog,'uDepth'),3)
      gl.uniform1f(this.uLoc(prog,'uPixel'),size?1/size:0)
      gl.uniformMatrix4fv(this.uLoc(prog,'uLight'),false,matrix)
    }
  }

  private bindAttrib(prog:WebGLProgram){
    const gl=this.gl!,stride=VSTRIDE*4
    const [aPos,aNorm,aUv,aCol]=this.aLocs(prog)
    if(aPos>=0){gl.enableVertexAttribArray(aPos);gl.vertexAttribPointer(aPos,3,gl.FLOAT,false,stride,0)}
    if(aNorm>=0){gl.enableVertexAttribArray(aNorm);gl.vertexAttribPointer(aNorm,3,gl.FLOAT,false,stride,12)}
    if(aUv>=0){gl.enableVertexAttribArray(aUv);gl.vertexAttribPointer(aUv,2,gl.FLOAT,false,stride,24)}
    if(aCol>=0){gl.enableVertexAttribArray(aCol);gl.vertexAttribPointer(aCol,3,gl.FLOAT,false,stride,32)}
  }

  // Draws articulated low-poly NICRIS with violet cape, heraldic diamond crest, silver hair streak & cyan Iris prism!
  private emitHero(g:Game,t:number,motion:boolean){
    if(g.cam.mode==='retro3d'&&g.cam.persp3d==='first'){
      this.arms.reset();this.trim.reset()
      firstPerson(g,this.arms,this.trim,motion)
      return
    }
    const p=g.p,d=this.dyn,u=this.dynUnlit
    const style=coats[g.run.loadout?.look||'envoy']
    const cloth=hexRGB(p.hit&&p.hp?'#f5948c':style.cloth)
    const hair=hexRGB(style.hair)
    const skin=hexRGB('#b87556')
    const silver=hexRGB('#cfd2de')
    const silverHi=hexRGB('#f2eef6')
    const leather=hexRGB('#694534')
    const boot=hexRGB('#302634')
    const trousers=hexRGB('#2c2838')
    const prism=hexRGB('#5cf6f4')
    const anim=heroAnim(g,motion)
    const {pose,progress,down}=anim
    const moving=pose==='walk',sprint=anim.sprinting?1:0,walk=moving?anim.walkCycle*(1+sprint*.38):0
    const dodge=pose==='dodge'?Math.sin(progress*Math.PI):0
    const kick=pose==='recoil'?(1-progress)**2:0
    const parry=pose==='parry'?1-progress*.5:0
    const hurt=pose==='hit'?Math.sin(Math.PI*Math.sqrt(progress)):0
    const strike=pose==='strike',reach=strike?Math.sin(Math.PI*Math.pow(progress,.64)):0
    const cut=reach*(progress*3.8-1.14)*(p.combo===2?-1:1)
    const drive=reach*anim.armLead
    const landing=pose==='stop'?Math.sin(progress*Math.PI):0
    const rig=new Rig(d,u,[p.x,0,p.y],p.dodge?p.roll:p.dir)
    const yaw=p.dodge?p.roll:p.dir
    const fallYaw=down>0&&Math.abs(Math.sin(yaw-g.cam.yaw))<.7?g.cam.yaw+(Math.cos(yaw-g.cam.yaw)<0?Math.PI/2:-Math.PI/2):yaw
    const cs=Math.cos(yaw),sn=Math.sin(yaw)
    const body=d.len,gear=u.len,hem=this.cape.len
    const rich=this.effectivePack==='realistic'
    const settle=motion?-.85*landing+.56*drive:0
    const bob=settle+(moving?Math.abs(walk)*(1.3+sprint*.25):anim.breath*.42)-dodge*6-hurt*2-parry*2-down*2-sprint*.6
    const box=(x:number,y:number,z:number,w:number,h:number,depth:number,col:ReturnType<typeof hexRGB>,angle=0)=>
      d.obox(p.x,0,p.y,yaw,x,y,z,w,h,depth,col,.88,angle)
    this.shadow(p.x,p.y,10,fallYaw,down)
    // Boots stay planted while knees absorb the torso's weight.
    for(const side of [-1,1]){
      const x=side*2.85
      const z=side*(walk*4.7+dodge*7+drive*3+parry*3+down*2)
      const foot=1.7+Math.max(0,walk*side)*2.5+(side<0?3*dodge:0)
      const knee=8.3+bob*.45,front=z*.54+1.3+dodge*3+hurt*1.5
      box(x,foot,z+.7,4.4,3.4,6.4,boot)
      if(rich){
        box(x,foot-.94,z+.78,4.58,.84,6.55,hexRGB('#201b2c'))
        box(x,knee-1,front+2.23,1.8,.82,.42,silverHi)
      }
      rig.tube([x,foot,z],[x,knee,front],4.14,4.1,0x312937,1.04)
      box(x,knee,front,4.35,3.95,4.4,trousers)
      box(x,knee-1,front,4.3,1.35,4.4,side<0?silver:leather)
      rig.tube([x,15.6+bob,0],[x,knee,front],5.15,5.45,0x3b324d,.91)
      box(x,knee+.8,front+1,4.8,3.4,3.2,cloth)
    }
    const torso=d.len
    box(0,20.5+bob,0,10.8,12.8,7.4,cloth)
    box(0,24+bob,0,12.6,5.8,7.6,cloth)
    box(0,15.8+bob,0,11.6,2.6,8.2,leather)
    box(5.8,14.6+bob,-1,3.4,5.6,4.4,leather)
    box(5.8,15.3+bob,1.3,3.4,1.3,1.2,silver)
    box(0,16+bob,4.25,3,2.2,1,hexRGB('#f5c88e'))
    for(let j=0;j<6;j++)box(-4.5+j*1.65,25+bob-j*1.45,3.9,2.5,2,.85,leather)
    if(rich){
      const brass=hexRGB('#dfaa6c')
      for(const s of [-1,1]){
        box(s*4.6,20.5+bob,3.78,.46,6.6,.34,hexRGB('#856b99'))
        box(s*3.6,15.8+bob,4.18,.68,2.64,.55,brass)
        box(s*3.45,13.8+bob,.14,4.6,2.4,7.97,cloth)
      }
      box(0,16+bob,4.86,1.7,1.12,.32,leather)
      for(let i=0;i<6;i++)box(-4.65+1.65*i,25.6+bob-1.45*i,4.39,1.55,.38,.28,brass)
      for(let i=0;i<3;i++)box(2.8,24+bob-1.58*i,4,.74,.72,.54,silver)
      box(0,26.9+bob,4.51,7.7,.64,.6,hexRGB('#b78acf'))
    }
    box(0,27+bob,0,11,3.8,8.7,hexRGB('#6f4387'))
    box(0,28.6+bob,0,10.6,1.1,8.9,hexRGB('#ac7cc5'))
    box(-3.5,26.6+bob,4.5,2.2,2.2,1,silverHi)
    const blade=g.run.activeWeapon==='sidearm'&&g.run.sidearmUnlocked?'sidearm':activeMeleeKey(g.run)
    const pole=blade==='pike'
    const anchor:[number,number,number]=[6.3,17.5+bob+parry*4,4.8+drive*5]
    const axis:[number,number,number]=[-.68,.23+parry*.45,.79]
    for(const side of [-1,1]){
      const x=side*7.25,right=side>0
      const lead=blade==='fists'||blade==='tonfa'?right!==(p.combo===2):right
      const push=lead?reach:0
      const lift=push*8+parry*7+(right?anim.victory*10+kick*6:0)
      const hand:[number,number,number]=pole?
        [anchor[0]+(right?0:11*axis[0]),anchor[1]+(right?0:11*axis[1]),anchor[2]+(right?0:11*axis[2])]:
        [x*(1-.64*push),16.1+bob+lift+hurt*2+dodge*3,
         2.7-side*walk*3.4+push*(blade==='fists'?12:8)+parry*6-dodge*4]
      const elbow:[number,number,number]=[x+side*1.1,20+bob+lift*.28,hand[2]*.46-1.89]
      rig.tube([x,25+bob,0],elbow,4.76,4.48,parseInt(style.cloth.slice(1),16),.89)
      box(x+side*1.1,elbow[1],elbow[2],4.16,3.86,4.04,boot)
      rig.glove(elbow,hand,side,1.52,blade)
      box(x,25.5+bob,0,5.2,3.6,6.6,silver)
      box(x,27.35+bob,0,3.8,1,4.8,silverHi)
      box(x,24.1+bob,0,5.25,1.1,6.7,hexRGB('#726581'))
      if(rich){
        for(const i of [-1,1])box(x+i*1.62,25.45+bob,3.36,.7,2.3,.45,hexRGB('#817988'))
        box(x,24.5+bob,3.4,4.45,.54,.42,hexRGB('#d29b60'))
      }
      if(!down&&(right||blade==='tonfa')){
        const turn=cut*side+.4*side+anim.bodyTwist-parry
        rig.weapon(blade,hand,pole?axis:blade==='tonfa'?[.28*side,.24+parry,1]:
          [Math.sin(turn),-.22+parry*1.26+anim.victory+anim.bladeLift+reach*.41,Math.cos(turn)],side,1.52)
      }
    }
    // Sculpted swept fringe, dark nape, layered silver lock and blinking face.
    const head=d.len
    box(0,29+bob,0,5,4,5,skin)
    box(0,34.1+bob,0,9.7,9.2,9.4,hexRGB('#d78b63'))
    box(0,30+bob,.6,7.3,1.7,7.5,skin)
    const blink=down||hurt>.4||(motion&&Math.sin(t*1.91+1.7)>.992)
    for(const side of [-1,1]){
      box(5*side,33+bob,0,1.25,2.8,2.4,skin)
      box(2.27*side,33.58+bob,4.86,1.69,blink?.59:2.28,.5,hexRGB('#25182b'))
      if(!blink)box(2.27*side-.29,34.12+bob,5.18,.78,.81,.4,silverHi)
    }
    if(rich){
      for(const side of [-1,1]){
        const x=side*2.27
        box(x,35.27+bob,5.03,2.38,.56,.5,hair)
        box(side*1.28,35.04+bob,5,.67,.5,.47,hair)
        if(!blink)box(x,33.1+bob,5.19,1.07,.64,.21,hexRGB('#78b2bf'))
        box(side*3.27,32.5+bob,4.75,1.7,.59,.28,hexRGB('#c47259'))
        box(side*4.12,31+bob,4.28,1.45,1.4,.93,skin)
        box(side*5.4,32.4+bob,.54,.64,.73,1.5,side>0?prism:silver)
      }
      box(0,32.77+bob,4.88,1.06,1.36,.8,hexRGB('#cb7f59'))
      for(let i=0;i<5;i++)box(-4+i*1.54,36.9+bob+(i%3)*.53,5.77,1.19,1.87,.53,
        i===4?silver:hexRGB(i%2?'#382b48':'#483853'),.26)
    }
    box(0,31.45+bob,4.78,1.9,.58,.42,hexRGB('#8c433c'))
    box(0,38.4+bob,-.4,11.5,4.6,11.5,hair)
    box(.3,40.8+bob,-1.5,8.7,1.8,8.5,hexRGB('#3a3144'))
    box(0,34.9+bob,-4.6,10.5,6.6,4,hair)
    const trail=walk*.16+dodge*.26+drive*.18
    for(let j=0;j<4;j++){
      const x=-4+j*2.6
      box(x,36.3+bob-j*.62,-6+(j%2),3.65,9.2-j*.4,4.4,j%2?hair:hexRGB('#302639'),.74+trail)
      box(x-.8,38.3+bob-Math.abs(j-1)*.56,4.65,3.05,j===0?5.5:3.5,2.2,hair,.13)
    }
    box(-5.1,39.3+bob,-2.9,4,4.1,9,hexRGB('#32283b'),.36)
    box(-3.6,41+bob,-4.6,4,3.2,8,hexRGB('#46384c'),.51)
    box(-5.25,35.8+bob,-.5,2.5,5.4,8,hair,.32)
    box(4.65,37.55+bob,2.55,2.3,5.3,4.1,silverHi,-.38)
    box(4.6,38.7+bob,-.7,2.3,3.9,3.5,silver,.27)
    box(3.23,38.95+bob,4.8,2.15,5.75,2.5,silverHi,-.21)
    box(3.86,40.6+bob,-.2,2.5,1.3,8.9,silver)
    box(4.88,36.6+bob,-5.1,2.3,6.2,3.15,silver,.49)
    d.bend(head,p.x,29+bob,p.y,yaw+anim.lookYaw,.14*drive+.25*dodge-.24*hurt)
    const sway=(motion?Math.sin(t*3)*1.8:0)+p.sway*4-cut*3-3
    const billow=down?2:5+(moving?8:0)+dodge*9+drive*4
    for(let i=0;i<6;i++){
      const a=i/6,b=(i+1)/6
      const edge=(f:number)=>27.8+bob-f*(22-dodge*9)+f*f*Math.abs(walk)*2
      this.cape.capeQuad(p.x,0,p.y,yaw,edge(a),edge(b),-4-a*a*billow,-4-b*b*billow,
        10+a*7,10+b*7,sway*a*a,sway*b*b,a,b,[1,1,1])
    }
    const lean=.08*reach+(moving?.095:0)+drive*.24+dodge*.77-kick*.16-hurt*.36+parry*.12
    for(const [buf,start] of [[d,torso],[u,gear],[this.cape,hem]] as const){
      buf.bend(start,p.x,15+bob,p.y,yaw+anim.bodyTwist,lean)
      buf.bend(buf===d?body:start,p.x,0,p.y,fallYaw,-down*1.53,down*6.3)
    }
  }

  private shadow(x:number,z:number,r:number,yaw:number,down=0){
    const dx=-Math.cos(yaw)*down, dz=-Math.sin(yaw)*down
    for(let i=0;i<4;i++){
      const k=i*r*.49
      this.dynShadow.ring(x+k*(.84+dx),.38,z+k*(dz-.72),0,r*(1-i*.09),12,[.08,.07,.16])
    }
    if(down)this.dynShadow.ring(x+dx*r*2.7,.42,z+dz*r*2.7,0,r,12,[.08,.07,.16])
  }

  private emitNpc(
    name:string,homeX:number,homeY:number,x:number,y:number,yaw:number,t:number,
    walking:boolean,pDist=200,motion=true
  ){
    const d=this.dyn,u=this.dynUnlit
    const variant=Math.abs(Math.round(homeX*3+homeY))%4
    const id=getIdentity(name,variant)
    const na=npcAnim(name,homeX,homeY,x,y,t,walking,pDist,motion)
    const pal=name==='Resident'&&variant>0?id.colors:actorStyles[name]||id.colors
    const cloth=hexRGB(pal[0]),trim=hexRGB(pal[1]),hair=hexRGB(pal[2]),skin=hexRGB(pal[3])
    const hs=id.height,swW=id.shoulder,bl=id.belly,hdS=id.headScale
    const sw=walking?na.walkCycle*3.5*id.armSwing:0
    const bob=walking?Math.abs(na.walkCycle)*1.45*id.bounce:na.breath*.4
    const oWave=Math.sin(na.actionPhase*Math.PI*2)
    const bodyStart=d.len,uStart=u.len
    this.shadow(x,y,8.5*swW,yaw)
    const tw=11.2*swW+bl*4.2,td=7.2+bl*3.2
    const legH=13*hs
    // Legs / skirt scaled distinctly by height and build
    if(id.skirt){
      d.obox(x,9*hs+bob,y,yaw,0,0,0,10.5*swW+bl*2,15*hs,8.0+bl*2,name==='Florist'?hexRGB('#63417a'):cloth)
      d.obox(x,2.5,y,yaw,-2.4,0,sw*.4,3.6,5,4.2,hexRGB('#332836'))
      d.obox(x,2.5,y,yaw,2.4,0,-sw*.4,3.6,5,4.2,hexRGB('#332836'))
    }else{
      d.obox(x,6.5*hs,y,yaw,-2.8*swW,0,sw,4.2,legH,4.6,hexRGB('#3a3646'))
      d.obox(x,6.5*hs,y,yaw,2.8*swW,0,-sw,4.2,legH,4.6,hexRGB('#3a3646'))
    }
    const hipY=13*hs
    const torY=hipY+6.5*hs+bob
    // Torso & distinctive accent vest/apron/pack scaled per identity
    d.obox(x,torY,y,yaw,0,0,0,tw,11.5*hs,td,cloth)
    if(bl>.08)d.obox(x,hipY+3.8*hs+bob,y,yaw,0,0,1.4,tw*.94,6.4*hs,td*.92,cloth)
    if(name==='Bram'||name==='Florist'||name==='Miller'||name==='Gardener'||name==='Innkeeper'||name==='Carpenter'){
      d.obox(x,torY-1.5,y,yaw,0,0,td*.42,tw*.82,11.5*hs,2.2,name==='Carpenter'?hexRGB('#8a5e3c'):name==='Gardener'?hexRGB('#d8c49e'):hexRGB('#efe4d4'))
      if(name==='Miller'){
        d.obox(x,torY+4.2,y,yaw,0,0,td*.5,tw*.9,2.2,1.5,trim)
        d.obox(x,torY+2+Math.abs(oWave)*1.2,y,yaw,-tw*.55,0,-1.8,5.6,8.2,6.2,hexRGB('#e6dac4'))
      }
      if(name==='Gardener')u.diamond(x+3.5,torY-2.5,y+td*.55,1.6,hexRGB('#7efaf1'))
      if(name==='Innkeeper')d.obox(x,hipY+1.5+bob,y,yaw,0,0,td*.55,tw*1.02,1.6,1.6,hexRGB('#f2cf94'))
    }else if(name==='Porter'){
      d.obox(x,torY+1,y,yaw,0,0,-td*.72,10.2,11.6,5.8,hexRGB('#a2683e'))
    }else if(name==='Guard'){
      d.obox(x,torY+4.5,y,yaw,0,0,0,tw+1.4,3.6,td+1,hexRGB('#cfd2de'))
      d.obox(x,hipY+1.5+bob,y,yaw,0,0,0,tw+.8,2.2,td+.8,trim)
      d.obox(x,22*hs+bob,y,yaw,tw*.66+1,0,0,1.8,38*hs,1.8,hexRGB('#604137'))
      d.obox(x,41*hs+bob,y,yaw,tw*.66+1,0,0,3.2,8,2.2,hexRGB('#cfd2de'))
    }else if(name==='Artisan'){
      d.obox(x,torY+2.5,y,yaw,0,0,td*.52,tw+.4,2.2,1.8,trim)
    }else if(name==='Jan'||name==='Ivara'||name==='Vey'){
      d.obox(x,torY,y,yaw,0,0,0,tw+.8,3.0,td+.6,trim)
      if(name==='Ivara'){
        d.obox(x,torY+6,y,yaw,-tw*.56,0,0,4.8,2.6,6.6,trim)
        d.obox(x,torY+6,y,yaw,tw*.56,0,0,4.8,2.6,6.6,trim)
      }
    }
    const detailed=this.effectivePack==='realistic'&&pDist<325
    if(detailed){
      const gold=hexRGB('#ecc281'),apron=['Bram','Florist','Miller','Gardener','Innkeeper','Carpenter'].includes(name)
      const front=apron?td*.42+1.26:td*.5+(bl>.08?1.36:.48)
      const stitch=(dx:number,h:number,w:number,ht:number,c:typeof trim)=>
        d.obox(x,torY+h,y,yaw,dx,0,front,w,ht,.46,c)
      if(apron){
        stitch(.6,-2.6,5.6,3.3,trim)
        stitch(.6,-2.1,4.8,1.7,cloth)
        for(const s of [-1,1])stitch(s*3,2.1,.9,4.1,trim)
      }else{
        for(const s of [-1,1])stitch(s*tw*.34,-1,.62,8,trim)
        for(let i=0;i<4;i++)stitch(0,2.3-i*1.9,.98,.84,gold)
      }
      stitch(-2.4,3.25,2.36,1.4,gold)
      stitch(-2.4,2.32,1.2,.68,trim)
      if(id.skirt)for(const h of [3.4,4.7])d.obox(x,h+bob,y,yaw,0,0,0,10.8*swW+bl*2,.65,8.4+bl*2,trim)
      if(name==='Nera'||name==='Survivor'||name==='Rook'||name==='Dock operator'||name==='Porter'){
        for(let j=0;j<7;j++)stitch(-4+j*1.28,3.3-j*1.16,2,1.8,hexRGB('#804839'))
        d.obox(x,hipY+1,y,yaw,tw*.46,0,3,4.6,5,3.5,hexRGB('#a66849'))
        d.obox(x,hipY+1,y,yaw,tw*.46,0,4.9,1.25,1.8,.54,gold)
      }
    }
    // Animated occupation arms & greeting wave (single cohesive shoulder-sleeve-cuff-hand chain!)
    const armX=tw*.5+1.7
    let rLift=0,rFwd=sw*.6,lLift=0,lFwd=-sw*.6
    if(na.greet>0.62&&!walking){rLift=7.5+Math.sin(t*7)*1.4;rFwd=3.2}
    else if(!walking){
      if(na.action==='water'){rLift=1.5+oWave*1.0;rFwd=5.2}
      else if(na.action==='sweep'){rLift=0.5;rFwd=4.2+oWave*2.4}
      else if(na.action==='hammer'){rLift=3.5+oWave*3.8;rFwd=4.4}
      else if(na.action==='mill'){lLift=2.8+Math.abs(oWave)*1.5;rLift=1.5;rFwd=2.6+oWave*1.5}
      else if(na.action==='read'){rLift=2.2;rFwd=4.2;lLift=2.2;lFwd=4.2}
      else if(na.action==='stall'){rLift=2.8+oWave*1.6;rFwd=3.2}
      else if(na.action==='cane'){rFwd=2.2}
    }
    const piece=(dx:number,h:number,z:number,w:number,ht:number,depth:number,col:ReturnType<typeof hexRGB>)=>
      d.obox(x,h*hs+bob,y,yaw,dx,0,z,w,ht,depth,col)
    const ink=hexRGB('#2c2031'),linen=hexRGB('#e9d4be')
    piece(0,26,0,5.4,4.5,5.4,skin)
    piece(0,24,0,tw+1.1,2.4,td+.8,trim)
    piece(0,13.4,0,tw+.2,2.35,td+.4,hexRGB('#613f3a'))
    for(const side of [-1,1]){
      const lift=side>0?rLift:lLift
      const fwd=side>0?rFwd:lFwd
      const shY=22.4*hs+bob
      const hY=shY-7.4*hs+lift
      const elbowY=(shY+hY)*.5
      const elbowZ=fwd*.5
      d.obox(x,shY-1.2+lift*.3,y,yaw,side*armX,0,elbowZ*.4,4.0,6.8*hs,4.5,cloth)
      d.obox(x,elbowY-.4+lift*.2,y,yaw,side*armX,0,elbowZ*.8,4.2,1.4,4.7,trim)
      d.obox(x,hY,y,yaw,side*armX,0,fwd,3.5,3.4,3.8,skin)
      d.obox(x,2,y,yaw,side*2.7*swW,0,-side*sw*(id.skirt?.4:1)+.5,4.5,4,6,ink)
    }
    // Occupation held props in 3D!
    if(!walking&&na.greet<=0.62){
      if(na.action==='water'){
        d.obox(x,torY-2,y,yaw,armX+.6,0,rFwd+3.2,4.2,4.4,5.4,hexRGB('#5cb8b2'))
        u.diamond(x+Math.cos(yaw)*(rFwd+6),torY-4-Math.abs(oWave)*3,y+Math.sin(yaw)*(rFwd+6),1.3,hexRGB('#8ffaf6'))
      }else if(na.action==='sweep'){
        d.obox(x,12,y,yaw,armX+oWave*3.0,0,4.8,1.3,22,1.3,hexRGB('#704a34'))
        d.obox(x,2.4,y,yaw,armX+oWave*3.0,0,5.4,6,3.6,2.8,hexRGB('#d6b66d'))
      }else if(na.action==='hammer'){
        d.obox(x,torY+2+oWave*3.6,y,yaw,armX,0,rFwd+2.2,1.4,6.5,1.4,hexRGB('#704a34'))
        d.obox(x,torY+5.2+oWave*3.6,y,yaw,armX,0,rFwd+2.8,4.6,3.2,2.8,hexRGB('#969cb0'))
      }else if(na.action==='read'){
        d.obox(x,torY+1.6,y,yaw,0,0,td*.65+3.2,6.8,4.6,1.2,hexRGB('#e9ddc5'))
      }
    }
    // Head scaled per identity + distinctive face shapes/features!
    const headStart=d.len
    const headY=(26+5.2*hdS)*hs+bob
    const headW=8.6*hdS*(id.face==='round'||id.face==='elder'?1.08:id.face==='long'?0.91:id.face==='square'?1.05:1.0)
    const headH=8.6*hdS*(id.face==='long'?1.1:id.face==='round'?0.95:1.0)
    const headD=8.4*hdS
    d.obox(x,headY,y,yaw,0,0,0,headW,headH,headD,skin)
    for(const side of [-1,1]){
      d.obox(x,headY+.8,y,yaw,side*(headW*.48),0,-1,2.0,headH*.62,headD*.7,hair)
      d.obox(x,headY-.2,y,yaw,side*2.0*hdS,0,headD*.5+0.2,1.25,na.blink?.5:id.eyes==='wide'?2.3:id.eyes==='narrow'||id.eyes==='squint'?1.1:1.8,.6,ink)
    }
    d.obox(x,headY-2.2*hdS,y,yaw,0,0,headD*.5+.1,2.1,.6,.5,hexRGB('#763f3b'))
    if(id.mustache)d.obox(x,headY-1.85*hdS,y,yaw,0,0,headD*.52,5.6*hdS,1.25,1.0,name==='Jan'?linen:hexRGB('#66483b'))
    if(id.stubble)d.obox(x,headY-3.1*hdS,y,yaw,0,0,headD*.46,headW*.84,1.5,.8,hexRGB('#3c2b2c'))
    if(id.scar)d.obox(x,headY-1.0*hdS,y,yaw,-2.2*hdS,0,headD*.51,0.9,3.4,0.5,hexRGB('#914150'))
    d.obox(x,headY+.4,y,yaw,0,0,-headD*.48,headW+0.5,headH*.82,2.7,hair)
    d.obox(x,headY+headH*.42,y,yaw,-1.5,0,headD*.42,headW*.56,2.1,1.6,hair)
    d.obox(x,headY+headH*.46,y,yaw,0,0,-.4,headW+1.0,4.5*hdS,headD+1.0,hair)
    if(name==='NICRIS'){
      // Match NICRIS's iconic silver streak & violet cape tab in QA lineup too!
      d.obox(x,headY+headH*.42,y,yaw,2.8*hdS,0,headD*.42,2.1,4.2,2.2,hexRGB('#ece6f0'))
      d.obox(x,torY-1,y,yaw,0,0,-td*.6,tw*.92,14,1.2,hexRGB('#7e56be'))
      u.diamond(x-Math.sin(yaw)*armX,torY-2,y+Math.cos(yaw)*armX+1.5,1.9,hexRGB('#5cf6f4'))
    }
    if(id.hair==='puffs'){
      for(const s of [-1,1])d.obox(x,headY+1.4,y,yaw,s*(headW*.62),0,-0.8,3.6,5.4,5.2,hair)
    }

    if(name==='Jan'){
      d.obox(x,8*hs,y,yaw,armX+0.8,0,1.2,1.4,16*hs,1.4,hexRGB('#936646'))
    }else if(name==='Porter'||name==='Dock operator'||name==='Ranger'){
      d.obox(x,headY+headH*.52,y,yaw,0,0,0,headW+2.0,4.2,headD+2.0,cloth)
      d.obox(x,headY+headH*.35,y,yaw,0,0,1.0,headW+3.4,1.3,headD+3.6,trim)
      d.obox(x,headY+headH*.44,y,yaw,0,0,headD*.6,2,2.4,2,linen)
    }else if(name==='Sol'||name==='Scholar'||name==='Rook'||name==='Sera'){
      const gy=headY+(name==='Sera'?3.4:0)
      for(const side of [-1,1]){
        d.obox(x,gy,y,yaw,2.1*side*hdS,0,headD*.52,3.6,2.6,1.0,ink)
        d.obox(x,gy,y,yaw,2.1*side*hdS,0,headD*.57,2.7,1.7,.5,hexRGB('#7fb8cc'))
      }
      d.obox(x,gy,y,yaw,0,0,headD*.54,2,1,1,ink)
    }else if(['Lina','Tala','Florist','Ivara'].includes(name)){
      d.obox(x,headY+headH*.44,y,yaw,0,0,-headD*.56,5.8,6.8,5.8,hair)
      d.obox(x,headY+headH*.44,y,yaw,-3.8,0,-2.0,3.2,3.2,3.8,trim)
    }
    if(name==='Florist'){
      d.obox(x,headY+headH*.54,y,yaw,0,0,-.6,headW+1.4,3.2,headD+1.2,hexRGB('#f2e6cf'))
    }else if(name==='Bram'){
      d.obox(x,headY+headH*.82,y,yaw,0,0,0,headW+1.2,5.8,headD+1.0,hexRGB('#f5ebda'))
    }else if(name==='Tala'){
      d.obox(x,headY+headH*.58,y,yaw,0,0,0,headW+1.6,4.0,headD+1.2,hexRGB('#d47f5d'))
    }else if(name==='Nera'||name==='Vey'){
      d.obox(x,headY+headH*.6,y,yaw,0,0,1.2,headW+1.4,3.2,headD+2.0,name==='Nera'?hexRGB('#2b5268'):hexRGB('#343c56'))
    }else if(name==='Miller'||name==='Gardener'){
      d.obox(x,headY+headH*.56,y,yaw,0,0,0,16.2,1.6,16.2,hexRGB('#e0be7c'))
      d.obox(x,headY+headH*.82,y,yaw,0,0,0,headW+1.2,4.0,headD+1.0,hexRGB('#e0be7c'))
      d.obox(x,headY+headH*.7,y,yaw,0,0,0,headW+1.6,1.4,headD+1.4,name==='Miller'?trim:hexRGB('#4d8e5f'))
    }else if(name==='Guard'){
      d.obox(x,headY+headH*.64,y,yaw,0,0,0,headW+1.8,5.4,headD+1.6,hexRGB('#4c5773'))
      d.obox(x,headY+headH*.48,y,yaw,0,0,0,headW+2.2,1.5,headD+2.0,trim)
      d.obox(x,headY+headH*1.02,y,yaw,0,0,-.5,2.4,4.2,9.2,trim)
    }else if(name==='Carpenter'){
      d.obox(x,headY+headH*.54,y,yaw,0,0,0,headW+1.6,2.2,headD+1.4,hexRGB('#b85d40'))
    }else if(name==='Artisan'){
      d.obox(x,headY,y,yaw,2.4*hdS,0,headD*.54,3.8,2.8,1.1,hexRGB('#2c2031'))
      d.obox(x,headY,y,yaw,2.4*hdS,0,headD*.6,2.8,1.8,.5,hexRGB('#8feae6'))
    }else if(name==='Lina'){
      d.obox(x,headY-2,y,yaw,-headW*.56,0,-1.8,3.2,10.5,3.2,hair)
    }else if(name==='Ranger'){
      d.obox(x,20*hs+bob,y,yaw,armX+0.8,0,0,1.8,36*hs,1.8,hexRGB('#664638'))
    }
    if(detailed){
      const feature=(dx:number,h:number,z:number,w:number,ht:number,depth:number,c:typeof skin)=>
        d.obox(x,headY+h*hdS,y,yaw,dx*hdS,0,headD*.5+z,w*hdS,ht*hdS,depth,c)
      const brow=id.brows==='heavy'||id.brows==='bushy'?.78:.46
      const blush=skin.map((v,i)=>v*[.98,.81,.79][i]) as typeof skin
      const sheen=hair.map(v=>Math.min(1,v*1.28+.05)) as typeof hair
      for(const s of [-1,1]){
        feature(s*2,1.28,.32,2.25,brow,.48,hair)
        feature(s*1.22,id.brows==='angled'?.98:1.37,.37,.62,brow,.49,hair)
        if(!na.blink){
          feature(s*2,-.18,.56,.75,.87,.26,hexRGB(id.iris))
          feature(s*2-.2,.25,.68,.44,.42,.2,linen)
        }
        feature(s*2.83,-1.33,.08,1.86,.66,.32,blush)
        if(id.freckles||id.wrinkles||id.age==='elder')feature(s*3,-1,.27,1.09,.25,.17,hair)
        if(!id.hat||id.hat==='none')for(let j=0;j<3;j++)
          feature(s*(1.32+j*1.42),3.7+Math.sin(j+variant+s)*.79,.28,1.35,2.5,.87,j===1?sheen:hair)
      }
      feature(0,-.95,.23,.9,1.18,.74,blush)
      if(na.greet>.3||name==='Lina')for(const s of [-1,1])feature(s,-1.94,.29,.56,.54,.41,hexRGB('#874038'))
      if(name==='Lina')for(let i=0;i<6;i++){
        feature(-4.75+(i%2)*.75,-1.8-i*1.58,-.64+i*.39,2.2,2,2.1,i===5?trim:i%2?hair:sheen)
      }
      if(id.eyepiece||['Sol','Sera','Scholar','Rook'].includes(name))
        for(const s of [-1,1])feature(s*2.2,name==='Sera'?3.72:.34,1.09,1.3,.44,.28,linen)
    }
    if(na.headYaw)d.bend(headStart,x,headY-headH*.4,y,yaw+na.headYaw,0)
    if(id.stoop>0.03)d.bend(bodyStart,x,hipY,y,yaw,id.stoop*.85)
    void uStart
  }

  private fxLevel=0
  private emitEnemy(g:Game,t:number){
    const d=this.dyn,u=this.dynUnlit
    const draw=(e:Game['foes'][number],down=0)=>{
      const {wind,kick,charge,lean,recoil,phaseFlare,phaseUrgency,breath}=bossAnim(e,t)
      const boss=Boolean(e.boss),sc=(boss?1.85:1)+phaseFlare*.06
      const hot=hexRGB(!e.hp?'#544d64':e.warning>0?'#ffca6a':e.role==='warden'?'#66f6f6':'#ff5c66')
      const armor=hexRGB(e.flash?'#fff4ea':e.role==='warden'?'#424a6e':e.role==='sentinel'?'#593151':'#473c5c')
      const plate=hexRGB(e.flash?'#fffaf2':e.role==='warden'?'#6c7aa0':e.role==='sentinel'?'#8a4e73':'#786c8c')
      const bob=e.role==='target'||!e.hp?0:(boss?breath*2.1:Math.sin(t*(e.role==='scout'?6:4)+e.x*.05)*1.4)-3*wind-3*recoil
      const yaw=e.role==='target'?Math.atan2(g.p.y-e.y,g.p.x-e.x):e.dir
      const eFallYaw=down>0&&Math.abs(Math.sin(yaw-g.cam.yaw))<.7?g.cam.yaw+(Math.cos(yaw-g.cam.yaw)<0?Math.PI/2:-Math.PI/2):yaw
      this.shadow(e.x,e.y,boss?18:10,eFallYaw,down)
      const q=this.fxLevel,ward=e.role==='warden'
      const sign=hexRGB(ward?'#70ebe8':boss?'#ffad62':e.role==='guard'?'#fb985e':'#ff6e58')
      const lobes=boss?(ward?3:4)+e.phase:e.role==='scout'?3:5
      if(q&&e.hp){
        if(e.warning>0||e.charge>0){
          const f=e.charge?1:wind
          crest(u,e.x,e.y,1,(boss?36:20)*(1-.33*f),t*(ward?2:-2),lobes,3+8*f,1.35,sign)
          if(q>1)crest(u,e.x,e.y,5,16+f*9,-t*3,lobes,5+10*f,.85,hot)
        }
        if(e.release>0){
          const f=1-e.release/.26
          shock(u,e.x,e.y,1,12+f*(boss?45:20),f,lobes,sign,hot,q)
        }
      }
      if(e.warning>0){
        if(q&&boss&&e.step%3===2){
          for(const mark of bossMarks(e)){
            u.ring(mark.x,.62,mark.y,24.7,27,32,hexRGB('#ff6845'))
            crest(u,mark.x,mark.y,.85,25-wind*15,t*2,lobes,3,1,hexRGB('#ffc169'))
          }
        }else if(boss&&e.step%3===2){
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
      const hull=d.len,lights=u.len
      if(this.effectivePack==='realistic'&&e.hp&&e.role!=='target'){
        // Opposing shoulder vanes unfold on charge. Guard projectors retract
        // with the actual shield. Boss vents use the live warning clock.
        for(const side of [-1,1]){
          if(e.role==='rusher'){
            d.obox(e.x,25+bob,e.y,yaw,side*10,0,-6,3,19,6,armor,.82,-.38-wind*.46)
            u.obox(e.x,32+bob,e.y,yaw,side*10,0,-9,2,5,2,hot)
          }else if(e.role==='guard'&&shielding(e)){
            d.obox(e.x,19+bob,e.y,yaw,side*10,0,9,5,18,5,plate,.84)
            u.obox(e.x,19+bob,e.y,yaw,side*10,0,12,1.2,14,1,hot)
          }else if(boss){
            const spread=side*(23+wind*6)
            d.obox(e.x,51+bob,e.y,yaw,spread,0,-5,8,18,15,armor,.8,-wind*.32)
            for(let j=0;j<3;j++)u.obox(e.x,47+4*j+bob,e.y,yaw,spread,0,3,5.4,1.2,1.6,wind>j/3?hot:plate)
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
        for(const side of [-1,1]){
          d.obox(e.x,22+bob+wind*4,e.y,yaw,side*12,0,-kick*4,12,5,8,plate,.78,-.35-wind*.5)
          d.obox(e.x,19+bob,e.y,yaw,side*14,0,-2,5,6,6,armor)
          if(e.hp)u.obox(e.x,15+bob,e.y,yaw,side*14,0,-2,3,2,4,hexRGB('#84dcdc'))
        }
        u.obox(e.x,20+bob,e.y,yaw,0,0,7.8,9,4,2,hot)
      }else if(e.role==='turret'){
        d.obox(e.x,8,e.y,yaw,0,0,0,18,16,18,armor)
        d.obox(e.x,20,e.y,yaw,0,0,0,16,12,16,plate)
        d.obox(e.x,20,e.y,yaw,0,0,10+wind*3-kick*5,5,5,14,armor)
        u.obox(e.x,20,e.y,yaw,0,0,17+wind*3-kick*5,3,3,1,hot)
        u.diamond(e.x,29,e.y,3.5,hot)
      }else{
        const stride=e.hp?Math.sin(e.stride)*(charge?6:2.8):0
        for(const side of [-1,1]){
          const f=side*stride
          d.obox(e.x,8*sc,e.y,yaw,5*sc*side,0,f*.54,5*sc,14*sc,6*sc,plate,.84,-f/14)
          d.obox(e.x,2*sc,e.y,yaw,5*sc*side,0,f+1,6*sc,4*sc,9*sc,armor)
          const lift=wind+charge
          d.obox(e.x,18*sc+bob,e.y,yaw,11*sc*side,2*lift,4*lift-kick*3-f*.35,5*sc,14*sc,5*sc,plate,.85,-lift)
          d.obox(e.x,13*sc+bob,e.y,yaw,11*sc*side,6*lift,10*lift-kick*4-f*.5,6*sc,6*sc,7*sc,armor)
          if(e.role==='rusher')d.obox(e.x,31,e.y,yaw,side*6,0,-5,3,15,4,plate,.8,-.58)
          if(e.role==='guard'||boss)d.obox(e.x,28*sc+bob,e.y,yaw,side*12*sc,0,0,9*sc,4,13*sc,hexRGB('#c7885c'))
        }
        d.obox(e.x,21*sc+bob,e.y,yaw,0,0,0,16*sc,18*sc,12*sc,armor)
        d.obox(e.x,26*sc+bob,e.y,yaw,-11*sc,0,0,8*sc,9*sc,10*sc,plate)
        d.obox(e.x,26*sc+bob,e.y,yaw,11*sc,0,0,8*sc,9*sc,10*sc,plate)
        d.obox(e.x,34*sc+bob,e.y,yaw,0,0,0,11*sc,9*sc,10*sc,plate)
        u.obox(e.x,22*sc+bob,e.y,yaw,0,0,6.4*sc,5*sc,6*sc,1.6*sc,hot)
        u.obox(e.x,34*sc+bob,e.y,yaw,0,0,5.2*sc,8*sc,2.5*sc,1.4*sc,hot)
        // Full rear plating keeps a charging unit legible as it passes.
        d.obox(e.x,21*sc+bob,e.y,yaw,0,0,-6*sc,10*sc,12*sc,3*sc,plate)
        for(const y of [18,21,24])d.obox(e.x,y*sc+bob,e.y,yaw,0,0,-7.55*sc,7*sc,1.5*sc,.55*sc,armor)
        u.obox(e.x,33*sc+bob,e.y,yaw,0,0,-5*sc,4*sc,1.6*sc,1*sc,hot)
        if(e.hp&&shielding(e)){
          d.obox(e.x,20*sc+bob,e.y,yaw,0,0,11*sc,18*sc,22*sc,3.5,hexRGB('#c95e36'))
        }
        if(boss){
          const ph=Math.max(1,Math.min(3,e.phase||1))
          const flare=phaseFlare*3.2+Math.sin(t*5*phaseUrgency)*phaseFlare*1.4
          if(e.role==='warden'){
            // Coherent voxel evolution of the SAME cyan-crested Warden!
            if(ph>=2){
              for(const side of [-1,1]){
                d.obox(e.x,24*sc+bob,e.y,yaw,side*(17.5*sc+flare*.6),0,-2*sc,3.2*sc,12*sc+flare,8*sc,plate,.84,side*.12)
                u.obox(e.x,24*sc+bob,e.y,yaw,side*(19.2*sc+flare*.6),0,-2*sc,1.1*sc,10*sc+flare,2.4*sc,hexRGB('#6ef6f6'))
              }
            }
            u.diamond(e.x,46*sc+bob+flare*.6,e.y,5.5+phaseFlare*1.8,hexRGB('#74f6f6'))
            if(ph===3){
              // Twin hovering cyan crown shards + chest vertical energy conduits
              for(const side of [-1,1]){
                const ox=side*(10.5*sc+flare*.7)
                u.diamond(e.x-Math.sin(yaw)*ox,42*sc+bob+Math.sin(t*6+side)*1.6,e.y+Math.cos(yaw)*ox,3.4,hexRGB('#8efafa'))
                u.obox(e.x,21*sc+bob,e.y,yaw,side*5.2*sc,0,6.6*sc,1.8*sc,14*sc,1.2*sc,hexRGB('#66f6f6'))
              }
            }
          }else{
            // Equivalent crimson-gold Sentinel evolution: swept outer wing mantle fins & chest lattice!
            if(ph>=2){
              for(const side of [-1,1]){
                d.obox(e.x,26*sc+bob,e.y,yaw,side*(17*sc+flare*.6),0,-3*sc,3.2*sc,14*sc+flare,9*sc,ph===3?hexRGB('#b84c3c'):plate,.86,side*.15)
                u.obox(e.x,26*sc+bob,e.y,yaw,side*(18.6*sc+flare*.6),0,-3*sc,1.1*sc,12*sc+flare,2.6*sc,hexRGB('#ffca75'))
              }
            }
            u.obox(e.x,43*sc+bob,e.y,yaw,-(6*sc+flare),0,0,4*sc,12*sc+flare,4*sc,hexRGB('#ffca75'))
            u.obox(e.x,43*sc+bob,e.y,yaw,6*sc+flare,0,0,4*sc,12*sc+flare,4*sc,hexRGB('#ffca75'))
            if(ph===3){
              for(const side of [-1,1])u.obox(e.x,21*sc+bob,e.y,yaw,side*5.2*sc,0,6.6*sc,1.8*sc,14*sc,1.2*sc,hexRGB('#ff7a70'))
              u.diamond(e.x,48*sc+bob+Math.sin(t*6)*1.5,e.y,4.0,hexRGB('#ffca75'))
            }
          }
          if(e.shift>0){
            const sr=26+(1-Math.min(1,e.shift/.88))*48
            const scol=hexRGB(e.role==='warden'?'#6ef6f6':'#ff9c6e')
            if(q){
              const f=1-e.shift/(g.bossShift?.dur||.88)
              shock(u,e.x,e.y,1.4,sr,f,lobes,scol,sign,q)
              crest(u,e.x,e.y,15+f*42,sr*.58,t*3,lobes,14*(1-f),2.35*(1-f),scol)
            }else{
            u.ring(e.x,1.4,e.y,sr-4,sr,24,scol)
            u.ring(e.x,20*sc,e.y,sr*.6,sr*.6+3,18,scol)
            }
          }
        }
      }
      if(this.effectivePack==='realistic'){
        const ward=e.role==='warden'
        const trim=hexRGB(ward?'#a9d1df':boss?'#eda966':'#c39071')
        const dark=hexRGB('#241d35')
        const part=(x:number,y:number,z:number,w:number,h:number,l:number,c:typeof trim,glow=false)=>
          (glow?u:d).obox(e.x,y*sc+bob,e.y,yaw,x*sc,0,z*sc,w*sc,h*sc,l*sc,c)
        if(e.role==='target'){
          for(const s of [-1,1])part(9*s,22,2,1.6,20,1,trim)
        }else if(e.role==='turret'||e.role==='scout'){
          for(const side of [-1,1])for(let j=0;j<3;j++)
            part(side*6.3,17+j*2,8,1.9,.85,1.1,j===2?hot:dark,j===2)
          part(0,26,0,9,1.6,11,armor)
        }else{
          part(0,37.9,1,12,2,10,armor)
          part(0,36.5,5.35,10,1.2,1.7,trim)
          part(0,31.8,5.2,6,1.4,1.4,dark)
          for(const side of [-1,1]){
            part(4.95*side,33,5.27,1.5,5,1.55,armor)
            part(3.55*side,22,6.16,1.28,9,1.18,trim)
            for(let i=0;i<3;i++){
              part(side*6.1,17+i*3.7,6.32,3.35,2.6,1.7,plate)
              part(side*(11+i*.37),25+i*2,5.42,7.1,1.4,1.3,i===2?trim:armor)
            }
            if(boss){
              part(side*9.4,30,0,2,2.9,10,trim)
              for(let i=0;i<e.phase;i++){
                part(side*(12+i*2.35),31+i*(ward?1.36:2),-3,1.68,ward?5:8,4.5,plate)
                part(side*(12+i*2.35),32+i*(ward?1.36:2),-.54,.73,ward?3:5,.81,hot,true)
              }
              part(side*2.55,34,6,.72,2.85,.45,dark)
            }
          }
          part(0,22,7.22,2.7,3,.7,dark)
          part(0,22,7.65,1.57,1.99,.45,hot,true)
          if(e.hp&&shielding(e))for(const s of [-1,1])part(8*s,20,12.9,2,21,1,trim)
        }
      }
      for(const [buf,start] of [[d,hull],[u,lights]] as const){
        buf.bend(start,e.x,0,e.y,yaw,lean+(this.effectivePack==='realistic'&&g.cam.motion?-.105*wind+.085*kick:0)+(boss?phaseFlare*.12:0))
        buf.bend(start,e.x,0,e.y,eFallYaw,-down*1.53,down*(e.role==='target'?2.5:7)*sc)
      }
      if(!e.hp)return
      if(armored(e)){
        if(q)crest(u,e.x,e.y,boss?26:15,boss?32:19,t*2,lobes,8,1.45,hexRGB('#ffcc72'))
        else u.ring(e.x,boss?28:18,e.y,boss?31:19,boss?34:21,16,hexRGB('#ffcc72'))
      }
      if(!boss&&e.hp<e.max){
        const frac=Math.max(0,e.hp/e.max)
        u.obox(e.x,44,e.y,g.cam.yaw+Math.PI,0,0,0,22,2.4,1,hexRGB('#1a1428'))
        u.obox(e.x,44,e.y,g.cam.yaw+Math.PI,-(1-frac)*10,0,.4,20*frac,1.6,1,hexRGB('#ff8068'))
      }
    }
    for(const e of g.foes)draw(e)
    for(const f of g.fallen)draw(f.actor,topple(f.age))
  }

  private emitSlash(s:SlashFx){
    const spec=s.blade==='fists'?fists:blades[s.blade],p=1-s.t/s.max
    const col=hexRGB(s.step===3?'#ffcb79':spec.color)
    const u=this.dynUnlit
    if(s.blade==='fists'){
      // Kinetic 3D punch shockwave ring / impact diamond (clearly unarmed!)
      const r=s.r*(.35+.55*p),ex=s.x+Math.cos(s.a)*r,ez=s.y+Math.sin(s.a)*r
      u.diamond(ex,19,ez,s.step===3?6.5+p*3.5:3.8+p*2.2,col)
      return
    }
    const sweep=spec.arc*(s.step===3?1.15:1)
    const flip=s.step===2?-1:1
    const start=s.a-sweep*.5*flip,end=start+sweep*(.35+.65*p)*flip
    if(this.fxLevel){
      // A swinging weapon leaves a blade trail even when it misses. No contact
      // light, shock front or particles originate in this branch.
      const n=this.fxLevel===2?24:12,thrust=s.blade==='pike'
      const emit=(i:number,outer:boolean,trail:number)=>{
        const f=i/n,a=start+(end-start)*f
        const span=Math.sin(f*Math.PI)*(1-p*.89),right=outer?1:-1
        const r=s.r*(thrust?f*(.69+.31*p):.74+.22*Math.sin(f*Math.PI))-trail*3
        const w=right*(s.step===3?5:3)*span
        const side=thrust?w+trail*2:0
        const angle=thrust?s.a:a
        const dx=Math.cos(angle),dz=Math.sin(angle)
        const y=16+flip*(f-.5)*(s.blade==='sabre'?30:13)+trail*4+w*.48
        u.push(s.x+dx*(r+w)-dz*side,y,s.y+dz*(r+w)+dx*side,0,1,0,0,0,
          outer?col:hexRGB(trail?'#e0c9ff':'#615486'))
      }
      for(let trail=0;trail<(s.blade==='tonfa'?2:this.fxLevel);trail++)for(let j=0;j<n;j++){
        emit(j,true,trail);emit(j,false,trail);emit(j+1,true,trail)
        emit(j+1,true,trail);emit(j,false,trail);emit(j+1,false,trail)
      }
      return
    }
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

    this.fxLevel=cinematicLevel(this.effectivePack,true,g.impactFrames,motion,this.texQuality)
    contact(u,g.impact.active,this.fxLevel,hexRGB)
    // Hero NICRIS
    this.emitHero(g,a,motion)

    // NPCs & Residents using exact liveNpcPos()
    const actors=[...m.npcs]
    if(g.here&&g.stage.actor&&!actors.some(o=>o.label===g.stage.actor)&&!g.escort){
      actors.push({...g.center,label:g.stage.actor,line:''})
    }
    for(const o of actors){
      const lp=liveNpcPos(o,g.t,g.p,g.foes.length>0)
      const pDist=distance(lp,g.p)
      if(pDist>680)continue
      const earlier=liveNpcPos(o,g.t-.15,g.p,g.foes.length>0)
      const walking=lp.x!==earlier.x||lp.y!==earlier.y
      const yaw=walking?Math.atan2(lp.y-earlier.y,lp.x-earlier.x):pDist<93?Math.atan2(g.p.y-lp.y,g.p.x-lp.x):1.4
      this.emitNpc(o.outfit||o.label,o.x,o.y,lp.x,lp.y,yaw,a,walking,pDist,motion)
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
        this.emitNpc('Survivor',unit.x,unit.y,unit.x,unit.y,g.steer,a,distance(unit,g.p)>27,distance(unit,g.p),motion)
      }
      u.ring(unit.x,0.6,unit.y,11,14,14,hexRGB('#7efaf1'))
    }

    // Enemies, telegraphs, strikes, hazards
    if(!m.room){
      this.emitEnemy(g,a)
      for(const b of g.boxes)if(b.hp>0){
        const dx=b.x-g.p.x,dz=b.y-g.p.y
        const depth=dx*Math.cos(g.cam.yaw)+dz*Math.sin(g.cam.yaw)
        const hide=depth<0&&depth>-60&&Math.abs(dx*Math.sin(g.cam.yaw)-dz*Math.cos(g.cam.yaw))<16
        const h=hide?4:16
        d.obox(b.x,h/2,b.y,0,0,0,0,16,h,16,hexRGB('#995e42'))
        for(const off of [-5,5]){
          d.obox(b.x,h/2,b.y,0,off,0,0,2,h+.4,17,hexRGB('#68453a'))
          d.obox(b.x,h/2,b.y,0,0,0,off,17,h+.6,2,hexRGB('#764936'))
        }
        for(const top of [2,h-2])d.obox(b.x,top,b.y,0,0,0,0,17.4,2,17.4,hexRGB('#d29657'))
        d.obox(b.x,h,b.y,0,0,0,0,3,1,7,hexRGB('#f5d8ad'))
      }
      for(const orb of g.orbs){
        u.diamond(orb.x,10+Math.sin(a*5)*2.5,orb.y,5.0,hexRGB('#65ffcc'))
      }
      for(const hit of impacts(g)){
        const {x,y,r,remaining:dt,height,drift}=hit
        const gold=hexRGB('#ffbc65')
        if(r===27)u.ring(x,.8,y,24,r,24,hexRGB(dt>0?'#ff6253':'#f0fafc'))
        if(dt>0){
          if(this.fxLevel)crest(u,x,y,1,Math.max(1,r*dt/.85),-t*4,5,6*dt,1.2,gold)
          else u.ring(x,.94,y,Math.max(0,r*dt/.85-2),r*dt/.85,20,gold)
          this.dynShadow.ring(x,.37,y,0,11-7*dt,14,[.14,.07,.17])
          const pos=x-drift
          d.obox(pos,height,y,g.t*6,0,0,0,12,12,12,hexRGB('#85404a'),.68,g.t*4)
          u.diamond(pos,height-1,y,7.7,gold)
          for(let j=0;j<5;j++){
            const a=j*2.4
            u.diamond(pos-j*1.9+Math.cos(a)*4,height+j*6+4,y+Math.sin(a)*5,4-j*.65,
              hexRGB(j%2?'#ff9f52':'#ffe6ac'))
          }
        }else{
          const f=Math.min(1,-dt/(r===27?.18:.8))
          if(this.fxLevel)shock(u,x,y,1,r*f,f,6,gold,hexRGB('#ff875d'),this.fxLevel)
          else u.ring(x,1,y,r*f,r*f+2,20,gold)
          for(let j=0;j<16;j++){
            const a=j*2.4,l=r*(.24+f*.7),size=1+(1-f)*(j%2?5:8)
            const h=2+Math.sin(Math.PI*f)*(j%2?21:7)
            const batch=j%2?u:d
            batch.obox(x+Math.cos(a)*l,h,y+Math.sin(a)*l,a,0,0,0,size,size,size,
                j%2?gold:hexRGB('#b89178'),.7,f)
          }
        }
      }
      if(g.here)for(const [hx,hy] of g.stage.hazards||[]){
        const ph=(g.t+hx*.02)%3
        u.ring(hx,0.7,hy,39,42,24,hexRGB(ph<.8?'#ff6755':ph>2.15?'#ffcc79':'#805670'))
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
      u.obox(b.x,13,b.y,Math.atan2(b.vy,b.vx),0,0,-5,2,2,10,hexRGB(b.good?'#409eb9':'#da503e'))
      u.diamond(b.x,13,b.y,b.good?3.2:4.6,hexRGB(b.good?'#6cfbf8':'#ff663d'))
    }
    // Sparks
    for(const s of g.sparks){
      u.obox(s.x,Math.max(2,14-s.vy*.08),s.y,0,0,0,0,2.4,2.4,2.4,hexRGB(s.c))
    }
    // Melee slash arcs & parry rings
    if(g.p.hp)for(const s of g.slashFx)this.emitSlash(s)
    for(const pf of g.parryFx){
      const r=(1-pf.t/.26)*38+10
      if(this.fxLevel)shock(u,pf.x,pf.y,11,r,1-pf.t/.26,4,hexRGB('#b8fffa'),hexRGB('#7efaf1'),this.fxLevel)
      else u.ring(pf.x,14,pf.y,r-3,r+3,18,hexRGB('#b8fffa'))
    }
    // Relic awakening pulse
    if(g.pulse>0){
      const r=(.52-g.pulse)*310
      if(this.fxLevel)shock(u,g.p.x,g.p.y,6,r,1-g.pulse/.52,7,hexRGB('#bd8bff'),hexRGB('#ffd391'),this.fxLevel)
      else u.ring(g.p.x,12,g.p.y,Math.max(1,r-5),r+5,24,hexRGB('#c689ff'))
    }
    if(!m.room&&this.effectivePack==='realistic'){
      const q=this.texQuality
      for(const o of m.queryProps(g.p.x-320,g.p.y-320,g.p.x+320,g.p.y+320)){
        if(o.kind!=='fountain')continue
        const z=o.y-o.h*.5
        for(let j=0;j<6;j++){
          const angle=j*Math.PI/3
          for(let i=0;i<6+q*4;i++){
            const f=(i+a*8)%(6+q*4)/(6+q*4),r=9+f*(o.w*.47-9)
            u.diamond(o.x+r*Math.cos(angle),43+10*f-39*f*f,z+r*Math.sin(angle),
              .95-f*.42,hexRGB(i%3?'#78bccf':'#cef6f7'))
          }
        }
      }
      for(const b of m.waters)for(const [,end] of b.falls){
        const x=(b.left+b.right)/2
        if(Math.hypot(g.p.x-x,g.p.y-end)>420)continue
        for(let i=0;i<q*23;i++){
          const f=(a*.65+i*.137)%1
          this.dynGlow.diamond(x+Math.sin(i*24)*39,-51+f*21,end+Math.cos(i)*8+f*14,5*(1-f),hexRGB('#b6e6ec'))
        }
      }
    }
    // Soft translucent warm lantern ground pools ONLY at evening/night! (spatial query)
    if(!m.room&&(phase==='evening'||phase==='night')){
      for(const o of m.queryProps(g.p.x-420,g.p.y-420,g.p.x+420,g.p.y+420)){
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
    const m=g.m,texs=this.getTextures(m.region),cw=this.getWorld(m)
    const pack=this.effectivePack,isReal=pack==='realistic'?1:0
    const texStep=pack==='realistic'?(quality<=0?1/128:quality===1?1/256:1/512):1/64
    // Crisp higher-density buffer for Realistic mipmapped pack; exact classic buffer for retro pixel mode.
    const targetW=pack==='realistic'
      ?(quality===0?576:quality===1?768:960)
      :(quality===0?480:quality===1?576:640)
    const targetH=Math.round(targetW*9/16)
    if(this.canvas.width!==targetW||this.canvas.height!==targetH){
      this.canvas.width=targetW;this.canvas.height=targetH
    }
    const phase=timeOfDay(m.region,g.roaming?'brief':g.stage.id,g.run.board)
    const pal=getPalette(m.region,phase,cw.isRoom)
    if(cw.isRoom){
      const sky=getPalette(m.region,phase,false)
      pal.horizon=sky.horizon;pal.mid=sky.mid;pal.zenith=sky.zenith
      if(isReal){
        const [r,b,c]=rooms[m.room]?.accent||[1,1,1]
        pal.skyAmb=[.48+r*.15,.43+b*.15,.48+c*.16]
        pal.groundAmb=[.32+r*.09,.27+b*.09,.32+c*.1]
      }
    }

    this.emitDynamic(g as Game,t,motion,phase)
    // Share one dynamic upload between the shadow and camera passes.
    if(this.dyn.len){
      gl.bindBuffer(gl.ARRAY_BUFFER,this.dynBuf)
      gl.bufferData(gl.ARRAY_BUFFER,this.dyn.view(),gl.DYNAMIC_DRAW)
    }
    if(isReal)this.directionalLight(cw,texs,g,pal,quality)
    gl.viewport(0,0,targetW,targetH)
    gl.clearColor(pal.horizon[0],pal.horizon[1],pal.horizon[2],1)
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)

    // 1. Sky + pixel clouds + distant mountain ridges
    gl.disable(gl.DEPTH_TEST)
    gl.disable(gl.CULL_FACE)
    gl.useProgram(this.skyProg)
    gl.bindBuffer(gl.ARRAY_BUFFER,this.skyQuad)
    const sa=this.aLocs(this.skyProg)[0]
    gl.enableVertexAttribArray(sa);gl.vertexAttribPointer(sa,2,gl.FLOAT,false,0,0)
    gl.uniform3fv(this.uLoc(this.skyProg,'uZenith'),pal.zenith)
    gl.uniform3fv(this.uLoc(this.skyProg,'uMid'),pal.mid)
    gl.uniform3fv(this.uLoc(this.skyProg,'uHorizon'),pal.horizon)
    gl.uniform3fv(this.uLoc(this.skyProg,'uCloudHi'),pal.cloudHi)
    gl.uniform3fv(this.uLoc(this.skyProg,'uCloudLo'),pal.cloudLo)
    const view=cam3d.view,dx=1/cam3d.proj[0],dy=1/cam3d.proj[5]
    gl.uniformMatrix3fv(this.uLoc(this.skyProg,'uRays'),false,[
      view[0]*dx,view[4]*dx,view[8]*dx,view[1]*dy,view[5]*dy,view[9]*dy,
      -view[2],-view[6],-view[10]
    ])
    gl.uniform1f(this.uLoc(this.skyProg,'uTime'),t)
    gl.uniform1f(this.uLoc(this.skyProg,'uStars'),pal.stars)
    gl.drawArrays(gl.TRIANGLES,0,6)

    this.vpBuf.set(cam3d.viewProj)
    const vp=this.vpBuf
    const fwdX=Math.cos(cam3d.yaw),fwdZ=Math.sin(cam3d.yaw)
    const maxDist=pal.fogFar+220
    const visibleChunks=this.visChunks;visibleChunks.length=0
    for(const ch of cw.chunks){
      const mx=(ch.minX+ch.maxX)*.5,mz=(ch.minZ+ch.maxZ)*.5
      const rad=Math.hypot(ch.maxX-ch.minX,ch.maxZ-ch.minZ)*.5
      const dx=mx-cam3d.eye[0],dz=mz-cam3d.eye[2]
      if(Math.hypot(dx,dz)<=maxDist+rad&&dx*fwdX+dz*fwdZ>-rad-40)visibleChunks.push(ch)
    }
    // 2. Ground Splat Terrain (exact World roads + plazas + AO)
    gl.enable(gl.DEPTH_TEST)
    gl.depthFunc(gl.LEQUAL)
    gl.depthMask(true)
    if(cw.terrain.count>0||visibleChunks.some(c=>c.terrain.count>0)){
      gl.useProgram(this.groundProg)
      gl.uniformMatrix4fv(this.uLoc(this.groundProg,'uViewProj'),false,vp)
      gl.uniform2f(this.uLoc(this.groundProg,'uWorldSize'),cw.w,cw.h)
      gl.uniform3fv(this.uLoc(this.groundProg,'uSunDir'),pal.sunDir)
      gl.uniform3fv(this.uLoc(this.groundProg,'uSunCol'),pal.sunCol)
      gl.uniform3fv(this.uLoc(this.groundProg,'uSkyAmb'),pal.skyAmb)
      gl.uniform3fv(this.uLoc(this.groundProg,'uFogCol'),pal.fogCol)
      gl.uniform1f(this.uLoc(this.groundProg,'uFogNear'),pal.fogNear)
      gl.uniform1f(this.uLoc(this.groundProg,'uFogFar'),pal.fogFar)
      gl.uniform3fv(this.uLoc(this.groundProg,'uCamEye'),cam3d.eye)
      gl.uniform1f(this.uLoc(this.groundProg,'uRealism'),isReal)
      gl.uniform1f(this.uLoc(this.groundProg,'uTexStep'),texStep)
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,cw.maskTex)
      gl.uniform1i(this.uLoc(this.groundProg,'uMask'),0)
      gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,texs.get('cobble')!)
      gl.uniform1i(this.uLoc(this.groundProg,'uCobble'),1)
      gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,texs.get('grass')!)
      gl.uniform1i(this.uLoc(this.groundProg,'uGrass'),2)
      if(cw.terrain.count>0){
        gl.bindBuffer(gl.ARRAY_BUFFER,cw.terrain.buf)
        this.bindAttrib(this.groundProg)
        gl.drawArrays(gl.TRIANGLES,0,cw.terrain.count)
      }
      for(const ch of visibleChunks)if(ch.terrain.count>0&&inFrame(ch.terrain,vp)){
        gl.bindBuffer(gl.ARRAY_BUFFER,ch.terrain.buf)
        this.bindAttrib(this.groundProg)
        gl.drawArrays(gl.TRIANGLES,0,ch.terrain.count)
      }
    }

    // 3. Textured Low-Poly World Batches (houses, cliffs, bridges, stalls, trees, banners)
    gl.useProgram(this.worldProg)
    gl.uniformMatrix4fv(this.uLoc(this.worldProg,'uViewProj'),false,vp)
    gl.uniform3fv(this.uLoc(this.worldProg,'uSunDir'),pal.sunDir)
    gl.uniform3fv(this.uLoc(this.worldProg,'uSunCol'),pal.sunCol)
    gl.uniform3fv(this.uLoc(this.worldProg,'uSkyAmb'),pal.skyAmb)
    gl.uniform3fv(this.uLoc(this.worldProg,'uGroundAmb'),pal.groundAmb)
    gl.uniform3fv(this.uLoc(this.worldProg,'uFogCol'),pal.fogCol)
    gl.uniform1f(this.uLoc(this.worldProg,'uFogNear'),pal.fogNear)
    gl.uniform1f(this.uLoc(this.worldProg,'uFogFar'),pal.fogFar)
    gl.uniform3fv(this.uLoc(this.worldProg,'uCamEye'),cam3d.eye)
    gl.uniform3f(this.uLoc(this.worldProg,'uPlayerPos'),g.p.x,22,g.p.y)
    gl.uniform1f(this.uLoc(this.worldProg,'uTime'),t)
    gl.uniform1f(this.uLoc(this.worldProg,'uRealism'),isReal)
    gl.uniform1f(this.uLoc(this.worldProg,'uTexStep'),texStep)
    const uTex=this.uLoc(this.worldProg,'uTex')
    const uCut=this.uLoc(this.worldProg,'uAlphaCut')
    const uDS=this.uLoc(this.worldProg,'uDoubleSided')
    const uEm=this.uLoc(this.worldProg,'uEmissive')
    const uOcc=this.uLoc(this.worldProg,'uOccludeFade')
    const uScroll=this.uLoc(this.worldProg,'uUvScroll')
    const uSpec=this.uLoc(this.worldProg,'uSpec')
    gl.activeTexture(gl.TEXTURE0);gl.uniform1i(uTex,0)

    const specFor=(k:TexKey)=>k==='windowLit'?0.24:k==='steelPlate'||k==='floorOps'?0.22:k==='slate'||k==='tealRoof'?0.06:0.0
    const occMode=cw.isRoom?0:g.foes.length?2:1
    for(const [k,mesh] of cw.batches.entries()){
      if(!inFrame(mesh,vp))continue
      const cut=CUTOUT_KEYS.has(k)
      gl.bindTexture(gl.TEXTURE_2D,texs.get(k)!)
      gl.bindBuffer(gl.ARRAY_BUFFER,mesh.buf)
      this.bindAttrib(this.worldProg)
      gl.uniform1f(uCut,cut?1:0)
      gl.uniform1f(uDS,cut?1:0)
      gl.uniform1f(uEm,0)
      gl.uniform1f(uOcc,occMode)
      gl.uniform1f(uSpec,isReal?specFor(k):0)
      gl.uniform2f(uScroll,0,0)
      gl.drawArrays(gl.TRIANGLES,0,mesh.count)
    }
    for(const ch of visibleChunks)for(const [k,mesh] of ch.batches.entries()){
      if(!inFrame(mesh,vp))continue
      const cut=CUTOUT_KEYS.has(k)
      gl.bindTexture(gl.TEXTURE_2D,texs.get(k)!)
      gl.bindBuffer(gl.ARRAY_BUFFER,mesh.buf)
      this.bindAttrib(this.worldProg)
      gl.uniform1f(uCut,cut?1:0)
      gl.uniform1f(uDS,cut?1:0)
      gl.uniform1f(uEm,0)
      gl.uniform1f(uOcc,occMode)
      gl.uniform1f(uSpec,isReal?specFor(k):0)
      gl.uniform2f(uScroll,0,0)
      gl.drawArrays(gl.TRIANGLES,0,mesh.count)
    }
    // Emissive warm lantern glass, consoles & exit mats
    gl.bindTexture(gl.TEXTURE_2D,this.whiteTex)
    gl.uniform1f(uCut,0);gl.uniform1f(uDS,1);gl.uniform1f(uEm,1);gl.uniform1f(uOcc,1);gl.uniform1f(uSpec,0);gl.uniform2f(uScroll,0,0)
    if(cw.emissive.count>0){
      gl.bindBuffer(gl.ARRAY_BUFFER,cw.emissive.buf)
      this.bindAttrib(this.worldProg)
      gl.drawArrays(gl.TRIANGLES,0,cw.emissive.count)
    }
    for(const ch of visibleChunks)if(ch.emissive.count>0&&inFrame(ch.emissive,vp)){
      gl.bindBuffer(gl.ARRAY_BUFFER,ch.emissive.buf)
      this.bindAttrib(this.worldProg)
      gl.drawArrays(gl.TRIANGLES,0,ch.emissive.count)
    }
    // Scrolling river water
    if(cw.water.count>0||visibleChunks.some(c=>c.water.count>0)){
      gl.bindTexture(gl.TEXTURE_2D,texs.get('water')!)
      gl.uniform1f(uCut,0);gl.uniform1f(uDS,0);gl.uniform1f(uEm,0);gl.uniform1f(uOcc,0);gl.uniform1f(uSpec,isReal?0.34:0)
      gl.uniform2f(uScroll,Math.sin(t*.3)*.06,t*.18)
      if(cw.water.count>0){
        gl.bindBuffer(gl.ARRAY_BUFFER,cw.water.buf)
        this.bindAttrib(this.worldProg)
        gl.drawArrays(gl.TRIANGLES,0,cw.water.count)
      }
      for(const ch of visibleChunks)if(ch.water.count>0&&inFrame(ch.water,vp)){
        gl.bindBuffer(gl.ARRAY_BUFFER,ch.water.buf)
        this.bindAttrib(this.worldProg)
        gl.drawArrays(gl.TRIANGLES,0,ch.water.count)
      }
    }
    // Cascading waterfalls
    if(cw.waterfall.count>0){
      gl.bindTexture(gl.TEXTURE_2D,texs.get('waterfall')!)
      gl.bindBuffer(gl.ARRAY_BUFFER,cw.waterfall.buf)
      this.bindAttrib(this.worldProg)
      gl.uniform1f(uCut,0);gl.uniform1f(uDS,1);gl.uniform1f(uEm,0.2);gl.uniform1f(uOcc,0);gl.uniform1f(uSpec,isReal?0.16:0)
      gl.uniform2f(uScroll,0,-t*.92)
      gl.drawArrays(gl.TRIANGLES,0,cw.waterfall.count)
    }

    // 4. Dynamic Characters, Cape, NPCs, Enemies, Combat Bolts & Quest Markers
    gl.useProgram(this.dynProg)
    gl.uniform1f(this.uLoc(this.dynProg,'uRealism'),isReal)
    gl.uniformMatrix4fv(this.uLoc(this.dynProg,'uViewProj'),false,vp)
    gl.uniform3fv(this.uLoc(this.dynProg,'uSunDir'),pal.sunDir)
    gl.uniform3fv(this.uLoc(this.dynProg,'uSunCol'),pal.sunCol)
    gl.uniform3fv(this.uLoc(this.dynProg,'uSkyAmb'),pal.skyAmb)
    gl.uniform3fv(this.uLoc(this.dynProg,'uGroundAmb'),pal.groundAmb)
    gl.uniform3fv(this.uLoc(this.dynProg,'uFogCol'),pal.fogCol)
    gl.uniform1f(this.uLoc(this.dynProg,'uFogNear'),pal.fogNear)
    gl.uniform1f(this.uLoc(this.dynProg,'uFogFar'),pal.fogFar)
    gl.uniform3fv(this.uLoc(this.dynProg,'uCamEye'),cam3d.eye)
    const uUseCape=this.uLoc(this.dynProg,'uUseCape')
    const uUnlit=this.uLoc(this.dynProg,'uUnlit')
    const uAlpha=this.uLoc(this.dynProg,'uAlpha')
    gl.activeTexture(gl.TEXTURE0)
    gl.uniform1i(this.uLoc(this.dynProg,'uCapeTex'),0)

    // Lit actors/enemies/props
    if(this.dyn.len>0){
      gl.bindBuffer(gl.ARRAY_BUFFER,this.dynBuf)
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
        gl.uniform1f(uUseCape,0);gl.uniform1f(uUnlit,1);gl.uniform1f(uAlpha,0.145)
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

    if(g.cam.persp3d==='first'){
      // Separate depth and stable lens keep the rig clear of walls and independent of head pitch.
      gl.clear(gl.DEPTH_BUFFER_BIT)
      gl.uniformMatrix4fv(this.uLoc(this.dynProg,'uViewProj'),false,this.armView.viewProj)
      gl.uniform3f(this.uLoc(this.dynProg,'uCamEye'),0,0,0)
      gl.uniform1f(this.uLoc(this.dynProg,'uPixel'),0)
      gl.uniform3f(this.uLoc(this.dynProg,'uSunDir'),-.44,.67,.59)
      gl.uniform3f(this.uLoc(this.dynProg,'uSkyAmb'),.72,.74,.89)
      gl.uniform3f(this.uLoc(this.dynProg,'uGroundAmb'),.45,.39,.55)
      gl.uniform1f(uUseCape,0);gl.uniform1f(uAlpha,1)
      for(const buf of [this.arms,this.trim]){
        gl.uniform1f(uUnlit,buf===this.trim?1:0)
        gl.bindBuffer(gl.ARRAY_BUFFER,this.dynBuf)
        gl.bufferData(gl.ARRAY_BUFFER,buf.view(),gl.DYNAMIC_DRAW)
        this.bindAttrib(this.dynProg)
        gl.drawArrays(gl.TRIANGLES,0,buf.len/VSTRIDE)
      }
    }
    this.frameCount++
    return true
  }

  // Diagnostic QA helper: renders genuine production emitNpc() 3D voxel rigs in a clean grid
  // so Portrait ↔ 2D Sprite ↔ 3D Voxel proportions and silhouettes can be verified side by side.
  renderLineup(names:string[],width=1280,height=640):string{
    if(!this.available)return ''
    const gl=this.gl!
    const oldW=this.canvas.width,oldH=this.canvas.height
    this.canvas.width=width;this.canvas.height=height
    const texs=this.getTextures('aven')
    const pal=getPalette('aven','day',false)
    gl.viewport(0,0,width,height)
    gl.clearColor(0.11,0.10,0.18,1)
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true)
    const cols=5,rows=Math.ceil(names.length/cols)
    const cw=width/cols,ch=height/rows
    gl.useProgram(this.dynProg)
    gl.uniform3fv(gl.getUniformLocation(this.dynProg,'uSunDir'),[.35,.72,.60])
    gl.uniform3fv(gl.getUniformLocation(this.dynProg,'uSunCol'),[1.0,0.96,0.90])
    gl.uniform3fv(gl.getUniformLocation(this.dynProg,'uSkyAmb'),pal.skyAmb)
    gl.uniform3fv(gl.getUniformLocation(this.dynProg,'uGroundAmb'),pal.groundAmb)
    gl.uniform3fv(gl.getUniformLocation(this.dynProg,'uFogCol'),[0.11,0.10,0.18])
    gl.uniform1f(gl.getUniformLocation(this.dynProg,'uPixel'),0)
    gl.uniform1f(gl.getUniformLocation(this.dynProg,'uRealism'),this.effectivePack==='realistic'?1:0)
    gl.uniform1f(gl.getUniformLocation(this.dynProg,'uFogNear'),9999)
    gl.uniform1f(gl.getUniformLocation(this.dynProg,'uFogFar'),19999)
    gl.uniform1f(gl.getUniformLocation(this.dynProg,'uUseCape'),0)
    gl.uniform1f(gl.getUniformLocation(this.dynProg,'uUnlit'),0)
    gl.uniform1f(gl.getUniformLocation(this.dynProg,'uAlpha'),1)
    for(let i=0;i<names.length;i++){
      const col=i%cols,row=Math.floor(i/cols)
      const vx=col*cw,vy=height-(row+1)*ch
      gl.viewport(Math.round(vx),Math.round(vy),Math.round(cw),Math.round(ch))
      const cam=buildCamera3D([0,28,76],[0,21,0],Math.PI/2,0.09,76,0.68,cw/ch,4,400)
      gl.uniformMatrix4fv(gl.getUniformLocation(this.dynProg,'uViewProj'),false,new Float32Array(cam.viewProj))
      gl.uniform3fv(gl.getUniformLocation(this.dynProg,'uCamEye'),cam.eye)
      this.dyn.reset();this.dynShadow.reset();this.dynGlow.reset();this.dynUnlit.reset();this.cape.reset()
      this.emitNpc(names[i],i*37,0,0,0,Math.PI/2-0.25,0.6,false,200,false)
      if(this.dyn.len>0){
        gl.bindBuffer(gl.ARRAY_BUFFER,this.dynBuf)
        gl.bufferData(gl.ARRAY_BUFFER,this.dyn.view(),gl.DYNAMIC_DRAW)
        this.bindAttrib(this.dynProg)
        gl.drawArrays(gl.TRIANGLES,0,this.dyn.len/VSTRIDE)
      }
      if(this.dynUnlit.len>0){
        gl.bindBuffer(gl.ARRAY_BUFFER,this.dynBuf)
        gl.bufferData(gl.ARRAY_BUFFER,this.dynUnlit.view(),gl.DYNAMIC_DRAW)
        this.bindAttrib(this.dynProg)
        gl.uniform1f(gl.getUniformLocation(this.dynProg,'uUnlit'),1)
        gl.drawArrays(gl.TRIANGLES,0,this.dynUnlit.len/VSTRIDE)
        gl.uniform1f(gl.getUniformLocation(this.dynProg,'uUnlit'),0)
      }
    }
    void texs
    const url=this.canvas.toDataURL('image/png')
    this.canvas.width=oldW;this.canvas.height=oldH
    return url
  }
}
