import {cross3,norm3,sub3,type Vec3 as V} from './math3d.ts'
import {activeMeleeKey,type WeaponSlot} from './equipment.ts'
import {heroAnim} from './anim.ts'
import type {Game} from './game.ts'

type Buffer={push:(x:number,y:number,z:number,nx:number,ny:number,nz:number,u:number,v:number,c:V)=>void}
const up:V=[0,1,0],east:V=[1,0,0],forward:V=[0,0,1]
const at=(o:V,a:V,t:number):V=>[o[0]+a[0]*t,o[1]+a[1]*t,o[2]+a[2]*t]
const tint=(rgb:number):V=>[(rgb>>16)/255,((rgb>>8)&255)/255,(rgb&255)/255]
const steel=0x94a2be,ice=0xe6efff,carbon=0x232036,leather=0x523744,brass=0xe5a459,iris=0x5cfff1
const corners=[[-1,-.52],[-.52,-1],[.52,-1],[1,-.52],[1,.52],[.52,1],[-.52,1],[-1,.52]]
// All joints and weapon sockets are expressed in one right/up/forward frame. A bevelled
// section follows the *endpoints*, so changing elbow or knee angles cannot open a seam.
export class Rig {
  lit:Buffer;glow:Buffer;origin:V;cs:number;sn:number
  constructor(lit:Buffer,glow:Buffer,origin:V,yaw:number){
    this.lit=lit;this.glow=glow;this.origin=origin;this.cs=Math.cos(yaw);this.sn=Math.sin(yaw)
  }
  world(v:V):V{return [-this.sn*v[0]+this.cs*v[2],v[1],this.cs*v[0]+this.sn*v[2]]}
  tube(a:V,b:V,w:number,h:number,color:number,tip=1,axis:V=east,light=false){
    const dir=norm3(sub3(b,a))
    const y=norm3(cross3(dir,Math.abs(dir[0]*axis[0]+dir[1]*axis[1]+dir[2]*axis[2])>.98?up:axis))
    const x=norm3(cross3(y,dir)),buf=light?this.glow:this.lit,c=tint(color)
    const ring=(o:V,s:number)=>corners.map(([u,v])=>at(at(this.origin,o,1),this.world(at(at([0,0,0],x,u*w*s*.5),y,v*h*s*.5)),1))
    const A=ring(this.world(a),1),B=ring(this.world(b),tip)
    const tri=(p:V,q:V,r:V,n:V,f=0)=>{
      buf.push(...p,...n,0,1-f,c);buf.push(...q,...n,1-f,1,c);buf.push(...r,...n,1,0,c)
    }
    const cap=this.world(dir),back=at([0,0,0],cap,-1)
    for(let i=0;i<8;i++){
      const j=(i+1)%8,n=norm3(cross3(sub3(B[i],A[i]),sub3(A[j],A[i])))
      tri(A[i],A[j],B[j],n);tri(B[j],B[i],A[i],n,1)
      if(i>0&&i<7){tri(A[0],A[i],A[j],back);tri(B[0],B[i],B[j],cap)}
    }
  }
  glove(elbow:V,palm:V,side:number,size:number,weapon:WeaponSlot){
    const s=size,dir=norm3(sub3(palm,elbow)),wrist=at(palm,dir,-1.12*s)
    const segment=(a:number,b:number,r:number,c:number,r2=r)=>{
      this.tube(at(wrist,dir,a*s),at(wrist,dir,b*s),r*s,r*s,c,r2/r)
    }
    this.tube(elbow,wrist,2.78*s,2.72*s,0x49375e,.7)
    segment(-2.32,-2.14,2.34,0x29263c,2.37)
    segment(-2.10,-1.93,2.39,0x655678,2.4)
    segment(-1.94,-1.22,2.44,0x756192,2.29)
    segment(-1.3,-1.04,2.47,steel)
    segment(-1.08,-.27,2.39,0x302b46,2.25)
    segment(-.44,-.16,2.34,brass)
    segment(-.24,.58,2.04,carbon)
    const p=(x:number,y:number,z:number):V=>[palm[0]+side*s*x,palm[1]+s*y,palm[2]+s*z]
    if(side<0){
      const top=norm3(at(at([0,0,0],up,1),dir,-dir[1]))
      const center=at(at(wrist,dir,-.7*s),top,1.13*s)
      this.tube(at(center,top,-.32*s),at(center,top,.09*s),1.62*s,1.48*s,steel,.93)
      this.tube(center,at(center,top,.19*s),1.38*s,1.22*s,carbon,.86)
      this.tube(at(center,top,.16*s),at(center,top,.37*s),1.05*s,.84*s,iris,.58,east,true)
    }
    // Angled metacarpal pad, four curled finger stalls, raised knuckle shells and folded thumb.
    this.tube(p(.05,-.26,-.68),p(.03,.22,.48),2.31*s,2.09*s,carbon,1.06)
    this.tube(p(.08,-.45,-.97),p(.04,.62,-.69),1.94*s,.67*s,0x584770,.94)
    this.tube(p(.04,.04,-1.01),p(.04,.19,-1.00),1.59*s,.22*s,steel)
    for(let i=0;i<4;i++){
      const x=(i-1.5)*.562,y=1.04-.105*Math.abs(i-1)-.13*(i===3?1:0)
      this.tube(p(x,y-.41,-.74),p(x,y,.32),.56*s,.76*s,0x392e47,.96)
      this.tube(p(x,y-.27,-.58),p(x,y+.04,.10),.48*s,.73*s,i===3?0x846878:0xa397ad,.85)
      this.tube(p(x,y,.25),p(x*.96,.38,.84),.57*s,.7*s,leather,.9)
      this.tube(p(x*.96,.4,.83),p(x*.89,-.3,.81),.52*s,.63*s,0x372836,.84)
    }
    this.tube(p(-.88,-.54,-.15),p(-1.2,.45,.08),.89*s,.97*s,0x74515a,.89)
    this.tube(p(-1.2,.4,.06),p(-.78,.64,.57),.73*s,.84*s,leather,.92)
    if(weapon==='fists')this.tube(p(-.74,-.39,.7),p(.65,-.46,.69),.74*s,.85*s,leather)
  }
  weapon(slot:WeaponSlot,o:V,direction:V,side:number,s:number){
    if(slot==='fists')return
    const a=norm3(direction),f=norm3(cross3(east,a)),r=cross3(a,f)
    const p=(t:number,x=0,y=0)=>at(at(at(o,a,t*s),r,x*s),f,y*s)
    const rail=(t:number,b:number,w:number,h:number,c:number,k=1,x=0,y=0,end=x,l=false)=>
      this.tube(p(t,x,y),p(b,end,y),w*s,h*s,c,k,r,l)
    const trim=(t:number,b:number,w:number,c:number)=>rail(t,b,w,w,c)
    if(slot==='sidearm'){
      this.tube(o,at(o,forward,4*s),1.35*s,1.45*s,steel);return
    }
    const hue=slot==='sabre'?0xc996ff:slot==='pike'||side<0?0xffbd58:iris
    if(slot==='tonfa'){
      const off=side*1.86
      this.tube(p(0),p(0,off),.81*s,.84*s,brass)
      rail(-3.85,6.5,1.32,1.2,carbon,.83,off)
      rail(-3.8,6.5,.45,.58,steel,1,off,-.44)
      for(const t of [-3.81,-1.2,1.3,5.2,6.38])rail(t,t+.28,1.43,1.4,t===5.2?brass:steel,1,off)
      rail(5.46,6.39,1.3,1.32,hue,1,off,0,off,true)
      rail(6.65,7,1.2,1.16,carbon,.78,off)
      return
    }
    const pole=slot==='pike',curve=slot==='sabre'
    trim(pole?-4.1:-2.7,pole?16:2.3,pole?.79:.86,pole?0x784938:leather)
    for(let i=-5;i<(pole?25:5);i++)trim(i*.47,i*.47+.15,pole?.84:.94,i%3?0x302536:0xac7763)
    trim(-3,-2.49,1.13,brass)
    if(pole){
      trim(11.6,15.4,1.0,steel);trim(14.2,15.48,1.47,brass)
      rail(15.4,17,1.52,.83,steel,1.85)
      rail(16.88,23.3,2.81,1.12,ice,.015)
      rail(15.4,21.4,1.1,1.35,brass,.22)
      rail(15.6,20.8,.46,1.41,hue,.25,0,0,0,true)
      for(const i of [-1,1])rail(14.1,17.5,.58,.78,brass,.2,i*.78,0,i*1.93)
      return
    }
    trim(1.44,2,1.35,brass)
    this.tube(p(1.99,-2.4),p(2.12,2.54),.81*s,.84*s,curve?brass:steel,.86,a)
    if(curve){
      this.tube(p(2,2.41),p(-1.88,1.94),.5*s,.59*s,brass)
      this.tube(p(-1.88,1.94),p(-2.72),.53*s,.65*s,brass)
    }else for(const i of [-1,1])rail(1.83,2.87,.66,.71,ice,.64,i*2.19,0,i*2.64)
    trim(1.7,2.87,1.51,curve?brass:carbon)
    rail(1.88,2.58,.74,1.66,hue,1,0,0,0,true)
    // Swept sabre and straight fuller share the exact grip axis. Each edge has its own bevel.
    const sections=curve?[2.7,6,9,12,14,16]:[2.7,4.35,13.7,16.4]
    const offset=(t:number)=>curve?-Math.pow((t-2.7)/13,2.5)*2.46:0
    for(let i=1;i<sections.length;i++){
      const b=sections[i],t=sections[i-1],x=offset(t),end=offset(b)
      const tip=i===sections.length-1,scale=tip?.018:1,w=curve?1.46:1.81
      const e=end+(tip?-.36:0)
      rail(t,b,w,.54,steel,scale,x,0,e)
      rail(t,b,w*.62,.68,curve?0x706493:0x475572,scale,x+.07,0,e+.07*scale)
      rail(t,b,w*.22,.35,ice,scale,x-w*.44,0,e-w*.44*scale)
      rail(t,b,w*.14,.74,hue,scale,x+.11,0,e+.11*scale,true)
    }
  }
}

