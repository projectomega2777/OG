import {impacts,topple} from './combatMotion.ts'
import {heroAnim,npcAnim,occStep,greetStep} from './anim.ts'
import {type Pen,pen,rect,line,disk,glow,gold,night,cyan,ice,grade} from './paint.ts'
import {landscape,object,ellipse} from './scenery.ts'
import {type World,type Prop,outside} from './world.ts'
import {polygon,gardenPlanter,courierParcel,supplyCrate,type Point} from './illustration.ts'
import type {Region} from './data.ts'
import type {Motion} from './costume.ts'
import {walker,robot,seedling} from './actors.ts'
import {armored} from './enemies.ts'
import {blades,fists,activeMeleeKey} from './equipment.ts'
import {distance,clamp} from './physics.ts'
import type {Pt} from './data.ts'
import type {Game,SlashFx} from './game.ts'
import type {Lang} from './save.ts'
import {asset} from './assets.ts'
import type {Frame,View} from './camera.ts'
import {ordersFor} from './districts.ts'
import {gardenPlots,parcelSpot,observatoryConsole,watchtowerConsole,localInspects,liveNpcPos} from './daily.ts'
import {timeOfDay,lightGrades,lerpGrade} from './lighting.ts'
import {renderFracture} from './fracture.ts'
import {renderFracture3D} from './fracture3d.ts'
import {Render3D} from './render3d.ts'
import {crownSize} from './avenArt.ts'
import {current} from './avenTerrain.ts'

export interface WorldRenderer {
  play(game:Readonly<Game>,quality:number,motion:boolean,lang:Lang):void
}
const titleFrame:Frame={x:3,top:32,width:576,height:324,pitch:1}

function marker(c:Pen,x:number,y:number,t:number,color=gold){
  y+=Math.sin(t*3)*2
  glow(c,x,y,8,color+'24')
  for(let j=-6;j<=6;j++){
    const w=6-Math.abs(j)
    rect(c,x-w-1,y+j,w*2+3,1,night)
    rect(c,x-w,y+j,w*2+1,1,color)
  }
  rect(c,x-1,y-2,3,5,night)
}
function drawSlash(c:Pen,s:SlashFx,pitch:number){
  const spec=s.blade==='fists'?fists:blades[s.blade],p=1-s.t/s.max
  const alpha=Math.max(0,1-p*p)
  const col=s.step===3?gold:spec.color
  c.save();c.globalAlpha=alpha
  if(s.blade==='fists'){
    // Kinetic punch arc + burst ring (clearly unarmed!)
    const ex=s.x+Math.cos(s.a)*s.r*(.45+.52*p),ey=s.y*pitch-14+Math.sin(s.a)*s.r*(.45+.52*p)*pitch
    disk(c,ex,ey,s.step===3?9+p*8:5+p*5,col+'cc',.85)
    ellipse(c,ex,ey,s.step===3?12+p*14:7+p*8,ice,.72,s.step===3?2:1)
    line(c,s.x+Math.cos(s.a)*8,s.y*pitch-14+Math.sin(s.a)*8*pitch,ex,ey,col,s.step===3?3:2)
  }else if(s.blade==='pike'){
    const len=s.r*(.55+.45*Math.sin(p*Math.PI))
    const ex=s.x+Math.cos(s.a)*len,ey=s.y*pitch-14+Math.sin(s.a)*len*pitch
    line(c,s.x,s.y*pitch-14,ex,ey,spec.trail,5)
    line(c,s.x,s.y*pitch-14,ex,ey,col,3)
    line(c,s.x,s.y*pitch-14,ex,ey,ice,1)
    glow(c,ex,ey,14,col+'99')
  }else if(s.blade==='tonfa'){
    const r=s.r*(.62+.32*p)
    for(const offset of [-1,1]){
      const a0=s.a+offset*1.2-1.1,a1=a0+2.2
      for(let k=0;k<18;k++){
        const aa=a0+(a1-a0)*k/18
        rect(c,s.x+Math.cos(aa)*r-1,s.y*pitch-14+Math.sin(aa)*r*pitch-1,3,3,k>12?ice:col)
      }
    }
  }else{
    const sweep=spec.arc*(s.step===3?1.18:1)
    const flip=s.step===2?-1:1
    const start=s.a-sweep*.5*flip,end=start+sweep*(.3+.7*p)*flip
    const outer:Point[]=[],inner:Point[]=[]
    for(let k=0;k<=18;k++){
      const f=k/18,aa=start+(end-start)*f,rad=s.r*(.74+.22*Math.sin(f*Math.PI)),width=(s.blade==='sabre'?4:8)*Math.sin(f*Math.PI)
      outer.push([s.x+Math.cos(aa)*rad,s.y*pitch-14+Math.sin(aa)*rad*pitch])
      inner.unshift([s.x+Math.cos(aa)*(rad-width),s.y*pitch-14+Math.sin(aa)*(rad-width)*pitch])
    }
    polygon(c,col+'c4',[...outer,...inner])
    for(let i=1;i<outer.length;i++)line(c,...outer[i-1],...outer[i],i>12?ice:spec.trail,i>13?2:1)
  }
  c.restore()
}

