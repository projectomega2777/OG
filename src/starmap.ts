import {chapter} from './data.ts'
import type {Run} from './save.ts'
import {rect,disk,glow,ice,night} from './paint.ts'

export type PlanetId='aven'|'neris'|'thalos'|'veyra'
export const planetIds:PlanetId[]=['aven','neris','thalos','veyra']
export type PlanetStatus='current'|'available'|'visited'|'locked'|'no_record'

export interface PlanetSpec {
  id:PlanetId
  orbit:number
  angle:number
  radius:number
  speed:number
  ocean:string
  land:string
  accent:string
  atmo:string
  lights:string
  clouds:string
  ring?:string
  revealZoom:number
}

// Exactly FOUR known planets in OG Chapter 01 (Boundary 01 is Veyra's boundary, never a fifth planet).
export const planets:PlanetSpec[]=[
  {id:'aven',orbit:0,angle:0,radius:58,speed:.28,ocean:'#1c3d59',land:'#3f7d64',accent:'#8764b0',atmo:'#7efaf1',lights:'#ffc572',clouds:'#c8f2f5',revealZoom:1},
  {id:'neris',orbit:116,angle:-.42,radius:28,speed:.36,ocean:'#193245',land:'#4c5c72',accent:'#7a5e5c',atmo:'#ffb96e',lights:'#ffd382',clouds:'#94a9b8',revealZoom:.72},
  {id:'thalos',orbit:198,angle:2.35,radius:31,speed:.21,ocean:'#182a4a',land:'#6ba3ba',accent:'#a793f0',atmo:'#99b5ff',lights:'#b8f8ff',clouds:'#d6eeff',ring:'#87b2d9',revealZoom:.50},
  {id:'veyra',orbit:278,angle:.38,radius:29,speed:.24,ocean:'#3a1e3e',land:'#9e515c',accent:'#e28a6c',atmo:'#f288bf',lights:'#ffd98d',clouds:'#f2b3c2',revealZoom:.34}
]

const stageIndex=(id:string)=>chapter.findIndex(s=>s.id===id)
const briefIndex=stageIndex('brief')
const relayIndex=stageIndex('relay')
const festivalIndex=stageIndex('festival')

export function transitUnlocked(run:Run){
  if(run.board||run.packets>0||run.relic||run.done)return true
  const idx=stageIndex(run.stage)
  return idx>briefIndex
}

export function currentPlanet(stageId:string):PlanetId{
  const s=chapter.find(x=>x.id===stageId)
  if(!s)return 'aven'
  if(s.region==='port')return 'aven'
  return s.region
}

export const dockSpawn:Record<PlanetId,[number,number]>={
  aven:[782,953],neris:[166,714],thalos:[193,774],veyra:[186,750]
}
export function activePlanet(run:Run):PlanetId{
  if(run.location&&planetIds.includes(run.location))return run.location
  return currentPlanet(run.stage)
}
export function isRoaming(run:Run):boolean{
  return Boolean(run.location&&run.location!==currentPlanet(run.stage))
}
export function planetStatus(id:PlanetId,run:Run):PlanetStatus{
  const cur=activePlanet(run)
  const canon=currentPlanet(run.stage)
  const idx=stageIndex(run.stage)
  const cliffhanger=['chart','logs','signal'].includes(run.stage)
  if(id==='veyra'&&cliffhanger)return 'no_record'
  if(id===cur)return 'current'
  if(!transitUnlocked(run))return 'locked'
  if(id==='aven')return (idx>briefIndex||run.visited.includes('aven')||canon!=='aven')?'visited':'current'
  if(id==='neris'){
    if(run.board&&idx<=briefIndex)return 'available'
    if(canon==='neris')return 'visited'
    return idx>stageIndex('extraction')||run.packets>=1||run.visited.includes('neris')?'visited':'available'
  }
  if(id==='thalos'){
    if(canon==='thalos')return 'visited'
    if(run.packets>=1||idx>=relayIndex)return idx>stageIndex('recording')||run.packets>=3||run.visited.includes('thalos')?'visited':'available'
    return 'locked'
  }
  // veyra
  if(canon==='veyra')return 'visited'
  if(run.packets>=3||idx>=festivalIndex)return idx>stageIndex('departure')||run.relic||run.visited.includes('veyra')?'visited':'available'
  return 'locked'
}

