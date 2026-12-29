import type {Pt} from './data.ts'
import {clamp} from './physics.ts'
import {buildCamera3D,project3d,unprojectToPlane,type Camera3DState} from './math3d.ts'

// Keep these keys stable for v2 settings.
export const views={exploration:'2D Top-down',cinematic:'2.5D Angled',retro3d:'3D Third-Person'}
export type View=keyof typeof views
export const viewOrder:View[]=['exploration','cinematic','retro3d']
export const otherView=(view:View):View=>viewOrder[(viewOrder.indexOf(view)+1)%viewOrder.length]

type Bounds={w:number,h:number,room?:string,solid?:(x:number,y:number,r?:number)=>boolean,props?:{kind:string;x:number;y:number;w:number;h:number}[]}
export interface Frame {x:number;top:number;width:number;height:number;pitch:number;view3d?:Camera3DState}
export interface Projection {
  project(frame:Frame,p:Pt,lift?:number):Pt
  unproject(frame:Frame,pointer:Pt,lift?:number):Pt
}
// Normalized game-rect coordinates, using the live frame even during a switch.
const overhead:Projection={
  project(f,p,lift=0){
    return {x:(p.x-f.x)/f.width,y:(p.y*f.pitch-lift-f.top)/f.height}
  },
  unproject(f,p,lift=0){
    return {x:f.x+p.x*f.width,y:(f.top+p.y*f.height+lift)/f.pitch}
  }
}
const perspective3d:Projection={
  project(f,p,lift=0){
    if(f.view3d)return project3d(f.view3d,p,lift)
    return overhead.project(f,p,lift)
  },
  unproject(f,p,lift=0){
    if(f.view3d)return unprojectToPlane(f.view3d,p,lift)
    return overhead.unproject(f,p,lift)
  }
}
export const projections:Record<View,Projection>={
  exploration:overhead,
  cinematic:overhead,
  retro3d:perspective3d
}
const ease=(x:number)=>x*x*(3-2*x)
const approach=(x:number,on:boolean,step:number)=>clamp(x+(on?step:-step),0,1)