const shapes=new WeakMap<Prop,HTMLCanvasElement>()
const ground=new WeakMap<World,HTMLCanvasElement>()
const chunks2d=new WeakMap<World,{tile:number;cols:number;tiles:HTMLCanvasElement[]}>()
const CHUNK2D=512
function getGroundTiles(m:World){
  let cached=chunks2d.get(m)
  if(cached)return cached
  const src=landscape(m),cols=Math.ceil(m.w/CHUNK2D),rows=Math.ceil(m.h/CHUNK2D),tiles:HTMLCanvasElement[]=[]
  for(let cy=0;cy<rows;cy++)for(let cx=0;cx<cols;cx++){
    const sx=cx*CHUNK2D,sy=cy*CHUNK2D,tw=Math.min(CHUNK2D,m.w-sx),th=Math.min(CHUNK2D,m.h-sy)
    const off=pen(tw,th);off.drawImage(src,sx,sy,tw,th,0,0,tw,th)
    tiles.push(off.canvas)
  }
  src.width=1;src.height=1
  cached={tile:CHUNK2D,cols,tiles};chunks2d.set(m,cached)
  return cached
}
function propImage(o:Prop,region:Region){
  const variant=o.label.toLowerCase().replaceAll(' ','-')
  const art=(variant&&asset('tiles/'+o.kind+'-'+variant))||asset('tiles/'+o.kind)
  if(art)return {img:art,pad:0}
  let img=shapes.get(o)
  if(!img){
    const tree=region==='aven'&&(o.kind==='tree'||o.kind==='pine')
    const off=pen(tree?224:Math.max(128,o.w+64),o.label==='Command HQ'?286:o.kind==='house'?252:tree?208:124)
    off.translate(Math.floor(off.canvas.width/2),off.canvas.height-6);object(off,o,region)
    img=off.canvas;shapes.set(o,img)
  }
  return {img,pad:6}
}
const silhouettes=new WeakMap<HTMLCanvasElement|HTMLImageElement,HTMLCanvasElement>()
function castShadow(c:Pen,o:Prop,region:Region,y:number,light:number){
  const {img,pad}=propImage(o,region)
  let shape=silhouettes.get(img)
  if(!shape){
    const off=pen(img.width,img.height);off.drawImage(img,0,0)
    off.globalCompositeOperation='source-in';off.fillStyle='#242038';off.fillRect(0,0,img.width,img.height)
    shape=off.canvas;silhouettes.set(img,shape)
  }
  c.save();c.translate(o.x,y);c.transform(1,0,-.34+light*.18,-.18,0,0)
  c.globalAlpha=.26-light*.10;c.drawImage(shape,-Math.round(img.width/2),-img.height+pad);c.restore()
}
function drawProp(c:Pen,o:Prop,region:Region,t:number){
  const {img,pad}=propImage(o,region)
  const left=Math.round(o.x-img.width/2),top=o.y-img.height+pad
  const breeze=t&&Math.abs(Math.sin(t*.85+o.seed))>.77?Math.sign(Math.sin(t*.85+o.seed)):0
  if(breeze&&(o.kind==='tree'||o.kind==='pine')){
    const cut=img.height-40
    c.drawImage(img,0,0,img.width,cut,left+breeze,top,img.width,cut)
    c.drawImage(img,0,cut,img.width,img.height-cut,left,top+cut,img.width,img.height-cut)
  }else c.drawImage(img,left,top)
}

export function obscures(o:Prop,p:Pt,pitch:number){
  const roof=o.kind==='house'
  if(!roof&&o.kind!=='tree'&&o.kind!=='pine'&&o.kind!=='stall')return false
  const width=roof||o.kind==='stall'?o.w/2+12:o.kind==='pine'?38:crownSize(o)*1.29
  const height=roof?(o.label==='Command HQ'?252:o.w>=135||o.label==='Watchtower'||o.label==='Windmill'?188:148):o.kind==='pine'?142:o.kind==='stall'?72:crownSize(o)*2.4
  return p.y<o.y&&Math.abs(o.x-p.x)<width&&(o.y-p.y)*pitch<height
}

function edge(c:Pen,cam:Frame,player:Pt,dest:Pt,t:number,threat=false,warning=false){
  const {width:w,height:h,x,top,pitch}=cam
  const left=x+14,right=x+w-14,high=top+h*.18,low=top+h*.86
  const tx=dest.x,ty=dest.y*pitch-(threat?14:44)
  if(tx>=left&&tx<=right&&ty>=high&&ty<=low){
    if(!threat)marker(c,tx,ty,t)
    return
  }
  const u=clamp(player.x,left,right),v=clamp(player.y*pitch-13,high,low)
  const dx=tx-u,dy=ty-v
  const k=Math.min(dx?(dx>0?right-u:left-u)/dx:Infinity,dy?(dy>0?low-v:high-v)/dy:Infinity)
  const ex=Math.round(u+k*dx),ey=Math.round(v+k*dy)
  if(!threat){marker(c,ex,ey,t);return}
  const a=Math.atan2(dy,dx),cs=Math.cos(a),sn=Math.sin(a)
  const color=warning?gold:'#ff796d'
  if(warning)glow(c,ex,ey,15,'#ff542aad')
  for(const d of [-1,1]){
    const ax=ex-4*cs+d*5*sn,ay=ey-4*sn-d*5*cs
    line(c,ax-1,ay-1,ex+4*cs-1,ey+4*sn-1,night,5)
    line(c,ax,ay,ex+4*cs,ey+4*sn,color,3)
  }
}

