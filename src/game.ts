import type {Stage} from './data.ts'
import {reinforcements} from './missions.ts'
import type {Run} from './save.ts'
import {move,player,type Input} from './player.ts'
import {combat,type Bolt} from './combat.ts'
import {enemies,makeEnemy} from './enemies.ts'
import {G,W,clamp,platforms,hazard} from './physics.ts'
export type Sound=(id:string)=>void
export class Game{
  stage:Stage;run:Run;sound:Sound
  p=player(100);t=0;cam=0;shake=0;pulse=0;energy=100
  task=0;points=0;kills=0;rescued=0;escortX=0;gate=100
  wave=0;awakening=0
  get edge(){return this.stage.collapse?Math.max(-100,(this.t-3.5)*this.stage.width/(this.timeLeft+this.t-3)):-100}
  status:'active'|'lost'|'won'='active';reason='';assist=false
  foes;boxes;rails;orbs
  bolts:Bolt[]=[];strikes:{x:number,t:number}[]=[]
  sparks:{x:number,y:number,vx:number,vy:number,c:string,t:number}[]=[]
  constructor(stage:Stage,run:Run,sound:Sound){
    this.stage=stage;this.run=run;this.sound=sound
    this.p=player(run.upgrade==='shell'?130:100)
    this.foes=(stage.foes||[]).map(makeEnemy)
    this.boxes=(stage.boxes||[]).map(x=>({x,hp:3}))
    this.rails=platforms(stage)
    this.orbs=(stage.shards||[]).map(([x,y])=>({x,y:G-y,heal:false}))
  }
  fx(x:number,y:number,c:string,count:number){
    for(let i=0;i<count&&this.sparks.length<125;i++)this.sparks.push({x,y,c,vx:(Math.random()-.5)*155,vy:-Math.random()*129+30,t:.15+Math.random()*.34})
  }
  fire(x:number,y:number,a:number,v:number,good:boolean,damage:number){
    this.bolts.push({x,y,vx:v*Math.cos(a),vy:v*Math.sin(a),good,damage,life:good?.93:3.6})
  }
  hurt(amount:number,dir:number){
    if(this.p.inv)return
    this.p.hp=Math.max(0,this.p.hp-Math.ceil(amount*(this.run.hard?1.42:this.assist?.5:1)))
    this.p.inv=.91;this.p.hit=.28;this.p.vx=dir*190;this.shake=4
    this.fx(this.p.x,this.p.y-14,'#ff7162',9);this.sound('hurt')
    if(!this.p.hp)this.fail('Envoy down')
  }
  fail(reason:string){this.reason=reason;this.status='lost'}
  get timeLeft(){return (this.stage.seconds||0)*(this.run.hard?.82:this.assist?1.5:1)-this.t}
  get next(){return this.stage.tasks?.[this.task]}
  get ready(){return !!this.next&&Math.abs(this.next[0]-this.p.x)<50&&Math.abs(this.p.y-G+(this.next[3]||0))<50}
  get enemyGoal(){return this.stage.clear&&this.foes.length?this.foes.reduce((a,b)=>Math.abs(a.x-this.p.x)<Math.abs(b.x-this.p.x)?a:b):null}
  get target(){return this.next?.[0]??this.enemyGoal?.x??(this.stage.width-45)}
  step(dt:number,i:Input){
    if(this.status!=='active')return
    const s=this.stage,p=this.p
    if(s.relic){
      if(this.awakening>0){
        this.awakening+=dt
        if(this.awakening>.53)this.status='won'
      }else if(i.press.has('burst')){
        this.awakening=.01;this.foes=[];this.sound('burst');this.points+=500
      }
      return
    }
    this.t+=dt;this.shake=Math.max(0,this.shake-dt*22);this.pulse=Math.max(0,this.pulse-dt)
    this.energy=Math.min(100,this.energy+dt*3.6)
    for(const r of this.rails)if(r.timer>0){r.timer+=dt;if(r.timer>3.2)r.timer=0}
    move(this,i,dt)
    this.cam+=(clamp(p.x-218+p.dir*26,0,s.width-W)-this.cam)*Math.min(1,dt*6.5)
    enemies(this,dt);combat(this,i,dt)
    if(this.edge>p.x)this.fail('Caught in the collapse')
    if(!this.foes.length&&s.reinforce?.[this.wave]){
      this.foes=reinforcements(s.reinforce[this.wave++]).map(makeEnemy)
      this.fx(this.foes[0].x,G-25,'#ffaa75',14)
    }
    for(const a of this.strikes){
      a.t-=dt
      if(a.t<=0&&Math.abs(p.x-a.x)<26)this.hurt(19,1)
    }
    this.strikes=this.strikes.filter(a=>a.t>-.24)
    for(const [x,type] of s.hazards||[]){
      if(hazard(type,this.t,x)==='hot'&&Math.abs(p.x-x)<17&&(type==='beam'||(type==='vent'?p.y>G-49:p.y<G-28)))this.hurt(15,p.dir)
    }
    for(const v of this.sparks){v.x+=v.vx*dt;v.y+=v.vy*dt;v.vy+=345*dt;v.t-=dt}
    this.sparks=this.sparks.filter(v=>v.t>0)
    this.orbs=this.orbs.filter(o=>{
      const d=Math.hypot(p.x-o.x,p.y-16-o.y)
      if(d>35)return true
      if(o.heal)p.hp=Math.min(p.max,p.hp+26)
      this.points+=o.heal?10:75;this.fx(o.x,o.y,o.heal?'#65ffcc':'#ffd481',11);this.sound('get')
      return false
    })
    if(this.ready&&i.press.has('act')){
      this.sound('get');this.task++;this.points+=150;this.fx(p.x,p.y-18,'#79fff6',19)
      if(s.escort){this.escortX=p.x;this.rescued++}
      if(s.rescue&&this.task<=s.rescue)this.rescued++
    }
    if(s.escort&&this.task){
      const gap=p.x-this.escortX
      this.escortX+=clamp(gap-38,-145*dt,165*dt)
      if(this.foes.some(e=>Math.abs(e.x-this.escortX)<44))this.gate-=14*dt
    }
    if(s.defense)for(const e of this.foes)if(e.active&&e.x<150)this.gate-=6*dt
    if(this.gate<=0)this.fail(s.escort?'Escort overwhelmed':'Evacuation gate lost')
    if(s.seconds&&this.timeLeft<=0)this.fail('Missed extraction')
    if(this.status!=='active'||this.next||this.enemyGoal)return
    if((s.tasks&&!s.escort&&!s.clear)||s.defense||s.id==='sentinel'||(p.x>s.width-55&&p.on&&(!s.escort||this.escortX>s.width-136)))this.status='won'
  }
}
