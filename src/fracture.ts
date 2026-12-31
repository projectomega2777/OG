// Original Reality Fracture 2D illustrated/cel-shaded combat renderer.
// Activates strictly on Training Warden Phase 3 (when settings.fractureFx is enabled).
// Preserves exact world coords, camera aim, weapon hotbar, combos, parry/dodge, HP & save state.
// Zero copied IP, zero prerecorded video, zero heavy 3D engine dependency.
import type {Game} from './game.ts'
import type {Camera} from './camera.ts'
import type {Enemy} from './enemies.ts'
import {blades,fists} from './equipment.ts'
import {distance} from './physics.ts'
import type {Lang} from './save.ts'

export type AssetLookup=(key:string)=>HTMLImageElement|undefined

export const FRACTURE_BEAT=1.60
export const FRACTURE_WINDOW=0.72
export const FRACTURE_ENTER_DUR=0.68
export const FRACTURE_EXIT_DUR=0.45

// Exact creator-supplied sprite/pose sheets supported when placed under src/assets/.
// Until supplied, the real-time illustrated 2D cel-shaded fallback renders below.
export const FRACTURE_EXPECTED_SHEETS=[
  'sprites/characters/nicris-fracture-idle',
  'sprites/characters/nicris-fracture-run',
  'sprites/characters/nicris-fracture-slash',
  'sprites/characters/nicris-fracture-dodge',
  'sprites/enemies/warden-fracture-idle',
  'sprites/enemies/warden-fracture-windup',
  'sprites/enemies/warden-fracture-charge'
] as const

export interface FractureState {
  phase:'off'|'entering'|'active'|'exiting'
  t:number
  trans:number
  beat:number
  breakFlash:number
  hitstop:number
  chain:number
  punch:number
  punchDir:number
  lastBreakLabel:string
  shards:{x:number;y:number;vx:number;vy:number;rot:number;vr:number;s:number;col:string}[]
}

export function createFracture():FractureState{
  return {
    phase:'off',t:0,trans:0,beat:0,breakFlash:0,hitstop:0,chain:0,
    punch:0,punchDir:0,lastBreakLabel:'',shards:[]
  }
}

export function inResonanceWindow(f:FractureState){
  return f.phase==='active'&&f.beat>=FRACTURE_WINDOW
}

export function spawnShards(f:FractureState,w=1152,h=648){
  const cols=['#7efaf1','#ffc572','#c394ff','#ff6578','#292246','#f2f6ff']
  f.shards=Array.from({length:28},(_,i)=>{
    const ang=(i/28)*Math.PI*2+(i%3)*.12
    const spd=220+(i%5)*95
    return {
      x:w/2+Math.cos(ang)*28,
      y:h/2+Math.sin(ang)*20,
      vx:Math.cos(ang)*spd,
      vy:Math.sin(ang)*spd-40,
      rot:ang,
      vr:(i%2?1:-1)*(2.2+(i%4)*.7),
      s:28+(i%5)*16,
      col:cols[i%cols.length]
    }
  })
}

export function startFracture(f:FractureState){
  if(f.phase==='active'||f.phase==='entering')return
  f.phase='entering';f.trans=0;f.t=0;f.beat=0;f.chain=0
  f.breakFlash=0;f.hitstop=0;f.punch=0
  spawnShards(f)
}

export function skipFractureTransition(f:FractureState){
  if(f.phase==='entering'){f.phase='active';f.trans=FRACTURE_ENTER_DUR;f.shards=[]}
  else if(f.phase==='exiting'){f.phase='off';f.trans=FRACTURE_EXIT_DUR;f.shards=[]}
}

export function endFracture(f:FractureState){
  if(f.phase==='off'||f.phase==='exiting')return
  f.phase='exiting';f.trans=0
  spawnShards(f)
}

export function resetFracture(f:FractureState){
  Object.assign(f,createFracture())
}

export function triggerFractureBreak(g:Game,label='BREAK'){
  const f=g.fracture
  if(f.phase!=='active')return
  f.chain++
  f.breakFlash=.34
  f.hitstop=.042
  f.punch=1
  f.punchDir=g.p.dir
  f.lastBreakLabel=label
  g.points+=120
  g.shake=Math.max(g.shake,4.8)
  g.sound('breakHit')
}