export function firstPerson(g:Game,lit:Buffer,light:Buffer,motion:boolean){
  const rig=new Rig(lit,light,[0,0,0],-Math.PI/2),p=g.p,anim=heroAnim(g,motion)
  const slot=g.run.activeWeapon==='sidearm'&&g.run.sidearmUnlocked?'sidearm':activeMeleeKey(g.run)
  const {pose,progress:t}=anim,comfort=!motion||g.cam.comfort3d
  const step=comfort?0:anim.moveSpeed*Math.sin(p.run)*.34
  const swing=pose==='strike'?Math.sin(Math.PI*Math.pow(t,.62)):0
  const parry=pose==='parry'?Math.sin(Math.PI*t):0,roll=pose==='dodge'?Math.sin(Math.PI*t):0
  const flinch=pose==='hit'?Math.sin(Math.PI*t):0,land=pose==='stop'?Math.sin(Math.PI*t):0
  const bob=comfort?0:anim.breath*.075+Math.abs(step)*.39-.37*land-.52*flinch
  const pole=slot==='pike',blade=slot==='sabre'||slot==='pulse',rev=p.combo===2?-1:1
  const thrust=at([4.9,-4.4+bob,9.4],[-.18,.12,1],swing*4)
  const axis=norm3([-.55,.36+parry*.24,.96])
  for(const s of [-1,1]){
    const primary=s>0,armed=primary||slot==='tonfa',strike=s===rev?swing:0
    const drive=blade?(primary?swing:0):strike
    const carry=comfort?0:Math.min(1,Math.max(0,(anim.moveSpeed-1)*2))
    const dy=bob+s*step*.58-roll*1.22-.48*carry+drive*(rev===-1?-.51:.14)
    const wrist:V=pole?at(thrust,axis,primary?0:5.5):
      [s*(5.68+.26*s*step-parry*1.45-drive*(blade?4.92:4.53)), -3.72+dy+drive*2.64+parry*1.35-(armed?0:.76),
       11.1-s*step+drive*(blade?2.7:6.3)+parry*.5]
    const elbow:V=pole&&!primary?[-3.9,-7.4+dy*.35,7.9+swing*1.8]:[s*(8.55+roll*.55-drive*.89),-8.9+dy*.4+drive*.72,3.92+drive*.65]
    rig.glove(elbow,wrist,s,1.04,slot)
    if(!armed)continue
    const aim:V=pole?axis:slot==='tonfa'?[s*.05,.53+drive*.1,1]:
      [-.12+rev*drive*1.65-parry*.98,.98-drive*.63,.61+drive*.5]
    rig.weapon(slot,wrist,aim,s,1)
  }
}
