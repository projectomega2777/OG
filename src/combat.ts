import type {Game} from './game.ts'
import type {Input} from './player.ts'
import {angle,distance,slide,visible} from './physics.ts'
import {armored,shielding,type Enemy} from './enemies.ts'
import {blades,fists,relics,activeMeleeKey,activeMeleeSpec} from './equipment.ts'
import {inResonanceWindow,triggerFractureBreak} from './fracture.ts'
import {emitImpact,type ImpactMotif} from './impact.ts'
export interface Bolt {x:number;y:number;vx:number;vy:number;good:boolean;damage:number;life:number}
const angleDiff=(a:number,b:number)=>{
  let d=(a-b)%(Math.PI*2)
  if(d>Math.PI)d-=Math.PI*2
  if(d<-Math.PI)d+=Math.PI*2
  return Math.abs(d)
}
const markTut=(g:Game,step:string)=>{
  g.run.tutSteps??=[]
  if(!g.run.tutSteps.includes(step))g.run.tutSteps.push(step)
}
function hit(g:Game,e:Enemy,dmg:number,source:'gun'|'blade'|'burst'|'return',knock=0,fromAngle=0,step=1){
  if(e.hp<=0||e.shift>0)return
  if(g.stage.counter&&e.role==='turret'&&source!=='return'){
    g.fx(e.x,e.y-12,'#ffcc73',3);g.sound('clang')
    return
  }
  if(armored(e)&&source!=='burst'&&source!=='return'||shielding(e)&&source==='gun'){
    g.fx(e.x,e.y-15,'#ffc568',3);g.sound('clang');return
  }
  e.hp-=dmg;e.flash=.09;e.reaction=.24
  if(!e.boss&&e.role!=='target'&&e.role!=='turret'&&knock>0){
    slide(g.m,e,Math.cos(fromAngle)*knock,Math.sin(fromAngle)*knock,9)
  }
  const meleeKey=activeMeleeKey(g.run)
  const motif:ImpactMotif=e.role==='warden'?'warden':e.role==='sentinel'?'sentinel'
    :source==='burst'?'relic':source==='return'?'parry':source==='gun'?'sidearm':meleeKey
  let crossedBossPhase=false
  if(e.boss&&e.phase<3&&e.hp<=e.max*(3-e.phase)/3){
    e.hp=e.max*(3-e.phase)/3;e.phase++;e.warning=e.charge=0;e.step=e.phase-1;e.wait=.3
    const dur=e.phase===3?(g.cam.motion?.88:.28):(g.cam.motion?.46:.18)
    e.shift=dur
    g.bossShift={role:e.role as 'warden'|'sentinel',phase:e.phase,t:dur,dur,x:e.x,y:e.y}
    g.shake=e.phase===3?4.5:3.5;g.fx(e.x,e.y-20,e.role==='warden'?'#6ef6f6':'#ff9c6e',28);g.sound('bossPhase')
    emitImpact(g,'bossShift',e.role as 'warden'|'sentinel',e.x,e.y,fromAngle)
    crossedBossPhase=true
  }
  g.fx(e.x,e.y-13,e.hp<=0?'#ff9569':'#fff2cf',e.hp<=0?22:5)
  if(e.hp<=0){
    // A detached drawing snapshot cannot be targeted, block, shoot or score again.
    g.fallen.push({actor:{...e,warning:0,flash:0,release:0,charge:0,reaction:0,open:0,shift:0},age:0})
    g.sound('break');g.shake=2.5;g.points+=100;g.kills++
    emitImpact(g,'knockdown',motif,e.x,e.y,fromAngle)
    if(e.role!=='target'&&g.kills%3===0)g.orbs.push({x:e.x,y:e.y})
  }else if(!crossedBossPhase){
    const kind=source==='burst'?'finisher'
      :source==='return'?'crit'
      :e.boss?'bossHit'
      :source==='blade'&&step===3?'finisher'
      :source==='blade'&&step===2?'heavy'
      :'light'
    emitImpact(g,kind,motif,e.x,e.y,fromAngle)
  }
}
export function combat(g:Game,i:Input,dt:number){
  const p=g.p,bladeKey=activeMeleeKey(g.run),blade=activeMeleeSpec(g.run)
  const power=relics[g.run.loadout.power]
  const sidearmReady=Boolean(g.run.sidearmUnlocked)
  const mouseFire=Boolean(i.mouse)&&sidearmReady&&g.run.activeWeapon==='sidearm'
  const mouseMelee=Boolean(i.mouse)&&!mouseFire
  g.energy=Math.min(100,g.energy+dt*power.charge)
  if(i.press.has('burst')&&g.run.relic&&g.energy>=100){
    g.energy=0;g.pulse=.52;p.inv=1.15;g.sound('burst');g.shake=5
    for(const e of g.foes)if(distance(e,p)<power.radius)hit(g,e,power.damage,'burst',26,angle(p,e))
    g.bolts=[];g.strikes=[]
  }
  if((i.press.has('special')&&!p.swing&&!p.specialCd&&p.stamina>=blade.specialCost)){
    // Unique weapon-specific (or unarmed Palm Breaker) Stamina Special move!
    p.stamina-=blade.specialCost;p.staminaDelay=.35;p.specialCd=.85
    p.swing=blade.cooldown*1.12;p.swingSpan=p.swing;p.combo=3;p.comboTimer=.8;p.squash=.62
    if(i.mouse)p.dir=angle(p,g.cam.aim(i.mouse))
    else{
      const near=g.foes.filter(e=>distance(p,e)<180&&visible(g.m,p,e)).sort((a,b)=>distance(a,p)-distance(b,p))[0]
      if(near)p.dir=angle(p,near)
    }
    g.sound('bladeHeavy');markTut(g,'combo')
    if(bladeKey==='fists'){
      // Palm Breaker: kinetic close-range shockwave that breaks shields & sends foes flying!
      slide(g.m,p,Math.cos(p.dir)*18,Math.sin(p.dir)*18)
      g.shake=3.5;g.parryFx.push({x:p.x+Math.cos(p.dir)*12,y:p.y+Math.sin(p.dir)*12-10,t:.24})
      g.slashFx.push({x:p.x,y:p.y,a:p.dir,r:62,t:.24,max:.24,blade:'fists',step:3})
      g.fx(p.x+Math.cos(p.dir)*14,p.y+Math.sin(p.dir)*14-10,'#fff3d6',14)
      for(const e of g.foes)if(distance(e,p)<62&&visible(g.m,p,e)){
        if(!e.boss)e.charge=0;e.open=2.0
        hit(g,e,5,'blade',34,angle(p,e),3)
      }
    }else if(bladeKey==='pulse'){
      // Arc Wave: piercing short-range crescent projectile!
      g.fire(p,p.dir,290,true,6)
      g.slashFx.push({x:p.x,y:p.y,a:p.dir,r:blade.reach+14,t:.26,max:.26,blade:bladeKey,step:3})
      g.fx(p.x+Math.cos(p.dir)*18,p.y+Math.sin(p.dir)*18-12,'#7efaf1',10)
    }else if(bladeKey==='sabre'){
      // Whirl Cut: full 360-degree sweeping blade ring!
      g.slashFx.push({x:p.x,y:p.y,a:p.dir,r:68,t:.28,max:.28,blade:bladeKey,step:3})
      for(const e of g.foes)if(distance(e,p)<68&&visible(g.m,p,e)){
        if(!e.boss)e.charge=0;e.open=1.4
        hit(g,e,5,'blade',22,angle(p,e),3)
      }
    }else if(bladeKey==='tonfa'){
      // Shock Slam: ground radial breaker wave that opens every shield!
      g.shake=4;g.parryFx.push({x:p.x,y:p.y-10,t:.26})
      g.fx(p.x,p.y-6,'#ffc572',16)
      for(const e of g.foes)if(distance(e,p)<74&&visible(g.m,p,e)){
        if(!e.boss)e.charge=0;e.open=2.2
        hit(g,e,4,'blade',36,angle(p,e),3)
      }
    }else{
      // Skewer Dash: measure piercing line from pre-lunge origin so enemies right in front are hit cleanly!
      const sx=p.x,sy=p.y
      slide(g.m,p,Math.cos(p.dir)*38,Math.sin(p.dir)*38)
      g.slashFx.push({x:sx,y:sy,a:p.dir,r:96,t:.26,max:.26,blade:bladeKey,step:3})
      for(const e of g.foes){
        const d=distance(e,{x:sx,y:sy})
        if(d<96&&angleDiff(angle({x:sx,y:sy},e),p.dir)<=0.55&&visible(g.m,{x:sx,y:sy},e)){
          if(!e.boss)e.charge=0;e.open=1.5
          hit(g,e,7,'blade',24,p.dir,3)
        }
      }
    }
  }else if(i.press.has('heavy')&&!p.swing&&!p.heavyCd&&p.stamina>=blade.heavyCost){
    // Heavy / Guard-Break Strike (L): distinct weapon payoff, opens shields & armor briefly!
    p.stamina-=blade.heavyCost;p.staminaDelay=.28;p.heavyCd=blade.cooldown*1.18
    p.swing=blade.cooldown*1.25;p.swingSpan=p.swing;p.combo=3;p.comboTimer=.95;p.squash=.58
    if(i.mouse)p.dir=angle(p,g.cam.aim(i.mouse))
    else{
      const near=g.foes.filter(e=>distance(p,e)<blade.reach+30&&visible(g.m,p,e)).sort((a,b)=>distance(a,p)-distance(b,p))[0]
      if(near)p.dir=angle(p,near)
    }
    if(bladeKey==='sabre'||bladeKey==='fists')slide(g.m,p,Math.cos(p.dir)*(bladeKey==='fists'?14:18),Math.sin(p.dir)*(bladeKey==='fists'?14:18))
    const reach=bladeKey==='pike'?86:bladeKey==='fists'?50:blade.reach+14
    const dmg=Math.round(blade.damage*blade.heavyMult)
    const knock=bladeKey==='tonfa'?38:bladeKey==='fists'?32:Math.round(blade.knock*1.65)
    g.slashFx.push({x:p.x,y:p.y,a:p.dir,r:reach,t:.26,max:.26,blade:bladeKey,step:3})
    markTut(g,'melee');markTut(g,'combo')
    let hitAny=false
    for(const e of g.foes){
      const d=distance(e,p),inArc=blade.arc>=Math.PI||angleDiff(angle(p,e),p.dir)<=blade.arc/2+.4||d<26
      if(d<reach&&inArc&&visible(g.m,p,e)){
        hitAny=true
        if(!e.boss)e.charge=0
        e.open=Math.max(e.open,bladeKey==='tonfa'?2.4:bladeKey==='fists'?2.1:1.9)
        const tip=('tipBonus' in blade&&blade.tipBonus&&d>=46)?blade.tipBonus:0
        hit(g,e,dmg+tip,'blade',knock,angle(p,e),2)
      }
    }
    g.sound(bladeKey==='fists'?(hitAny?'punchHeavy':'punchMiss'):(hitAny?'bladeHeavy':'swordMiss'))
  }else if((i.press.has('strike')||mouseMelee)&&!p.swing){
    const dodgeCounter=p.dodgeCounterT>0&&!p.dodge
    if(dodgeCounter){p.dodgeCounterT=0;slide(g.m,p,Math.cos(p.dir)*12,Math.sin(p.dir)*12)}
    const step=dodgeCounter?3:p.comboTimer>0?(p.combo%3)+1:1
    p.combo=step;p.comboTimer=.95
    p.swing=step===3?blade.cooldown*.92:blade.cooldown
    p.swingSpan=p.swing
    p.squash=step===3?.52:.28
    const mult=step===3?1.4:step===2?1.15:1
    const reach=blade.reach+(step===3?8:0)+(dodgeCounter?10:0)
    // Aim melee strictly toward cursor when clicking, else auto-orient to closest foe.
    if(i.mouse)p.dir=angle(p,g.cam.aim(i.mouse))
    else{
      const near=g.foes.filter(e=>distance(p,e)<reach+18&&visible(g.m,p,e)).sort((a,b)=>distance(a,p)-distance(b,p))[0]
      if(near)p.dir=angle(p,near)
    }
    markTut(g,'melee')
    if(step>=2)markTut(g,'combo')
    g.slashFx.push({x:p.x,y:p.y,a:p.dir,r:reach,t:.22,max:.22,blade:bladeKey,step})
    let struckAny=false
    for(const e of g.foes){
      const d=distance(e,p),inArc=blade.arc>=Math.PI||angleDiff(angle(p,e),p.dir)<=blade.arc/2+.35||d<24
      if(d<reach&&inArc&&visible(g.m,p,e)){
        struckAny=true
        // Close-range timed parry/riposte against charging rusher or guard!
        if(!e.boss&&e.charge>0&&d<44){
          e.charge=0;e.open=1.75;p.stamina=Math.min(100,p.stamina+30)
          g.parryFx.push({x:e.x,y:e.y-12,t:.26});g.sound('parry');g.points+=35
          emitImpact(g,'parry','parry',e.x,e.y,angle(p,e))
          markTut(g,'parry')
        }else if(!e.boss)e.charge=0
        e.open=Math.max(e.open,bladeKey==='tonfa'?1.65:1.3)
        const tip=('tipBonus' in blade&&blade.tipBonus&&d>=46)?blade.tipBonus:0
        let dmg=Math.round(blade.damage*mult)+(dodgeCounter?1:0)+tip
        if(inResonanceWindow(g.fracture)&&e.role==='warden'&&(step===3||e.open>0)){
          dmg+=3;triggerFractureBreak(g,step===3?'COMBO':'STRIKE')
        }
        hit(g,e,dmg,'blade',blade.knock*(step===3?1.45:1),angle(p,e),dodgeCounter?2:step)
      }
    }
    g.sound(bladeKey==='fists'?(struckAny?(step===3?'punchHeavy':'punchHit'):'punchMiss'):(struckAny?(step===3?'bladeHeavy':'blade'):'swordMiss'))
  }
  // Strict progression gate: Envoy Sidearm / ranged fire cannot be bypassed before unlock!
  if(sidearmReady&&(i.held.has('fire')||i.press.has('fire')||mouseFire)&&!p.shot&&!p.dodge&&p.swing<.34){
    if(i.mouse)p.dir=angle(p,g.cam.aim(i.mouse))
    else{
      const aim=g.foes.filter(e=>distance(p,e)<235&&visible(g.m,p,e)).sort((a,b)=>distance(a,p)-distance(b,p))[0]
      if(aim)p.dir=angle(p,aim)
    }
    markTut(g,'aim')
    p.shot=.19;p.squash=-.22;g.fire(p,p.dir,315,true,1);g.sound('fire')
    g.fx(p.x+Math.cos(p.dir)*13,p.y+Math.sin(p.dir)*13-11,'#7efaf1',2)
  }
  for(const b of g.bolts){
    b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt
    if(g.m.solid(b.x,b.y,1)){b.life=0;continue}
    if(!b.good&&p.swing>0&&distance(b,p)<(bladeKey==='tonfa'?58:49)){
      const elapsed=Math.max(0,(p.combo===3?blade.cooldown*.92:blade.cooldown)-p.swing)
      if(elapsed<blade.reflect+.05){
        b.vx*=-2;b.vy*=-2;b.good=true;b.damage=bladeKey==='tonfa'?7:bladeKey==='fists'?6:5;g.points+=35
        markTut(g,'parry')
        if(inResonanceWindow(g.fracture))triggerFractureBreak(g,'PARRY')
        g.parryFx.push({x:p.x,y:p.y-12,t:.26})
        p.squash=.45;g.fx(b.x,b.y-12,'#b8fffa',14);g.shake=2.4;g.sound('parry')
        emitImpact(g,'parry','parry',b.x,b.y,Math.atan2(b.vy,b.vx))
      }
    }
    for(const box of g.boxes)if(box.hp&&distance(box,b)<14){
      b.life=0;box.hp--;g.fx(box.x,box.y,'#ffbf65',7)
      if(!box.hp){g.sound('break');g.points+=20;g.orbs.push({x:box.x,y:box.y})}
      break
    }
    if(b.life<=0)continue
    if(b.good){
      for(const e of g.foes)if(distance(b,e)<(e.boss?23:13)){
        hit(g,e,b.damage,b.damage>1?'return':'gun',b.damage>1?16:4,Math.atan2(b.vy,b.vx))
        b.life=0;break
      }
    }else if(distance(b,p)<11){g.hurt(b.damage);b.life=0}
  }
  g.foes=g.foes.filter(e=>e.hp>0)
  g.bolts=g.bolts.filter(b=>b.life>0)
  for(const s of g.slashFx)s.t-=dt
  g.slashFx=g.slashFx.filter(s=>s.t>0)
  for(const r of g.parryFx)r.t-=dt
  g.parryFx=g.parryFx.filter(r=>r.t>0)
}
