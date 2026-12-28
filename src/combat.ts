import type {Game} from './game.ts'
import type {Input} from './player.ts'
import {armored,mid,shielding,type Enemy} from './enemies.ts'
import {G} from './physics.ts'
export interface Bolt {x:number;y:number;vx:number;vy:number;good:boolean;damage:number;life:number}
function hit(g:Game,e:Enemy,dmg:number){
  if(e.hp<=0||e.shift>0)return
  if(armored(e)&&dmg!==4&&dmg<10){
    g.fx(e.x,mid(e),'#ffc568',3)
    return
  }
  e.hp-=dmg;e.flash=.088
  if(e.role==='sentinel'&&e.phase<3&&e.hp<=78-26*e.phase){
    e.hp=78-26*e.phase
    e.phase++;e.shift=.46;e.warning=e.charge=0
    g.shake=4;g.fx(e.x,mid(e),'#bf97ff',25);g.sound('burst')
  }
  g.fx(e.x,mid(e),e.hp<=0?'#ff9569':'#fff2cf',e.hp<=0?22:4)
  if(e.hp<=0){
    g.sound('break');g.shake=3;g.points+=100;g.kills++
    if(e.role!=='target'&&g.kills%3===0)g.orbs.push({x:e.x,y:mid(e),heal:true})
  }
}
export function combat(g:Game,i:Input,dt:number){
  const p=g.p
  if(i.press.has('burst')&&g.run.relic&&g.energy>=100){
    g.energy=0;g.pulse=.52;p.inv=1.15;g.sound('burst');g.shake=6
    for(const e of g.foes)if(Math.abs(e.x-p.x)<330)hit(g,e,e.role==='sentinel'?10:12)
    g.bolts=[];g.strikes=[]
  }
  if(i.press.has('strike')&&!p.swing){
    p.swing=.48;g.sound('blade')
    for(const e of g.foes)if(Math.abs(e.x-p.x)<63&&Math.abs(mid(e)-p.y+16)<48){
      if(e.role!=='sentinel')e.charge=0
      e.open=1.3;hit(g,e,e.role==='sentinel'?3:5)
    }
  }
  if((i.held.has('fire')||i.press.has('fire')||i.mouse)&&!p.shot&&!p.dash&&p.swing<.24){
    const y=p.y-17
    let aim= p.dir>0?0:Math.PI
    if(i.mouse){
      aim=Math.atan2(i.mouse.y-y,i.mouse.x+g.cam-p.x)
      p.dir=Math.cos(aim)<0?-1:1
    }else{
      let best=390
      for(const e of g.foes){
        const dx=e.x-p.x,dist=Math.hypot(dx,mid(e)-y)
        if(e.hp>0&&dx*p.dir>=-12&&dist<best){aim=Math.atan2(mid(e)-y,dx);best=dist}
      }
    }
    p.aim=aim;p.shot=.166
    g.fire(p.x,y,aim,478,true,1);g.sound('fire')
  }
  for(const b of g.bolts){
    b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt
    if(!b.good&&p.swing>.23&&Math.hypot(b.x-p.x,b.y-p.y+15)<58){
      b.vx*=-2;b.vy*=-2;b.good=true;b.damage=4;g.points+=35;g.sound('blade')
    }
    for(const box of g.boxes)if(box.hp>0&&Math.abs(box.x-b.x)<15&&b.y>G-31&&b.y<G+1){
      b.life=0;box.hp--;g.fx(box.x,G-14,'#ffbf65',7)
      if(box.hp===0){g.sound('break');g.points+=20;g.orbs.push({x:box.x,y:G-14,heal:true})}
      break
    }
    if(b.life<=0)continue
    if(b.good){
      for(const e of g.foes){
        if(e.hp<=0||Math.abs(b.x-e.x)>(e.role==='sentinel'?20:13)||Math.abs(b.y-mid(e))>(e.role==='sentinel'?32:16))continue
        if(shielding(e)&&b.vx*e.dir<0){
          g.fx(b.x,b.y,'#ffd575',4)
        }else hit(g,e,b.damage)
        b.life=0;break
      }
    }else if(Math.abs(b.x-p.x)<11&&Math.abs(b.y-p.y+16)<18){
      g.hurt(b.damage,Math.sign(b.vx));b.life=0
    }
  }
  g.foes=g.foes.filter(e=>e.hp>0)
  g.bolts=g.bolts.filter(b=>b.life>0)
}
