import {Scenery,bush,lamp} from './scenery.ts'
import {person,robot} from './actors.ts'
import {type Pen,rect,disk,grade,line,glow,gold,night,cyan,ice} from './paint.ts'
import type {Game} from './game.ts'
import {G,hazard,pit} from './physics.ts'
import {asset} from './assets.ts'
import {armored} from './enemies.ts'
function tile(c:Pen,x:number,y:number,w:number,fragile=false){
  rect(c,x,y,w,12,night);rect(c,x,y,w,2,fragile?'#fc6e61':'#d8b9bb')
  rect(c,x+1,y+2,w-2,4,fragile?'#a64c47':'#665475')
  rect(c,x+4,y+8,w-8,1,fragile?gold:'#837094')
  if(fragile)line(c,x+7,y,x+14,y+9,night,2)
}
export class Render{
  c=document.querySelector('canvas')!.getContext('2d',{alpha:false})!
  scene=new Scenery()
  title(t:number,q:number){
    const c=this.c
    c.imageSmoothingEnabled=false
    this.scene.show(c,'garden',0,t,true,q)
    for(let x=0;x<576;x+=16){
      rect(c,x,269,16,55,night);tile(c,x,267,16)
      if(x<320||x>452)rect(c,x,235,3,32,night)
    }
    rect(c,0,232,326,4,night);rect(c,453,232,125,4,night)
    rect(c,0,232,326,1,gold);rect(c,453,232,125,1,gold)
    for(let x=0;x<576;x+=48){
      rect(c,x,282,42,14,'#211b35');rect(c,x-20,299,42,14,'#211b35')
    }
    lamp(c,321,267,61);lamp(c,459,267,45)
    bush(c,241,265,75,24,32);bush(c,477,265,108,34,8)
    for(let i=0;i<6;i++)bush(c,464+i*22,326,44,21+i*7,99+i)
    bush(c,208,328,125,33,53)
    c.save();c.translate(390,267);c.scale(2,2);person(c,'NICRIS',0,0,1,t,0,false,undefined,true);c.restore()
    for(let j=0;j<108;j++){
      const h=Math.max(0,Math.floor(100-Math.sqrt(108**2-j*j)))
      rect(c,447+j,0,1,h,night)
      if(h>0)rect(c,447+j,h,1,2,'#775473')
    }
    rect(c,552,0,24,224,night);rect(c,554,0,3,222,'#503557')
    rect(c,546,87,30,9,night);rect(c,546,88,30,2,'#664467')
    for(let i=0;i<58;i++){
      const x=479+i*2,y=4+Math.sin(i)*7+(i%11)*1.7+i*.6
      rect(c,x,0,4,y,night);rect(c,x,y-2,3,3,'#312041')
    }
    const shade=c.createLinearGradient(0,0,380,10)
    shade.addColorStop(0,'#090a1cf5');shade.addColorStop(.38,'#110d26e8');shade.addColorStop(.7,'#170f30a3');shade.addColorStop(1,'#0c092300')
    rect(c,0,0,576,324,shade)
    rect(c,0,261,576,63,grade(c,261,324,'#0e0b1a00','#090816d9'))
    const title=asset('ui/title')
    if(title)c.drawImage(title,0,0,576,324)
  }
  play(g:Game,q:number,motion:boolean){
    const c=this.c,{p,t,stage:s,cam}=g
    c.imageSmoothingEnabled=false
    this.scene.show(c,s.place,cam,motion?t:0,false,q)
    c.save();c.translate(-Math.round(cam),motion?Math.round(Math.sin(t*127)*g.shake):0)
    const x0=Math.max(0,Math.floor(cam/32)*32)
    for(let x=x0;x<cam+608;x+=32){
      const img=asset('tiles/'+s.place)
      let a=x
      while(a<x+32){
        const gap=pit(s,a)
        if(gap){a=gap[0]+gap[1];continue}
        const b=Math.min(x+32,s.pits?.find(([start])=>start>a)?.[0]??Infinity)
        const w=b-a
        rect(c,a,G,w,71,night);tile(c,a,G,w)
        if(w===32){
          rect(c,a+2,G+16,28,28,'#231d39');rect(c,a+4,G+18,25,25,'#17132b')
          line(c,a+2,G+17,a+24,G+40,'#302440',3);rect(c,a+6,G+21,6,2,x%96?'#674e6c':cyan)
          if(img)c.drawImage(img,a,G,32,64)
        }
        a=b
      }
    }
    for(const [x,w] of s.pits||[]){
      rect(c,x,302,w,22,grade(c,302,324,'#ff494000','#ff563a80'))
      rect(c,x-5,G,5,11,gold);rect(c,x+w,G,5,11,gold)
    }
    for(const r of g.rails)if(r.timer<.75&&r.x<cam+576&&r.x+r.w>cam){
      for(let i=0;i<r.w;i+=24)tile(c,r.x+i,r.y+Math.sin(t*50)*r.timer*3,Math.min(24,r.w-i),r.fragile)
      rect(c,r.x+6,r.y+11,r.w-12,1,r.fragile?gold:cyan)
    }
    for(const [x,type] of s.hazards||[]){
      const state=hazard(type,t,x),color=state==='hot'?'#ff795d':gold
      const y=type==='vent'?G-51:0,h=type==='arc'?G-54:G-y
      rect(c,x-17,y+h-4,34,4,'#663e4a')
      if(state!=='safe'){
        rect(c,x-14,y,28,h,state==='hot'?'#ff553390':'#ffb33b39')
        rect(c,x-1,y,2,h,color)
        if(state==='hot')rect(c,x-4,y,8,h,'#fff5b9')
      }
    }
    for(const b of g.boxes)if(b.hp){
      rect(c,b.x-15,G-30,30,30,night);rect(c,b.x-13,G-28,26,26,'#91544c')
      rect(c,b.x-11,G-26,22,22,'#3b2943')
      for(let d=-1;d<=1;d+=2)line(c,b.x+d*10-1,G-26,b.x-d*10-1,G-7,'#d07c4f',3)
      rect(c,b.x-4,G-17,8,4,gold)
    }
    for(const o of g.orbs){
      if(Math.abs(o.x-cam-288)>310)continue
      const y=o.y+Math.sin(t*3+o.x)*3,color=o.heal?cyan:gold
      glow(c,o.x,y,12,o.heal?'#62ffe976':'#ffb86591')
      if(o.heal){rect(c,o.x-5,y-2,10,4,color);rect(c,o.x-2,y-5,4,10,color)}
      else for(let n=-4;n<=4;n++)rect(c,o.x-Math.floor((5-Math.abs(n))*.72),y+n,Math.floor((5-Math.abs(n))*.72)*2+1,1,n<0?ice:color)
    }
    if(s.defense||s.id==='sentinel'){
      rect(c,148,66,2,189,cyan);glow(c,149,218,40,'#69fff874')
      rect(c,3,133,128,47,night);rect(c,11,117,73,18,'#665573')
      rect(c,25,122,50,6,cyan);rect(c,78,145,47,15,'#695275')
      rect(c,10,145,57,7,gold);rect(c,16,178,8,40,night);rect(c,97,178,8,40,night)
    }
    if(s.collapse){
      rect(c,g.edge-620,0,620,324,'#250f28ed')
      for(let j=0;j<324;j+=7)rect(c,g.edge-3,j,6+Math.sin(t*16+j)*4,8,'#ff7554')
    }
    const exit=s.width-38
    if(!s.defense&&!s.relic&&s.id!=='sentinel'&&(!s.tasks||s.escort)){
      rect(c,exit-8,G-62,19,62,'#1a1633');rect(c,exit,G-60,3,60,cyan)
      for(let n=0;n<2;n++){line(c,exit-19+n*7,218,exit-14+n*7,223,cyan,2);line(c,exit-19+n*7,228,exit-14+n*7,223,cyan,2)}
    }
    if(s.id==='intercept'||s.id==='jump'||s.id==='alarm'){
      const x=s.width-143
      rect(c,x-42,153,127,39,night);rect(c,x-68,159,38,20,'#615073')
      rect(c,x-42,154,109,6,'#978899');rect(c,x-38,160,4,30,gold)
      for(let n=0;n<32;n++)rect(c,x+68+n,154+n*.75,1,36-n*.77,night)
      rect(c,x+20,162,49,9,cyan);rect(c,x-16,164,28,25,'#383053')
      rect(c,x-8,169,14,20,gold);line(c,x-7,191,x-39,251,'#655778',6)
      for(let n=0;n<2;n++)glow(c,x+60-n*68,195,30,'#73eaf492')
    }
    for(const [who,x] of s.cast||[])person(c,who,x,G,p.x>x?1:-1,t)
    s.tasks?.forEach(([x,_,who,h],idx)=>{
      if(idx<g.task)return
      const y=G-(h||0)
      if(who&&!s.cast?.some(a=>a[1]===x))person(c,who,x,y,-1,t)
      if(!who){
        rect(c,x-13,y-32,26,32,night);rect(c,x-10,y-28,20,14,'#315466')
        rect(c,x-8,y-25,15,2,cyan);rect(c,x-8,y-21,8,2,cyan);rect(c,x-8,y-10,3,3,gold)
      }
      if(idx===g.task){
        for(let i=0;i<6;i++)rect(c,x-6+i,y-52+i+Math.sin(t*4)*2,13-2*i,1,gold)
        glow(c,x,y-49,15,'#ffb74575')
      }
    })
    if(s.place==='garden'){rect(c,839,247,15,9,'#995453');rect(c,845,236,2,11,'#79c77a');rect(c,841,236,5,4,'#9fe5aa');rect(c,846,233,6,4,'#7aca91')}
    if(s.relic){
      glow(c,147,210,62,'#7b47ffc9')
      for(let j=-17;j<=17;j++){
        const w=10-Math.abs(j)*.57
        rect(c,147-w,210+j,w,1,cyan);rect(c,147,210+j,w,1,'#9769fa')
      }
    }
    if(s.escort)for(let k=0;k<g.task;k++){
      const x=Math.max(12,g.escortX-k*22)
      person(c,s.tasks?.[k][2]||'Survivor',x,G-(pit(s,x)?44:0),p.dir,t,Math.abs(p.vx)>5?t*10+k:0)
    }
    for(const e of g.foes){
      if(e.x<cam-50||e.x>cam+626)continue
      if(e.shift>0)glow(c,e.x,e.y-30,60,'#c78bffaf')
      else robot(c,e,t)
      if(armored(e)&&!e.shift){
        for(let a=0;a<72;a++)rect(c,e.x+Math.cos(a*Math.PI/36)*40,e.y-34+Math.sin(a*Math.PI/36)*43,2,2,a%3?gold:ice)
      }
      if(e.role==='sentinel'&&e.warning>0&&e.step%3===0){
        for(let a=24;a<=250;a+=18)rect(c,e.x+e.dir*a,G-10,10,2,gold)
      }
      if(e.warning>0&&e.role==='sentinel'&&e.step%3===2)for(let j=1-e.phase;j<e.phase;j++)rect(c,e.target+j*84-19,0,38,G,'#ff80583f')
    }
    for(const a of g.strikes){rect(c,a.x-18,0,36,G,'#ff5c4982');rect(c,a.x-5,0,10,G,ice)}
    if(p.on)disk(c,p.x,p.y,13,'#110d235e',.16)
    if(p.inv<=0||Math.floor(t*17)%3){
      if(p.dash){rect(c,p.x-p.dir*46,p.y-22,p.dir*46,12,'#79f8fc79');rect(c,p.x-p.dir*54,p.y-17,p.dir*54,2,cyan)}
      person(c,'NICRIS',p.x,p.y,p.dir,t,p.on&&Math.abs(p.vx)>3?p.run:0,!p.on,p.shot>0?p.aim:undefined)
      if(p.shot>.116){
        const x=p.x+22*Math.cos(p.aim),y=p.y-17+22*Math.sin(p.aim)
        glow(c,x,y,14,'#82fff9ba');rect(c,x-2,y-2,4,4,ice)
      }
    }
    if(p.swing>.23)for(let j=0;j<50;j++){
      const a=j*.086-2.15,r=53-(.48-p.swing)*56
      rect(c,p.x+p.dir*Math.cos(a)*r,p.y-15+Math.sin(a)*r*.71,4,3,j%3?cyan:ice)
    }
    if(g.pulse>0){
      const img=asset('fx/relic')
      if(img)c.drawImage(img,Math.floor((.52-g.pulse)*8/.52)*128,0,128,128,p.x-300,p.y-316,600,600)
      else{
        glow(c,p.x,p.y,415,'#956fff9a')
        for(let n=0;n<240;n++)rect(c,p.x+Math.cos(n*.026)*(1-g.pulse*2)*320,p.y-16+Math.sin(n*.026)*(1-g.pulse*2)*260,5,5,cyan)
      }
    }
    for(const b of g.bolts){
      glow(c,b.x,b.y,12,b.good?'#3bfffd7d':'#ff5b278a')
      if(b.good)line(c,b.x,b.y,b.x-b.vx*.026,b.y-b.vy*.026,cyan,2)
      else{disk(c,b.x,b.y,5,'#ff5229');disk(c,b.x,b.y,3,gold)}
      rect(c,b.x-1,b.y-1,3,3,ice)
    }
    if(q)for(const v of g.sparks)rect(c,v.x,v.y,2,2,v.c)
    if(q&&!s.defense)for(let x=Math.floor(cam*1.13/280)*280;x<=cam*1.13+618;x+=280){
      const xx=x-Math.round(cam*.13)
      if(s.place==='garden'||s.place==='colony')bush(c,xx,322,70,28,x+2)
      else{
        rect(c,xx,290,26,36,'#0f0b1d')
        rect(c,xx-7,290,39,6,'#282139');rect(c,xx-5,291,35,1,'#443959')
        rect(c,xx+2,299,6,2,gold)
      }
    }
    c.restore()
    if(p.hit>0)rect(c,0,0,576,324,'#ff54432a')
    if(g.awakening>0&&g.awakening<.52){
      rect(c,0,0,576,324,grade(c,0,324,'#0b071e','#3d0d51','#ee967a'))
      for(let i=0;i<201;i++)if(i>g.awakening*405)rect(c,i*147%576,i*41%176,1,1,ice)
      for(let i=0;i<48;i++){
        const top=80+(i*57%119)
        rect(c,i*13,top,17,260,night)
        rect(c,i*13+7,top-18,3,24,night)
        rect(c,i*13+1,top+8,8,2,'#fb786b')
      }
    }
  }
}
