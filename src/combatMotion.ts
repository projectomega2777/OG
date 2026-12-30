import type {Game} from './game.ts'
import type {Enemy} from './enemies.ts'
import type {Pose} from './costume.ts'
import {clamp} from './physics.ts'

export const fallDuration=.68
export const riseDuration=.44
export type Remnant={actor:Enemy,age:number}
const unit=(t:number)=>clamp(t,0,1)
export function topple(age:number){
  const p=unit((age-.045)/.41)
  return p*p*(3-2*p)
}

// Render samples only. Contact for the first strike is immediate. Wind back
// during the previous swing's recovery, never hold input behind a new timer.
export function heroPose(g:Game){
  const p=g.p
  const frame=(pose:Pose,progress:number,down=0)=>({pose,progress:unit(progress),down})
  if(!p.hp)return frame('fall',g.downAge/fallDuration,topple(g.downAge))
  if(g.rising>0)return frame('rise',1-g.rising/riseDuration,topple(g.rising))
  if(p.hit>0)return frame('hit',1-p.hit/.22)
  if(p.dodge>0)return frame('dodge',1-p.dodge/.17)
  if(g.parryFx.length)return frame('parry',1-g.parryFx.at(-1)!.t/.26)
  if(p.shot>0&&(!p.swing||p.swingSpan-p.swing>.1))return frame('recoil',1-p.shot/.19)
  if(p.swing>0)return frame('strike',1-p.swing/p.swingSpan)
  if(g.gestureEnd>g.t)return frame(g.gesture,1-(g.gestureEnd-g.t)/.72)
  if(p.stopT>0)return frame('stop',1-p.stopT/.14)
  return Math.hypot(p.vx,p.vy)>8?frame('walk',(p.run/(Math.PI*2))%1):frame('idle',g.t*.48%1)
}
export const stroke=[-1.08,-.26,.64,1.21,1.39,1.12,.46,-.32]
export function enemyPose(e:Enemy){
  const wind=e.warning>0?1-unit(e.warning/(e.boss?.95-e.phase*.09:e.role==='rusher'?.46:.71)):0
  const kick=unit(e.release/.26)
  const recoil=unit(e.reaction/.24)
  const charge=e.charge>0?1:0
  return {wind,kick,recoil,charge,lean:charge*.4-wind*.22-kick*.23-recoil*.45}
}

export const cycleTime=(t:number,x:number)=>(t+x*.02)%3
// Positive time is seconds to contact, negative is the live damage interval.
// Static vents and targeted strikes use the same trajectories in all views.
export function impacts(g:Game){
  const make=(x:number,y:number,r:number,remaining:number)=>{
    const u=unit(remaining/.85)
    return {x,y,r,remaining,height:remaining>0?6+158*u*(1.55-.55*u):0,drift:36*u}
  }
  const list=g.strikes.map(s=>make(s.x,s.y,27,s.t))
  if(g.here)for(const [x,y] of g.stage.hazards||[]){
    const phase=cycleTime(g.t,x)
    if(phase>2.15||phase<.8)list.push(make(x,y,42,phase>2.15?3-phase:-phase))
  }
  return list
}