export function stepFracture(g:Game,dt:number){
  const f=g.fracture
  const warden=g.foes.find(e=>e.role==='warden')
  // Trigger automatically once Training Warden reaches Phase 3 (only if FX enabled).
  if(g.fractureFx&&warden&&warden.phase===3&&f.phase==='off'){
    startFracture(f)
    g.sound('fracture')
  }else if(f.phase==='active'||f.phase==='entering'){
    if(!g.fractureFx||!warden||warden.hp<=0){
      endFracture(f)
    }
  }
  if(f.phase==='off')return
  f.t+=dt
  f.breakFlash=Math.max(0,f.breakFlash-dt)
  f.hitstop=Math.max(0,f.hitstop-dt)
  f.punch=Math.max(0,f.punch-dt*5.5)
  f.beat=(f.beat+dt/FRACTURE_BEAT)%1
  for(const s of f.shards){
    s.x+=s.vx*dt;s.y+=s.vy*dt;s.rot+=s.vr*dt
  }
  if(f.phase==='entering'){
    f.trans+=dt
    if(f.trans>=FRACTURE_ENTER_DUR){f.phase='active';f.shards=[]}
  }else if(f.phase==='exiting'){
    f.trans+=dt
    if(f.trans>=FRACTURE_EXIT_DUR){resetFracture(f)}
  }
}

let arenaPattern:CanvasPattern|null=null
function getArenaPattern(c:CanvasRenderingContext2D){
  if(arenaPattern)return arenaPattern
  const tile=document.createElement('canvas')
  tile.width=64;tile.height=64
  const tc=tile.getContext('2d')
  if(!tc)return null
  tc.fillStyle='#231c3d'
  tc.fillRect(0,0,64,64)
  // Subtle geometric slate stone joints & halftone dots
  tc.strokeStyle='rgba(126,250,241,0.07)'
  tc.lineWidth=1.5
  tc.strokeRect(1,1,30,30)
  tc.strokeRect(33,33,30,30)
  tc.fillStyle='rgba(255,197,114,0.08)'
  for(let y=8;y<64;y+=16){
    for(let x=8;x<64;x+=16){
      tc.beginPath();tc.arc(x,y,1.4,0,Math.PI*2);tc.fill()
    }
  }
  arenaPattern=c.createPattern(tile,'repeat')
  return arenaPattern
}

