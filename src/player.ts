import type {Game} from './game.ts'
import type {Action} from './save.ts'
import {slide,distance} from './physics.ts'
import {inResonanceWindow,triggerFractureBreak} from './fracture.ts'
export type Input={held:Set<Action>,press:Set<Action>,mouse?:{x:number,y:number},mouseClick?:boolean,moveVec?:{x:number,y:number}}
export function player(x:number,y:number,max:number){
  return {
    x,y,vx:0,vy:0,max,hp:max,dir:Math.PI/2,dodge:0,cool:0,inv:0,swing:0,swingSpan:1,shot:0,
    run:0,hit:0,roll:0,combo:0,comboTimer:0,stopT:0,sway:0,squash:0,lean:0,
    stamina:100,staminaDelay:0,dodgeCounterT:0,heavyCd:0,specialCd:0,sprinting:false,dashCoast:false
  }
}
export function move(g:Game,i:Input,dt:number){
  const p=g.p
  for(const key of ['dodge','cool','inv','swing','shot','hit','comboTimer','stopT','staminaDelay','dodgeCounterT','heavyCd','specialCd'] as const){
    p[key]=Math.max(0,p[key]-dt)
  }
  if(p.staminaDelay<=0&&!p.sprinting){
    const idleRegen=Math.hypot(p.vx,p.vy)<12?52:38
    p.stamina=Math.min(100,p.stamina+dt*idleRegen)
  }
  p.squash*=Math.exp(-dt*14)
  if(p.comboTimer<=0)p.combo=0
  const rawU=i.moveVec?i.moveVec.x:(Number(i.held.has('right'))-Number(i.held.has('left')))
  const rawV=i.moveVec?i.moveVec.y:(Number(i.held.has('down'))-Number(i.held.has('up')))
  const mag=Math.hypot(rawU,rawV)
  const moving=mag>0.01
  const u=moving?rawU/mag:0,v=moving?rawV/mag:0
  const a=moving?Math.atan2(v,u):p.dir
  const wasMoving=Math.hypot(p.vx,p.vy)>32

  if(moving&&!p.dodge&&p.shot<.06&&!p.swing)p.dir=a
  if(i.press.has('dash')&&!p.cool){
    p.dashCoast=true
    p.roll=a;p.dodge=.17;p.inv=Math.max(p.inv,.29)
    p.dodgeCounterT=.48 // grants a crisp Dodge-Counter window on next Light (K)!
    p.cool=g.run.upgrade==='flux'?.47:.88
    p.squash=0.72 // crisp forward stretch feel on dash launch
    p.vx=Math.cos(a)*350;p.vy=Math.sin(a)*350
    g.sound('dash')
    g.fx(p.x,p.y-2,'#c8d8e6',4)
    if(inResonanceWindow(g.fracture)&&g.foes.some(e=>e.role==='warden'&&distance(p,e)<195)){
      triggerFractureBreak(g,'EVADE')
    }
  }

  if(p.dodge){
    p.sprinting=false
    slide(g.m,p,Math.cos(p.roll)*350*dt,Math.sin(p.roll)*350*dt)
    p.run+=dt*14
    g.fx(p.x,p.y-8,'#86fff5',1)
    p.sway+=(-Math.sign(Math.cos(p.roll)||1)*.85-p.sway)*Math.min(1,dt*14)
    p.lean+=(Math.cos(p.roll)-p.lean)*Math.min(1,dt*18)
  }else{
    // Independent Sprint (Hold Shift) ramps to 158 u/s (~1.52× walk 104 u/s), drains gentle stamina,
    // shares exact slide() collision authority, and never substitutes for Dodge (Space).
    const wantSprint=moving&&i.held.has('sprint')&&!p.swing&&p.shot<.04
    const canSprint=wantSprint&&(p.sprinting?p.stamina>0.5:p.stamina>=8)
    p.sprinting=canSprint
    if(canSprint){
      p.stamina=Math.max(0,p.stamina-dt*18)
      p.staminaDelay=0.35
    }
    const maxSpeed=canSprint?158:104
    const targetVx=moving?Math.cos(a)*maxSpeed:0
    const targetVy=moving?Math.sin(a)*maxSpeed:0
    const rate=moving?(canSprint?22:38):28
    const blend=Math.min(1,1-Math.exp(-dt*rate))
    // Subtle reversal dust & brake pose on sharp direction snaps
    if(moving&&wasMoving&&(u*p.vx+v*p.vy)<-180){
      p.stopT=.11;p.squash=-.35;g.fx(p.x,p.y-2,'#d4c2a8',3)
    }else if(!moving&&wasMoving){
      p.stopT=.14;p.squash=-.28;g.fx(p.x,p.y-2,'#c9b8a0',2)
    }
    // Release walking immediately. Only a committed roll has a physical run-out.
    // Drop the released axis in camera space too, retaining momentum along the held axis.
    if(moving){
      p.dashCoast=false
      const along=p.vx*u+p.vy*v
      p.vx=along*u;p.vy=along*v
    }else if(!p.dashCoast){
      p.vx=0;p.vy=0
    }
    p.vx+=(targetVx-p.vx)*blend
    p.vy+=(targetVy-p.vy)*blend
    if(!moving&&Math.hypot(p.vx,p.vy)<4){p.vx=0;p.vy=0;p.dashCoast=false}
    const speed=Math.hypot(p.vx,p.vy)
    if(speed>1){
      slide(g.m,p,p.vx*dt,p.vy*dt)
      p.run+=dt*(speed/104)*(canSprint?13.6:12.5)
      if(canSprint&&Math.floor(p.run*2)%5===0)g.fx(p.x,p.y-1,'#d8cbb6',1)
      const drag=Math.max(-1,Math.min(1,p.vx/104))
      p.sway+=(drag*(canSprint?1.08:.78)-p.sway)*Math.min(1,dt*11)
      p.lean+=(drag*(canSprint?.72:.45)-p.lean)*Math.min(1,dt*12)
    }else{
      p.run=0;p.sprinting=false
      p.sway*=Math.exp(-dt*10);if(Math.abs(p.sway)<.01)p.sway=0
      p.lean*=Math.exp(-dt*10);if(Math.abs(p.lean)<.01)p.lean=0
    }
  }
}