// All axes and collisions remain in world units. Only the presentation projects the floor.
// 3D mode uses the exact same ground contact (x, 0, y) and builds shared view/proj matrices.
export class Camera{
  mode:View
  motion=true
  x=0;y=0;top=0
  width=576;height=324;pitch=1
  // Rear third-person orbit state (default -PI/2 looks North, keeping WASD aligned with 2D/2.5D on switch!)
  yaw=-Math.PI/2
  targetYaw=-Math.PI/2
  pitch3d=0.24
  view3d?:Camera3DState
  private cx=0
  private cy=0
  private lead=0
  private lookX=0
  private lookY=0
  private zoom:number
  private combat=0
  private dist3d=112
  constructor(mode:View='exploration'){
    this.mode=mode
    this.zoom=Number(mode==='cinematic')
  }
  orbit(deltaYaw:number){
    this.targetYaw+=deltaYaw
    if(!this.motion)this.yaw=this.targetYaw
  }
  resetYaw(){
    this.targetYaw=-Math.PI/2
    if(!this.motion)this.yaw=this.targetYaw
  }
  // Frame a conversation partner on approach. No tracking of moving enemies.
  private framing(p:Pt,actor?:Pt){
    if(!actor)return 0
    const d=Math.hypot(actor.x-p.x,actor.y-p.y)
    return clamp((actor.x-p.x)*.30,-76,76)*ease(clamp((430-d)/150,0,1))
  }
  // Pull camera forward cleanly along sightline so it never clips into houses or interior walls.
  private safeDist(px:number,py:number,backX:number,backZ:number,wantDist:number,m:Bounds):number{
    const steps=20
    if(m.room){
      for(let i=1;i<=steps;i++){
        const d=wantDist*(i/steps)
        const cx=px+backX*d,cz=py+backZ*d
        if(cx<36||cx>m.w-36||cz<36||cz>m.h-18)return Math.max(16,d-8)
      }
      return wantDist
    }
    if(!m.props)return wantDist
    for(let i=1;i<=steps;i++){
      const d=wantDist*(i/steps)
      const cx=px+backX*d,cz=py+backZ*d
      const hitHouse=m.props.some(o=>o.kind==='house'&&Math.abs(cx-o.x)<o.w/2+4&&cz>o.y-o.h-4&&cz<o.y+2)
      if(hitHouse)return Math.max(12,d-6)
    }
    return wantDist
  }
  follow(p:Pt&{vx?:number;vy?:number},m:Bounds,dt:number,fighting:boolean,shake=0,actor?:Pt){
    // Distance along the same easing curve reverses cleanly on repeated taps.
    this.zoom=approach(this.zoom,this.mode==='cinematic',this.motion?dt/.36:1)
    this.combat=approach(this.combat,fighting,this.motion?dt/.42:1)
    const close=ease(this.zoom),wide=Math.min(m.w,768)
    const battle=ease(this.combat)
    this.width=Math.round(wide+(448+64*battle-wide)*close)
    this.height=Math.round(this.width*9/16)
    this.pitch=Math.round(m.h*(1-.10*close))/m.h
    const follow=dt>0?(1-Math.exp(-dt*10)):1
    const lookBlend=dt>0?(1-Math.exp(-dt*5.5)):1
    // Gentle velocity-based lookahead (zero drift when standing still; clamped tightly).
    const wantLX=this.motion&&p.vx?clamp(p.vx*.13,-14,14):0
    const wantLY=this.motion&&p.vy?clamp(p.vy*.10,-10,10):0
    this.cx+=(p.x-this.cx)*follow
    this.cy+=(p.y-this.cy)*follow
    this.lookX+=(wantLX-this.lookX)*lookBlend
    this.lookY+=(wantLY-this.lookY)*lookBlend
    this.lead+=(this.framing(p,actor)-this.lead)*follow
    // Keep the foot anchor below center to leave room for roofs and attack tells.
    const lift=10+close*(18-12*battle)
    this.x=clamp(Math.round(this.cx+this.lookX+this.lead*close-this.width/2),0,m.w-this.width)
    this.top=clamp(Math.round((this.cy+this.lookY)*this.pitch-this.height/2-lift-(this.motion?shake:0)),0,this.row(m.h)-this.height)
    this.y=this.top/this.pitch

    // Build shared 3D perspective camera state (always synced with player & combat zoom!)
    const yawRate=dt>0&&this.motion?(1-Math.exp(-dt*12)):1
    this.yaw+=(this.targetYaw-this.yaw)*yawRate
    const isRoom=Boolean(m.room)
    const wantPitch=isRoom?0.48:(0.23+0.13*battle)
    this.pitch3d+=(wantPitch-this.pitch3d)*yawRate
    const wantDist=isRoom?126:(142+30*battle)
    const fwdX=Math.cos(this.yaw),fwdZ=Math.sin(this.yaw)
    const backX=-fwdX,backZ=-fwdZ
    const cp=Math.cos(this.pitch3d),sp=Math.sin(this.pitch3d)
    const horizWant=wantDist*cp
    const allowedHoriz=this.safeDist(this.cx,this.cy,backX,backZ,horizWant,m)
    const safeTotal=cp>0.1?allowedHoriz/cp:wantDist
    this.dist3d+=(safeTotal-this.dist3d)*follow
    const sh=this.motion?shake*.6:0
    const targetY=isRoom?22:(38-4*battle)
    const target:[number,number,number]=[this.cx,targetY+sh*.5,this.cy]
    const eye:[number,number,number]=[
      target[0]+backX*this.dist3d*cp,
      target[1]+this.dist3d*sp+sh*.4,
      target[2]+backZ*this.dist3d*cp
    ]
    this.view3d=buildCamera3D(eye,target,this.yaw,this.pitch3d,this.dist3d,0.96,16/9,6,2600)
  }
  snap(p:Pt,m:Bounds,actor?:Pt){
    this.cx=p.x;this.cy=p.y;this.lookX=0;this.lookY=0
    this.lead=this.framing(p,actor)
    this.yaw=this.targetYaw
    this.dist3d=m.room?108:112
    this.follow(p,m,0,false,0,actor)
  }
  row(y:number){return Math.round(y*this.pitch)}
  // Pointer coordinates are fractions of the game rect, including during zoom & 3D perspective.
  // The visual center of a bolt is 13 pixels/units above its ground position.
  aim(pointer:Pt):Pt{
    return projections[this.mode].unproject(this,pointer,13)
  }
}