// High-detail smooth illustrated 2D cel-shaded canvas renderer (2× native logical resolution).
export function renderFracture(
  c:CanvasRenderingContext2D,g:Game,cam:Camera,lang:Lang,motion:boolean,getAsset?:AssetLookup
){
  const f=g.fracture
  const S=2
  const W=cam.width*S,H=cam.height*S
  if(c.canvas.width!==W)c.canvas.width=W
  if(c.canvas.height!==H)c.canvas.height=H
  c.imageSmoothingEnabled=true

  const cx=(x:number)=>(x-cam.x)*S
  const cy=(y:number)=>(y*cam.pitch-cam.top)*S
  const t=motion?f.t:0

  // Controlled visual-only camera punch on Resonance Break (leaves cam.aim() 100% exact)
  const punchMag=motion?f.punch*f.punch:0
  c.save()
  if(punchMag>0.01){
    const zoom=1+punchMag*0.022
    const kx=-Math.cos(f.punchDir)*punchMag*7
    const ky=-Math.sin(f.punchDir)*punchMag*5
    c.translate(W/2+kx,H/2+ky)
    c.scale(zoom,zoom)
    c.translate(-W/2,-H/2)
  }

  // 1. Theatrical illustrated backdrop (deep plum-indigo upper sky + burning horizon arc)
  const bg=c.createLinearGradient(0,0,0,H)
  bg.addColorStop(0,'#0c0820')
  bg.addColorStop(0.42,'#251845')
  bg.addColorStop(0.72,'#6b2a50')
  bg.addColorStop(1,'#160f28')
  c.fillStyle=bg;c.fillRect(0,0,W,H)

  // Glowing crescent horizon ring & layered parallax ridge silhouettes
  c.save()
  const sunGlow=c.createRadialGradient(W*.5,H*.68,40,W*.5,H*.68,310)
  sunGlow.addColorStop(0,'rgba(255,197,114,0.26)')
  sunGlow.addColorStop(0.65,'rgba(195,148,255,0.10)')
  sunGlow.addColorStop(1,'rgba(14,10,36,0)')
  c.fillStyle=sunGlow
  c.beginPath();c.arc(W*.5,H*.68,310,Math.PI,Math.PI*2);c.fill()
  c.strokeStyle='rgba(126,250,241,0.38)';c.lineWidth=3
  c.beginPath();c.arc(W*.5,H*.68,286,Math.PI*1.04,Math.PI*1.96);c.stroke()

  // Far mountain ridge
  c.fillStyle='#1d1438'
  c.beginPath();c.moveTo(0,H*.68)
  for(let i=0;i<=14;i++){
    const mx=(i/14)*W
    const my=H*.68-(i%2===0?36+(i*23)%52:88+(i*31)%58)
    c.lineTo(mx,my)
  }
  c.lineTo(W,H);c.lineTo(0,H);c.closePath();c.fill()

  // Near sharp ink ridge
  c.fillStyle='#120c24'
  c.beginPath();c.moveTo(0,H*.70)
  for(let i=0;i<=12;i++){
    const mx=(i/12)*W
    const my=H*.70-(i%2===0?20+(i*17)%34:64+(i*29)%44)
    c.lineTo(mx,my)
  }
  c.lineTo(W,H);c.lineTo(0,H);c.closePath();c.fill()
  c.strokeStyle='#7efaf144';c.lineWidth=2;c.stroke()
  c.restore()

  // Diagonal graphic halftone streaks
  c.save()
  c.strokeStyle='rgba(255,200,130,0.07)'
  c.lineWidth=3
  for(let i=-4;i<22;i++){
    const sx=i*84+((t*42)%84)
    c.beginPath();c.moveTo(sx,0);c.lineTo(sx-220,H);c.stroke()
  }
  c.restore()

  // 2. Textured Proving Ground arena disc anchored at g.center
  const ax=cx(g.center.x),ay=cy(g.center.y)
  c.save()
  c.translate(ax,ay);c.scale(1,0.72*cam.pitch)
  // Deep layered drop rim
  c.fillStyle='#0d081c';c.beginPath();c.arc(0,22,344,0,Math.PI*2);c.fill()
  c.fillStyle='#1b1433';c.beginPath();c.arc(0,10,336,0,Math.PI*2);c.fill()

  const pat=getArenaPattern(c)
  c.beginPath();c.arc(0,0,330,0,Math.PI*2)
  if(pat){c.fillStyle=pat;c.fill()}
  const floor=c.createRadialGradient(0,-40,20,0,0,335)
  floor.addColorStop(0,'rgba(72,58,118,0.62)')
  floor.addColorStop(0.68,'rgba(34,27,60,0.52)')
  floor.addColorStop(1,'rgba(16,11,34,0.88)')
  c.fillStyle=floor;c.fill()
  c.lineWidth=6;c.strokeStyle='#ffc572';c.stroke()

  // Hexagonal inlaid energy conduits
  c.strokeStyle='rgba(126,250,241,0.28)';c.lineWidth=2.5
  for(const rad of [110,210,295]){
    c.beginPath()
    for(let i=0;i<=6;i++){
      const ang=(i/6)*Math.PI*2+t*0.08*(rad===210?-1:1)
      const px=Math.cos(ang)*rad,py=Math.sin(ang)*rad
      if(i===0)c.moveTo(px,py);else c.lineTo(px,py)
    }
    c.stroke()
  }
  c.restore()

  // Corner arena pylons with layered cast shadows
  for(const [px,py] of [[1332,490],[1597,490],[1331,736],[1600,736]]){
    const ux=cx(px),uy=cy(py)
    c.save()
    c.fillStyle='rgba(8,5,18,0.48)'
    c.beginPath();c.ellipse(ux+14,uy+6,26,10,0.2,0,Math.PI*2);c.fill()
    c.fillStyle='#100b20';c.fillRect(ux-17,uy-74,34,78)
    c.fillStyle='#453863';c.fillRect(ux-13,uy-70,26,70)
    c.fillStyle='#2a2042';c.fillRect(ux-13,uy-70,9,70)
    c.fillStyle='#7efaf1';c.fillRect(ux-4,uy-58,8,44)
    c.fillStyle='#ffc572';c.fillRect(ux-16,uy-74,32,6)
    c.restore()
  }

  // Subtle floating resonance dust motes
  if(motion){
    c.save()
    for(let i=0;i<16;i++){
      const mx=(W*(0.12+((i*0.17)%0.76))+Math.sin(t*0.9+i)*24)
      const my=(H*(0.28+((i*0.23)%0.52))-((t*18+i*19)%60))
      c.fillStyle=i%2?'rgba(126,250,241,0.35)':'rgba(255,197,114,0.32)'
      c.beginPath();c.arc(mx,my,2.2,0,Math.PI*2);c.fill()
    }
    c.restore()
  }

  // Ground hazard strikes
  for(const s of g.strikes){
    const sx=cx(s.x),sy=cy(s.y)
    const hot=s.t<=0
    c.save();c.translate(sx,sy);c.scale(1,0.75*cam.pitch)
    c.strokeStyle=hot?'#f2f6ff':'#ff6253';c.lineWidth=hot?7:4
    c.beginPath();c.arc(0,0,54,0,Math.PI*2);c.stroke()
    if(!hot){
      c.fillStyle='rgba(255,98,83,0.22)'
      c.beginPath();c.arc(0,0,54*(1-Math.min(1,s.t/.79)),0,Math.PI*2);c.fill()
    }else{
      c.fillStyle='rgba(255,220,170,0.45)';c.fillRect(-38,-320,76,340)
    }
    c.restore()
  }

  // Attack telegraphs & closing diamond Resonance Beat ring
  const beatHot=inResonanceWindow(f)
  for(const e of g.foes){
    if(e.warning>0){
      const ex=cx(e.x),ey=cy(e.y)
      if(e.boss&&e.step%3===2){
        for(let k=1-e.phase;k<e.phase;k++){
          const rx=cx(e.aim.x+k*45),ry=cy(e.aim.y)
          c.save();c.translate(rx,ry);c.scale(1,0.75*cam.pitch)
          c.strokeStyle='#ffc572';c.lineWidth=4;c.setLineDash([12,8])
          c.beginPath();c.arc(0,0,54,0,Math.PI*2);c.stroke();c.restore()
        }
      }else{
        c.save()
        const tx=ex+Math.cos(e.dir)*370,ty=ey+Math.sin(e.dir)*370*cam.pitch
        c.strokeStyle='#ff6b5c';c.lineWidth=16;c.globalAlpha=.26
        c.beginPath();c.moveTo(ex,ey);c.lineTo(tx,ty);c.stroke()
        c.globalAlpha=.92;c.strokeStyle='#ffc572';c.lineWidth=3.5;c.setLineDash([16,10])
        c.beginPath();c.moveTo(ex,ey);c.lineTo(tx,ty);c.stroke()
        c.restore()
      }
    }
    if(e.role==='warden'){
      const ex=cx(e.x),ey=cy(e.y)-38
      const rad=58+(1-f.beat)*92
      c.save();c.translate(ex,ey);c.rotate(Math.PI/4)
      c.strokeStyle=beatHot?'#7efaf1':'rgba(255,197,114,0.48)'
      c.lineWidth=beatHot?5:2.5
      c.strokeRect(-rad/2,-rad/2,rad,rad)
      c.restore()
    }
  }

  // Depth-sort player and foes cleanly
  const actors:{y:number;draw:()=>void}[]=[]
  for(const e of g.foes){
    actors.push({y:e.y,draw:()=>drawCelWarden(c,e,cx(e.x),cy(e.y),t,beatHot,getAsset)})
  }
  actors.push({y:g.p.y,draw:()=>drawCelNicris(c,g,cx(g.p.x),cy(g.p.y),t,motion,getAsset)})
  actors.sort((a,b)=>a.y-b.y).forEach(a=>a.draw())

  // Weapon-specific illustrated slash ribbons & shockcones
  for(const s of g.slashFx){
    const spec=s.blade==='fists'?fists:blades[s.blade],p=1-s.t/s.max
    const sx=cx(s.x),sy=cy(s.y)-24
    const flip=s.step===2?-1:1
    const arc=spec.arc*(s.step===3?1.22:1)
    c.save()
    c.translate(sx,sy);c.scale(1,cam.pitch)
    c.globalAlpha=Math.max(0,1-p*p)
    const r=s.r*S*(0.82+0.26*p)
    if(s.blade==='pike'){
      const lx=Math.cos(s.a)*r,ly=Math.sin(s.a)*r
      c.strokeStyle='#100c20';c.lineWidth=20
      c.beginPath();c.moveTo(0,0);c.lineTo(lx,ly);c.stroke()
      c.strokeStyle=s.step===3?'#ffc572':spec.color;c.lineWidth=10;c.stroke()
      c.strokeStyle='#f2f6ff';c.lineWidth=3.5;c.stroke()
      // Piercing shockcone ring near spear tip
      c.save();c.translate(lx*.82,ly*.82);c.rotate(s.a)
      c.strokeStyle='#f2f6ff';c.lineWidth=3
      c.beginPath();c.ellipse(0,0,7,20,0,0,Math.PI*2);c.stroke()
      c.restore()
    }else if(s.blade==='tonfa'){
      for(const off of [-1,1]){
        const a0=s.a+off*1.15-1.05,a1=a0+2.1*(.45+.55*p)
        c.strokeStyle='#100c20';c.lineWidth=18
        c.beginPath();c.arc(0,0,r*.88,a0,a1);c.stroke()
        c.strokeStyle=off>0?spec.color:'#c394ff';c.lineWidth=10;c.stroke()
        c.strokeStyle='#f2f6ff';c.lineWidth=2.5;c.stroke()
      }
    }else{
      const a0=s.a-arc*.5*flip,a1=a0+arc*(.4+.6*p)*flip
      c.strokeStyle='#100c20';c.lineWidth=26
      c.beginPath();c.arc(0,0,r,Math.min(a0,a1),Math.max(a0,a1));c.stroke()
      c.strokeStyle=s.step===3?'#ffc572':spec.color;c.lineWidth=15;c.stroke()
      c.strokeStyle='#f2f6ff';c.lineWidth=4.5;c.stroke()
    }
    c.restore()
  }

  // Dramatic parry diamond rings + impact starbursts
  for(const pf of g.parryFx){
    const prog=1-pf.t/.26
    const pr=prog*96+26
    const px=cx(pf.x),py=cy(pf.y)
    c.save();c.translate(px,py)
    c.globalAlpha=pf.t/.26
    // 8-point comic impact starburst
    c.fillStyle='#f2f6ff';c.strokeStyle='#100c20';c.lineWidth=3
    c.beginPath()
    for(let i=0;i<16;i++){
      const ang=(i/16)*Math.PI*2
      const rad=i%2===0?34*(1-prog*.3):13
      const ix=Math.cos(ang)*rad,iy=Math.sin(ang)*rad
      if(i===0)c.moveTo(ix,iy);else c.lineTo(ix,iy)
    }
    c.closePath();c.fill();c.stroke()
    c.rotate(Math.PI/4)
    c.strokeStyle='#f2f6ff';c.lineWidth=7;c.strokeRect(-pr/2,-pr/2,pr,pr)
    c.strokeStyle='#7efaf1';c.lineWidth=3;c.strokeRect(-pr*.7/2,-pr*.7/2,pr*.7,pr*.7)
    c.restore()
  }

  // Bolts (high-contrast cel capsules)
  for(const b of g.bolts){
    const bx=cx(b.x),by=cy(b.y)-24
    c.save()
    c.translate(bx,by);c.rotate(Math.atan2(b.vy*cam.pitch,b.vx))
    if(b.good){
      c.fillStyle='#100c20';c.fillRect(-20,-7,40,14)
      c.fillStyle='#7efaf1';c.fillRect(-16,-4,32,8)
      c.fillStyle='#f2f6ff';c.fillRect(4,-2,12,4)
    }else{
      c.fillStyle='#100c20';c.beginPath();c.arc(0,0,12,0,Math.PI*2);c.fill()
      c.fillStyle='#ff5f69';c.beginPath();c.arc(0,0,9,0,Math.PI*2);c.fill()
      c.fillStyle='#ffc572';c.beginPath();c.arc(0,0,5,0,Math.PI*2);c.fill()
    }
    c.restore()
  }

  // Radial comic speed-lines on Resonance Break or hot resonance window
  if(motion&&(f.breakFlash>0||beatHot)){
    c.save();c.translate(W/2,H/2)
    c.globalAlpha=f.breakFlash>0?Math.min(.75,f.breakFlash*2.4):.16
    c.strokeStyle=f.breakFlash>0?'#fff4cf':'#7efaf1'
    for(let i=0;i<24;i++){
      const ang=(i/24)*Math.PI*2+t*.6
      const r0=f.breakFlash>0?180:340
      const r1=Math.max(W,H)
      c.lineWidth=i%3===0?5:2
      c.beginPath();c.moveTo(Math.cos(ang)*r0,Math.sin(ang)*r0)
      c.lineTo(Math.cos(ang)*r1,Math.sin(ang)*r1);c.stroke()
    }
    c.restore()
  }
  c.restore() // end camera punch transform

  // Crisp subtle Fracture banner & Rhythm Bar (bilingual EN/HI)
  c.save()
  const barW=220,barH=10,bx=W/2-barW/2,by=H-122
  c.fillStyle='rgba(12,9,28,0.82)';c.fillRect(bx-3,by-3,barW+6,barH+6)
  c.fillStyle='#3b3158';c.fillRect(bx,by,barW,barH)
  c.fillStyle='rgba(126,250,241,0.45)';c.fillRect(bx+barW*FRACTURE_WINDOW,by,barW*(1-FRACTURE_WINDOW),barH)
  c.fillStyle=beatHot?'#7efaf1':'#ffc572'
  c.fillRect(bx+f.beat*barW-4,by-4,8,barH+8)
  c.font='bold 16px "Space Grotesk", "Nirmala UI", sans-serif'
  c.textAlign='center'
  c.fillStyle=beatHot?'#7efaf1':'#ffc572'
  const label=f.breakFlash>0
    ?(lang==='hi'?`फ़्रैक्चर ब्रेक ×${f.chain}`:`FRACTURE BREAK ×${f.chain}`)
    :beatHot
      ?(lang==='hi'?'रेज़ोनेंस! प्रहार / पैरी':'RESONANCE! STRIKE / PARRY')
      :(lang==='hi'?'रियलिटी फ़्रैक्चर · ताल पर वार करें':'REALITY FRACTURE · TIME YOUR STRIKE')
  c.fillText(label,W/2,by-10)
  c.restore()

  // Polygon shatter shard overlay during entering / exiting transitions
  if(f.phase==='entering'||f.phase==='exiting'){
    const prog=f.phase==='entering'?f.trans/FRACTURE_ENTER_DUR:1-f.trans/FRACTURE_EXIT_DUR
    c.save()
    for(const s of f.shards){
      c.save();c.translate(s.x,s.y);c.rotate(s.rot)
      c.globalAlpha=Math.max(0,1-prog*.88)
      c.fillStyle=s.col
      c.beginPath()
      c.moveTo(-s.s,0);c.lineTo(0,-s.s*.72);c.lineTo(s.s,.2*s.s);c.lineTo(-s.s*.3,s.s*.65)
      c.closePath();c.fill()
      c.lineWidth=2.5;c.strokeStyle='#100c20';c.stroke()
      c.restore()
    }
    if(prog<.24){
      c.fillStyle=`rgba(242,246,255,${(1-prog/.24)*.62})`
      c.fillRect(0,0,W,H)
    }
    // Crisp non-blocking skip hint positioned clear of all HUD corners
    c.fillStyle='rgba(12,9,28,0.86)'
    c.fillRect(W/2-82,by-64,164,32)
    c.strokeStyle='#7efaf1';c.lineWidth=2;c.strokeRect(W/2-82,by-64,164,32)
    c.font='bold 14px "Space Grotesk", "Nirmala UI", sans-serif'
    c.fillStyle='#ffc572';c.textAlign='center'
    c.fillText(lang==='hi'?'[Q] FX छोड़ें':'[Q] Skip FX',W/2,by-43)
    c.restore()
  }
}