export function chart(c:Pen,g:Game){
  const {m}=g
  c.imageSmoothingEnabled=false
  const s=Math.min(c.canvas.width/m.w,c.canvas.height/m.h)
  c.save()
  c.translate((c.canvas.width-m.w*s)/2,(c.canvas.height-m.h*s)/2)
  c.scale(s,s)
  rect(c,0,0,m.w,m.h,'#13152a')
  rect(c,18,18,m.w-36,m.h-36,'#1e233b')
  for(const w of m.waters){
    rect(c,w.left,0,w.right-w.left,m.h,'#1d6379')
    for(const y of w.crossings)rect(c,w.left-9,y-36,w.right-w.left+18,72,'#956c68')
  }
  for(const road of m.roads){
    c.beginPath()
    for(const [x,y] of road.points)c.lineTo(x,y)
    c.strokeStyle='#554965';c.lineWidth=road.width;c.stroke()
  }
  for(const o of m.props){
    if(o.kind==='house'){
      rect(c,o.x-o.w/2,o.y-o.h,o.w,o.h,'#a585a6')
      rect(c,o.x-12,o.y-7,24,17,cyan)
    }else rect(c,o.x-o.w/2,o.y-o.h,o.w,o.h,'#364e5d')
  }
  for(const [x,y] of m.rings)ellipse(c,x,y,113,'#c27779',.76,6)
  for(const n of m.npcs)if(n.line.startsWith('nb:')&&!g.run.seenScenes.includes(n.line))disk(c,n.x,n.y,17,'#6ef0d8')
  for(const o of m.finds)if(!g.run.finds.includes(o.label))disk(c,o.x,o.y,17,'#d996ff')
  if(!m.room){
    c.save();c.font='bold 54px sans-serif';c.textAlign='center'
    ordersFor(m.region).forEach((f,i)=>{
      if(g.run.supplies.includes('work-'+f.name))return
      c.fillStyle=cyan;c.fillText(String(i+1),f.x,f.y-94)
      if(!g.run.finds.includes(f.site)){
        c.fillStyle='#e9adff';c.fillText(String(i+1),f.sx,f.sy-34)
      }
    })
    c.restore()
  }
  for(const e of g.foes)disk(c,e.x,e.y,18,'#ff735c')
  c.beginPath();c.moveTo(g.p.x,g.p.y)
  for(const [x,y] of g.path)c.lineTo(x,y)
  c.strokeStyle=gold;c.lineWidth=6;c.setLineDash([12,10]);c.stroke()
  for(const q of g.targets){disk(c,q.x,q.y,25,gold);disk(c,q.x,q.y,11,night)}
  disk(c,g.p.x,g.p.y,20,ice);disk(c,g.p.x,g.p.y,14,cyan)
  c.restore()
}

