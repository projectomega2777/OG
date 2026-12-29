import {type Pen,pen,rect,line,disk,glow,gold,night,cyan,ice,grade} from './paint.ts'
import {landscape,object,ellipse} from './scenery.ts'
import {type World,type Prop,outside,xy,inside,exterior} from './world.ts'
import {walker,robot} from './actors.ts'
import {armored} from './enemies.ts'
import {distance,clamp} from './physics.ts'
import type {Pt} from './data.ts'
import type {Game} from './game.ts'
import {asset} from './assets.ts'
import type {Camera} from './camera.ts'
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
const shapes=new WeakMap<Prop,HTMLCanvasElement>()
const ground=new WeakMap<World,HTMLCanvasElement>()
function drawProp(c:Pen,o:Prop){
  const art=asset('tiles/'+o.kind)
  if(art){c.drawImage(art,Math.round(o.x-art.width/2),o.y-art.height);return}
  let img=shapes.get(o)
  if(!img){
    const off=pen(Math.max(108,o.w+48),o.kind==='house'?186:112)
    off.translate(off.canvas.width/2,off.canvas.height-6);object(off,o)
    img=off.canvas;shapes.set(o,img)
  }
  c.drawImage(img,Math.round(o.x-img.width/2),o.y-img.height+6)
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
  rect(c,0,0,m.w,m.h,'#191b33')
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
  title(t:number,q:number){
    const c=this.c
    this.draw(outside('aven'),titleFrame,t,q)
    const cover=asset('ui/title')
    if(cover)c.drawImage(cover,0,0,576,324)
    const shade=c.createLinearGradient(0,0,415,0)
    shade.addColorStop(0,'#0a091cf9');shade.addColorStop(.42,'#0d0b22df');shade.addColorStop(.86,'#190f3011');shade.addColorStop(1,'#18102f09')
    rect(c,0,0,576,324,shade);rect(c,0,256,576,68,grade(c,256,324,'#08091c00','#080818ea'))
  }
  play(g:Game,q:number,motion:boolean){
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
    c.drawImage(bg,0,0,m.w,row(m.h))
    for(const b of m.waters){
      for(let j=0;j<Math.ceil(m.h/4);j++){
        const y=(j*4+Math.floor(a*9))%m.h
        if(row(y)<top||row(y)>top+h)continue
        if(b.crossings.every(k=>Math.abs(k-y)>42))rect(c,b.left+7+(j*113)%(b.right-b.left-27),row(y),6+Math.sin(a+j)*5,1,'#89e9ff89')
      }
    }
    const nearby=(o:Pt)=>o.x>px-144&&o.x<px+w+144&&o.y>py-30&&row(o.y)<top+h+186
    const list:{y:number;draw:()=>void}[]=[]
    const add=(y:number,draw:()=>void)=>list.push({y,draw})
    const objects=m.props.filter(nearby)
    for(const o of objects){
      add(o.y,()=>{
        if(obscures(o,p,pitch))c.globalAlpha=.25
        else if(g&&(g.foes.some(e=>obscures(o,e,pitch))||g.escort&&obscures(o,g.escort,pitch)))c.globalAlpha=.43
        drawProp(c,o);c.globalAlpha=1
      })
    }
    if(m.room){ellipse(c,288,row(263),21,cyan,.53*pitch);marker(c,288,row(269),a,cyan)}
    const target=g?.target
    if(g&&target&&!g.foes.length&&distance(p,target)>98){
      let prev=p
      for(const [x,y] of g.path.slice(0,13)){
        const d=Math.hypot(x-prev.x,y-prev.y)
        for(let l=0;l<d;l+=12){
          const xx=prev.x+(x-prev.x)*l/d,yy=prev.y+(y-prev.y)*l/d
          const len=Math.hypot(xx-p.x,yy-p.y)
          if(len>27&&len<126)rect(c,xx,row(yy),3,2,'#ffe0a09e')
        }
        prev={x,y}
        if(distance(prev,p)>127)break
      }
    }
    const actors=[...m.npcs]
    if(g&&g.here&&g.stage.actor&&!actors.some(o=>o.label===g.stage.actor)&&!g.escort){
      actors.push({...g.center,label:g.stage.actor,line:''})
    }
    for(const o of actors)if(nearby(o)){
      add(o.y,()=>walker(c,o.label,o.x,o.y,distance(o,p)<93?Math.atan2(p.y-o.y,p.x-o.x):1.4,a))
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
              for(let d=12;d<len;d+=6)rect(c,e.x+Math.cos(e.dir)*d,row(e.y+Math.sin(e.dir)*d),3,3,'#ffb261')
            }
          }
          if(nearby(e))add(e.y,()=>{
            disk(c,e.x,e.y,14,'#0e092588',.39)
            if(e.shift>0)glow(c,e.x,e.y-22,47,'#be8cffcf')
            else robot(c,e,t)
            if(armored(e))ellipse(c,e.x,e.y-28,35,gold,1,2)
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
      walker(c,'NICRIS',p.x,p.y,facing,a,v.run,v.shot>0,g.run.loadout)
      c.globalAlpha=1
      if(v.swing>.33)ellipse(c,p.x,p.y-8,52-(.55-v.swing)*88,cyan,.85*pitch,3)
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
    if(q){
      for(const o of objects)if(o.kind==='lamp'||o.kind==='fountain')glow(c,o.x,row(o.y)-24,45+Math.sin(a*3+o.x)*3,o.kind==='lamp'?'#ff9a385a':'#62fffa50')
      for(let j=0;j<q*32;j++){
        const x=px+((j*113+Math.sin(a+j)*8+3800-px*1.12)%768),y=py+((j*47-a*5%480+3500-py*1.12)%480)
        rect(c,x,row(y),2,1,j%2?'#fff4aeaf':'#f8aedfbc')
      }
      if(q>1)for(let k=0;k<4;k++)glow(c,px+w*(k+.5)/4+Math.sin(a*.2+k)*21,top+20+Math.sin(k+a*.15)*60,163,'#b6bef424')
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
