import type {ImpactEvent} from './impact.ts'
import type {Game} from './game.ts'

type Color=[number,number,number]
interface Batch{
  push(x:number,h:number,z:number,nx:number,ny:number,nz:number,u:number,v:number,col:Color):void
  diamond(x:number,h:number,z:number,r:number,col:Color):void
}
export function cinematicLevel(pack:string,active:boolean,enabled:boolean,motion:boolean,quality:number){
  return pack==='realistic'&&active&&enabled&&motion?Math.max(0,Math.min(2,quality)):0
}

// Segmented crests taper at both ends and travel around a vertical wave front.
// Warnings keep their solid ground boundary. These ribbons add height only.
export function crest(b:Batch,x:number,z:number,y:number,r:number,phase:number,
  lobes:number,lift:number,width:number,col:Color){
  const count=lobes*8
  const point=(i:number,outer:boolean)=>{
    const f=i/count,a=f*Math.PI*2+phase
    const envelope=Math.sin((i%8)/8*Math.PI)
    const reach=r+(outer?1:-1)*width*envelope
    b.push(x+Math.cos(a)*reach,y+envelope*lift*(outer?1:.54),z+Math.sin(a)*reach,0,1,0,0,0,col)
  }
  for(let i=0;i<count;i++){
    point(i,false);point(i,true);point(i+1,true)
    point(i,false);point(i+1,true);point(i+1,false)
  }
}
export function shock(b:Batch,x:number,z:number,y:number,r:number,t:number,
  lobes:number,col:Color,accent:Color,q:number){
  const decay=Math.max(0,1-t),spin=t*1.1
  crest(b,x,z,y,r,spin,lobes,decay*8,.24+decay*2,col)
  if(q<2)return
  crest(b,x,z,y+decay*4,r*.82,-spin,lobes+1,decay*5,decay*1.7,accent)
  for(let i=0;i<lobes*2;i++){
    const a=Math.PI*i/lobes+spin*.6,rad=r*(1.05+.19*Math.sin(i*31))
    b.diamond(x+Math.cos(a)*rad,y+1+Math.sin(Math.PI*t)*(6+i%4*4),z+Math.sin(a)*rad,decay*1.62,accent)
  }
}

export function bossMarks(e:Game['foes'][number]){
  const spread=e.role==='sentinel'&&e.phase===3?2:e.phase
  const marks=[]
  for(let k=1-spread;k<spread;k++)marks.push({x:e.aim.x+k*45,y:e.aim.y})
  if(e.phase===3)for(const side of [-1,1])marks.push({x:e.aim.x,y:e.aim.y+side*46})
  return marks
}

// Called only with the active confirmed event. A weapon trail never calls this.
export function contact(b:Batch,ev:ImpactEvent|null,q:number,color:(s:string)=>Color){
  if(!ev||q===0||ev.t<=0)return
  const t=1-ev.t/ev.dur,f=1-(1-t)**2
  const strength=ev.major?(ev.kind==='finisher'||ev.kind==='bossShift'?1.5:1.2):.69
  const n=ev.motif==='pike'?3:ev.motif==='tonfa'?4:ev.motif==='sentinel'?6:ev.motif==='sabre'?5:7
  const core=color(ev.color),edge=color(ev.accent)
  shock(b,ev.x,ev.y,ev.kind==='parry'?17:3,(7+f*29)*strength,t,n,core,edge,q)
  for(let i=0;i<n*q;i++){
    const a=ev.angle+Math.sin(i*4+ev.seq)*1.34
    const r=(6+f*(13+i%5*5))*strength
    const y=16+Math.sin(t*Math.PI)*(i%4*7)-t*t*8
    b.diamond(ev.x+r*Math.cos(a),y,ev.y+r*Math.sin(a),strength*(1-t)*2.75,i%2?edge:core)
  }
}

// Ink keyline, split stroke, and an offset fan follow the *projected* attack
// direction. No full-screen flash, extra clock, random state or camera edits.
export function ink(c:CanvasRenderingContext2D,ev:ImpactEvent,x:number,y:number,angle:number,q:number){
  const t=1-ev.t/ev.dur,decay=1-t,large=ev.major
  const scale=(large?1.16:.64)*(ev.kind==='knockdown'?1.22:1)
  const parry=ev.kind==='parry',finisher=ev.kind==='finisher'
  c.save()
  c.translate(x,y);c.rotate(angle);c.scale(scale,scale)
  const light=c.createRadialGradient(0,0,3,0,0,large?176:88)
  light.addColorStop(0,ev.color);light.addColorStop(1,ev.color+'00')
  c.globalAlpha=decay*.31;c.fillStyle=light;c.fillRect(-180,-180,360,360)
  const mark=(rot:number,len:number,w:number,offset:number,tint:string)=>{
    c.save();c.rotate(rot)
    c.beginPath();c.moveTo(offset,0);c.lineTo(offset+len*.33,-w)
    c.lineTo(offset+len,-w*.7);c.lineTo(offset+len*.31,w*.53);c.closePath()
    c.lineWidth=3;c.strokeStyle='#24162d';c.stroke()
    c.fillStyle=tint;c.fill();c.restore()
  }
  c.globalAlpha=Math.min(.91,decay*1.5)
  const rays=(large?8:4)*q
  for(let j=0;j<rays;j++){
    const a=parry?j*Math.PI*2/rays:Math.sin(j*13.74+ev.seq)*1.42+(j%4===0?Math.PI:0)
    mark(a,(35+j*13%59)*decay,2+j%4,13+t*(47+7*(j%5)),j%2?ev.color:ev.accent)
  }
  if(large){
    const tilt=parry?1.57:ev.motif==='pike'?.03:-.66
    mark(tilt,147*decay,10,6+t*35,ev.accent)
    mark(tilt+Math.PI,115*decay,7,9+t*40,ev.color)
    if(finisher||parry)mark(-tilt+.21,112*decay,6,12+t*32,ev.color)
  }
  c.restore()
}
