import type {Spawn,Role} from './data.ts'
import type {Game} from './game.ts'
import {clamp,G,pit} from './physics.ts'
const health:Record<Role,number>={rusher:4,scout:3,guard:7,target:2,turret:5,sentinel:78}
export function makeEnemy([x,role,h=0]:Spawn){
  const y=G-(h||(role==='scout'?90:role==='turret'?122:0))
  return {role,x,y,base:y,dir:-1,hp:health[role],max:health[role],flash:0,wait:.34+x%7*.07,
    warning:0,charge:0,open:0,step:0,target:0,phase:1,active:false,shift:0}
}
export type Enemy=ReturnType<typeof makeEnemy>
export const mid=(e:Enemy)=>e.y-(e.role==='sentinel'?32:15)
export const shielding=(e:Enemy)=>e.role==='guard'&&!e.open
export const armored=(e:Enemy)=>e.role==='sentinel'&&(e.warning>0||e.charge>0||e.shift>0)
export function enemies(g:Game,dt:number){
  const p=g.p
  for(const e of g.foes){
    if(e.hp<=0)continue
    const dx=p.x-e.x,d=Math.abs(dx),boss=e.role==='sentinel'
    if(d>340&&!g.stage.defense&&!boss&&!e.active)continue
    e.active=true
    e.flash=Math.max(0,e.flash-dt);e.open=Math.max(0,e.open-dt)
    if(e.role==='target')continue
    if(boss&&e.shift>0){
      e.shift-=dt
      if(e.shift<=0){
        e.x=p.x>g.stage.width/2?97:g.stage.width-97
        e.dir=Math.sign(p.x-e.x)
        g.fx(e.x,mid(e),'#fac591',30)
        e.step=e.phase-1;e.wait=0
      }
      continue
    }
    if(e.role==='scout')e.y=e.base+Math.sin(g.t*2.5+e.base+e.step)*15
    const walk=(v:number)=>{
      const nx=clamp(e.x+v*dt,23,g.stage.width-23)
      if(!pit(g.stage,nx)||boss||e.role==='scout')e.x=nx
    }
    if(e.charge>0){
      e.charge-=dt;walk(e.dir*(boss?354:275))
      if(d<(boss?32:21)&&Math.abs(mid(e)-(p.y-16))<(boss?39:27))g.hurt(boss?22:14,e.dir)
      if(e.charge<=0)e.open=1.05
      continue
    }
    if(e.warning>0){
      e.warning-=dt
      if(e.warning<=0){
        const angle=Math.atan2(p.y-16-mid(e),p.x-e.x)
        const fan=(size:number,speed:number)=>{
          for(let a=-size;a<=size;a++)g.fire(e.x,mid(e),angle+a*.23,speed,false,boss?16:11)
        }
        if(boss){
          if(e.step%3===0)e.charge=.81
          if(e.step%3===1)fan(e.phase,156+e.phase*8)
          if(e.step%3===2)for(let a=1-e.phase;a<e.phase;a++)g.strikes.push({x:e.target+a*84,t:.45})
          e.wait=1.36-e.phase*.13
        }else if(e.role==='rusher'){e.charge=.46;e.wait=1.22}
        else{
          fan(e.role==='turret'?1:0,e.role==='turret'?185:145)
          e.wait=e.role==='guard'?2.3:1.6
          if(e.role==='guard')e.open=1.25
        }
        e.step++
      }
      continue
    }
    e.dir=Math.sign(dx)||1
    e.wait-=dt*(g.run.hard?1.26:1)
    if(g.stage.defense&&e.role!=='turret'&&e.x>92)walk(e.role==='rusher'?-86:-42)
    else {
      if(e.role==='rusher'&&d>115)walk(e.dir*78)
      if(e.role==='guard'&&d>128)walk(e.dir*36)
      if(e.role==='scout'&&d>157)walk(e.dir*62)
    }
    if(boss){
      if(d>172)walk(e.dir*(32+e.phase*9))
    }
    if(e.wait<=0&&(d<(e.role==='rusher'?130:340)||boss)){
      e.warning=boss?.94-.09*e.phase:e.role==='guard'?.84:.56
      e.target=p.x
    }
  }
}
