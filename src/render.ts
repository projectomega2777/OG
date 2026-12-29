import {type Pen,pen,rect,line,disk,glow,gold,night,cyan,ice,grade} from './paint.ts'
import {landscape,object,ellipse} from './scenery.ts'
import {type World,type Prop,outside} from './world.ts'
import {polygon,type Point} from './illustration.ts'
import type {Motion} from './costume.ts'
import {walker,robot,seedling} from './actors.ts'
import {armored} from './enemies.ts'
import {blades} from './equipment.ts'
import {distance,clamp} from './physics.ts'
import type {Pt} from './data.ts'
import type {Game,SlashFx} from './game.ts'
import type {Lang} from './save.ts'
import {asset} from './assets.ts'
import type {Camera} from './camera.ts'
import {gardenPlots,parcelSpot,observatoryConsole,watchtowerConsole,liveNpcPos} from './daily.ts'
import {timeOfDay,lightGrades,lerpGrade} from './lighting.ts'
import {renderFracture} from './fracture.ts'
import {renderFracture3D} from './fracture3d.ts'
type Frame=Pick<Camera,'x'|'top'|'width'|'height'|'pitch'>
const titleFrame:Frame={x:3,top:32,width:576,height:324,pitch:1}
function marker(c:Pen,x:number,y:number,t:number,color=gold){
  y+=Math.sin(t*3)*2
  glow(c,x,y,14,color+'69')
  for(let j=-6;j<=6;j++){
    const w=6-Math.abs(j)
    rect(c,x-w-1,y+j,w*2+3,1,night)
    rect(c,x-w,y+j,w*2+1,1,color)
  }
  rect(c,x-1,y-2,3,5,night)
}
function drawSlash(c:Pen,s:SlashFx,pitch:number){
  const spec=blades[s.blade],p=1-s.t/s.max
  const alpha=Math.max(0,1-p*p)
  const col=s.step===3?gold:spec.color
  c.save();c.globalAlpha=alpha
  if(s.blade==='pike'){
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
      const f=k/18,aa=start+(end-start)*f,rad=s.r*(.74+.22*Math.sin(f*Math.PI)),width=(s.blade==='sabre'?4:7)*Math.sin(f*Math.PI)
      outer.push([s.x+Math.cos(aa)*rad,s.y*pitch-14+Math.sin(aa)*rad*pitch])
      inner.unshift([s.x+Math.cos(aa)*(rad-width),s.y*pitch-14+Math.sin(aa)*(rad-width)*pitch])
    }
    polygon(c,col+'ab',[...outer,...inner])
    for(let i=1;i<outer.length;i++)line(c,...outer[i-1],...outer[i],i>12?ice:spec.trail)
  }
  c.restore()
}
const shapes=new WeakMap<Prop,HTMLCanvasElement>()
const ground=new WeakMap<World,HTMLCanvasElement>()
function propImage(o:Prop){

  const variant=o.label.toLowerCase().replaceAll(' ','-')
  const art=(variant&&asset('tiles/'+o.kind+'-'+variant))||asset('tiles/'+o.kind)
  if(art)return {img:art,pad:0}
  let img=shapes.get(o)
  if(!img){
    const off=pen(Math.max(108,o.w+48),o.kind==='house'?186:112)
    off.translate(off.canvas.width/2,off.canvas.height-6);object(off,o)
    img=off.canvas;shapes.set(o,img)
  }
  return {img,pad:6}
}
const silhouettes=new WeakMap<HTMLCanvasElement|HTMLImageElement,HTMLCanvasElement>()
function castShadow(c:Pen,o:Prop,y:number,light:number){
  const {img,pad}=propImage(o)
  let shape=silhouettes.get(img)
  if(!shape){
    const off=pen(img.width,img.height);off.drawImage(img,0,0)
    off.globalCompositeOperation='source-in';off.fillStyle='#302d43';off.fillRect(0,0,img.width,img.height)
    shape=off.canvas;silhouettes.set(img,shape)
  }
  c.save();c.translate(o.x,y);c.transform(1,0,-.39+light*.21,-.21,0,0)
  c.globalAlpha=.31-light*.13;c.drawImage(shape,-Math.round(img.width/2),-img.height+pad);c.restore()
}
function drawProp(c:Pen,o:Prop,t:number){
  const {img,pad}=propImage(o)
  const left=Math.round(o.x-img.width/2),top=o.y-img.height+pad
  const breeze=t&&Math.abs(Math.sin(t*.85+o.seed))>.77?Math.sign(Math.sin(t*.85+o.seed)):0
  if(breeze&&(o.kind==='tree'||o.kind==='pine')){
    const cut=img.height-40
    c.drawImage(img,0,0,img.width,cut,left+breeze,top,img.width,cut)
    c.drawImage(img,0,cut,img.width,img.height-cut,left,top+cut,img.width,img.height-cut)
  }else c.drawImage(img,left,top)
}
// Keep the player and nearby combatants legible behind broad canopies and rooflines.
export function obscures(o:Prop,p:Pt,pitch:number){
  const roof=o.kind==='house'
  if(!roof&&o.kind!=='tree'&&o.kind!=='pine')return false
  const width=roof?o.w/2+17:o.kind==='pine'?32:43
  const height=roof?(o.w>=135?158:108):o.kind==='pine'?74:90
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
  // Subtle cliff-rim outline on atlas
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
  for(const e of g.foes)disk(c,e.x,e.y,18,'#ff735c')
  c.beginPath();c.moveTo(g.p.x,g.p.y)
  for(const [x,y] of g.path)c.lineTo(x,y)
  c.strokeStyle=gold;c.lineWidth=6;c.setLineDash([12,10]);c.stroke()
  for(const q of g.targets){disk(c,q.x,q.y,25,gold);disk(c,q.x,q.y,11,night)}
  disk(c,g.p.x,g.p.y,20,ice);disk(c,g.p.x,g.p.y,14,cyan)
  c.restore()
}
export class Render{
  c=document.querySelector('canvas')!.getContext('2d',{alpha:false})!
  private curGrade=lightGrades.morning
  title(t:number,q:number){
    const c=this.c
    this.curGrade=lightGrades.morning
    this.draw(outside('aven'),titleFrame,t,q)
    const cover=asset('ui/title')
    if(cover)c.drawImage(cover,0,0,576,324)
    const shade=c.createLinearGradient(0,0,415,0)
    shade.addColorStop(0,'#0a091cf9');shade.addColorStop(.42,'#0d0b22df');shade.addColorStop(.86,'#190f3011');shade.addColorStop(1,'#18102f09')
    rect(c,0,0,576,324,shade);rect(c,0,256,576,68,grade(c,256,324,'#08091c00','#080818ea'))
  }
  play(g:Game,q:number,motion:boolean,lang:Lang='en'){
    if(g.fracture.phase!=='off'){
      if(g.fracture3d){renderFracture3D(this.c,g,g.cam,lang,motion,asset);return}
      renderFracture(this.c,g,g.cam,lang,motion,asset)
      return
    }
    const targetGrade=lightGrades[timeOfDay(g.stage.region,g.stage.id,g.run.board)]
    this.curGrade=motion?lerpGrade(this.curGrade,targetGrade,0.035):targetGrade
    this.draw(g.m,g.cam,g.t,q,g,motion)
  }
  draw(m:World,cam:Frame,t:number,q:number,g?:Game,motion=true){
    const {x:px,top,width:w,height:h,pitch}=cam
    const c=this.c,p=g?.p||{x:394,y:282},py=top/pitch
    const row=(y:number)=>Math.round(y*pitch)
    const ring=(x:number,y:number,r:number,color:string)=>{
      disk(c,x,row(y),r,color+'26',.78*pitch);ellipse(c,x,row(y),r,color,.78*pitch,2)
    }
    const a=motion?t:0
    // One native canvas pixel per sprite pixel at every zoom. CSS scales the
    // finished frame to the viewport. Never interpolate the sprite sheets.
    if(c.canvas.width!==w)c.canvas.width=w
    if(c.canvas.height!==h)c.canvas.height=h
    c.imageSmoothingEnabled=false
    let bg=ground.get(m)
    if(!bg){bg=landscape(m);ground.set(m,bg)}
    c.save();c.translate(-px,-top)
    // Source-cropped blit: only draw the visible slice of the cached terrain canvas (huge FPS boost!).
    const sy=Math.max(0,Math.floor(top/pitch)),sh=Math.min(m.h-sy,Math.ceil(h/pitch)+2)
    c.drawImage(bg,px,sy,w,sh,px,row(sy),w,row(sy+sh)-row(sy))
    // Animated water ripples & cliffside waterfall mist spray!
    for(const b of m.waters){
      for(let j=0;j<Math.ceil(m.h/4);j++){
        const y=(j*4+Math.floor(a*9))%m.h
        if(row(y)<top||row(y)>top+h)continue
        if(b.crossings.every(k=>Math.abs(k-y)>42))rect(c,b.left+7+(j*113)%(b.right-b.left-27),row(y),6+Math.sin(a+j)*5,1,'#89e9ff89')
      }
      if(!m.room&&q){
        // South cliff waterfall animated streaks & billowing mist puffs
        for(let i=0;i<6;i++){
          const fx=b.left+(b.right-b.left)*(.29+i*.076)
          const fy=row(m.h-140)+((a*43+i*17)%row(100))
          rect(c,fx,fy,3,6,'#d8fffb99')
        }
        for(let i=0;i<3;i++){
          const mx=b.left+20+i*32+Math.sin(a*.9+i)*8
          glow(c,mx,row(m.h-32),20,'#c2f4f833')
        }
      }
    }
    // Gentle valley mist wisps drifting outside Aven's mountain rim.
    if(!m.room&&q){
      for(let i=0;i<8;i++){
        const mx=((i*240+a*12)%m.w)
        if(row(m.h-6)>=top&&row(m.h-6)<=top+h+24)glow(c,mx,row(m.h-6),68,'#8582b822')
        if(top<38)glow(c,((i*260+a*9)%m.w),row(12),58,'#7c77ad1c')
      }
    }
    const nearby=(o:Pt)=>o.x>px-144&&o.x<px+w+144&&o.y>py-30&&row(o.y)<top+h+186
    const list:{y:number;draw:()=>void}[]=[]
    const add=(y:number,draw:()=>void)=>list.push({y,draw})
    const objects=m.props.filter(nearby)
    for(const o of objects){
      if(!m.room&&['house','tree','pine','lamp','fountain','stall'].includes(o.kind))castShadow(c,o,row(o.y),this.curGrade.starAlpha)
      add(o.y,()=>{
        if(obscures(o,p,pitch))c.globalAlpha=.30
        else if(g&&(g.foes.some(e=>obscures(o,e,pitch))||g.escort&&obscures(o,g.escort,pitch)))c.globalAlpha=.46
        drawProp(c,o,motion&&q?a:0);c.globalAlpha=1
      })
    }
    // Lina's potted unopened seedling & interactive daily garden plots (dry → lush!).
    if(m.region==='aven'&&!m.room){
      const watered=g?.run.watered||[]
      for(const plot of gardenPlots){
        if(!nearby(plot))continue
        const wet=watered.includes(plot.id)
        if(plot.id==='plot-seedling'){
          add(plot.y,()=>{
            seedling(c,plot.x,plot.y,a)
            if(!wet&&g){
              // Subtle dry soil indicator & gentle dew droplet marker
              rect(c,plot.x-4,plot.y-9,8,2,'#c48e66')
              marker(c,plot.x,plot.y-29,a,'#7efaf1')
            }else if(wet){
              disk(c,plot.x+4,plot.y-14,2,'#ff96ba')
              glow(c,plot.x,plot.y-12,14,'#7efaf138')
            }
          })
        }else{
          add(plot.y,()=>{
            rect(c,plot.x-14,plot.y-10,28,12,night)
            rect(c,plot.x-13,plot.y-9,26,10,wet?'#2d5e4c':'#785240')
            for(let i=-9;i<=9;i+=6){
              rect(c,plot.x+i-1,plot.y-12-(wet?2:0),3,wet?6:4,wet?'#68c484':'#a68755')
              if(wet)rect(c,plot.x+i-1,plot.y-15,3,3,i===0?'#f497bc':'#ffd27e')
            }
            if(!wet&&g)marker(c,plot.x,plot.y-26,a,'#7efaf1')
            else if(wet)glow(c,plot.x,plot.y-10,16,'#65ffcc2e')
          })
        }
      }
      // Estate parcel pickup on porch OR visible delivered box beside Bram/Tala!
      const pState=g?.run.parcel||'none'
      if(pState==='none'&&nearby(parcelSpot)){
        add(parcelSpot.y,()=>{
          rect(c,parcelSpot.x-8,parcelSpot.y-12,16,12,night)
          rect(c,parcelSpot.x-7,parcelSpot.y-11,14,10,'#b87c54')
          rect(c,parcelSpot.x-1,parcelSpot.y-11,2,10,gold)
          rect(c,parcelSpot.x-7,parcelSpot.y-7,14,2,gold)
          if(g)marker(c,parcelSpot.x,parcelSpot.y-24,a,gold)
        })
      }else if(pState==='bram'||pState==='tala'){
        const dx=pState==='bram'?1965:1985,dy=pState==='bram'?978:578
        if(nearby({x:dx,y:dy}))add(dy,()=>{
          rect(c,dx-8,dy-12,16,12,night);rect(c,dx-7,dy-11,14,10,'#b87c54')
          rect(c,dx-1,dy-11,2,10,gold);rect(c,dx-7,dy-7,14,2,cyan)
        })
      }
    }
    if(m.room==='Observatory'&&g&&!g.run.observed){
      marker(c,observatoryConsole.x,row(observatoryConsole.y)-22,a,cyan)
    }
    if(m.room==='Watchtower'&&g&&!g.run.watchtowerChecked){
      marker(c,watchtowerConsole.x,row(watchtowerConsole.y)-22,a,gold)
    }
    // Subtle animated waterfall mist & petal drift in Aven outdoor plateau
    if(m.region==='aven'&&!m.room&&motion){
      for(let i=0;i<5;i++){
        const mx=940+((i*19)%65),my=1425+((a*26+i*11)%34)
        rect(c,mx,my,4,2,'rgba(126,250,241,0.38)')
      }
    }
    if(m.room){ellipse(c,288,row(263),21,cyan,.53*pitch);marker(c,288,row(269),a,cyan)}
    const target=g?.target
    if(g&&g.trailOn&&target&&!g.foes.length&&distance(p,target)>42){
      // Crisp animated pixel-art glowing trail along the actual walkable BFS route
      // (zero per-bead radial gradients for locked 60 FPS even on software renderers).
      let prev=p,travel=0
      for(const [x,y] of g.path){
        const d=Math.hypot(x-prev.x,y-prev.y)
        for(let l=0;l<d;l+=10){
          const xx=prev.x+(x-prev.x)*l/d,yy=prev.y+(y-prev.y)*l/d
          const distFromStart=travel+l
          if(distFromStart>22&&distFromStart<290){
            const pulse=.42+.45*Math.max(0,Math.sin(distFromStart*.09-a*5.2))
            const fade=pulse*(1-distFromStart/340)
            const ry=row(yy)
            c.globalAlpha=fade*.42
            rect(c,xx-3,ry-3,7,7,gold)
            c.globalAlpha=fade
            rect(c,xx-1,ry-1,3,3,gold)
            if(pulse>.78)rect(c,xx,ry,1,1,ice)
          }
        }
        travel+=d;prev={x,y}
        if(travel>295)break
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
      add(lp.y,()=>{
        walker(c,o.label,lp.x,lp.y,walking?Math.atan2(lp.y-earlier.y,lp.x-earlier.x):distance(lp,p)<93?Math.atan2(p.y-lp.y,p.x-lp.x):1.4,a,walking?t*5:0)
        if(g&&o.line.startsWith('nb:')&&!g.run.seenScenes.includes(o.line)&&!g.foes.length){
          marker(c,lp.x,lp.y-42,a,'#6ef0d8')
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
        for(const b of g.boxes)if(b.hp>0)add(b.y,()=>{
          rect(c,b.x-11,b.y-21,22,22,night);rect(c,b.x-9,b.y-19,18,17,'#8e5b63')
          rect(c,b.x-8,b.y-19,16,5,'#d89868');rect(c,b.x-3,b.y-12,6,6,cyan)
          rect(c,b.x-5,b.y-10,10,2,cyan)
        })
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
            disk(c,unit.x,unit.y,13,cyan+'26',.78*pitch)
            ellipse(c,unit.x,unit.y,13,cyan,.78*pitch,2)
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
            if(e.shift>0)glow(c,e.x,e.y-22,47,'#be8cffcf')
            else robot(c,e,t)
            if(armored(e)){
              ellipse(c,e.x,e.y-28,35,gold,1,2)
              if(e.boss)ellipse(c,e.x,e.y-28,41,ice,.9,1)
            }
          })
        }
        for(const s of g.strikes){
          ring(s.x,s.y,27,s.t>0?'#ff6253':ice)
          if(s.t>0)ellipse(c,s.x,row(s.y),s.t*32,gold,.77*pitch)
          else glow(c,s.x,row(s.y),47,'#ff845acc')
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
      const v=g.p
      if(v.inv>0&&Math.floor(t*14)%2)c.globalAlpha=.56
      const facing=Math.atan2(Math.sin(v.dir)*pitch,Math.cos(v.dir))
      const blade=g.run.loadout.blade
      let action:Motion|undefined
      const anim=(pose:Motion['pose'],progress:number)=>({pose,phase:clamp(Math.floor(progress*8),0,7),blade})
      if(v.hit)action=anim('hit',1-v.hit/.2)
      else if(v.dodge)action=anim(v.dodge>.09?'sprint':'dodge',1-v.dodge/.17)
      else if(g.parryFx.length)action=anim('parry',1-g.parryFx[0].t/.26)
      else if(v.swing)action=anim('strike',1-v.swing/blades[blade].cooldown)
      else if(v.shot)action=anim('recoil',1-v.shot/.19)
      else if(g.gestureEnd>t)action=anim(g.gesture,1-(g.gestureEnd-t)/.72)
      walker(c,'NICRIS',p.x,p.y,facing,a,v.run,v.shot>0,g.run.loadout,action)
      c.globalAlpha=1
      if(g.pulse>0){
        const pic=asset('fx/relic'),r=(.52-g.pulse)*310
        if(pic)c.drawImage(pic,Math.floor(r/21)*128,0,128,128,p.x-r,p.y-r,r*2,r*2)
        else{
          disk(c,p.x,p.y,r,'#c689ff26',.78*pitch)
          ellipse(c,p.x,p.y,r,'#c689ff',.78*pitch,2)
        }
      }
    })
    list.sort((a,b)=>a.y-b.y).forEach(item=>{
      const shift=row(item.y)-Math.round(item.y)
      c.translate(0,shift);item.draw();c.translate(0,-shift)
    })
    if(g){
      for(const s of g.slashFx)drawSlash(c,s,pitch)
      for(const pf of g.parryFx){
        const pr=(1-pf.t/.26)*38+10
        c.save();c.globalAlpha=pf.t/.26
        ellipse(c,pf.x,row(pf.y),pr,'#b8fffa',.9,2)
        ellipse(c,pf.x,row(pf.y),pr*.65,ice,.9,1)
        glow(c,pf.x,row(pf.y),pr,'#b8fffa55')
        c.restore()
      }
    }
    if(q){
      const lampScale=.55+this.curGrade.lampAlpha*1.4
      for(const o of objects)if(o.kind==='lamp'||o.kind==='fountain'){
        c.globalAlpha=o.kind==='lamp'?Math.min(1,lampScale):1
        glow(c,o.x,row(o.y)-24,45+Math.sin(a*3+o.x)*3,o.kind==='lamp'?'#ff9a385a':'#62fffa50')
      }
      c.globalAlpha=1
      for(let j=0;j<q*32;j++){
        const x=px+((j*113+Math.sin(a+j)*8+3800-px*1.12)%768),y=py+((j*47-a*5%480+3500-py*1.12)%480)
        rect(c,x,row(y),2,1,j%2?'#fff4aeaf':'#f8aedfbc')
      }
      // Subtle floating rose/lilac petals over Aven garden & orchard.
      if(m.region==='aven'&&!m.room&&q===2){
        for(let j=0;j<12;j++){
          const bx=540+((j*37+a*14)%260),by=210+((j*29+a*7)%190)
          rect(c,bx+Math.sin(a+j)*5,row(by),2,1,j%2?'#eb7da5cc':'#d4a6ffbb')
        }
      }

    }
    if(g){
      if(q)for(const s of g.sparks)rect(c,s.x,row(s.y),2,2,s.c)
      for(const b of g.bolts){
        const y=row(b.y)-13
        glow(c,b.x,y,14,b.good?'#3bfffd91':'#ff53299c')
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
      // Lit pools are local to real lamps and doors. Preserve bright emissive sources.
      if(q&&gr.lampAlpha>.22)for(const o of objects){
        if(o.kind!=='lamp'&&o.kind!=='house')continue
        c.save();c.globalAlpha=gr.lampAlpha;c.translate(o.x-px,row(o.y)-top)
        c.scale(1,.6);glow(c,0,-3,o.kind==='lamp'?49:28,'#ffbf769c');c.restore()
        if(o.kind==='lamp')rect(c,o.x-px-1,row(o.y)-top-29,3,4,'#ffe0ab')
      }
    }
    if(g?.p.hit)rect(c,0,0,w,h,'#ff51462c')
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
