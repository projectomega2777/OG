import type {Pt} from './data.ts'
import {clamp} from './physics.ts'

export const views={exploration:'Exploration View',cinematic:'Cinematic View'}
export type View=keyof typeof views
export const otherView=(view:View):View=>view==='cinematic'?'exploration':'cinematic'

type Bounds={w:number,h:number}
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
  follow(p:Pt,m:Bounds,dt:number,fighting:boolean,shake=0,actor?:Pt){
    // Distance along the same easing curve reverses cleanly on repeated taps.
    this.zoom=approach(this.zoom,this.mode==='cinematic',this.motion?dt/.36:1)
    this.combat=approach(this.combat,fighting,this.motion?dt/.42:1)
    const close=ease(this.zoom),wide=Math.min(m.w,768)
    const battle=ease(this.combat)
    this.width=Math.round(wide+(448+64*battle-wide)*close)
    this.height=Math.round(this.width*9/16)
    this.pitch=Math.round(m.h*(1-.10*close))/m.h
    const follow=1-Math.exp(-dt*9)
    this.cx+=(p.x-this.cx)*follow
    this.cy+=(p.y-this.cy)*follow
    this.lead+=(this.framing(p,actor)-this.lead)*follow
    // Keep the foot anchor below center to leave room for roofs and attack tells.
    const lift=10+close*(18-12*battle)
    this.x=clamp(Math.round(this.cx+this.lead*close-this.width/2),0,m.w-this.width)
    this.top=clamp(Math.round(this.cy*this.pitch-this.height/2-lift-(this.motion?shake:0)),0,this.row(m.h)-this.height)
    this.y=this.top/this.pitch
  }
  snap(p:Pt,m:Bounds,actor?:Pt){
    this.cx=p.x;this.cy=p.y
    this.lead=this.framing(p,actor)
    this.follow(p,m,0,false,0,actor)
  }
  row(y:number){return Math.round(y*this.pitch)}
  // Pointer coordinates are fractions of the game rect, including during zoom.
  // The visual center of a bolt is 13 pixels above its ground position.
  aim(pointer:Pt):Pt{
    return {x:this.x+pointer.x*this.width,y:(this.top+pointer.y*this.height+13)/this.pitch}
  }
}
