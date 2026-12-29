// Original Reality Fracture 2D illustrated/cel-shaded combat prototype.
// Activates strictly on Training Warden Phase 3 (when settings.fractureFx is enabled).
// Preserves exact world coords, camera aim, weapon hotbar, combos, parry/dodge, HP & save state.
// Zero copied IP, zero prerecorded video, zero heavy 3D engine dependency.
import type {Game} from './game.ts'
import type {Camera} from './camera.ts'
import type {Enemy} from './enemies.ts'
import {blades} from './equipment.ts'
import {distance} from './physics.ts'
import type {Lang} from './save.ts'

export const FRACTURE_BEAT=1.60
export const FRACTURE_WINDOW=0.72
export const FRACTURE_ENTER_DUR=0.68
export const FRACTURE_EXIT_DUR=0.45

export interface FractureState {
  phase:'off'|'entering'|'active'|'exiting'
  t:number
  trans:number
  beat:number
  breakFlash:number
  hitstop:number
  chain:number
  lastBreakLabel:string
  shards:{x:number;y:number;vx:number;vy:number;rot:number;vr:number;s:number;col:string}[]
}

export function createFracture():FractureState{
  return {phase:'off',t:0,trans:0,beat:0,breakFlash:0,hitstop:0,chain:0,lastBreakLabel:'',shards:[]}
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
  f.phase='entering';f.trans=0;f.t=0;f.beat=0;f.chain=0;f.breakFlash=0;f.hitstop=0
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
  f.breakFlash=.32
  f.hitstop=.042
  f.lastBreakLabel=label
  g.points+=120
  g.shake=Math.max(g.shake,4.5)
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

// High-detail smooth illustrated 2D cel-shaded canvas renderer (2× native logical resolution).
// Drawn with original ink outlines, halftone shading, speed lines & theatrical split light.
export function renderFracture(
  c:CanvasRenderingContext2D,g:Game,cam:Camera,lang:Lang,motion:boolean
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

  // 1. Theatrical illustrated backdrop (deep plum-indigo upper sky + burning horizon arc)
  const bg=c.createLinearGradient(0,0,0,H)
  bg.addColorStop(0,'#0e0a24')
  bg.addColorStop(0.45,'#271946')
  bg.addColorStop(0.72,'#6e2c52')
  bg.addColorStop(1,'#18112b')
  c.fillStyle=bg;c.fillRect(0,0,W,H)

  // Theatrical glowing crescent horizon ring & stylized ink mountain ridge silhouettes
  c.save()
  c.fillStyle='rgba(255,197,114,0.16)'
  c.beginPath();c.arc(W*.5,H*.68,260,Math.PI,Math.PI*2);c.fill()
  c.strokeStyle='rgba(126,250,241,0.34)';c.lineWidth=3
  c.beginPath();c.arc(W*.5,H*.68,282,Math.PI*1.04,Math.PI*1.96);c.stroke()
  c.fillStyle='#140e29'
  c.beginPath();c.moveTo(0,H*.68)
  for(let i=0;i<=12;i++){
    const mx=(i/12)*W
    const my=H*.68-(i%2===0?24+(i*19)%48:72+(i*29)%54)
    c.lineTo(mx,my)
  }
  c.lineTo(W,H);c.lineTo(0,H);c.closePath();c.fill()
  c.strokeStyle='#7efaf144';c.lineWidth=2;c.stroke()
  c.restore()

  // Subtle diagonal comic-ink halftone streaks behind horizon
  c.save()
  c.strokeStyle='rgba(255,200,130,0.08)'
  c.lineWidth=3
  for(let i=-4;i<22;i++){
    const sx=i*84+((t*42)%84)
    c.beginPath();c.moveTo(sx,0);c.lineTo(sx-220,H);c.stroke()
  }
  c.restore()

  // Dramatic cel-shaded geometric arena disc anchored at Proving Ground center
  const ax=cx(g.center.x),ay=cy(g.center.y)
  c.save()
  c.translate(ax,ay);c.scale(1,0.72*cam.pitch)
  // Outer deep drop rim
  c.fillStyle='#100b21';c.beginPath();c.arc(0,18,340,0,Math.PI*2);c.fill()
  const floor=c.createRadialGradient(0,-40,20,0,0,340)
  floor.addColorStop(0,'#372e5d');floor.addColorStop(0.7,'#221c3c');floor.addColorStop(1,'#140f2a')
  c.fillStyle=floor;c.beginPath();c.arc(0,0,330,0,Math.PI*2);c.fill()
  c.lineWidth=6;c.strokeStyle='#ffc572';c.stroke()

  // Hexagonal inlaid energy seams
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

  // Subtle corner arena pylons
  for(const [px,py] of [[1332,490],[1597,490],[1331,736],[1600,736]]){
    const ux=cx(px),uy=cy(py)
    c.save()
    c.fillStyle='#110b22';c.fillRect(ux-16,uy-72,32,76)
    c.fillStyle='#453863';c.fillRect(ux-12,uy-68,24,68)
    c.fillStyle='#7efaf1';c.fillRect(ux-4,uy-58,8,44)
    c.fillStyle='#ffc572';c.fillRect(ux-15,uy-72,30,6)
    c.restore()
  }

  // Ground hazard strikes (sharp graphic rings with ink outline)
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

  // Theatrical attack telegraphs & resonance beat ring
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
        c.strokeStyle='#ff6b5c';c.lineWidth=14;c.globalAlpha=.30
        c.beginPath();c.moveTo(ex,ey);c.lineTo(tx,ty);c.stroke()
        c.globalAlpha=.92;c.strokeStyle='#ffc572';c.lineWidth=3;c.setLineDash([16,10])
        c.beginPath();c.moveTo(ex,ey);c.lineTo(tx,ty);c.stroke()
        c.restore()
      }
    }
    if(e.role==='warden'){
      // Closing diamond resonance ring around Warden showing exact rhythm timing!
      const ex=cx(e.x),ey=cy(e.y)-36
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
    actors.push({y:e.y,draw:()=>drawCelWarden(c,e,cx(e.x),cy(e.y),t,beatHot)})
  }
  actors.push({y:g.p.y,draw:()=>drawCelNicris(c,g,cx(g.p.x),cy(g.p.y),t)})
  actors.sort((a,b)=>a.y-b.y).forEach(a=>a.draw())

  // Crisp graphic slash ribbons
  for(const s of g.slashFx){
    const spec=blades[s.blade],p=1-s.t/s.max
    const sx=cx(s.x),sy=cy(s.y)-22
    const flip=s.step===2?-1:1
    const arc=spec.arc*(s.step===3?1.2:1)
    c.save()
    c.translate(sx,sy);c.scale(1,cam.pitch)
    c.globalAlpha=Math.max(0,1-p*p)
    const r=s.r*S*(0.8+0.25*p)
    if(s.blade==='pike'){
      c.strokeStyle='#100c20';c.lineWidth=18
      c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(s.a)*r,Math.sin(s.a)*r);c.stroke()
      c.strokeStyle=s.step===3?'#ffc572':spec.color;c.lineWidth=9;c.stroke()
      c.strokeStyle='#f2f6ff';c.lineWidth=3;c.stroke()
    }else{
      const a0=s.a-arc*.5*flip,a1=a0+arc*(.4+.6*p)*flip
      c.strokeStyle='#100c20';c.lineWidth=24
      c.beginPath();c.arc(0,0,r,Math.min(a0,a1),Math.max(a0,a1));c.stroke()
      c.strokeStyle=s.step===3?'#ffc572':spec.color;c.lineWidth=14;c.stroke()
      c.strokeStyle='#f2f6ff';c.lineWidth=4;c.stroke()
    }
    c.restore()
  }

  // Dramatic parry diamond rings
  for(const pf of g.parryFx){
    const pr=(1-pf.t/.26)*92+24
    c.save();c.translate(cx(pf.x),cy(pf.y));c.rotate(Math.PI/4)
    c.globalAlpha=pf.t/.26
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

  // Radial comic speed-lines on Resonance Break or high intensity!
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

function drawCelNicris(c:CanvasRenderingContext2D,g:Game,x:number,y:number,t:number){
  const p=g.p,facing=Math.cos(p.dir)<0?-1:1
  const lean=p.dodge?0.34:p.swing>0?0.18:Math.sin(p.run)*0.08
  c.save()
  c.translate(x,y)
  // Soft elliptical contact shadow
  c.fillStyle='rgba(10,6,26,0.52)';c.beginPath();c.ellipse(0,4,26,10,0,0,Math.PI*2);c.fill()
  if(p.inv>0&&Math.floor(t*16)%2)c.globalAlpha=.6
  c.scale(facing,1);c.rotate(lean)

  // Flowing angular violet cape tab (original canonical NICRIS silhouette)
  const wave=Math.sin(t*11)*8
  c.fillStyle='#100c20'
  c.beginPath();c.moveTo(-8,-42);c.lineTo(-48,-30+wave);c.lineTo(-40,-8+wave);c.lineTo(-6,-20);c.closePath();c.fill()
  c.fillStyle='#8e66fe'
  c.beginPath();c.moveTo(-9,-40);c.lineTo(-43,-29+wave);c.lineTo(-37,-11+wave);c.lineTo(-8,-21);c.closePath();c.fill()
  c.fillStyle='#513599'
  c.beginPath();c.moveTo(-9,-28);c.lineTo(-39,-20+wave);c.lineTo(-37,-11+wave);c.lineTo(-8,-21);c.closePath();c.fill()

  // Boots & stride
  const stride=Math.sin(p.run)*12
  c.lineWidth=3.5;c.strokeStyle='#100c20'
  c.fillStyle='#241e39'
  c.fillRect(-14-stride*.4,-18,12,20);c.strokeRect(-14-stride*.4,-18,12,20)
  c.fillRect(2+stride*.4,-18,12,20);c.strokeRect(2+stride*.4,-18,12,20)

  // Charcoal envoy coat with cel-shaded silver trim
  c.fillStyle='#303049'
  c.beginPath();c.moveTo(-16,-44);c.lineTo(16,-44);c.lineTo(20,-14);c.lineTo(-18,-14);c.closePath();c.fill();c.stroke()
  c.fillStyle='#201f34';c.fillRect(-16,-42,10,27)
  c.fillStyle='#c9c4d6';c.fillRect(-16,-44,32,7);c.strokeRect(-16,-44,32,7)
  // Cyan wrist AI prism glow (Iris)
  c.fillStyle='#7efaf1';c.fillRect(10,-30,8,6)

  // Head & expressive hair with pale streak
  c.fillStyle='#c88163';c.beginPath();c.arc(2,-58,15,0,Math.PI*2);c.fill();c.stroke()
  c.fillStyle='#211930'
  c.beginPath();c.moveTo(-16,-56);c.quadraticCurveTo(-10,-78,10,-74);c.lineTo(22,-60);c.lineTo(8,-60);c.lineTo(-4,-52);c.closePath();c.fill();c.stroke()
  // Canonical pale hair streak
  c.fillStyle='#f2f6ff'
  c.beginPath();c.moveTo(4,-73);c.lineTo(13,-70);c.lineTo(9,-58);c.lineTo(3,-60);c.closePath();c.fill()
  // Sharp eye glint
  c.fillStyle='#100c20';c.fillRect(6,-58,5,4)
  c.fillStyle='#ffdf9f';c.fillRect(8,-57,2,2)

  // Active weapon silhouette glint
  const active=g.run.activeWeapon
  if(active&&active!=='sidearm'){
    const spec=blades[active]
    c.save();c.translate(16,-32);c.rotate(p.swing>0?1.1:-.45)
    c.fillStyle=spec.color;c.strokeStyle='#100c20';c.lineWidth=3
    c.beginPath();c.moveTo(0,-3);c.lineTo(34,-5);c.lineTo(42,0);c.lineTo(34,4);c.lineTo(0,3);c.closePath();c.fill();c.stroke()
    c.restore()
  }
  c.restore()
}

function drawCelWarden(c:CanvasRenderingContext2D,e:Enemy,x:number,y:number,t:number,beatHot:boolean){
  const facing=Math.cos(e.dir)<0?-1:1
  const hover=Math.sin(t*4)*5
  const col=e.flash?'#f2f6ff':e.warning>0?'#ffc572':beatHot?'#7efaf1':'#ff5f69'
  c.save();c.translate(x,y)
  // Contact shadow
  c.fillStyle='rgba(10,6,26,0.58)';c.beginPath();c.ellipse(0,8,54,18,0,0,Math.PI*2);c.fill()
  c.translate(0,hover);c.scale(facing,1)
  c.lineWidth=4.5;c.strokeStyle='#100c20'

  // Floating fractured halo behind Warden shoulders
  c.save();c.translate(0,-66);c.rotate(t*.7)
  c.strokeStyle=beatHot?'#7efaf1':'#ffc572';c.lineWidth=4;c.setLineDash([22,12])
  c.beginPath();c.arc(0,0,66,0,Math.PI*2);c.stroke()
  c.restore()

  // Twin armored shoulder pylons (original ceremonial Aven training silhouette)
  for(const s of [-1,1]){
    c.fillStyle=e.flash?'#ffffff':'#4c4366'
    c.beginPath();c.moveTo(s*24,-78);c.lineTo(s*58,-98);c.lineTo(s*64,-54);c.lineTo(s*28,-46);c.closePath();c.fill();c.stroke()
    c.fillStyle=col;c.fillRect(s*46-5,-84,10,22)
  }

  // Tall angular chest torso with crisp two-tone cel shade
  c.fillStyle=e.flash?'#ffe8de':'#665e82'
  c.beginPath();c.moveTo(-36,-86);c.lineTo(36,-86);c.lineTo(24,-22);c.lineTo(-24,-22);c.closePath();c.fill();c.stroke()
  c.fillStyle='#3d3556'
  c.beginPath();c.moveTo(-36,-86);c.lineTo(-6,-86);c.lineTo(-10,-22);c.lineTo(-24,-22);c.closePath();c.fill()
  // Glowing core slit
  c.fillStyle=col;c.beginPath();c.moveTo(0,-72);c.lineTo(10,-52);c.lineTo(0,-34);c.lineTo(-10,-52);c.closePath();c.fill();c.stroke()

  // Crested training helm visor
  c.fillStyle='#d7d3e3'
  c.beginPath();c.moveTo(-24,-108);c.lineTo(24,-108);c.lineTo(28,-84);c.lineTo(-28,-84);c.closePath();c.fill();c.stroke()
  c.fillStyle='#100c20';c.fillRect(-16,-100,32,10)
  c.fillStyle=col;c.fillRect(-10,-97,22,4)

  // Legs
  c.fillStyle='#312b4a'
  c.fillRect(-20,-22,14,26);c.strokeRect(-20,-22,14,26)
  c.fillRect(6,-22,14,26);c.strokeRect(6,-22,14,26)

  // Warning pip
  if(e.warning>0){
    c.fillStyle='#ffc572';c.fillRect(-5,-144,10,22);c.strokeRect(-5,-144,10,22)
    c.fillStyle='#f2f6ff';c.fillRect(-4,-118,8,8)
  }
  c.restore()
}

export function canFractureHit(g:Game,e:Enemy){
  return g.fracture.phase==='active'&&e.role==='warden'&&distance(g.p,e)<160
}
