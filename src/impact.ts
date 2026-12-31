// Shared, event-driven, anti-strobe comic/anime-inspired impact presentation system.
// Pure original OG visual language (cyan diamond / amber chevron / violet crest / ink lines).
// Zero copied IP, zero per-frame spam, strictly <= 2.8 major accents/sec (under 3 flashes/sec!).

import {ink} from './impact3d.ts'
import type {Game} from './game.ts'
import type {Camera} from './camera.ts'
import {projections} from './camera.ts'
import {clamp} from './physics.ts'

export type ImpactKind='light'|'heavy'|'finisher'|'parry'|'crit'|'bossHit'|'bossShift'|'knockdown'
export type ImpactMotif='fists'|'sidearm'|'pulse'|'sabre'|'tonfa'|'pike'|'parry'|'relic'|'warden'|'sentinel'

export interface ImpactEvent {
  seq:number
  kind:ImpactKind
  motif:ImpactMotif
  x:number
  y:number
  angle:number
  t:number       // remaining presentation seconds
  dur:number     // total duration seconds
  major:boolean  // true -> comic border speed-lines & brief peak contrast frame
  color:string
  accent:string
  hitstop:number // remaining simulation pause (seconds)
}

export interface ImpactState {
  seq:number
  active:ImpactEvent|null
  lastMajorAt:number   // game time of last major accent (strict anti-strobe gate!)
  lastHitstopAt:number
  counts:Record<ImpactKind,number>
}

export const MAJOR_COOLDOWN=0.36 // >= 360 ms => max 2.77/sec, strictly below 3 flashes/sec!

export const motifPalette:Record<ImpactMotif,{color:string;accent:string}>={
  fists:{color:'#fff4da',accent:'#7efaf1'},
  sidearm:{color:'#92fbf3',accent:'#fff3d6'},
  pulse:{color:'#7efaf1',accent:'#b9a0ff'},
  sabre:{color:'#ffd286',accent:'#9b8cff'},
  tonfa:{color:'#7efaf1',accent:'#ffd275'},
  pike:{color:'#b8fff9',accent:'#f5c070'},
  parry:{color:'#d0fffb',accent:'#7efaf1'},
  relic:{color:'#c896ff',accent:'#ffd27a'},
  warden:{color:'#6ef6f6',accent:'#f0f8ff'},
  sentinel:{color:'#ff7a70',accent:'#ffd07a'}
}

export function createImpact():ImpactState{
  return {
    seq:0,
    active:null,
    lastMajorAt:-10,
    lastHitstopAt:-10,
    counts:{light:0,heavy:0,finisher:0,parry:0,crit:0,bossHit:0,bossShift:0,knockdown:0}
  }
}

const kindSpec:Record<ImpactKind,{dur:number;hitstop:number;major:boolean}>={
  light:{dur:0.09,hitstop:0,major:false},
  heavy:{dur:0.15,hitstop:0.024,major:true},
  finisher:{dur:0.20,hitstop:0.045,major:true},
  parry:{dur:0.19,hitstop:0.04,major:true},
  crit:{dur:0.17,hitstop:0.036,major:true},
  bossHit:{dur:0.16,hitstop:0.028,major:true},
  bossShift:{dur:0.34,hitstop:0,major:true},
  knockdown:{dur:0.24,hitstop:0.048,major:true}
}

export function emitImpact(
  g:Game,kind:ImpactKind,motif:ImpactMotif,x:number,y:number,angle=0
):ImpactEvent|null{
  const st=g.impact
  const spec=kindSpec[kind]
  const pal=motifPalette[motif]
  // Always record logical event count for tests/audit even if reduced-motion softens visuals
  st.counts[kind]++
  const reduced=!g.cam.motion
  const allowMajor=g.impactFrames&&!reduced&&spec.major&&(g.t-st.lastMajorAt>=MAJOR_COOLDOWN)
  const hs=g.impactFrames&&!reduced&&spec.hitstop>0&&(g.t-st.lastHitstopAt>=0.18)?spec.hitstop:0
  if(allowMajor)st.lastMajorAt=g.t
  if(hs>0)st.lastHitstopAt=g.t
  const dur=g.impactFrames?(reduced?Math.min(0.11,spec.dur):spec.dur):0.07
  const ev:ImpactEvent={
    seq:++st.seq,
    kind,
    motif,
    x,y,angle,
    t:dur,
    dur,
    major:allowMajor,
    color:pal.color,
    accent:pal.accent,
    hitstop:hs
  }
  st.active=ev
  return ev
}

export function stepImpact(g:Game,dt:number):boolean{
  const ev=g.impact.active
  if(!ev)return false
  ev.t=Math.max(0,ev.t-dt)
  if(ev.hitstop>0){
    ev.hitstop=Math.max(0,ev.hitstop-dt)
    return true // brief crisp impact freeze!
  }
  if(ev.t<=0)g.impact.active=null
  return false
}

