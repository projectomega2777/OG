// Compact, cached, spoiler-free corner minimap driven strictly by the shared World & Game state.
// Never reveals undiscovered secrets/finds. Respects trailOn / guideTrail.

import type {Game} from './game.ts'
import type {World} from './world.ts'
import {liveNpcPos} from './daily.ts'
import {clamp} from './physics.ts'

export type MinimapSize='sm'|'md'
export type MinimapZoom='near'|'wide'

const baseCache=new WeakMap<World,{canvas:HTMLCanvasElement;scale:number}>()

function getBase(m:World){
  let hit=baseCache.get(m)
  if(hit)return hit
  const maxDim=368
  const scale=Math.min(maxDim/m.w,maxDim/m.h)
  const cw=Math.max(1,Math.ceil(m.w*scale))
  const ch=Math.max(1,Math.ceil(m.h*scale))
  const canvas=document.createElement('canvas')
  canvas.width=cw;canvas.height=ch
  const c=canvas.getContext('2d')!
  c.imageSmoothingEnabled=false
  c.fillStyle=m.room?'#1b182d':'#24322b'
  c.fillRect(0,0,cw,ch)
  // Soft plateau border matching World bounds
  c.fillStyle=m.room?'#28233e':'#304438'
  const pad=Math.max(1,Math.round(18*scale))
  c.fillRect(pad,pad,cw-pad*2,ch-pad*2)
  // River gorge & bridges directly from World.waters
  for(const w of m.waters){
    c.fillStyle='#1f6d85'
    c.fillRect(w.left*scale,0,(w.right-w.left)*scale,ch)
    c.fillStyle='#469db5'
    c.fillRect((w.left+4)*scale,0,Math.max(1,(w.right-w.left-8)*scale),ch)
    c.fillStyle='#9b7e6b'
    for(const y of w.crossings){
      c.fillRect((w.left-10)*scale,(y-34)*scale,(w.right-w.left+20)*scale,Math.max(2,68*scale))
    }
  }
  // Roads directly from World.roads
  c.strokeStyle='#968478'
  c.lineCap='round'
  c.lineJoin='round'
  for(const road of m.roads){
    c.beginPath()
    for(let i=0;i<road.points.length;i++){
      const [x,y]=road.points[i]
      if(i===0)c.moveTo(x*scale,y*scale)
      else c.lineTo(x*scale,y*scale)
    }
    c.lineWidth=Math.max(1.5,road.width*scale)
    c.stroke()
  }
  // Trees / rocks subtle texture dots (cheap, baked once)
  c.fillStyle='#1e3028'
  for(const o of m.props){
    if(o.kind==='tree'||o.kind==='pine'){
      c.fillRect(o.x*scale-1,o.y*scale-1,2,2)
    }
  }
  // Buildings + readable doorway ticks (or interior furniture when inside a room)
  for(const o of m.props){
    if(o.kind==='house'){
      c.fillStyle=o.label==='Command HQ'?'#7c5c94':'#5c4c63'
      c.fillRect((o.x-o.w/2)*scale,(o.y-o.h)*scale,Math.max(2,o.w*scale),Math.max(2,o.h*scale))
      c.strokeStyle=o.label==='Command HQ'?'#ffcc79':'#b9a2b8'
      c.lineWidth=o.label==='Command HQ'?1.5:1
      c.strokeRect((o.x-o.w/2)*scale,(o.y-o.h)*scale,Math.max(2,o.w*scale),Math.max(2,o.h*scale))
      c.fillStyle='#7efaf1'
      c.fillRect(o.x*scale-1.5,o.y*scale-1,3,2.5)
    }else if(m.room){
      c.fillStyle='#5e4d78'
      c.fillRect((o.x-o.w/2)*scale,(o.y-o.h)*scale,Math.max(2,o.w*scale),Math.max(2,o.h*scale))
    }
  }
  hit={canvas,scale}
  baseCache.set(m,hit)
  return hit
}

export interface MinimapFilterResult {
  visibleFinds:{x:number;y:number}[]
  showsUndiscovered:boolean
}
// Pure testable helper ensuring undiscovered secrets are never leaked to minimap UI.
export function minimapSecretsCheck(m:World,found:string[]):MinimapFilterResult{
  return {
    visibleFinds:m.finds.filter(f=>found.includes(f.label)).map(f=>({x:f.x,y:f.y})),
    showsUndiscovered:false
  }
}