function drawLimb(
  c:CanvasRenderingContext2D,x1:number,y1:number,x2:number,y2:number,
  w:number,fill:string
){
  c.lineCap='round'
  c.strokeStyle='#100c20';c.lineWidth=w+5
  c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke()
  c.strokeStyle=fill;c.lineWidth=w
  c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke()
}

function drawCelNicris(c:CanvasRenderingContext2D,g:Game,x:number,y:number,t:number,motion:boolean,getAsset?:AssetLookup){
  const p=g.p,facing=Math.cos(p.dir)<0?-1:1
  const pose=p.dodge>0?'dodge':p.swing>0?'slash':p.run>0?'run':'idle'
  const sheet=getAsset?.('sprites/characters/nicris-fracture-'+pose)||getAsset?.('sprites/characters/nicris-fracture')
  if(sheet){
    c.save();c.translate(x,y)
    c.fillStyle='rgba(10,6,26,0.52)';c.beginPath();c.ellipse(0,4,28,11,0,0,Math.PI*2);c.fill()
    c.scale(facing,1)
    c.drawImage(sheet,-56,-112,112,112)
    c.restore()
    return
  }

  // Dodge afterimage silhouette
  if(p.dodge>0&&motion){
    c.save();c.translate(x-Math.cos(p.roll)*22,y-Math.sin(p.roll)*14)
    c.globalAlpha=.32;c.scale(facing,1)
    c.fillStyle='#7efaf1'
    c.beginPath();c.ellipse(0,-30,18,26,0.35,0,Math.PI*2);c.fill()
    c.restore()
  }

  const lean=p.dodge>0?0.36:p.swing>0?(p.combo===3?0.26:0.16):p.run>0?0.12:Math.sin(t*2.4)*0.02
  const bob=p.dodge>0?6:p.run>0?Math.abs(Math.sin(p.run))*-4:Math.sin(t*3)*1.5
  c.save()
  c.translate(x,y)
  // Soft layered ground shadow
  c.fillStyle='rgba(10,6,26,0.52)';c.beginPath();c.ellipse(0,4,28,11,0,0,Math.PI*2);c.fill()
  if(p.inv>0&&Math.floor(t*16)%2)c.globalAlpha=.62
  c.translate(0,bob);c.scale(facing,1);c.rotate(lean)

  // Flowing multi-segment bezier violet cape
  const wave1=Math.sin(t*11+(p.run*.5))*9+(p.dodge>0?-8:0)
  const wave2=Math.cos(t*9.5)*11
  c.fillStyle='#100c20'
  c.beginPath()
  c.moveTo(-6,-46)
  c.quadraticCurveTo(-28,-42+wave1*.4,-54,-28+wave1)
  c.quadraticCurveTo(-48,-12+wave2*.5,-42,-4+wave2)
  c.quadraticCurveTo(-22,-14,-6,-20)
  c.closePath();c.fill()

  c.fillStyle='#8e66fe'
  c.beginPath()
  c.moveTo(-8,-44)
  c.quadraticCurveTo(-26,-40+wave1*.4,-50,-27+wave1)
  c.quadraticCurveTo(-45,-14+wave2*.5,-39,-7+wave2)
  c.quadraticCurveTo(-21,-15,-8,-21)
  c.closePath();c.fill()

  c.fillStyle='#513599'
  c.beginPath()
  c.moveTo(-8,-30)
  c.quadraticCurveTo(-28,-24+wave1*.3,-43,-16+wave2*.6)
  c.lineTo(-39,-7+wave2)
  c.quadraticCurveTo(-21,-15,-8,-21)
  c.closePath();c.fill()

  // Articulated legs with knee bend
  const stride=p.run>0?Math.sin(p.run)*13:p.dodge>0?12:0
  const liftA=p.run>0?Math.max(0,-Math.cos(p.run))*6:0
  const liftB=p.run>0?Math.max(0,Math.cos(p.run))*6:0
  drawLimb(c,-7,-18,-10-stride*.5,-8-liftA,9,'#231c38')
  drawLimb(c,-10-stride*.5,-8-liftA,-12-stride*.8,2-liftA*.5,9,'#1a142c')
  drawLimb(c,7,-18,10+stride*.5,-8-liftB,9,'#2b2345')
  drawLimb(c,10+stride*.5,-8-liftB,12+stride*.8,2-liftB*.5,9,'#201936')

  // Tailored charcoal envoy coat + cel-shaded torso & silver collar
  c.lineWidth=3.5;c.strokeStyle='#100c20'
  c.fillStyle='#303049'
  c.beginPath();c.moveTo(-14,-48);c.lineTo(15,-48);c.lineTo(19,-15);c.lineTo(-17,-15);c.closePath()
  c.fill();c.stroke()
  // Coat shadow fold & belt
  c.fillStyle='#201f34';c.fillRect(-14,-46,10,30)
  c.fillStyle='#856167';c.fillRect(-15,-22,31,4);c.strokeRect(-15,-22,31,4)
  c.fillStyle='#ffc572';c.fillRect(0,-22,6,4)
  c.fillStyle='#c9c4d6';c.fillRect(-14,-48,29,7);c.strokeRect(-14,-48,29,7)

  // Head, neck & expressive hair with canonical pale streak
  drawLimb(c,1,-50,2,-56,7,'#c88163')
  c.fillStyle='#c88163';c.beginPath();c.arc(2,-62,13.5,0,Math.PI*2);c.fill();c.stroke()
  c.fillStyle='#211930'
  c.beginPath()
  c.moveTo(-14,-60);c.quadraticCurveTo(-9,-81,10,-77)
  c.lineTo(20,-64);c.lineTo(8,-64);c.lineTo(-3,-56);c.closePath()
  c.fill();c.stroke()
  c.fillStyle='#f2f6ff'
  c.beginPath();c.moveTo(4,-76);c.lineTo(12,-73);c.lineTo(8,-62);c.lineTo(3,-64);c.closePath();c.fill()
  // Expressive brow & eye gleam
  c.fillStyle='#100c20';c.fillRect(5,-64,6,2);c.fillRect(6,-61,4,4)
  c.fillStyle='#ffdf9f';c.fillRect(8,-60,2,2)

  // Articulated weapon arm & weapon pose
  const active=g.run.activeWeapon
  const isSidearm=!active||active==='sidearm'
  const armAng=p.swing>0?(p.combo===2?-0.9:p.combo===3?1.25:0.85):isSidearm?-0.05:-0.45
  const elbowX=11+Math.cos(armAng)*10,elbowY=-40+Math.sin(armAng)*10
  const handX=elbowX+Math.cos(armAng*.7)*11,handY=elbowY+Math.sin(armAng*.7)*11
  drawLimb(c,10,-42,elbowX,elbowY,7,'#303049')
  drawLimb(c,elbowX,elbowY,handX,handY,6.5,'#c88163')
  // Cyan Iris wrist prism glow
  c.fillStyle='#7efaf1';c.fillRect(elbowX-2,elbowY-2,7,5)

  if(isSidearm){
    c.save();c.translate(handX,handY)
    c.fillStyle='#2a243d';c.strokeStyle='#100c20';c.lineWidth=2.5
    c.fillRect(0,-4,14,6);c.strokeRect(0,-4,14,6)
    if(p.shot>0.09){
      c.fillStyle='#7efaf1';c.beginPath();c.arc(17,-1,6,0,Math.PI*2);c.fill()
      c.fillStyle='#f2f6ff';c.beginPath();c.arc(17,-1,3,0,Math.PI*2);c.fill()
    }
    c.restore()
  }else{
    const spec=active==='fists'?fists:blades[active]
    c.save();c.translate(handX,handY);c.rotate(armAng+(p.swing>0?0.35:-0.2))
    c.fillStyle=spec.color;c.strokeStyle='#100c20';c.lineWidth=3
    c.beginPath();c.moveTo(0,-3);c.lineTo(34,-5);c.lineTo(42,0);c.lineTo(34,4);c.lineTo(0,3);c.closePath()
    c.fill();c.stroke()
    c.restore()
  }
  c.restore()
}