// Crisp screen-space comic/ink accent renderer drawn on transparent #fx-overlay
// BELOW #hud so health, goal, telegraphs and controls stay 100% readable!
export function renderImpactOverlay(
  canvas:HTMLCanvasElement,g:Readonly<Game>,cam:Camera,enabled:boolean,motion:boolean,level=0
){
  const ev=g.impact.active
  const c=canvas.getContext('2d')
  if(!c)return
  const w=canvas.width,h=canvas.height
  if(!ev||!enabled){
    if(canvas.dataset.dirty==='1'){c.clearRect(0,0,w,h);canvas.dataset.dirty='0'}
    return
  }
  c.clearRect(0,0,w,h)
  canvas.dataset.dirty='1'
  const u=clamp(1-ev.t/ev.dur,0,1)
  const fade=1-u
  const proj=projections[cam.canvasFallback?'exploration':cam.mode].project(cam,{x:ev.x,y:ev.y},14)
  const px=clamp(proj.x,0.06,0.94)*w
  const py=clamp(proj.y,0.08,0.92)*h

  // Reduced-motion mode: tiny localized non-flashing spark only (no border lines or contrast shift!)
  if(!motion){
    c.save()
    c.translate(px,py)
    c.strokeStyle=ev.color
    c.lineWidth=2
    c.globalAlpha=fade*0.7
    for(let i=0;i<6;i++){
      const a=ev.angle+(i/6)*Math.PI*2
      c.beginPath()
      c.moveTo(Math.cos(a)*8,Math.sin(a)*8)
      c.lineTo(Math.cos(a)*(18+u*10),Math.sin(a)*(18+u*10))
      c.stroke()
    }
    c.restore()
    return
  }

  if(level>0){
    const ahead=projections.retro3d.project(cam,{x:ev.x+Math.cos(ev.angle)*10,y:ev.y+Math.sin(ev.angle)*10},14)
    ink(c,ev,px,py,Math.atan2((ahead.y-proj.y)*h,(ahead.x-proj.x)*w),level)
    return
  }
  // Peak 1–3 expressive comic framing accents (strictly subtle opacity, zero whiteout strobe!)
  const isPeak=ev.major&&u<0.46
  if(isPeak){
    c.save()
    // Subtle dark ink framing vignette concentrating focus on the strike (never red/white strobe!)
    const grad=c.createRadialGradient(px,py,Math.min(w,h)*0.22,px,py,Math.max(w,h)*0.72)
    grad.addColorStop(0,'rgba(12,8,24,0)')
    grad.addColorStop(0.72,'rgba(12,8,24,0.12)')
    grad.addColorStop(1,'rgba(10,6,22,0.40)')
    c.fillStyle=grad
    c.fillRect(0,0,w,h)

    // Tapered radial comic speed-lines converging around the outer rim (clear center keeps target readable!)
    const lineCount=ev.kind==='bossShift'?24:ev.kind==='finisher'||ev.kind==='knockdown'?18:12
    const outer=Math.hypot(w,h)*0.65
    for(let i=0;i<lineCount;i++){
      const a=ev.angle+(i/lineCount)*Math.PI*2+((ev.seq%3)*.13)
      const inner=Math.min(w,h)*(ev.kind==='bossShift'?0.28:0.24)+((i*17)%38)
      const wid=2.0+(i%3)*1.3
      const lx=Math.cos(a),ly=Math.sin(a),nx=-ly,ny=lx
      c.beginPath()
      c.moveTo(px+lx*outer+nx*wid,py+ly*outer+ny*wid)
      c.lineTo(px+lx*inner,py+ly*inner)
      c.lineTo(px+lx*outer-nx*wid,py+ly*outer-ny*wid)
      c.closePath()
      c.fillStyle=i%3===0?ev.accent:i%2===0?ev.color:'#19122b'
      c.globalAlpha=(i%3===0?0.48:0.32)*(1-u/0.46)
      c.fill()
    }
    c.restore()
  }

  // Localized geometric impact burst anchored directly at the real hit contact point!
  c.save()
  c.translate(px,py)
  const scale=(ev.kind==='light'?0.65:ev.kind==='bossShift'?1.55:ev.kind==='finisher'||ev.kind==='knockdown'?1.25:1.0)*(0.85+u*0.45)
  c.scale(scale,scale)
  c.globalAlpha=Math.min(1,fade*1.35)

  if(ev.motif==='parry'){
    // Crisp cyan crystalline shock diamond + twin radiating brackets
    c.strokeStyle='#151026';c.lineWidth=6
    c.strokeRect(-22,-22,44,44)
    c.strokeStyle=ev.color;c.lineWidth=3
    c.save();c.rotate(Math.PI/4);c.strokeRect(-18,-18,36,36);c.restore()
    c.strokeStyle=ev.accent;c.lineWidth=2
    c.beginPath();c.arc(0,0,28+u*18,0,Math.PI*2);c.stroke()
  }else if(ev.motif==='pike'){
    // Sharp directional piercing ray burst
    c.rotate(ev.angle)
    c.fillStyle='#140e24'
    c.beginPath();c.moveTo(-18,-9);c.lineTo(62,0);c.lineTo(-18,9);c.closePath();c.fill()
    c.fillStyle=ev.color
    c.beginPath();c.moveTo(-12,-5);c.lineTo(52,0);c.lineTo(-12,5);c.closePath();c.fill()
    c.fillStyle='#ffffff'
    c.beginPath();c.moveTo(-6,-2);c.lineTo(36,0);c.lineTo(-6,2);c.closePath();c.fill()
  }else if(ev.motif==='sabre'){
    // Swept crescent comic slash streak
    c.rotate(ev.angle)
    c.strokeStyle='#140e24';c.lineWidth=9
    c.beginPath();c.arc(-8,0,34,-1.0,1.0);c.stroke()
    c.strokeStyle=ev.color;c.lineWidth=5
    c.beginPath();c.arc(-8,0,34,-0.96,0.96);c.stroke()
    c.strokeStyle=ev.accent;c.lineWidth=2
    c.beginPath();c.arc(-8,0,38,-0.7,0.7);c.stroke()
  }else if(ev.motif==='tonfa'){
    // Twin kinetic shock brackets
    c.rotate(ev.angle)
    for(const s of [-1,1]){
      c.strokeStyle='#140e24';c.lineWidth=7
      c.beginPath();c.moveTo(s*14,-18);c.lineTo(s*28,0);c.lineTo(s*14,18);c.stroke()
      c.strokeStyle=s>0?ev.color:ev.accent;c.lineWidth=3.5
      c.beginPath();c.moveTo(s*14,-16);c.lineTo(s*26,0);c.lineTo(s*14,16);c.stroke()
    }
  }else if(ev.motif==='warden'||ev.motif==='sentinel'){
    // Boss geometric crest starburst (cyan prism / crimson horns)
    const spikes=ev.kind==='bossShift'?10:6
    c.fillStyle='#130d22'
    c.beginPath()
    for(let i=0;i<spikes*2;i++){
      const r=i%2===0?(ev.kind==='bossShift'?46:34):14
      const a=(i/(spikes*2))*Math.PI*2+ev.angle*.3
      if(i===0)c.moveTo(Math.cos(a)*r,Math.sin(a)*r)
      else c.lineTo(Math.cos(a)*r,Math.sin(a)*r)
    }
    c.closePath();c.fill()
    c.fillStyle=ev.color
    c.beginPath()
    for(let i=0;i<spikes*2;i++){
      const r=i%2===0?(ev.kind==='bossShift'?38:27):10
      const a=(i/(spikes*2))*Math.PI*2+ev.angle*.3
      if(i===0)c.moveTo(Math.cos(a)*r,Math.sin(a)*r)
      else c.lineTo(Math.cos(a)*r,Math.sin(a)*r)
    }
    c.closePath();c.fill()
    c.strokeStyle=ev.accent;c.lineWidth=2
    c.beginPath();c.arc(0,0,22+u*28,0,Math.PI*2);c.stroke()
  }else{
    // Original OG diamond star impact (Pulse / Sidearm / Relic)
    const pts=ev.kind==='light'?4:6
    c.fillStyle='#140e24'
    c.beginPath()
    for(let i=0;i<pts*2;i++){
      const r=i%2===0?(ev.kind==='light'?22:34):8
      const a=ev.angle+(i/(pts*2))*Math.PI*2
      if(i===0)c.moveTo(Math.cos(a)*r,Math.sin(a)*r)
      else c.lineTo(Math.cos(a)*r,Math.sin(a)*r)
    }
    c.closePath();c.fill()
    c.fillStyle=ev.color
    c.beginPath()
    for(let i=0;i<pts*2;i++){
      const r=i%2===0?(ev.kind==='light'?16:26):6
      const a=ev.angle+(i/(pts*2))*Math.PI*2
      if(i===0)c.moveTo(Math.cos(a)*r,Math.sin(a)*r)
      else c.lineTo(Math.cos(a)*r,Math.sin(a)*r)
    }
    c.closePath();c.fill()
    c.fillStyle=ev.accent
    c.beginPath();c.arc(0,0,ev.kind==='light'?4:7,0,Math.PI*2);c.fill()
  }
  c.restore()
}
