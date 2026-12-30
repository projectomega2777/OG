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
  // Soft pack-pressure limiter prevents simultaneous unavoidable melee/bolt spam
  const activeWindups=g.foes.filter(f=>!f.boss&&(f.warning>0||f.charge>0)).length
  for(const e of g.foes){
    const p=g.p,d=distance(e,p),boss=e.boss
    e.release=Math.max(0,e.release-dt);e.reaction=Math.max(0,e.reaction-dt)
    e.flash=Math.max(0,e.flash-dt);e.open=Math.max(0,e.open-dt)
    if(e.role==='target')continue
    if(e.shift>0){e.shift-=dt;continue}
    if(e.charge>0){
      e.charge-=dt;e.stride+=dt*24
      const prevX=e.x,prevY=e.y
      slide(g.m,e,Math.cos(e.dir)*dt*(boss?315:300),Math.sin(e.dir)*dt*(boss?315:300))
      if(d<(boss?26:17))g.hurt(boss?22:15)
      // Rusher hitting a wall staggers briefly for a fair counter window
      if(!boss&&Math.hypot(e.x-prevX,e.y-prevY)<dt*80){e.charge=0;e.open=1.2;e.reaction=.26;continue}
      if(e.charge<=0){
        if(boss&&e.phase===3){
          // Signature Phase 3 follow-up volley right out of the dash!
          const fan=e.role==='sentinel'?4:3
          for(let a=-fan;a<=fan;a++)g.fire(e,angle(e,p)+a*.21,e.role==='sentinel'?174:166,false,15)
          e.open=.95
        }else{
          e.open=boss?1.08:1.05
        }
      }
      continue
    }
    if(e.warning>0){
      e.warning-=dt
      if(e.warning<=0){
        if(e.role==='rusher'||(boss&&e.step%3===0)){
          e.charge=boss?.64:.43
        }else if(boss&&e.step%3===2){
          // Escalating Phase 2/3 strike patterns (no HP inflation!)
          const spread=e.role==='sentinel'&&e.phase===3?2:e.phase
          for(let k=1-spread;k<spread;k++)g.strikes.push({x:e.aim.x+k*45,y:e.aim.y,t:.58})
          if(e.phase===3){
            // Cross-ring flanking strikes on Warden/Sentinel Phase 3
            g.strikes.push({x:e.aim.x,y:e.aim.y-46,t:.68},{x:e.aim.x,y:e.aim.y+46,t:.68})
          }
        }else{
          const fan=boss?(e.role==='sentinel'&&e.phase===3?4:e.phase+1):e.role==='turret'?(e.step%2===0?1:0):0
          const spd=boss?164+e.phase*10:e.role==='turret'?145:130
          for(let a=-fan;a<=fan;a++)g.fire(e,e.dir+a*.24,spd,false,boss?15:11)
          if(e.role==='guard')e.open=1.35
          if(boss&&e.phase>=2&&e.step%2===1){
            // Quick double-beat rhythm in Phase 2/3
            g.fire(e,e.dir-.14,spd+24,false,13)
            g.fire(e,e.dir+.14,spd+24,false,13)
          }
        }
        e.release=.26
        e.step++
        e.wait=boss?(1.32-e.phase*.15)*(g.run.hard?.86:1):e.role==='guard'?2.15:e.role==='scout'?1.55:1.65
      }
      continue
    }
    e.wait-=dt*(g.run.hard?1.25:1);e.reroute-=dt
    e.dir=angle(e,p)
    const rush=e.role==='rusher',canSee=visible(g.m,e,p,4)
    let v=boss?42+e.phase*4:rush?66:e.role==='guard'?36:52,a=e.dir
    // Scout reactive sidestep when player swings dangerously close!
    if(e.role==='scout'&&canSee&&d<72&&g.p.swing>0&&e.reaction<=0&&e.wait<1.1){
      const side=e.step%2?Math.PI/2:-Math.PI/2
      slide(g.m,e,Math.cos(e.dir+side)*dt*195,Math.sin(e.dir+side)*dt*195)
    }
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
    // Strict visibility check (never attack through walls!) + soft pack-pressure throttle
    const packReady=boss||activeWindups<2
    if(e.wait<=0&&canSee&&packReady&&d<(rush?118:boss?240:202)){
      e.warning=boss?.92-e.phase*.1:rush?.46:.71
      e.aim={x:p.x,y:p.y}
    }else if(e.wait<=0&&!packReady){
      e.wait=0.22
    }
    if(g.stage.guard&&distance(e,g.center)<46)g.gate-=7*dt
  }
}
