// Character-specific animation layer built strictly atop src/combatMotion.ts.
// Pure render-only sampling — never modifies Game simulation, hitboxes, or input timing.

import type {Game} from './game.ts'
import type {Enemy} from './enemies.ts'
import {activeMeleeKey,type MeleeKey} from './equipment.ts'
import type {Pose} from './costume.ts'
import {clamp} from './physics.ts'
import {heroPose,enemyPose,stroke} from './combatMotion.ts'
import {getIdentity,type IdleAction} from './characterStyle.ts'

export interface HeroAnimState {
  pose:Pose
  progress:number
  down:number
  breath:number       // -1..1 idle chest breathing
  lookYaw:number      // subtle idle lookout head offset (rad)
  drawBias:number     // 0..1 weapon drawn posture vs stowed
  bodyTwist:number    // torso twist for melee windup/follow-through
  bladeLift:number    // vertical weapon angle modifier per blade
  armLead:number      // forward hand extension modifier per blade
  victory:number      // 0..1 celebratory stance when chapter/stage won
  moveSpeed:number    // normalized 0..1.52 speed for heel/toe planting (walk=1, sprint~1.52)
  walkCycle:number    // sin(run) -1..1
  sprinting:boolean   // true during active Shift sprint
}

export interface NpcAnimState {
  seed:number
  walking:boolean
  walkCycle:number    // -1..1
  breath:number       // -1..1
  action:IdleAction
  actionPhase:number  // 0..1 repeating rhythmic occupation cycle
  actionActive:number // 0..1 strength (fades down while greeting or walking)
  greet:number        // 0..1 wave/nod when player is close
  headYaw:number      // subtle lookout or player-tracking head turn
  blink:boolean
  stoop:number
  bounce:number
  armSwing:number
}

export interface BossAnimState {
  wind:number
  kick:number
  recoil:number
  charge:number
  lean:number
  phaseFlare:number   // 0..1 intensifies silhouette width/crest per boss phase (1..3)
  phaseUrgency:number // 1.0, 1.28, 1.62 breathing & pulse rate
  breath:number
}

export function actorSeed(name:string,x:number,y:number){
  let h=2166136261
  for(let i=0;i<name.length;i++)h=Math.imul(h^name.charCodeAt(i),16777619)
  h=Math.imul(h^(Math.round(x)*73+Math.round(y)*31),16777619)
  return ((h>>>0)%10000)/10000
}

// Per-weapon expressive swing geometry while preserving shared stroke timing!
const bladeFeel:Record<MeleeKey,{twist:number;lift:number;reach:number}>={
  fists:{twist:0.42,lift:0.04,reach:0.94},
  pulse:{twist:0.28,lift:0.06,reach:1.0},
  sabre:{twist:0.46,lift:-0.08,reach:1.08},
  tonfa:{twist:0.34,lift:0.18,reach:0.86},
  pike:{twist:0.14,lift:0.02,reach:1.28}
}

export function heroAnim(g:Game,motion=true):HeroAnimState{
  const base=heroPose(g)
  const p=g.p
  const rawSpeed=Math.hypot(p.vx,p.vy)/104
  const sprinting=Boolean(p.sprinting&&rawSpeed>1.05)
  const speed=clamp(rawSpeed,0,1.52)
  const walkCycle=Math.sin(p.run)
  const blade=activeMeleeKey(g.run)
  const feel=bladeFeel[blade]
  const phase=Math.min(7,Math.floor(base.progress*8))
  const rev=p.combo===2?-1:1
  const idle=base.pose==='idle'
  const breath=motion?Math.sin(g.t*(idle?2.1:3.6)):0
  const lookYaw=idle&&motion&&Math.sin(g.t*.55)>0.35?Math.sin(g.t*.9)*.22:0
  const drawn=(g.run.activeWeapon!=='sidearm'&&g.run.activeWeapon!=='fists'&&g.run.unlockedBlades.length>0)||((base.pose==='strike'||base.pose==='parry')&&blade!=='fists')?1:0
  const strike=base.pose==='strike'
  const bodyTwist=strike?Math.sin(base.progress*Math.PI)*(base.progress*2-.62)*feel.twist*rev
    :base.pose==='parry'?-.22
    :base.pose==='recoil'?-.16*(1-base.progress)
    :speed*walkCycle*.16
  const victory=g.status==='won'&&p.hp>0?1:0
  return {
    pose:base.pose,
    progress:base.progress,
    down:base.down,
    breath,
    lookYaw,
    drawBias:drawn,
    bodyTwist,
    bladeLift:strike?feel.lift*Math.sin(base.progress*Math.PI):0,
    armLead:strike?feel.reach:1,
    victory,
    moveSpeed:speed,
    walkCycle,
    sprinting
  }
}

export function npcAnim(
  name:string,homeX:number,homeY:number,x:number,y:number,
  t:number,walking:boolean,playerDist:number,motion=true
):NpcAnimState{
  const id=getIdentity(name,Math.abs(Math.round(homeX*3+homeY))%4)
  const seed=actorSeed(name,homeX,homeY)
  const a=motion?t:0
  // Unique phase offset per NPC ensures zero robotic synchronized crowds!
  const breath=motion?Math.sin(a*(1.6+id.pace*.5)+seed*Math.PI*2):0
  const walkCycle=walking?Math.sin(a*(8.4*id.pace)+seed*6.28):0
  const cyclePeriod=id.idleAction==='hammer'?1.4:id.idleAction==='sweep'?2.2:id.idleAction==='mill'?2.6:id.idleAction==='water'?3.1:id.idleAction==='read'?4.4:3.6
  const actionPhase=((a/cyclePeriod)+seed)%1
  const near=playerDist<86
  const greet=near&&!walking&&motion?0.5+0.5*Math.sin(a*3.1+seed*4):near&&!walking?0.5:0
  const actionActive=walking?0:near?0.2:1
  const headYaw=!walking&&!near&&motion?Math.sin(a*.58+seed*12)*.26:0
  const blink=motion&&Math.sin(a*(.78+seed*.28)+seed*29)>.965
  return {
    seed,
    walking,
    walkCycle,
    breath,
    action:id.idleAction,
    actionPhase,
    actionActive,
    greet,
    headYaw,
    blink,
    stoop:id.stoop,
    bounce:id.bounce,
    armSwing:id.armSwing
  }
}

export function bossAnim(e:Enemy,t:number,motion=true):BossAnimState{
  const base=enemyPose(e)
  const phaseIdx=e.boss?Math.max(1,Math.min(3,e.phase||1)):1
  const phaseFlare=e.boss?(phaseIdx-1)*0.5:0
  const phaseUrgency=e.boss?1+(phaseIdx-1)*0.3:1
  const breath=motion&&e.hp>0?Math.sin(t*(3.2*phaseUrgency)+e.x*.04):0
  return {
    ...base,
    phaseFlare,
    phaseUrgency,
    breath
  }
}

// Quantize continuous occupation phase to 8 crisp steps so sprite cache stays bounded.
export const occStep=(state:NpcAnimState)=>Math.floor(state.actionPhase*8)%8
export const greetStep=(state:NpcAnimState)=>state.greet>0.62?1:0
