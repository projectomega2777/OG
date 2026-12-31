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
const wrapAngle=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a))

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
  canvasFallback=false
  // Optional 3D-only auto-follow settings (zero effect in 2D/2.5D)
  autoFollow3d=false
  followSmooth=1 // 0 smooth, 1 balanced, 2 snappy
  // First-person perspective state (available once 3D Classic Voxel tier is unlocked)
  persp3d:'third'|'first'='third'
  pitchFpp=0
  fov3d=78
  comfort3d=false
  manualOverride=0
  private range=1
  zoomRear(step:number){this.range=clamp(this.range+step,.72,1.42)}
  lookFpp(deltaYaw:number,deltaPitch=0){
    this.targetYaw+=deltaYaw
    this.pitchFpp=clamp(this.pitchFpp+deltaPitch,-0.52,0.52)
    this.manualOverride=2.6
    if(!this.motion)this.yaw=this.targetYaw
  }
  togglePersp3d(){
    this.persp3d=this.persp3d==='first'?'third':'first'
    if(this.persp3d==='first')this.pitchFpp=0
  }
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
    this.manualOverride=2.6
    if(!this.motion)this.yaw=this.targetYaw
  }
  resetYaw(){
    this.range=1
    this.pitchFpp=0
    this.manualOverride=0
    this.targetYaw=-Math.PI/2+Math.round((this.yaw+Math.PI/2)/(2*Math.PI))*2*Math.PI
    if(!this.motion)this.yaw=this.targetYaw
  }
  // Gently align 3D rear camera behind player movement heading when auto-follow is enabled.
  // Yields to manual orbit override, dead zone, stationary aiming, and straight-reverse walking.
  alignRear(vx:number,vy:number,dt:number,aiming=false,reverse=false){
    if(this.manualOverride>0)this.manualOverride=Math.max(0,this.manualOverride-dt)
    if(!this.autoFollow3d||this.mode!=='retro3d'||this.persp3d==='first'||!this.motion)return
    if(this.manualOverride>0||aiming||reverse)return
    if(Math.hypot(vx,vy)<22)return
    const heading=Math.atan2(vy,vx)
    const diff=wrapAngle(heading-this.targetYaw)
    if(Math.abs(diff)<0.18)return // dead zone (~10°) prevents wobble
    const rate=[1.15,2.05,3.2][clamp(this.followSmooth,0,2)]
    const maxStep=rate*dt
    this.targetYaw+=clamp(diff*.9,-maxStep,maxStep)
  }
  // Frame a conversation partner on approach. No tracking of moving enemies.
  private framing(p:Pt,actor?:Pt){
    if(!actor)return 0
    const d=Math.hypot(actor.x-p.x,actor.y-p.y)
    return clamp((actor.x-p.x)*.30,-76,76)*ease(clamp((430-d)/150,0,1))
  }
  // Pull camera forward cleanly along sightline so it never clips into houses or interior walls.
  private safeDist(px:number,py:number,backX:number,backZ:number,wantDist:number,m:Bounds):number{
    // Exact ray/slab intersection prevents stair-steps in the camera distance
    // as the boom sweeps along a facade or through a narrow interior.
    let limit=wantDist
    if(m.room){
      if(backX!==0)limit=Math.min(limit,((backX<0?34:m.w-34)-px)/backX)
      if(backZ!==0)limit=Math.min(limit,((backZ<0?34:m.h-40)-py)/backZ)
    }else for(const o of m.props||[]){
      if(o.kind!=='house')continue
      const left=o.x-o.w/2-5,right=o.x+o.w/2+5
      const north=o.y-o.h-5,south=o.y+4
      if(Math.abs(backX)<1e-6&&(px<left||px>right))continue
      if(Math.abs(backZ)<1e-6&&(py<north||py>south))continue
      const ax=(left-px)/(backX||1e-8),bx=(right-px)/(backX||1e-8)
      const az=(north-py)/(backZ||1e-8),bz=(south-py)/(backZ||1e-8)
      const enter=Math.max(Math.min(ax,bx),Math.min(az,bz))
      const exit=Math.min(Math.max(ax,bx),Math.max(az,bz))
      if(enter<=exit&&exit>0)limit=Math.min(limit,enter)
    }
    return Math.max(2,limit)
  }
  follow(p:Pt&{vx?:number;vy?:number;sprinting?:boolean;run?:number},m:Bounds,dt:number,fighting:boolean,shake=0,actor?:Pt){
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
    const sh=this.motion?shake*.6:0
    if(this.persp3d==='first'){
      // True First-Person eye camera: sits at hero eye level with near-plane clip protection,
      // smooth sprint FOV kick (suppressed under comfort3d/reduced motion), and subtle head bob.
      const spd=Math.hypot(p.vx||0,p.vy||0)
      const bob=!this.comfort3d&&this.motion&&spd>12?Math.sin((p.run||0)*1.05)*(p.sprinting?1.4:0.85):0
      const eyeY=(isRoom?27:31)+bob+sh*.4
      const fwdX=Math.cos(this.yaw),fwdZ=Math.sin(this.yaw)
      const cp=Math.cos(this.pitchFpp),sp=Math.sin(this.pitchFpp)
      // A spring on the eye kept sliding for several tenths after a real stop.
      // Leave rear follow and yaw smoothing independent of FPP foot position.
      const eye:[number,number,number]=[p.x+fwdX*3.2,eyeY,p.y+fwdZ*3.2]
      const target:[number,number,number]=[eye[0]+fwdX*cp*80,eye[1]+sp*80,eye[2]+fwdZ*cp*80]
      const baseFov=clamp(this.fov3d,62,98)*Math.PI/180
      const fov=baseFov+(!this.comfort3d&&this.motion&&p.sprinting?0.07:0)
      this.view3d=buildCamera3D(eye,target,this.yaw,this.pitchFpp,80,fov,16/9,2.5,2600)
      return
    }
    const wantPitch=isRoom?0.48:(0.23+0.24*battle)
    this.pitch3d+=(wantPitch-this.pitch3d)*yawRate
    const wantDist=(isRoom?126:142+46*battle)*this.range
    const fwdX=Math.cos(this.yaw),fwdZ=Math.sin(this.yaw)
    const backX=-fwdX,backZ=-fwdZ
    const cp=Math.cos(this.pitch3d)
    const horizWant=wantDist*cp
    const allowedHoriz=this.safeDist(this.cx,this.cy,backX,backZ,horizWant,m)
    // Raise the boom in tight spaces instead of zooming into the actor.
    // Clamp inward immediately, ease back out as the obstruction clears.
    const clearance=Math.acos(clamp(allowedHoriz/wantDist,0,1))
    this.pitch3d=Math.max(this.pitch3d,clearance)
    this.dist3d=Math.min(allowedHoriz/Math.cos(this.pitch3d),
      this.dist3d+(wantDist-this.dist3d)*yawRate)
    const horizontal=this.dist3d*Math.cos(this.pitch3d)
    const targetY=(isRoom?22:(38-6*battle))*Math.min(1,this.range)
    const target:[number,number,number]=[this.cx,targetY+sh*.5,this.cy]
    const eye:[number,number,number]=[
      target[0]+backX*horizontal,
      target[1]+this.dist3d*Math.sin(this.pitch3d)+sh*.4,
      target[2]+backZ*horizontal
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
    if(this.mode==='retro3d'&&this.persp3d==='first'&&!this.canvasFallback){
      const raw=projections.retro3d.unproject(this,pointer,13)
      if(Number.isFinite(raw.x)&&Number.isFinite(raw.y)&&Math.hypot(raw.x-this.cx,raw.y-this.cy)<600)return raw
      return {x:this.cx+Math.cos(this.yaw)*140,y:this.cy+Math.sin(this.yaw)*140}
    }
    return projections[this.canvasFallback?'exploration':this.mode].unproject(this,pointer,13)
  }
}
