import type {Pt} from './data.ts'
import {clamp} from './physics.ts'

// Keep these keys stable for v2 settings.
export const views={exploration:'2D Top-down',cinematic:'2.5D Angled'}
export type View=keyof typeof views
export const otherView=(view:View):View=>view==='cinematic'?'exploration':'cinematic'

type Bounds={w:number,h:number}
export interface Frame {x:number;top:number;width:number;height:number;pitch:number}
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
export const projections:Record<View,Projection>={exploration:overhead,cinematic:overhead}
const ease=(x:number)=>x*x*(3-2*x)
const approach=(x:number,on:boolean,step:number)=>clamp(x+(on?step:-step),0,1)

// All axes and collisions remain in world units. Only the floor is foreshortened.
// Project the contact point of an upright sprite, keeping its pixel grid intact.
export class Camera{
  mode:View
  motion=true
  x=0;y=0;top=0
  width=576;height=324;pitch=1
  private cx=0
  private cy=0
  private lead=0
  private lookX=0
  private lookY=0
  private zoom:number
  private combat=0
  constructor(mode:View='cinematic'){
    this.mode=mode
    this.zoom=Number(mode==='cinematic')
  }
  // Frame a conversation partner on approach. No tracking of moving enemies.
  private framing(p:Pt,actor?:Pt){
    if(!actor)return 0
    const d=Math.hypot(actor.x-p.x,actor.y-p.y)
    return clamp((actor.x-p.x)*.30,-76,76)*ease(clamp((430-d)/150,0,1))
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
    const follow=1-Math.exp(-dt*10)
    const lookBlend=1-Math.exp(-dt*5.5)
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
  }
  snap(p:Pt,m:Bounds,actor?:Pt){
    this.cx=p.x;this.cy=p.y;this.lookX=0;this.lookY=0
    this.lead=this.framing(p,actor)
    this.follow(p,m,0,false,0,actor)
  }
  row(y:number){return Math.round(y*this.pitch)}
  // Pointer coordinates are fractions of the game rect, including during zoom.
  // The visual center of a bolt is 13 pixels above its ground position.
  aim(pointer:Pt):Pt{
    return projections[this.mode].unproject(this,pointer,13)
  }
}