export function revealedPlanets(zoom:number):PlanetId[]{
  return planets.filter(p=>p.id==='aven'||zoom<=p.revealZoom+.001).map(p=>p.id)
}

export function targetStageForPlanet(id:PlanetId,run:Run):string|null{
  const st=planetStatus(id,run)
  if(st!=='available')return null
  if(id==='neris')return 'quay'
  if(id==='thalos')return 'relay'
  if(id==='veyra')return 'festival'
  return null
}

export interface TravelCheck {
  allowed:boolean
  mode:'advance'|'resume'|'revisit'|'blocked'
  reason:'ok'|'current'|'combat'|'escort'|'locked_transit'|'locked_planet'|'no_record'
  targetStage:string|null
  spawn:[number,number]
}
// Central single source of truth for travel eligibility (shared by UI, keys, quick travel & ship).
export function canTravelTo(dest:PlanetId,run:Run,inCombat=false,hasEscort=false):TravelCheck{
  const spawn=dockSpawn[dest]
  if(inCombat)return {allowed:false,mode:'blocked',reason:'combat',targetStage:null,spawn}
  if(hasEscort)return {allowed:false,mode:'blocked',reason:'escort',targetStage:null,spawn}
  const cur=activePlanet(run)
  if(dest===cur)return {allowed:false,mode:'blocked',reason:'current',targetStage:null,spawn}
  const st=planetStatus(dest,run)
  if(st==='no_record')return {allowed:false,mode:'blocked',reason:'no_record',targetStage:null,spawn}
  if(!transitUnlocked(run))return {allowed:false,mode:'blocked',reason:'locked_transit',targetStage:null,spawn}
  if(st==='locked')return {allowed:false,mode:'blocked',reason:'locked_planet',targetStage:null,spawn}
  if(st==='available'){
    return {allowed:true,mode:'advance',reason:'ok',targetStage:targetStageForPlanet(dest,run),spawn}
  }
  // Returning to the canonical mission world cleanly resumes run.stage without resetting progress!
  if(dest===currentPlanet(run.stage)){
    return {allowed:true,mode:'resume',reason:'ok',targetStage:run.stage,spawn}
  }
  // Free revisit to any previously unlocked/visited world (never moves run.stage backward!).
  return {allowed:true,mode:'revisit',reason:'ok',targetStage:null,spawn}
}

// Lightweight deterministic 2D noise on sphere coordinates (original procedural texture).
function terrainNoise(lon:number,lat:number,seed:number){
  const a=Math.sin(lon*3.1+seed*1.7)*Math.cos(lat*2.8-.6)
  const b=Math.sin(lon*6.3-lat*4.1+seed*3.3)*.5
  const c=Math.cos(lon*11.5+lat*8.2-seed)*.25
  return a+b+c
}

