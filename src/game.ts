import {fieldwork} from './districts.ts'
import {cycleTime,fallDuration,type Remnant} from './combatMotion.ts'
import type {Stage,Pt,XY} from './data.ts'
import type {Run} from './save.ts'
import type {MeleeKey} from './equipment.ts'
import {move,player,type Input} from './player.ts'
import {combat,type Bolt} from './combat.ts'
import {enemies,spawn,type Enemy} from './enemies.ts'
import {distance,route,angle,slide,visible} from './physics.ts'
import {Camera} from './camera.ts'
import {outside,interior,exterior,inside,exitDoorName,xy,pos,surveyStops,type World} from './world.ts'
import {gardenPlots,parcelSpot,observatoryConsole,watchtowerConsole,localInspects,liveNpcPos,stagePrereqs} from './daily.ts'
import {createFracture,stepFracture,type FractureState} from './fracture.ts'
import {createImpact,stepImpact,type ImpactState} from './impact.ts'

export interface BossShift {role:'warden'|'sentinel';phase:number;t:number;dur:number;x:number;y:number}

export interface SlashFx {x:number;y:number;a:number;r:number;t:number;max:number;blade:MeleeKey;step:number}
export interface ParryFx {x:number;y:number;t:number}
export type FocusAction='door'|'exit'|'stair'|'use'|'find'|'npc'|'water'|'parcel-pick'|'parcel-deliver'|'observe'|'watchtower'|'inspect'|'browse'
type Focus=Pt&{label:string,action:FocusAction,id:string}
export class Game{
  stage:Stage;run:Run;sound:(id:string)=>void
  p;cam:Camera;t=0;shake=0;pulse=0;energy=100;m:World
  points=0;kills=0;rescued=0;gate=100;wave=0;awakening=0
  begun=false;escort?:Pt;follow=0;steer=0;ambushDistance=0
  path:XY[]=[];repath=0;pending:XY[];side='';message='';until=0
  trailOn=true;fractureFx=false;fracture3d=false;impactFrames=true;observePending=false
  fracture:FractureState=createFracture()
  impact:ImpactState=createImpact()
  bossShift:BossShift|null=null
  skipBossShift(){this.bossShift=null}
  survey:ReturnType<typeof surveyStops>=[]
  private guidedStop?:Pt
  status:'active'|'lost'|'won'='active';reason='';assist=false
  foes:Enemy[]=[];boxes:{x:number,y:number,hp:number}[]=[];orbs:Pt[]=[]
  bolts:Bolt[]=[];strikes:{x:number,y:number,t:number}[]=[]
  sparks:{x:number,y:number,vx:number,vy:number,c:string,t:number}[]=[]
  gesture:'water'|'interact'|'pickup'='interact';gestureEnd=0
  fallen:Remnant[]=[];downAge=0;rising=0
  ageRemnants(dt:number){
    if(!this.fallen.length)return
    for(const f of this.fallen)f.age+=dt
    this.fallen=this.fallen.filter(f=>f.age<fallDuration)
  }
  slashFx:SlashFx[]=[];parryFx:ParryFx[]=[]
  roaming=false
  constructor(stage:Stage,run:Run,sound:(id:string)=>void,camera=new Camera()){
    this.stage=stage;this.run=run;this.sound=sound
    this.roaming=Boolean(run.location&&run.location!==(stage.region==='port'?'aven':stage.region))
    const region=this.roaming&&run.location?run.location:stage.region
    this.p=player(...run.spawn,(run.upgrade==='shell'?130:100)+run.finds.length*3)
    this.pending=this.roaming?[]:[...stage.pins||[]]
    this.m=run.room?interior(region,run.room):outside(region)
    // A v2 checkpoint may predate a new fence, stall or riverbank.
    if(!run.room&&['aven','thalos','veyra'].includes(region)&&this.m.solid(this.p.x,this.p.y)){
      search: for(let r=1;r<=120;r++){
        for(let i=0;i<32;i++){
          const x=this.p.x+Math.round(r*Math.cos(i*Math.PI/16))
          const y=this.p.y+Math.round(r*Math.sin(i*Math.PI/16))
          if(!this.m.solid(x,y,9)){this.p.x=x;this.p.y=y;break search}
        }
      }
    }
    if(stage.survey&&!this.roaming)this.survey=surveyStops(outside(stage.region))
    this.boxes=this.roaming?[]:outside(region).boxes.map(([x,y])=>({x,y,hp:3}))
    this.cam=camera
    this.cam.snap(this.p,this.m,this.partner)
  }
  get partner(){return !this.roaming&&this.stage.actor&&!this.stage.fight&&!this.m.room&&this.here?this.center:undefined}
  get center(){return xy(this.stage.at)}
  get timeLeft(){return (this.stage.seconds||0)*(this.run.hard?.85:this.assist?1.5:1)-this.t}
  get here(){return !this.roaming&&this.m.room===(this.stage.room||'')}
  get remaining(){return this.survey.filter(stop=>!this.run.finds.includes(stop.label))}
  get targets():Pt[]{
    const s=this.stage
    const pre=stagePrereqs(s.id,this.run)
    if(pre&&!pre.complete){
      if(this.m.room&&this.m.room!==pre.nextRoom)return [xy(inside)]
      if(!this.m.room&&pre.nextRoom)return [xy(exterior(this.m.door(pre.nextRoom)))]
      return [pre.nextPoint]
    }
    if(this.roaming){
      if(this.m.room)return [xy(inside)]
      const find=this.m.finds.find(f=>!this.run.finds.includes(f.label))
      return [find||{x:this.p.x,y:this.p.y}]
    }
    if(s.survey){
      const stops=this.m.room?this.m.finds.filter(o=>!this.run.finds.includes(o.label)):this.remaining
      if(stops.length)return stops
    }
    if(this.m.room&&!this.here)return [xy(inside)]
    if(!this.here)return [xy(exterior(this.m.door(s.room!)))]
    if(this.foes.length)return this.foes
    if(this.pending.length)return this.pending.map(xy)
    if(this.escort)return [xy(s.escort!)]
    return [this.center]
  }
  get target(){
    const options=this.targets
    if(this.guidedStop&&options.includes(this.guidedStop))return this.guidedStop
    return options.reduce((a,b)=>distance(this.p,a)<distance(this.p,b)?a:b)
  }
  get focus():Focus|undefined{
    const {m,p,stage:s}=this
    const near=(q:Pt,r=33)=>distance(p,q)<r&&visible(m,p,q,1)
    // Prioritize directly adjacent unwatered garden plots over nearby NPC chat.
    if(m.region==='aven'&&!m.room&&!this.foes.length&&!this.escort){
      this.run.watered??=[]
      for(const plot of gardenPlots){
        if(!this.run.watered.includes(plot.id)&&distance(p,plot)<20){
          return {x:plot.x,y:plot.y,label:'Water plant',action:'water',id:plot.id}
        }
      }
    }
    const pre=stagePrereqs(s.id,this.run)
    if(this.here&&!s.relic&&!this.foes.length&&!this.escort&&(!pre||pre.complete)&&(!s.survey||!this.remaining.length)&&(!s.fight||s.escort||s.pins||s.verb)&&near(this.target)){
      return {...this.target,label:s.verb||(s.pins?'Scan':s.escort?'Lead group':s.actor?'Talk to '+s.actor:'Interact'),action:'use',id:s.id}
    }
    if(pre&&!pre.complete&&!this.m.room&&!this.foes.length&&near(xy(s.at),33)){
      return {...xy(s.at),label:'Talk to '+s.actor,action:'use',id:s.id}
    }
    if(m.room&&near(xy(inside)))return {...xy(inside),label:'Go outside',action:'exit',id:m.room}
    if(m.room&&!this.foes.length&&!this.escort){
      for(const st of m.stairs)if(near(st,30))return {x:st.x,y:st.y,label:st.label,action:'stair',id:st.to}
    }
    if(!this.foes.length&&!this.escort){
      // Optional Observatory sky observation (harmless 4-world sweep, no spoilers).
      if(m.region==='aven'&&m.room==='Observatory'&&!this.run.observed&&near(observatoryConsole,42)){
        return {...observatoryConsole,label:'Observe sky',action:'observe',id:'obs'}
      }
      // Optional Watchtower beacon inspection (organic early anomaly report).
      if(m.region==='aven'&&m.room==='Watchtower'&&!this.run.watchtowerChecked&&near(watchtowerConsole,42)){
        return {...watchtowerConsole,label:'Inspect beacon',action:'watchtower',id:'watch'}
      }
      // Small once-only personal & neighborhood inspections inside existing Aven interiors.
      if(m.region==='aven'&&m.room){
        this.run.inspected??=[]
        const item=localInspects.find(x=>x.room===m.room&&!this.run.inspected.includes(x.id))
        if(item&&distance(p,item)<42){
          return {x:item.x,y:item.y,label:item.labelEn,action:'inspect',id:item.id}
        }
      }
      // Optional Aven daily-life morning routine (garden plots & estate parcel delivery).
      if(m.region==='aven'&&!m.room){
        this.run.watered??=[]
        for(const plot of gardenPlots){
          if(!this.run.watered.includes(plot.id)&&distance(p,plot)<30){
            return {x:plot.x,y:plot.y,label:'Water plant',action:'water',id:plot.id}
          }
        }
        if((!this.run.parcel||this.run.parcel==='none')&&distance(p,parcelSpot)<30){
          return {...parcelSpot,label:'Pick up parcel',action:'parcel-pick',id:'parcel'}
        }
        if(this.run.parcel==='carried'){
          for(const name of ['Bram','Tala'] as const){
            const npc=m.npcs.find(n=>n.label===name)
            if(npc&&distance(p,liveNpcPos(npc,this.t,p,false))<36){
              return {x:npc.x,y:npc.y,label:'Deliver parcel to '+name,action:'parcel-deliver',id:name.toLowerCase()}
            }
          }
        }
      }
      for(const o of m.props)if(o.kind==='house'&&near(xy(exterior(o)),29)){
        return {...xy(exterior(o)),label:'Enter '+o.label,action:'door',id:o.label}
      }
      for(const o of m.finds)if(!this.run.finds.includes(o.label)&&near(o)){
        return {...o,label:'Discover '+o.label,action:'find',id:o.label}
      }
      for(const o of m.props)if(o.kind==='stall'&&p.y>=o.y&&p.y<=o.y+26&&Math.abs(p.x-o.x)<o.w/2){
        return {x:o.x,y:o.y,label:'Browse stall',action:'browse',id:o.label}
      }
      for(const o of m.npcs){
        const lp=liveNpcPos(o,this.t,p,false)
        if(distance(p,lp)<34)return {...lp,label:'Talk to '+o.label,action:'npc',id:o.line||('ctx:'+o.label)}
      }
    }
  }
  info(text:string){this.message=text;this.until=this.t+3.3}
  interact(a:Focus){
    this.gesture=a.action==='water'?'water':a.action==='parcel-pick'||a.action==='find'?'pickup':'interact'
    this.gestureEnd=this.t+.72
    const s=this.stage
    if(a.action==='browse'){
      this.sound('inspect')
      this.info('stall.'+a.id)
      return
    }
    if(a.action==='water'){
      this.sound('water')
      this.run.watered??=[]
      if(!this.run.watered.includes(a.id)){
        this.run.watered.push(a.id)
        this.fx(a.x,a.y-8,'#7efaf1',16)
        this.points+=50
        if(this.run.watered.length>=gardenPlots.length){
          this.p.max+=2;this.p.hp=this.p.max;this.run.score+=150
          this.info('Garden watered · +2 max health')
        }else{
          this.info('Plant watered · '+this.run.watered.length+' / '+gardenPlots.length)
        }
      }
      return
    }
    if(a.action==='parcel-pick'){
      this.sound('parcel')
      this.run.parcel='carried'
      this.fx(a.x,a.y-10,'#ffc572',14)
      this.info('Parcel collected · Deliver to Tala or Bram')
      return
    }
    if(a.action==='parcel-deliver'){
      this.sound('parcel')
      const who=a.id==='bram'?'bram':'tala'
      this.run.parcel=who
      this.run.supplies??=[]
      if(who==='bram'){
        if(!this.run.supplies.includes('bakery-flatbread'))this.run.supplies.push('bakery-flatbread')
        this.p.hp=this.p.max
        this.energy=Math.min(100,this.energy+25)
        this.run.score+=200
        this.info('Bram: Warm Flatbread · Full heal & +25 energy')
      }else{
        if(!this.run.supplies.includes('market-ledger'))this.run.supplies.push('market-ledger')
        this.energy=Math.min(100,this.energy+50)
        this.run.score+=250
        this.info('Tala: Dock Ledger · +50 energy & +250 score')
      }
      this.fx(a.x,a.y-12,'#ffc572',22)
      return
    }
    if(a.action==='watchtower'){
      this.sound('get')
      this.run.watchtowerChecked=true
      this.run.supplies??=[]
      if(!this.run.supplies.includes('beacon-sync'))this.run.supplies.push('beacon-sync')
      this.energy=Math.min(100,this.energy+30)
      this.run.score+=180
      this.fx(a.x,a.y-10,'#7efaf1',18)
      this.info('Watchtower: Early echo logged · +30 energy')
      return
    }
    if(a.action==='inspect'){
      const item=localInspects.find(x=>x.id===a.id)
      this.sound('inspect')
      this.run.inspected??=[]
      if(item&&!this.run.inspected.includes(item.id)){
        this.run.inspected.push(item.id)
        this.energy=Math.min(100,this.energy+item.energy)
        this.run.score+=item.score
        this.fx(item.x,item.y-12,'#d4c2ff',12)
        this.info('Note logged: '+item.id)
      }
      return
    }
    if(a.action==='observe'){
      this.sound('get')
      this.observePending=true
      return
    }
    this.sound('get')
    if(a.action==='use'&&a.id==='promise'){
      const pre=stagePrereqs(s.id,this.run)
      if(pre&&!pre.complete){this.info(pre.hint);return}
    }
    if(a.action==='stair'){
      const st=this.m.stairs.find(x=>x.to===a.id)
      if(!st)return
      this.guidedStop=undefined
      this.m=interior(this.m.region,st.to)
      Object.assign(this.p,xy(st.spawn),{dodge:0,dir:st.dir==='up'?0:Math.PI})
      this.bolts=[];this.fallen=[];this.sparks=[];this.orbs=[];this.slashFx=[];this.parryFx=[];this.repath=0
      this.cam.snap(this.p,this.m,this.partner)
      this.info(this.m.room)
    }else if(a.action==='door'||a.action==='exit'){
      this.guidedStop=undefined
      this.m=a.action==='door'?interior(this.m.region,a.id):outside(this.m.region)
      const point=this.m.room?inside:exterior(this.m.door(exitDoorName(a.id)))
      Object.assign(this.p,xy(point),{dodge:0,dir:this.m.room?-Math.PI/2:Math.PI/2})
      this.bolts=[];this.fallen=[];this.sparks=[];this.orbs=[];this.slashFx=[];this.parryFx=[];this.repath=0
      this.cam.snap(this.p,this.m,this.partner)
      this.info(this.m.room||'Back outside')
    }else if(a.action==='find'){
      this.run.finds.push(a.id);this.p.max+=3;this.p.hp=this.p.max;this.run.score+=200
      this.repath=0;this.fx(a.x,a.y-12,'#bf97ff',22)
      this.info(a.id+' · +3 max health')
    }else if(a.action==='npc'){
      const job=fieldwork.find(f=>'work-'+f.name===a.id&&this.m.room===f.room)
      if(job&&this.run.finds.includes(job.site)&&!this.run.supplies.includes(a.id)){
        this.run.supplies.push(a.id);this.run.score+=125;this.energy=Math.min(100,this.energy+25)
        this.sound('inspect')
      }
      if(a.id)this.side=a.id
      else this.info('Local directions · '+this.stage.goal)
    }else if(this.pending.length){
      this.pending=this.pending.filter(q=>distance(a,xy(q))>1)
      this.points+=120;this.repath=0
      if(s.fight)spawn(this,s.fight[this.pending.length%s.fight.length],a)
      else if(!this.pending.length)this.status='won'
    }else if(s.escort){
      this.escort=xy(s.at);this.begun=true
      this.ambushDistance=distance(this.center,xy(s.escort))
      if(s.fight)spawn(this,s.fight[this.wave++],this.center)
    }else if(!s.fight||this.begun)this.status='won'
  }
  fx(x:number,y:number,c:string,count:number){
    for(let i=0;i<count&&this.sparks.length<105;i++)this.sparks.push({x,y,c,vx:(Math.random()-.5)*123,vy:-Math.random()*112+28,t:.14+Math.random()*.34})
  }
  fire(p:Pt,a:number,v:number,good:boolean,damage:number){
    this.bolts.push({x:p.x,y:p.y,vx:v*Math.cos(a),vy:v*Math.sin(a),good,damage,life:good?.86:2.8})
  }
  hurt(amount:number){
    if(this.p.inv||this.bossShift)return
    this.p.hp=Math.max(0,this.p.hp-Math.ceil(amount*(this.run.hard?1.36:this.assist?.5:1)))
    this.p.inv=.82;this.p.hit=.22;this.shake=4;this.fx(this.p.x,this.p.y-14,'#ff7162',9);this.sound('hurt')
    if(!this.p.hp)this.fail('Envoy down')
  }
  fail(reason:string){this.reason=reason;this.status='lost';this.sound('defeat')}
  step(dt:number,i:Input){
    if(this.status!=='active')return
    const s=this.stage,p=this.p
    this.t+=dt;this.shake=Math.max(0,this.shake-dt*22);this.pulse=Math.max(0,this.pulse-dt)
    if(this.awakening){
      this.awakening+=dt
      if(this.awakening>=.52)this.status='won'
      return
    }
    stepFracture(this,dt)
    // Short intentional boss phase transformation (player immune, camera steady, skippable with Q).
    if(this.bossShift){
      this.bossShift.t-=dt
      this.cam.follow(p,this.m,dt,true,Math.sin(this.t*155)*this.shake*.5,this.partner)
      stepImpact(this,dt)
      if(this.bossShift.t<=0)this.bossShift=null
      return
    }
    // Brief impact hit-stop freezes physics only (inputs remain buffered in main.ts!).
    if(stepImpact(this,dt))return
    // Legacy opt-in Fracture hitstop
    if(this.fracture.hitstop>0)return
    this.ageRemnants(dt)
    this.rising=i.held.size||i.press.size||i.mouse?0:Math.max(0,this.rising-dt)
    move(this,i,dt)
    this.cam.follow(p,this.m,dt,this.foes.length>0,Math.sin(this.t*155)*this.shake,this.partner)
    this.repath-=dt
    if(this.repath<=0){
      // A detour around a house or river can make the next stop appear
      // closer. Keep the chosen marker until discovery or a room change.
      if(s.survey)this.guidedStop=this.m.room?undefined:this.target
      this.path=route(this.m,p,this.target)
      this.repath=(!this.foes.length&&!this.escort&&this.path.length>1)?.42:.22
    }
    if(i.press.has('act')){
      const a=this.focus
      if(a)this.interact(a)
    }
    if(this.status!=='active')return
    if(this.here&&s.relic&&i.press.has('burst')&&distance(p,this.center)<80){
      this.awakening=.01;this.sound('burst');return
    }
    if(!this.roaming&&s.fight&&!s.escort&&!s.pins&&!this.begun&&this.here&&distance(p,this.center)<98){
      this.begun=true;spawn(this,s.fight[this.wave++],this.center)
    }
    if(!this.m.room){
      if(!this.roaming&&s.collapse&&Math.floor(this.t/1.64)>Math.floor((this.t-dt)/1.64))this.strikes.push({x:p.x,y:p.y,t:.79})
      enemies(this,dt)
      if(!p.hp)return
      combat(this,i,dt)
      let incoming=false,impact=false
      const cue=(x:number,y:number,remaining:number)=>{
        if(distance(p,{x,y})>310)return
        if(remaining>0&&remaining<=.39&&remaining+dt>.39)incoming=true
        if(remaining<=0&&remaining+dt>0)impact=true
      }
      for(const a of this.strikes){
        a.t-=dt;cue(a.x,a.y,a.t)
        if(a.t<=0&&distance(a,p)<27)this.hurt(21)
      }
      this.strikes=this.strikes.filter(a=>a.t>-.18)
      if(!this.roaming)for(const [x,y] of s.hazards||[]){
        const ph=cycleTime(this.t,x)
        cue(x,y,ph<.8?-ph:3-ph)
        if(ph<.8&&distance({x,y},p)<42)this.hurt(18)
      }
      if(incoming)this.sound('incoming')
      if(impact)this.sound('impact')
      if(!p.hp)return
      if(this.escort){
        const unit=this.escort
        this.follow-=dt
        if(this.follow<=0){
          const next=route(this.m,unit,p)[0]||pos(p)
          this.steer=angle(unit,xy(next));this.follow=.12
        }
        if(distance(unit,p)>26)slide(this.m,unit,Math.cos(this.steer)*dt*103,Math.sin(this.steer)*dt*103)
        if(this.foes.some(e=>distance(e,unit)<37))this.gate-=6*dt
      }
    }
    for(const v of this.sparks){v.x+=v.vx*dt;v.y+=v.vy*dt;v.vy+=345*dt;v.t-=dt}
    this.sparks=this.sparks.filter(v=>v.t>0)
    this.orbs=this.orbs.filter(o=>{
      if(distance(o,p)>30)return true
      p.hp=Math.min(p.max,p.hp+29);this.points+=10;this.fx(o.x,o.y,'#65ffcc',11);this.sound('get')
      return false
    })
    if(this.roaming)return
    if(this.gate<=0)this.fail(this.escort?'Escort overwhelmed':'Gate lost')
    if(s.seconds&&this.timeLeft<=0)this.fail('Missed extraction')
    if(this.status!=='active'||this.foes.length)return
    if(s.pins&&!this.pending.length)this.status='won'
    if(s.ambush&&this.escort&&s.fight?.[this.wave]&&distance(p,xy(s.escort!))>this.ambushDistance*(1-this.wave/s.fight.length))return
    if(this.begun&&s.fight?.[this.wave]){
      spawn(this,s.fight[this.wave++],this.escort||this.center)
    }else if(this.escort){
      if(distance(p,xy(s.escort!))<40&&distance(this.escort,xy(s.escort!))<70)this.status='won'
    }else if(this.begun&&!s.verb)this.status='won'
  }
}