function drawCelWarden(c:CanvasRenderingContext2D,e:Enemy,x:number,y:number,t:number,beatHot:boolean,getAsset?:AssetLookup){
  const facing=Math.cos(e.dir)<0?-1:1
  const pose=e.charge>0?'charge':e.warning>0?'windup':'idle'
  const sheet=getAsset?.('sprites/enemies/warden-fracture-'+pose)||getAsset?.('sprites/enemies/warden-fracture')
  if(sheet){
    c.save();c.translate(x,y)
    c.fillStyle='rgba(10,6,26,0.58)';c.beginPath();c.ellipse(0,8,54,18,0,0,Math.PI*2);c.fill()
    c.scale(facing,1)
    c.drawImage(sheet,-96,-192,192,192)
    c.restore()
    return
  }

  const hover=e.warning>0?6:Math.sin(t*4)*5
  const lean=e.charge>0?0.24:e.warning>0?-0.14:0
  const col=e.flash?'#f2f6ff':e.warning>0?'#ffc572':beatHot?'#7efaf1':'#ff5f69'
  c.save();c.translate(x,y)
  // Layered ground shadow
  c.fillStyle='rgba(10,6,26,0.58)';c.beginPath();c.ellipse(0,8,56,18,0,0,Math.PI*2);c.fill()
  c.translate(0,hover);c.scale(facing,1);c.rotate(lean)
  c.lineWidth=4.5;c.strokeStyle='#100c20'

  // Floating fractured halo behind Warden shoulders
  c.save();c.translate(0,-70);c.rotate(t*.7)
  c.strokeStyle=beatHot?'#7efaf1':'#ffc572';c.lineWidth=4.5;c.setLineDash([22,12])
  c.beginPath();c.arc(0,0,68,0,Math.PI*2);c.stroke()
  c.restore()

  // Articulated heavy legs
  drawLimb(c,-14,-24,-18,-4,13,'#312b4a')
  drawLimb(c,14,-24,18,-4,13,'#3d3556')

  // Tall angular chest torso + cel shade + waist tassets
  c.fillStyle=e.flash?'#ffe8de':'#665e82'
  c.beginPath();c.moveTo(-36,-88);c.lineTo(36,-88);c.lineTo(24,-22);c.lineTo(-24,-22);c.closePath()
  c.fill();c.stroke()
  c.fillStyle='#3d3556'
  c.beginPath();c.moveTo(-36,-88);c.lineTo(-6,-88);c.lineTo(-10,-22);c.lineTo(-24,-22);c.closePath();c.fill()

  // Glowing core slit (flares wider when open or charging)
  c.fillStyle=col
  const coreW=e.open>0||e.warning>0?14:10
  c.beginPath();c.moveTo(0,-74);c.lineTo(coreW,-54);c.lineTo(0,-34);c.lineTo(-coreW,-54);c.closePath()
  c.fill();c.stroke()

  // Twin articulated shoulder pylons + gauntlets (raise during wind-up, thrust forward on charge)
  const armRaise=e.warning>0?-0.85:e.charge>0?0.65:0.1
  for(const s of [-1,1]){
    c.save();c.translate(s*30,-74);c.rotate(s*armRaise)
    c.fillStyle=e.flash?'#ffffff':'#4c4366'
    c.beginPath();c.moveTo(-10,-16);c.lineTo(s*28,-28);c.lineTo(s*34,26);c.lineTo(-6,18);c.closePath()
    c.fill();c.stroke()
    c.fillStyle=col;c.fillRect(s*14-5,-12,10,24)
    c.restore()
  }

  // Crested training helm visor
  c.fillStyle='#d7d3e3'
  c.beginPath();c.moveTo(-24,-110);c.lineTo(24,-110);c.lineTo(28,-86);c.lineTo(-28,-86);c.closePath()
  c.fill();c.stroke()
  c.fillStyle='#100c20';c.fillRect(-16,-102,32,10)
  c.fillStyle=col;c.fillRect(-10,-99,22,4)

  // Wind-up exclamation pip
  if(e.warning>0){
    c.fillStyle='#ffc572';c.fillRect(-5,-146,10,22);c.strokeRect(-5,-146,10,22)
    c.fillStyle='#f2f6ff';c.fillRect(-4,-120,8,8)
  }
  c.restore()
}

export function canFractureHit(g:Game,e:Enemy){
  return g.fracture.phase==='active'&&e.role==='warden'&&distance(g.p,e)<160
}