export class Render implements WorldRenderer{
  c=document.querySelector<HTMLCanvasElement>('#world')!.getContext('2d',{alpha:false})!
  world3d=document.querySelector<HTMLCanvasElement>('#world3d')!
  r3d=new Render3D(this.world3d)
  private showing3d=false
  // The three backends share one Game, World, Camera and simulation clock.
  // If WebGL is unavailable or context is lost, retro3d falls back cleanly to 2D Canvas.
  private readonly backends:Record<View,WorldRenderer>={
    exploration:{play:(g,q,motion)=>{this.use3d(false);this.draw(g.m,g.cam,g.t,q,g,motion,true)}},
    cinematic:{play:(g,q,motion)=>{this.use3d(false);this.draw(g.m,g.cam,g.t,q,g,motion)}},
    retro3d:{play:(g,q,motion)=>{
      if(this.r3d.play(g,q,motion)){this.use3d(true)}
      else{this.use3d(false);this.draw(g.m,g.cam,g.t,q,g,motion,true)}
    }}
  }
  get is3DAvailable(){return this.r3d.available}
  get activeCanvas(){return this.showing3d?this.world3d:this.c.canvas}
  use3d(on:boolean){
    if(this.showing3d===on)return
    this.showing3d=on
    this.world3d.hidden=!on
    this.c.canvas.hidden=on
  }
  private curGrade=lightGrades.morning
  private lastZone=''
  private titleGarden?:World
  title(t:number,q:number,skipFullMap=false){
    this.use3d(false)
    const c=this.c
    this.curGrade=lightGrades.morning
    this.lastZone='title'
    const aven=outside('aven')
    // Never bake the 8.9 MP overhead ground just to resume a 3D save.
    // Keep the title garden's props and roads. Its private terrain cache ends beyond the crop.
    if(skipFullMap&&!this.titleGarden){
      this.titleGarden=Object.assign(Object.create(aven),{
        w:768,h:540,waters:[],props:aven.queryProps(0,0,800,610),
        finds:aven.finds.filter(f=>f.x<768&&f.y<540)
      })
    }
    this.draw(skipFullMap?this.titleGarden!:aven,titleFrame,t,q)
    const cover=asset('ui/title')
    if(cover)c.drawImage(cover,0,0,576,324)
    const shade=c.createLinearGradient(0,0,415,0)
    shade.addColorStop(0,'#0a091cf9');shade.addColorStop(.42,'#0d0b22df');shade.addColorStop(.86,'#190f3011');shade.addColorStop(1,'#18102f09')
    rect(c,0,0,576,324,shade);rect(c,0,256,576,68,grade(c,256,324,'#08091c00','#080818ea'))
  }
  play(g:Game,q:number,motion:boolean,lang:Lang='en'){
    if(g.fracture.phase!=='off'){
      this.use3d(false)
      if(g.fracture3d){renderFracture3D(this.c,g,g.cam,lang,motion,asset);return}
      renderFracture(this.c,g,g.cam,lang,motion,asset)
      return
    }
    const targetGrade=lightGrades[timeOfDay(g.m.region,g.roaming?'brief':g.stage.id,g.run.board)]
    const snap=!motion||this.lastZone!==g.stage.region
    this.curGrade=snap?targetGrade:lerpGrade(this.curGrade,targetGrade,0.04)
    this.lastZone=g.stage.region
    this.backends[g.cam.mode].play(g,q,motion,lang)
  }
  draw(m:World,cam:Frame,t:number,q:number,g?:Readonly<Game>,motion=true,orthographic=false){
    const {x:px,top,width:w,height:h,pitch}=cam
    const c=this.c,p=g?.p||{x:394,y:282},py=top/pitch
    const row=(y:number)=>Math.round(y*pitch)
    const flat=orthographic&&pitch===1
    const aspect=flat?1:.78*pitch
    const ring=(x:number,y:number,r:number,color:string)=>{
      disk(c,x,row(y),r,color+'26',aspect);ellipse(c,x,row(y),r,color,aspect,2)
    }
    const a=motion?t:0
    if(c.canvas.width!==w)c.canvas.width=w
    if(c.canvas.height!==h)c.canvas.height=h
    c.imageSmoothingEnabled=false
    c.save();c.translate(-px,-top)
    const sy=Math.max(0,Math.floor(top/pitch)),sh=Math.min(m.h-sy,Math.ceil(h/pitch)+2)
    if(m.w>2400||m.h>1600){
      const {tile,cols,tiles}=getGroundTiles(m)
      const x0=Math.max(0,Math.floor(px/tile)),x1=Math.min(cols-1,Math.floor((px+w)/tile))
      const y0=Math.max(0,Math.floor(sy/tile)),y1=Math.min(Math.ceil(m.h/tile)-1,Math.floor((sy+sh)/tile))
      for(let cy=y0;cy<=y1;cy++)for(let cx=x0;cx<=x1;cx++){
        const img=tiles[cx+cy*cols],sx0=cx*tile,sy0=cy*tile
        const ix=Math.max(0,px-sx0),iy=Math.max(0,sy-sy0)
        const iw=Math.min(img.width-ix,px+w-(sx0+ix)),ih=Math.min(img.height-iy,sy+sh-(sy0+iy))
        if(iw<=0||ih<=0)continue
        if(flat)c.drawImage(img,ix,iy,iw,ih,sx0+ix,sy0+iy,iw,ih)
        else c.drawImage(img,ix,iy,iw,ih,sx0+ix,row(sy0+iy),iw,row(sy0+iy+ih)-row(sy0+iy))
      }
    }else{
      let bg=ground.get(m)
      if(!bg){bg=landscape(m);ground.set(m,bg)}
      if(flat)c.drawImage(bg,px,top,w,h,px,top,w,h)
      else c.drawImage(bg,px,sy,w,sh,px,row(sy),w,row(sy+sh)-row(sy))
    }
    // Animated water ripples & cliffside waterfall mist spray
    for(const b of m.waters){
      if(m.region==='aven'){
        if(b.right>=px&&b.left<=px+w)current(c,b,a,row,sy,sy+sh)
        continue
      }
      for(let j=0;j<Math.ceil(m.h/4);j++){
        const y=(j*4+Math.floor(a*9))%m.h
        if(row(y)<top||row(y)>top+h)continue
        if(b.crossings.every(k=>Math.abs(k-y)>42))rect(c,b.left+7+(j*113)%(b.right-b.left-27),row(y),6+Math.sin(a+j)*5,1,'#89e9ff7a')
      }
      if(!m.room&&q){
        for(let i=0;i<6;i++){
          const fx=b.left+(b.right-b.left)*(.29+i*.076)
          const fy=row(m.h-140)+((a*43+i*17)%row(100))
          rect(c,fx,fy,3,6,'#d8fffb99')
        }
        for(let i=0;i<3;i++){
          const mx=b.left+20+i*32+Math.sin(a*.9+i)*8
          glow(c,mx,row(m.h-32),12,'#c2f4f81a')
        }
      }
    }
    if(!m.room&&q){
      for(let i=0;i<6;i++){
        const mx=((i*280+a*10)%m.w)
        if(row(m.h-6)>=top&&row(m.h-6)<=top+h+24)glow(c,mx,row(m.h-6),34,'#8582b814')
        if(top<38)glow(c,((i*300+a*8)%m.w),row(12),30,'#7c77ad12')
      }
    }
    const nearby=(o:Pt)=>o.x>px-176&&o.x<px+w+176&&o.y>py-40&&row(o.y)<top+h+236
    const list:{y:number;draw:()=>void}[]=[]
    const add=(y:number,draw:()=>void)=>list.push({y,draw})
    const objects=m.queryProps(px-176,py-40,px+w+176,(top+h+236)/pitch).filter(nearby)
    for(const o of objects){
      if(!m.room&&['house','tree','pine','lamp','fountain','stall'].includes(o.kind))castShadow(c,o,m.region,row(o.y),this.curGrade.starAlpha)
      add(o.y,()=>{
        if(obscures(o,p,pitch))c.globalAlpha=.30
        else if(g&&(g.foes.some(e=>obscures(o,e,pitch))||g.escort&&obscures(o,g.escort,pitch)))c.globalAlpha=.46
        drawProp(c,o,m.region,motion&&q?a:0)
        if(m.region==='aven'&&o.kind==='fountain'){
          for(const d of [-1,1])for(let i=0;i<4;i++){
            const f=(a*.88+i*.25)%1
            rect(c,o.x+d*(4+f*o.w*.38),o.y-o.h*.46-36+f*f*27,1,2,'#ddffffbd')
            rect(c,o.x+d*o.w*.38-f*5,o.y-o.h*.46-9+f*4,2+f*7,1,'#b2eff2aa')
          }
        }
        c.globalAlpha=1
      })
    }
    // Handcrafted garden planters & Lina's potted seedling (dry → blooming!)
    if(m.region==='aven'&&!m.room){
      const watered=g?.run.watered||[]
      for(const plot of gardenPlots){
        if(!nearby(plot))continue
        const wet=watered.includes(plot.id)
        if(plot.id==='plot-seedling'){
          add(plot.y,()=>{
            seedling(c,plot.x,plot.y,a)
            if(!wet&&g)marker(c,plot.x,plot.y-30,a,'#7efaf1')
            else if(wet){disk(c,plot.x+4,plot.y-14,2,'#ff96ba');glow(c,plot.x,plot.y-12,8,'#7efaf11c')}
          })
        }else{
          add(plot.y,()=>{
            gardenPlanter(c,plot.x,plot.y,wet,a)
            if(!wet&&g)marker(c,plot.x,plot.y-28,a,'#7efaf1')
          })
        }
      }
      const pState=g?.run.parcel||'none'
      if(pState==='none'&&nearby(parcelSpot)){
        add(parcelSpot.y,()=>{
          courierParcel(c,parcelSpot.x,parcelSpot.y)
          if(g)marker(c,parcelSpot.x,parcelSpot.y-25,a,gold)
        })
      }else if(pState==='bram'||pState==='tala'){
        const dx=pState==='bram'?1965:1985,dy=pState==='bram'?978:578
        if(nearby({x:dx,y:dy}))add(dy,()=>courierParcel(c,dx,dy))
      }
    }
    if(m.room==='Observatory'&&g&&!g.run.observed)marker(c,observatoryConsole.x,row(observatoryConsole.y)-22,a,cyan)
    if(m.room==='Watchtower'&&g&&!g.run.watchtowerChecked)marker(c,watchtowerConsole.x,row(watchtowerConsole.y)-22,a,gold)
    if(m.room){
      ellipse(c,288,row(263),21,cyan,.53*pitch);marker(c,288,row(269),a,cyan)
      for(const st of m.stairs){
        const sy=row(st.y),col=st.dir==='up'?cyan:gold
        rect(c,st.x-22,sy-20,44,40,'#1c182a')
        for(let i=0;i<5;i++){
          const x=st.x-18+i*7,shade=st.dir==='up'?`#${(42+i*14).toString(16)}${(38+i*14).toString(16)}${(64+i*16).toString(16)}`:`#${(84-i*12).toString(16)}${(74-i*12).toString(16)}${(96-i*12).toString(16)}`
          rect(c,x,sy-16,6,32,shade)
          rect(c,x,sy-16,1,32,col+'66')
        }
        marker(c,st.x,sy-12,a,col)
      }
    }

    // Subtle optional glowing walkable BFS route trail along actual streets
    const target=g?.target
    if(g&&g.trailOn&&target&&!g.foes.length&&distance(p,target)>42){
      let prev=p,travel=0
      for(const [x,y] of g.path){
        const d=Math.hypot(x-prev.x,y-prev.y)
        for(let l=0;l<d;l+=14){
          const xx=Math.round(prev.x+(x-prev.x)*l/d),yy=prev.y+(y-prev.y)*l/d
          const distFromStart=travel+l
          if(distFromStart>28&&distFromStart<270){
            const pulse=.30+.34*Math.max(0,Math.sin(distFromStart*.085-a*4.6))
            const fade=pulse*(1-distFromStart/300),ry=row(yy)
            c.globalAlpha=fade*.24
            polygon(c,gold,[[xx,ry-3],[xx+3,ry],[xx,ry+3],[xx-3,ry]])
            c.globalAlpha=fade*.78
            polygon(c,ice,[[xx,ry-1],[xx+1,ry],[xx,ry+1],[xx-1,ry]])
          }
        }
        travel+=d;prev={x,y}
        if(travel>275)break
      }
      c.globalAlpha=1
    }

    const actors=[...m.npcs]
    if(g&&g.here&&g.stage.actor&&!actors.some(o=>o.label===g.stage.actor)&&!g.escort){
      actors.push({...g.center,label:g.stage.actor,line:''})
    }
    for(const o of actors)if(nearby(o)){
      const lp=g?liveNpcPos(o,t,p,g.foes.length>0):o
      const earlier=g?liveNpcPos(o,t-.15,p,g.foes.length>0):o
      const walking=lp.x!==earlier.x||lp.y!==earlier.y
      const npcName=o.outfit||o.label
      const na=npcAnim(npcName,o.x,o.y,lp.x,lp.y,a,walking,distance(lp,p),motion)
      const heading=walking?Math.atan2(lp.y-earlier.y,lp.x-earlier.x):distance(lp,p)<93?Math.atan2(p.y-lp.y,p.x-lp.x):1.4+na.headYaw
      const variant=Math.abs(Math.round(o.x*3+o.y))%4
      const nMotion:Motion={
        pose:walking?'walk':'idle',
        phase:walking?Math.floor((a*1.3*na.armSwing+na.seed)*8)%8:0,
        blade:'pulse',blink:na.blink,sway:na.breath*.15,
        occ:na.action,occStep:occStep(na),greet:greetStep(na),
        variant,breath:na.breath,look:na.headYaw
      }
      add(lp.y,()=>{
        walker(c,npcName,lp.x,lp.y,heading,a,walking?t*9:0,false,undefined,nMotion)
        if(g&&o.line.startsWith('nb:')&&!g.run.seenScenes.includes(o.line)&&!g.foes.length){
          marker(c,lp.x,lp.y-46,a,'#6ef0d8')
        }
      })
    }
    if(g){
      for(const f of m.finds)if(!g.run.finds.includes(f.label)){
        ellipse(c,f.x,row(f.y),13,'#cb91fe',.56*pitch)
        marker(c,f.x,row(f.y)-13,a,'#da90ff')
      }
      if(g.stage.guard&&g.here)ring(g.center.x,g.center.y,46,cyan)
      if(g.here)for(const [x,y] of g.stage.hazards||[]){
        const phase=(t+x*.02)%3
        ring(x,y,42,phase<.8?'#ff6755':phase>2.15?gold:'#805670')
        if(phase<.8)glow(c,x,row(y),57,'#ff492acb')
      }
      if(!m.room){
        for(const b of g.boxes)if(b.hp>0)add(b.y,()=>supplyCrate(c,b.x,b.y,m.region))
        for(const o of g.orbs){
          const y=row(o.y)
          glow(c,o.x,y-6,18,'#7cfbd888');rect(c,o.x-5,y-8,11,4,cyan);rect(c,o.x-2,y-11,5,11,cyan)
        }
        if(g.escort){
          const unit=g.escort
          add(unit.y,()=>{
            if(g.stage.id==='escort'||g.stage.ambush){
              disk(c,unit.x,unit.y-10,9,night);disk(c,unit.x,unit.y-10,5,cyan)
            }else walker(c,'Survivor',unit.x,unit.y,1.4,t,distance(unit,p)>27?t*10:0)
            disk(c,unit.x,unit.y,13,cyan+'26',aspect)
            ellipse(c,unit.x,unit.y,13,cyan,aspect,2)
          })
        }
        for(const e of g.foes){
          if(e.warning>0){
            if(e.boss&&e.step%3===2){
              for(let k=1-e.phase;k<e.phase;k++)ring(e.aim.x+k*45,e.aim.y,27,'#ff8b5a')
            }else{
              const len=e.boss?186:e.role==='rusher'?128:192
              for(let d=12;d<len;d+=7){
                const lx=e.x+Math.cos(e.dir)*d,ly=row(e.y+Math.sin(e.dir)*d)
                rect(c,lx-1,ly-1,3,3,d%14<7?'#ffb261':'#ff6d5a')
              }
            }
          }
          if(nearby(e))add(e.y,()=>{
            disk(c,e.x,e.y,14,'#0e092588',.39)
            if(e.shift>0){
              const col=e.role==='warden'?cyan:'#ff9c6e'
              const sr=24+(1-Math.min(1,e.shift/.88))*42
              ellipse(c,e.x,e.y,sr,col,.44,3)
              glow(c,e.x,e.y-22,30,e.role==='warden'?'#66f6f666':'#ff8a5a66')
            }
            robot(c,e,t)
            if(armored(e)){
              ellipse(c,e.x,e.y-28,35,gold,1,2)
              if(e.boss)ellipse(c,e.x,e.y-28,41,ice,.9,1)
            }
          })
        }
        for(const f of g.fallen)if(nearby(f.actor))add(f.actor.y,()=>{
          c.save()
          c.globalAlpha=clamp((.68-f.age)*6,0,1)
          disk(c,f.actor.x,f.actor.y,18,'#140e2466',.33)
          robot(c,f.actor,t,topple(f.age))
          c.restore()
        })
        for(const s of impacts(g)){
          const {x,y,r,remaining:dt,height,drift}=s
          if(r===27)ring(x,y,r,dt>0?'#ff6253':ice)
          if(dt>0){
            const mx=x-drift
            ellipse(c,x,row(y),Math.max(3,r*dt/.85),gold,aspect,2)
            disk(c,x,row(y),12-dt*9,'#28142999',aspect)
            add(y,()=>{
              const k=y-height
              line(c,mx-9,k-31,mx,k,'#f8984f88',5)
              line(c,mx-4,k-21,mx,k,'#ffe99a',3)
              disk(c,mx,k,8,'#4c3143');disk(c,mx+1,k+1,6,'#cf6041')
              polygon(c,'#ffdd82',[[mx-3,k+1],[mx+3,k-4],[mx+6,k+2],[mx+2,k+6]])
              rect(c,mx-4,k-4,4,4,'#825269')
            })
          }else{
            const f=Math.min(1,-dt/(r===27?.18:.8))
            disk(c,x,row(y),r,'#ef713440',aspect)
            ellipse(c,x,row(y),r*(.2+.8*f),gold,aspect,2)
            for(let j=0;j<12;j++){
              const a=j*2.4,d=r*f*(j%2?.8:1.1)
              disk(c,x+Math.cos(a)*d,row(y+Math.sin(a)*d)-Math.sin(f*3.14)*(j%2?15:6),1+4*(1-f),j%2?'#fff0ab':'#e9a27199')
            }
          }
        }
      }
      if(target&&!g.foes.length){
        for(const dest of g.stage.survey?[target]:g.targets){
          const {x,y}=dest
          ring(x,y,19,gold)
          if(g.stage.relic){
            glow(c,x,row(y)-16,35,'#906affca');marker(c,x,row(y)-18,a,cyan)
          }else if(g.here&&!g.stage.actor&&!g.escort){
            rect(c,x-6,row(y)-15,12,16,night);rect(c,x-5,row(y)-15,10,7,cyan)
          }
        }
      }
    }
    add(p.y,()=>{
      if(!g){walker(c,'NICRIS',p.x,p.y,1.46,a);return}
      const v=g.p,pose=heroAnim(g,motion),down=pose.down
      const dir=v.dodge?v.roll:v.dir
      const facing=Math.atan2(Math.sin(dir)*pitch,Math.cos(dir))
      const action:Motion={pose:pose.pose,phase:Math.min(7,Math.floor(pose.progress*8)),blade:activeMeleeKey(g.run),
        sidearm:g.run.activeWeapon==='sidearm'&&Boolean(g.run.sidearmUnlocked),
        reverse:v.combo===2,sway:v.sway,lean:v.lean+pose.bodyTwist,squash:down?0:v.squash,
        blink:down>0||Math.sin(a*.9)>.96,victory:pose.victory,breath:pose.breath,look:pose.lookYaw}
      c.save()
      if(v.inv>0&&v.hp&&motion&&!v.hit&&Math.floor(t*11)%2)c.globalAlpha=.74
      if(down>0){
        disk(c,v.x-10*down,v.y,12+13*down,'#18112977',.26)
        c.translate(v.x,v.y-10*down)
        c.rotate((Math.cos(dir)<0?1:-1)*down*1.52)
        c.translate(-v.x,-v.y)
      }
      walker(c,'NICRIS',p.x,p.y,facing,a,v.run,pose.pose==='recoil',g.run.loadout,action)
      c.restore()
      if(g.pulse>0){
        const pic=asset('fx/relic'),r=(.52-g.pulse)*310
        if(pic)c.drawImage(pic,Math.floor(r/21)*128,0,128,128,p.x-r,p.y-r,r*2,r*2)
        else{
          disk(c,p.x,p.y,r,'#c689ff26',aspect)
          ellipse(c,p.x,p.y,r,'#c689ff',aspect,2)
        }
      }
    })
    // Subtle localized ground lamp light pools ONLY at evening/night — drawn UNDER actors so faces stay crisp!
    if(!m.room&&q&&this.curGrade.lampAlpha>.08){
      for(const o of objects){
        if(o.kind!=='lamp')continue
        c.save();c.globalAlpha=this.curGrade.lampAlpha*.75
        c.translate(o.x,row(o.y));c.scale(1,.58)
        glow(c,0,-2,28,'#ffbe7458');c.restore()
      }
    }
    list.sort((a,b)=>a.y-b.y).forEach(item=>{
      const shift=row(item.y)-Math.round(item.y)
      c.translate(0,shift);item.draw();c.translate(0,-shift)
    })
    if(m.region==='aven'&&m.room&&g){
      const insp=localInspects.find(x=>x.room===m.room&&!(g.run.inspected||[]).includes(x.id))
      if(insp)marker(c,insp.x,row(insp.y)-44,a,'#d4bfff')
    }
    if(g){
      if(g.p.hp)for(const s of g.slashFx)drawSlash(c,s,pitch)
      for(const pf of g.parryFx){
        const pr=(1-pf.t/.26)*38+10
        c.save();c.globalAlpha=pf.t/.26
        ellipse(c,pf.x,row(pf.y),pr,'#b8fffa',.9,2)
        ellipse(c,pf.x,row(pf.y),pr*.65,ice,.9,1)
        glow(c,pf.x,row(pf.y),pr*.7,'#b8fffa36')
        c.restore()
      }
    }
    if(q){
      // Subtle ambient dust/snow/petals — matte daytime stays clean, night keeps light pools localized.
      const pCount=q*14
      for(let j=0;j<pCount;j++){
        const bx=px+((j*113+Math.sin(a+j)*10+3800-px*1.12)%768)
        const by=m.region==='thalos'?py+((j*47+a*22)%480):py+((j*47-a*7%480+3500-py*1.12)%480)
        const col=m.region==='thalos'?'#dff6ff99':m.region==='veyra'?(j%2?'#ffbe7b88':'#f77d8d88'):m.region==='neris'?'#ffca8044':m.region==='port'?'#ff945e55':(j%2?'#fff4ae44':'#f8aedf55')
        rect(c,bx,row(by),m.region==='thalos'?2:1,m.region==='thalos'?2:1,col)
      }
      if(m.region==='aven'&&!m.room&&q===2){
        for(let j=0;j<10;j++){
          const bx=540+((j*37+a*14)%260),by=210+((j*29+a*7)%190)
          rect(c,bx+Math.sin(a+j)*5,row(by),2,1,j%2?'#eb7da588':'#d4a6ff77')
        }
      }
    }
    if(g){
      if(q)for(const s of g.sparks)rect(c,s.x,row(s.y),2,2,s.c)
      for(const b of g.bolts){
        const y=row(b.y)-13
        glow(c,b.x,y,10,b.good?'#3bfffd66':'#ff532975')
        if(b.good)line(c,b.x,y,b.x-b.vx*.034,y-b.vy*.034*pitch,cyan,3)
        else{disk(c,b.x,y,5,'#ff5229');disk(c,b.x,y,3,gold)}
        rect(c,b.x-1,y-1,3,3,ice)
      }
      if(g.foes.length){
        for(const e of g.foes)edge(c,cam,p,e,a,true,e.warning>0||e.charge>0)
      }else if(target){
        if(!g.stage.survey)for(const o of g.targets)if(distance(o,target)>1)marker(c,o.x,row(o.y)-44,a)
        edge(c,cam,p,target,a)
      }
    }
    c.restore()
    if(!m.room&&g){
      const gr=this.curGrade
      c.save()
      c.globalCompositeOperation='multiply'
      rect(c,0,0,w,h,'rgba('+gr.tint.slice(0,3).map(Math.round).join(',')+','+gr.tint[3]+')')
      c.restore()
      // Crisp tiny lantern wick pixel glint ONLY at evening/night — zero wide overlapping halos!
      if(q&&gr.lampAlpha>.14)for(const o of objects){
        if(o.kind!=='lamp')continue
        rect(c,o.x-px-1,row(o.y)-top-(m.region==='aven'?44:29),3,4,'#f5d79b')
      }
    }
    if(g?.p.hit&&g.p.hp&&motion)rect(c,0,0,w,h,'#ff51462c')
    if(g?.awakening){
      c.save();c.scale(w/576,h/324)
      rect(c,0,0,576,324,grade(c,0,324,'#140d2b','#72234b','#ffc076'))
      for(let i=0;i<210;i++)if(i>g.awakening*420)rect(c,i*137%576,i*31%151,1,1,ice)
      for(let j=0;j<40;j++){
        const y=124+j*83%87
        rect(c,j*15,y,19,224,night);rect(c,j*15+3,y-9,4,16,night)
        rect(c,j*15+3,y+15,6,3,'#ff8068')
      }
      c.restore()
    }
  }
}