function drawGlobe(
  c:CanvasRenderingContext2D,spec:PlanetSpec,cx:number,cy:number,r:number,t:number,
  selected:boolean,gone:boolean,alert:boolean,step=2
){
  const ri=Math.max(4,Math.round(r))
  if(gone){
    // Boundary 01 vanished flicker silhouette (no spoiler text baked into canvas).
    if(Math.floor(t*7)%3===0){
      c.save();c.globalAlpha=.35
      for(let y=-ri;y<=ri;y+=4){
        const hw=Math.round(Math.sqrt(Math.max(0,ri*ri-y*y)))
        rect(c,cx-hw,cy+y,hw*2,1,'#f288bf')
      }
      c.restore()
    }
    return
  }
  const atmoCol=alert?'#ff7558':spec.atmo
  glow(c,cx,cy,ri*1.65,atmoCol+(selected?'52':'30'))
  // Back ring behind Thalos
  if(spec.ring){
    c.save();c.strokeStyle=spec.ring+'88';c.lineWidth=Math.max(1.5,ri*.09)
    c.beginPath();c.ellipse(cx,cy,ri*1.58,ri*.42,-.24,Math.PI,Math.PI*2);c.stroke();c.restore()
  }
  const spin=t*spec.speed
  const seed=spec.id.length*5.3+spec.orbit*.03
  const stepPx=Math.max(1,Math.min(step,ri<18?1:2))
  for(let dy=-ri;dy<=ri;dy+=stepPx){
    const ny=dy/ri
    const hw=Math.sqrt(Math.max(0,1-ny*ny))
    const maxDx=Math.floor(hw*ri)
    for(let dx=-maxDx;dx<=maxDx;dx+=stepPx){
      const nx=dx/ri
      const nz=Math.sqrt(Math.max(0,1-nx*nx-ny*ny))
      // Twilight key light from upper-left (-0.55, -0.35, 0.75)
      const light=Math.max(0,nx*-.55+ny*-.35+nz*.75)
      const lon=Math.atan2(nx,nz)+spin
      const lat=Math.asin(Math.max(-1,Math.min(1,ny)))
      const n=terrainNoise(lon,lat,seed)
      const cloud=Math.sin(lon*3.4+t*.18+seed)*Math.cos(lat*4.8+Math.sin(lon*2.6))+Math.sin(lon*9.2-lat*6.5+t*.12)*.35
      const polar=Math.abs(ny)>(spec.id==='thalos'?.66:.84)
      let col=spec.ocean
      if(polar)col=spec.id==='thalos'?'#d8f3ff':'#d3e1eb'
      else if(n>.18)col=n>.58?spec.accent:spec.land
      if(spec.id==='veyra'&&alert&&n>.3)col='#e0564d'
      // Night-side city lights on dark terminator
      if(light<.22&&n>.28&&Math.sin(lon*24+lat*19)>.82)col=spec.lights
      // Organic streaked atmospheric cloud wisps
      else if(cloud>.78)col=spec.clouds
      c.fillStyle=col
      c.fillRect(Math.round(cx+dx),Math.round(cy+dy),stepPx,stepPx)
      // Shadow terminator & crisp rim Fresnel
      if(light<.48){
        const shade=light<.18?.62:.32
        c.fillStyle=`rgba(12,9,28,${shade})`
        c.fillRect(Math.round(cx+dx),Math.round(cy+dy),stepPx,stepPx)
      }
      if(nz<.30&&light>.15){
        c.fillStyle=atmoCol+'77'
        c.fillRect(Math.round(cx+dx),Math.round(cy+dy),stepPx,stepPx)
      }
    }
  }
  // Front ring arc
  if(spec.ring){
    c.save();c.strokeStyle=spec.ring+'bb';c.lineWidth=Math.max(1.5,ri*.09)
    c.beginPath();c.ellipse(cx,cy,ri*1.58,ri*.42,-.24,0,Math.PI);c.stroke();c.restore()
  }
  if(selected){
    c.save();c.strokeStyle=atmoCol;c.lineWidth=2
    c.setLineDash([5,4])
    c.beginPath();c.arc(cx,cy,ri+7,0,Math.PI*2);c.stroke();c.restore()
  }
}

