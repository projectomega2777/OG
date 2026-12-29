import type {Game} from './game.ts'
import type {Input} from './player.ts'
import {angle,distance,visible} from './physics.ts'
import {armored,shielding,type Enemy} from './enemies.ts'
import {blades,relics} from './equipment.ts'
export interface Bolt {x:number;y:number;vx:number;vy:number;good:boolean;damage:number;life:number}
function hit(g:Game,e:Enemy,dmg:number,source:'gun'|'blade'|'burst'|'return'){
  if(e.hp<=0||e.shift>0)return
  if(g.stage.counter&&e.role==='turret'&&source!=='return'){
    g.fx(e.x,e.y-12,'#ffcc73',3)
    return
  }
  if(armored(e)&&source!=='burst'&&source!=='return'||shielding(e)&&source==='gun'){
    g.fx(e.x,e.y-15,'#ffc568',3);return
  }
  e.hp-=dmg;e.flash=.08
  if(e.boss&&e.phase<3&&e.hp<=e.max*(3-e.phase)/3){
    e.hp=e.max*(3-e.phase)/3;e.phase++;e.shift=.56;e.warning=e.charge=0;e.step=e.phase-1;e.wait=.3
    g.shake=4;g.fx(e.x,e.y-20,'#bf97ff',25);g.sound('burst')
  }
  g.fx(e.x,e.y-13,e.hp<=0?'#ff9569':'#fff2cf',e.hp<=0?22:4)
  if(e.hp<=0){
    g.sound('break');g.shake=2;g.points+=100;g.kills++
    if(e.role!=='target'&&g.kills%3===0)g.orbs.push({x:e.x,y:e.y})
  }
}
export function combat(g:Game,i:Input,dt:number){
  const p=g.p,blade=blades[g.run.loadout.blade],power=relics[g.run.loadout.power]
  g.energy=Math.min(100,g.energy+dt*power.charge)
  if(i.press.has('burst')&&g.run.relic&&g.energy>=100){
    g.energy=0;g.pulse=.52;p.inv=1.15;g.sound('burst');g.shake=5
    for(const e of g.foes)if(distance(e,p)<power.radius)hit(g,e,power.damage,'burst')
    g.bolts=[];g.strikes=[]
  }
  if(i.press.has('strike')&&!p.swing){
    p.swing=blade.cooldown;g.sound('blade')
    for(const e of g.foes)if(distance(e,p)<blade.reach&&visible(g.m,p,e)){
      if(!e.boss)e.charge=0
      e.open=1.3;hit(g,e,blade.damage,'blade')
    }
  }
  if((i.held.has('fire')||i.press.has('fire')||i.mouse)&&!p.shot&&!p.dodge&&p.swing<.32){
    if(i.mouse)p.dir=angle(p,{x:i.mouse.x+g.cam.x,y:i.mouse.y+g.cam.y+13})
    else{
      const aim=g.foes.filter(e=>distance(p,e)<235&&visible(g.m,p,e)).sort((a,b)=>distance(a,p)-distance(b,p))[0]
      if(aim)p.dir=angle(p,aim)
    }
    p.shot=.19;g.fire(p,p.dir,315,true,1);g.sound('fire')
  }
  for(const b of g.bolts){
    b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt
    if(g.m.solid(b.x,b.y,1)){b.life=0;continue}
    if(!b.good&&p.swing>blade.cooldown-blade.reflect&&distance(b,p)<49){
      b.vx*=-2;b.vy*=-2;b.good=true;b.damage=5;g.points+=35;g.sound('blade')
    }
    for(const box of g.boxes)if(box.hp&&distance(box,b)<14){
      b.life=0;box.hp--;g.fx(box.x,box.y,'#ffbf65',7)
      if(!box.hp){g.sound('break');g.points+=20;g.orbs.push({x:box.x,y:box.y})}
      break
    }
    if(b.life<=0)continue
    if(b.good){
      for(const e of g.foes)if(distance(b,e)<(e.boss?23:13)){
        hit(g,e,b.damage,b.damage>1?'return':'gun');b.life=0;break
      }
    }else if(distance(b,p)<11){g.hurt(b.damage);b.life=0}
  }
  g.foes=g.foes.filter(e=>e.hp>0)
  g.bolts=g.bolts.filter(b=>b.life>0)
}