export class MinimapRenderer {
  private lastDraw=0
  private lastSig=''
  draw(canvas:HTMLCanvasElement,g:Readonly<Game>,zoom:MinimapZoom,now:number,force=false){
    const m=g.m
    const sig=[m.region,m.room,zoom,canvas.width,canvas.height,g.trailOn?1:0,g.cam.mode,g.foes.length,g.run.finds.length].join('|')
    if(!force&&sig===this.lastSig&&now-this.lastDraw<80)return
    this.lastDraw=now
    this.lastSig=sig

    const c=canvas.getContext('2d')!
    const cw=canvas.width,ch=canvas.height
    c.imageSmoothingEnabled=false
    c.fillStyle='#100e20'
    c.fillRect(0,0,cw,ch)

    // Choose viewport rectangle in world coordinates (clamped inside World)
    const wide=zoom==='wide'||Boolean(m.room)||m.w<=1200
    let vw=m.w,vh=m.h,vx=0,vy=0
    if(!wide){
      const aspect=cw/ch
      vh=Math.min(m.h,980)
      vw=Math.min(m.w,vh*aspect)
      vx=clamp(g.p.x-vw/2,0,m.w-vw)
      vy=clamp(g.p.y-vh/2,0,m.h-vh)
    }
    const base=getBase(m)
    // Letterbox cleanly inside widget when showing full map
    const sx=cw/vw,sy=ch/vh
    const s=wide?Math.min(sx,sy):Math.max(sx,sy)
    const offX=(cw-vw*s)/2
    const offY=(ch-vh*s)/2
    const wx=(x:number)=>offX+(x-vx)*s
    const wy=(y:number)=>offY+(y-vy)*s

    c.save()
    c.beginPath();c.rect(0,0,cw,ch);c.clip()
    c.drawImage(
      base.canvas,
      vx*base.scale,vy*base.scale,vw*base.scale,vh*base.scale,
      offX,offY,vw*s,vh*s
    )

    // Exit mat & staircase indicators inside interiors
    if(m.room){
      c.fillStyle='#7efaf1'
      c.fillRect(wx(288)-4,wy(263)-2,8,4)
      for(const st of m.stairs){
        c.fillStyle=st.dir==='up'?'#7efaf1':'#ffcc79'
        c.fillRect(wx(st.x)-4,wy(st.y)-3,8,6)
      }
    }

    // Only already-discovered finds shown (zero secret spoilers!)
    const known=minimapSecretsCheck(m,g.run.finds)
    c.fillStyle='#c495f5'
    for(const f of known.visibleFinds){
      c.fillRect(wx(f.x)-1.5,wy(f.y)-1.5,3,3)
    }

    // Route guidance line respects guideTrail toggle
    if(g.trailOn&&g.path.length&&!g.foes.length){
      c.strokeStyle='#ffcc79cc'
      c.lineWidth=1.5
      c.setLineDash([3,3])
      c.beginPath()
      c.moveTo(wx(g.p.x),wy(g.p.y))
      for(const [x,y] of g.path)c.lineTo(wx(x),wy(y))
      c.stroke()
      c.setLineDash([])
    }

    // Neutral NPC dots (uses shared liveNpcPos)
    c.fillStyle='#9adfd4cc'
    for(const n of m.npcs){
      const lp=liveNpcPos(n,g.t,g.p,g.foes.length>0)
      const px=wx(lp.x),py=wy(lp.y)
      if(px<-4||px>cw+4||py<-4||py>ch+4)continue
      c.fillRect(px-1.2,py-1.2,2.4,2.4)
    }

    // Enemies
    c.fillStyle='#ff6d5a'
    for(const e of g.foes){
      c.beginPath()
      c.arc(wx(e.x),wy(e.y),e.boss?3.8:2.4,0,Math.PI*2)
      c.fill()
    }

    // Active quest target beacon (clamped to minimap border when offscreen!)
    if(!g.foes.length&&g.target){
      const tx=clamp(wx(g.target.x),5,cw-5)
      const ty=clamp(wy(g.target.y),5,ch-5)
      c.fillStyle='#ffcc79'
      c.beginPath()
      c.moveTo(tx,ty-4);c.lineTo(tx+4,ty);c.lineTo(tx,ty+4);c.lineTo(tx-4,ty)
      c.closePath();c.fill()
    }

    // 3D camera sight cone so rear-view orientation is effortless
    const ppx=wx(g.p.x),ppy=wy(g.p.y)
    if(g.cam.mode==='retro3d'){
      c.fillStyle='#7efaf126'
      c.beginPath()
      c.moveTo(ppx,ppy)
      c.arc(ppx,ppy,18,g.cam.yaw-.45,g.cam.yaw+.45)
      c.closePath();c.fill()
    }

    // Player facing directional triangle
    const a=g.p.dodge?g.p.roll:g.p.dir
    const cs=Math.cos(a),sn=Math.sin(a)
    c.fillStyle='#f8f9ff'
    c.beginPath()
    c.moveTo(ppx+cs*5,ppy+sn*5)
    c.lineTo(ppx-cs*3-sn*3.5,ppy-sn*3+cs*3.5)
    c.lineTo(ppx-cs*3+sn*3.5,ppy-sn*3-cs*3.5)
    c.closePath();c.fill()
    c.strokeStyle='#151226'
    c.lineWidth=1
    c.stroke()

    // Subtle compass "N"
    c.fillStyle='#eac88fcc'
    c.font='bold 8px monospace'
    c.textAlign='center'
    c.fillText('N',cw/2,9)
    c.restore()
  }
}