export class StarMapView {
  zoom=1.0
  targetZoom=1.0
  selected:PlanetId='aven'
  t=0
  warp:null|{from:PlanetId;to:PlanetId;t:number;dur:number;done:(to:PlanetId)=>void}=null
  hits:{id:PlanetId;x:number;y:number;r:number}[]=[]
  private stars=Array.from({length:120},(_,i)=>({
    x:(i*97)%640,y:(i*53)%360,s:i%7===0?2:1,b:.3+(i%5)*.16
  }))
  reset(run:Run){
    this.selected=activePlanet(run)
    this.zoom=this.targetZoom=transitUnlocked(run)?0.28:1.0
    this.warp=null
  }
  setZoom(val:number){
    this.targetZoom=Math.max(.26,Math.min(1.0,val))
  }
  zoomBy(delta:number){this.setZoom(this.targetZoom+delta)}
  startWarp(from:PlanetId,to:PlanetId,motion:boolean,onDone:(to:PlanetId)=>void){
    this.warp={from,to,t:0,dur:motion?1.55:.12,done:onDone}
  }
  skipWarp(){
    if(!this.warp)return
    const w=this.warp;this.warp=null;w.done(w.to)
  }
  pick(nx:number,ny:number,w:number,h:number):PlanetId|null{
    const x=nx*w,y=ny*h
    for(const hit of this.hits){
      if(Math.hypot(x-hit.x,y-hit.y)<=hit.r+12)return hit.id
    }
    return null
  }
  render(canvas:HTMLCanvasElement,run:Run,dt:number,motion:boolean,labels:Record<PlanetId,string>,statusText:(st:PlanetStatus)=>string){
    const c=canvas.getContext('2d')!
    const W=canvas.width,H=canvas.height
    c.imageSmoothingEnabled=false
    if(motion)this.t+=dt
    const lerp=motion?Math.min(1,dt*7):1
    this.zoom+=(this.targetZoom-this.zoom)*lerp
    if(this.warp){
      this.warp.t+=dt
      const p=Math.min(1,this.warp.t/this.warp.dur)
      this.drawWarp(c,W,H,p,this.warp.from,this.warp.to)
      if(p>=1){const w=this.warp;this.warp=null;w.done(w.to)}
      return
    }
    // Deep twilight starfield background
    rect(c,0,0,W,H,'#09081a')
    glow(c,W*.5,H*.5,W*.45,'#27194b55')
    for(const st of this.stars){
      const px=(st.x+this.zoom*38+Math.sin(this.t*.2+st.y)*2+W)%W
      const py=(st.y+this.zoom*16+H)%H
      c.fillStyle=`rgba(242,246,255,${st.b*(.7+.3*Math.sin(this.t*2+st.x))})`
      c.fillRect(Math.round(px),Math.round(py),st.s,st.s)
    }
    // Scale scene smoothly with zoom (1.0 = Aven close hero globe, 0.26 = full 4-planet system)
    const cx=W/2,cy=H/2-18
    const scale=1.02*this.zoom+.20*(1-this.zoom)
    const orbitScale=.82+.12*(1-this.zoom)
    const alert=run.stage==='invasion'||run.stage==='north'||run.stage==='intercept'||run.stage==='departure'
    // Draw concentric orbital paths for the 4 known worlds only.
    for(const spec of planets){
      if(spec.orbit<=0)continue
      if(this.zoom>spec.revealZoom+.14)continue
      const vis=Math.max(0,Math.min(1,(spec.revealZoom+.14-this.zoom)/.18))
      c.save();c.globalAlpha=vis*.48
      c.strokeStyle=spec.id==='veyra'?'#f288bf':'#6a6394'
      c.lineWidth=1
      c.setLineDash(spec.id==='veyra'?[4,5]:[3,6])
      c.beginPath()
      c.ellipse(cx,cy,spec.orbit*scale*1.92*orbitScale,spec.orbit*scale*.50*orbitScale,0,0,Math.PI*2)
      c.stroke();c.restore()
    }
    // Subtle outer boundary ring for Boundary 01 (Veyra) when fully zoomed out.
    if(this.zoom<.40){
      const alpha=Math.max(0,Math.min(1,(.40-this.zoom)/.12))*.45
      c.save();c.globalAlpha=alpha;c.strokeStyle='#ffc572';c.setLineDash([2,6])
      c.beginPath();c.ellipse(cx,cy,312*scale*1.85*orbitScale,312*scale*.48*orbitScale,0,0,Math.PI*2)
      c.stroke();c.restore()
    }
    this.hits=[]
    const revealed=new Set(revealedPlanets(this.zoom+.06))
    for(const spec of planets){
      if(!revealed.has(spec.id)&&spec.id!=='aven')continue
      const ang=spec.angle+(motion?this.t*.06/(1+spec.orbit*.008):0)
      const px=spec.orbit===0?cx:cx+Math.cos(ang)*spec.orbit*scale*1.92*orbitScale
      const py=spec.orbit===0?cy:cy+Math.sin(ang)*spec.orbit*scale*.50*orbitScale
      const pr=spec.radius*(spec.id==='aven'?(1.18*this.zoom+.42*(1-this.zoom)):(.60+.68*Math.min(1,(spec.revealZoom+.14-this.zoom)/.45)))
      const st=planetStatus(spec.id,run)
      const vis=spec.id==='aven'?1:Math.max(0,Math.min(1,(spec.revealZoom+.08-this.zoom)/.16))
      c.save();c.globalAlpha=vis
      drawGlobe(c,spec,px,py,pr,this.t,this.selected===spec.id,st==='no_record',spec.id==='veyra'&&alert,2)
      // Clean selectable label clamped safely inside canvas bounds
      const labelY=Math.min(H-22,Math.round(py+pr+19))
      c.font='bold 12px "Space Grotesk", "Nirmala UI", sans-serif'
      c.textAlign='center'
      const tag=labels[spec.id]
      const status=statusText(st)
      const tw=Math.max(c.measureText(tag).width,c.measureText(status).width)+18
      const lx=Math.max(tw/2+6,Math.min(W-tw/2-6,px))
      c.fillStyle='rgba(11,9,24,0.88)'
      c.fillRect(Math.round(lx-tw/2),labelY-12,Math.round(tw),30)
      c.strokeStyle=this.selected===spec.id?spec.atmo+'88':'#534a7466'
      c.lineWidth=1
      c.strokeRect(Math.round(lx-tw/2)+.5,labelY-11.5,Math.round(tw)-1,29)
      c.fillStyle=this.selected===spec.id?spec.atmo:st==='locked'?'#a8a0c4':st==='no_record'?'#ff8e8e':'#faf7ff'
      c.fillText(tag,Math.round(lx),labelY)
      c.font='10px "Space Grotesk", "Nirmala UI", sans-serif'
      c.fillStyle=st==='available'?'#ffc572':st==='current'?'#7efaf1':st==='no_record'?'#ff756b':'#c2bad8'
      c.fillText(status,Math.round(lx),labelY+13)
      c.restore()
      if(vis>.45)this.hits.push({id:spec.id,x:px,y:py,r:pr})
    }
  }
  private drawWarp(c:CanvasRenderingContext2D,W:number,H:number,p:number,from:PlanetId,to:PlanetId){
    const cx=W/2,cy=H/2
    rect(c,0,0,W,H,'#09071a')
    const fSpec=planets.find(x=>x.id===from)!,tSpec=planets.find(x=>x.id===to)!
    // Phase 0..0.32 zoom out, 0.32..0.70 transit streak warp, 0.70..1.0 zoom in
    const streak=p<.32?p/.32:p>.7?(1-p)/.3:1
    for(let i=0;i<90;i++){
      const ang=(i*2.3999)%(Math.PI*2)
      const dist=((i*41+p*480)%340)+10
      const len=8+streak*68
      c.strokeStyle=i%3===0?tSpec.atmo:i%2?fSpec.atmo:ice
      c.lineWidth=i%5===0?2:1
      c.beginPath()
      c.moveTo(cx+Math.cos(ang)*dist,cy+Math.sin(ang)*dist)
      c.lineTo(cx+Math.cos(ang)*(dist+len),cy+Math.sin(ang)*(dist+len))
      c.stroke()
    }
    if(p<.35){
      const r=68*(1-p/.35)+8
      drawGlobe(c,fSpec,cx,cy,r,this.t,false,false,false,2)
    }else if(p<.68){
      const ringR=24+Math.sin((p-.35)/.33*Math.PI)*110
      glow(c,cx,cy,ringR*1.2,tSpec.atmo+'55')
      c.strokeStyle=tSpec.atmo;c.lineWidth=3
      c.beginPath();c.arc(cx,cy,ringR,0,Math.PI*2);c.stroke()
      disk(c,cx,cy,Math.max(4,16-streak*8),ice)
    }else{
      const r=12+((p-.68)/.32)*68
      drawGlobe(c,tSpec,cx,cy,r,this.t,true,false,false,2)
    }
    // Brief night flash across peak warp
    if(p>.64&&p<.74)rect(c,0,0,W,H,`rgba(242,246,255,${.4*(1-Math.abs(p-.69)/.05)})`)
    c.fillStyle=night+'00'
  }
}
