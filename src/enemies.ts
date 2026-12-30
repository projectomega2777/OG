import type {Pt,Role} from './data.ts'
import type {Game} from './game.ts'
import {angle,distance,route,slide,visible} from './physics.ts'
const roles:Record<string,Role>={r:'rusher',s:'scout',g:'guard',u:'turret',t:'target',W:'warden',B:'sentinel'}
const health:Record<Role,number>={rusher:6,scout:5,guard:10,turret:8,target:2,warden:66,sentinel:93}
export function enemy(code:string,x:number,y:number,index:number){
  const role=roles[code],max=health[role]
  return {role,x,y,hp:max,max,dir:0,flash:0,reaction:0,release:0,stride:0,wait:.62+index*.29,warning:0,charge:0,open:0,step:0,
    phase:1,shift:0,boss:role==='warden'||role==='sentinel',aim:{x,y},reroute:0,steer:0}
}
export type Enemy=ReturnType<typeof enemy>
export const mid=(e:Enemy)=>e.y-(e.boss?29:14)
export const shielding=(e:Enemy)=>e.role==='guard'&&!e.open
export const armored=(e:Enemy)=>e.boss&&(e.shift>0||e.warning>0||e.charge>0)
export function spawn(g:Game,pattern:string,center:Pt){
  for(let j=0;j<pattern.length;j++){
    let x=center.x,y=center.y
    const e=enemy(pattern[j],x,y,j)
    for(let n=0;n<32;n++){
      const a=j*6.28/pattern.length+n*.67+g.wave*1.13
      const radius=(e.boss?122:e.role==='target'?75:107)-(n>18?39:0)
      x=center.x+Math.round(Math.cos(a)*radius)
      y=center.y+Math.round(Math.sin(a)*radius*.77)
      if(!g.m.solid(x,y,15)&&distance(g.p,{x,y})>56&&g.foes.every(f=>distance(f,{x,y})>30))break
    }
    if(g.m.solid(x,y,9)){x=center.x;y=center.y}
    e.x=x;e.y=y;g.foes.push(e);g.fx(x,y-14,'#ff9469',14)
  }
}
export function enemies(g:Game,dt:number){
  for(const e of g.foes){
    const p=g.p,d=distance(e,p),boss=e.boss
    e.release=Math.max(0,e.release-dt);e.reaction=Math.max(0,e.reaction-dt)
    e.flash=Math.max(0,e.flash-dt);e.open=Math.max(0,e.open-dt)
    if(e.role==='target')continue
    if(e.shift>0){e.shift-=dt;continue}
    if(e.charge>0){
      e.charge-=dt;e.stride+=dt*24
      slide(g.m,e,Math.cos(e.dir)*dt*300,Math.sin(e.dir)*dt*300)
      if(d<(boss?26:17))g.hurt(boss?22:15)
      if(e.charge<=0)e.open=1.12
      continue
    }
    if(e.warning>0){
      e.warning-=dt
      if(e.warning<=0){
        if(e.role==='rusher'||boss&&e.step%3===0)e.charge=boss?.62:.43
        else if(boss&&e.step%3===2){
          for(let k=1-e.phase;k<e.phase;k++)g.strikes.push({x:e.aim.x+k*45,y:e.aim.y,t:.56})
        }else{
          const fan=boss?e.phase+1:e.role==='turret'?1:0
          for(let a=-fan;a<=fan;a++)g.fire(e,e.dir+a*.245,boss?164:130,false,boss?15:11)
          if(e.role==='guard')e.open=1.4
        }
        e.release=.26
        e.step++;e.wait=boss?1.38-e.phase*.13:e.role==='guard'?2.25:1.7
      }
      continue
    }
    e.wait-=dt*(g.run.hard?1.25:1);e.reroute-=dt
    e.dir=angle(e,p)
    const rush=e.role==='rusher',canSee=visible(g.m,e,p,4)
    let v=boss?40:rush?64:e.role==='guard'?35:50,a=e.dir
    if(!canSee){
      if(e.reroute<=0){
        const [x,y]=route(g.m,e,p)[0]||[p.x,p.y]
        e.steer=angle(e,{x,y});e.reroute=.25
      }
      a=e.steer
    }else if(e.role==='scout'&&d<130)a+=e.step%2?1.78:-1.78
    else if(d<(rush?81:boss?94:117))v=0
    if(g.stage.guard&&e.role!=='turret'&&distance(e,g.center)>20&&visible(g.m,e,g.center,7)){
      a=angle(e,g.center);v=33
    }
    if(e.role!=='turret'){
      e.stride+=dt*v*.18
      slide(g.m,e,Math.cos(a)*dt*v,Math.sin(a)*dt*v)
    }
    if(e.wait<=0&&canSee&&d<(rush?114:boss?233:202)){
      e.warning=boss?.95-e.phase*.09:rush?.46:.71
      e.aim={x:p.x,y:p.y}
    }
    if(g.stage.guard&&distance(e,g.center)<46)g.gate-=7*dt
  }
}
