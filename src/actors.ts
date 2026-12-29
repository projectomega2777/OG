import {type Pen,rect,line,disk,glow,gold,cyan,ice,night} from './paint.ts'
import {type Enemy,shielding,mid} from './enemies.ts'
import {coats,type Loadout} from './equipment.ts'
import {asset} from './assets.ts'
export type Expression='neutral'|'warm'|'alert'|'determined'|'worried'|'quiet'
const styles:Record<string,string[]>={
  NICRIS:['#303049','#8e66fe','#211930','#b87058'],
  Lina:['#525472','#c394ff','#a14e42','#d68b62'],Jan:['#474365','#ffbb76','#e9d7c5','#a26047'],
  Rook:['#545065','#ffc05a','#412331','#b67557'],Ivara:['#383652','#fdb870','#514057','#b4765b'],
  Sol:['#c9ccdc','#ad8cf8','#f4ede1','#b9765d'],Sera:['#924135','#f19e64','#311b26','#8b4d39'],
  Survivor:['#564564','#85daca','#e4a386','#9c604a'],'Dock operator':['#956050','#ffcd91','#594363','#bb7454'],
  Resident:['#4b4564','#e898a8','#4e3a46','#be7b5e'],
  Tala:['#6b4558','#ffca75','#2d1c30','#b77258'],
  Bram:['#7d503e','#f8e2b5','#5e4a44','#c48462'],
  Nera:['#2f566c','#7efaf1','#1d182f','#b06b55'],
  Vey:['#3b425c','#ffc572','#8a839e','#9e624d']
}
export const slug=(s:string)=>s.toLowerCase().replaceAll(' ','-')
function portraitPose(c:Pen,name:string,expr:Expression='neutral'){
  const [coat,trim,hair,skin]=styles[name]||styles.Survivor
  c.save();c.translate(11,37)
  const b=(x:number,y:number,w:number,h:number,color:string)=>rect(c,x,y,w,h,color)
  if(name==='NICRIS'||name==='Lina'){
    for(let a=0;a<14;a++){
      const yy=-24+Math.floor(a*.47+Math.sin(a*.32)*1.3)
      b(-6-a,yy,1,6-a%2,'#513599');b(-6-a,yy,1,2,trim)
    }
  }
  b(-6,-22,12,14,night);b(-5,-22,9,11,coat);b(-6,-15,12,2,'#856167')
  b(0,-15,3,2,gold);b(4,-21,1,6,'#cbc7d4')
  b(-5,-33,10,3,hair);b(-6,-31,13,8,hair)
  b(-4,-30,11,7,skin);b(-4,-26,4,2,'#974d47');b(5,-24,3,1,skin)
  // Facial expression details (brow, eye gleam, mouth cue).
  const browY=expr==='determined'||expr==='alert'?-29:expr==='worried'?-30:-29
  b(3,browY,3,1,hair)
  b(4,-28,2,expr==='quiet'?1:2,night)
  b(5,-28,1,1,expr==='alert'?gold:expr==='warm'?'#fff3c4':'#ffdf9f')
  if(expr==='warm')b(3,-25,3,1,'#f2b9a2')
  else if(expr==='worried')b(3,-24,2,1,'#6a383a')
  else if(expr==='determined')b(3,-25,3,1,'#6a383a')
  b(-6,-32,13,4,hair);b(-4,-34,7,3,hair);b(-7,-30,5,7,hair);b(-4,-31,6,3,hair)
  b(-5,-33,8,1,'#ffffff37');b(-7,-31,2,2,'#ffffff36')
  if(name==='NICRIS'){
    b(1,-33,3,2,'#cec3d1');b(3,-31,2,2,ice);b(-8,-29,5,2,hair)
  }else if(name==='Rook'||name==='Sol'){b(-5,-29,12,3,night);b(1,-29,5,2,trim)}
  else if(name==='Lina'||name==='Ivara'){
    b(-9,-30,5,10,hair);b(-8,-31,3,2,gold)
    if(name==='Ivara')b(2,-26,1,3,'#925048')
  }
  else if(name==='Sera'||name==='Dock operator'){b(-7,-33,14,3,gold);b(2,-31,7,2,trim)}
  b(-6,-23,13,3,trim);b(-7,-22,10,2,'#56349b')
  b(-7,-20,6,9,night);b(-7,-21,6,3,'#d7cbdb');b(-6,-18,4,6,coat)
  b(-6,-14,4,2,expr==='alert'?gold:cyan);b(-6,-12,4,3,skin)
  c.restore()
}
export function robot(c:Pen,e:Enemy,t:number){
  const {role:r,warning,flash,dir:facing}=e
  const dir=Math.cos(facing)<0?-1:1
  const boss=r==='sentinel'||r==='warden',col=flash?ice:warning?gold:'#ff5f69',shell=flash?'#ffe3d8':r==='warden'?'#4e496b':'#462440'
  c.save();c.translate(Math.round(e.x),Math.round(mid(e)));c.scale(dir,1)
  if(boss)c.scale(2,2)
  const pic=asset('sprites/enemies/'+r)
  if(pic){
    // Support native 128x128 boss cells cleanly without doubling pixels.
    if(boss&&pic.naturalWidth>=128)c.scale(.5,.5)
    const size=boss&&pic.naturalWidth>=128?96:36
    c.drawImage(pic,-size/2,-size/2,size,size)
  }else if(r==='target'){
    disk(c,0,0,13,night);disk(c,0,0,11,col);disk(c,0,0,8,night);disk(c,0,0,4,col)
  }else if(r==='scout'||r==='turret'){
    for(const d of [-1,1]){
      rect(c,d*14-4,-8,8,15,night);rect(c,d*14-3,-7,6,3,col)
      rect(c,d*14-2,8,4,Math.sin(t*23)*2+5,gold)
    }
    disk(c,0,0,11,shell,.83);disk(c,0,0,8,night,.8);disk(c,0,0,4,col)
  }else{
    for(const d of [-1,1]){
      rect(c,d*5-3,4,11,6,night);rect(c,d*5-3,4,6,11,night);rect(c,d*6-2,6,5,3,shell)
      rect(c,d*9-4,-6,8,11,night);rect(c,d*9-4,-6,8,3,col)
      if(boss){
        line(c,3*d,-8,10*d,-20,'#d9ccbf',3)
        line(c,10*d,-6,17*d,9,r==='warden'?'#3b5575':'#793c66',4);rect(c,d*15,1,2,7,col)
      }
    }
    rect(c,-8,-7,16,15,shell);rect(c,-7,-15,15,10,boss?(r==='warden'?'#5acee4':'#d4c6c9'):night)
    rect(c,-5,-12,14,5,night);rect(c,1,-11,8,2,col);rect(c,-2,-5,4,8,col)
    if(warning>0&&boss){rect(c,-1,-28,2,6,gold);rect(c,-1,-21,2,2,ice)}
    if(shielding(e)){rect(c,12,-17,5,32,'#cd5c36');rect(c,15,-15,3,29,gold)}
    if(e.open>0){rect(c,-4,-21,2,3,'#e7e4f8');rect(c,2,-23,2,4,'#ffd790')}
  }
  if(warning>0){rect(c,-1,-28,2,6,gold);rect(c,-1,-21,2,2,ice);glow(c,0,-7,22,'#ff74577c')}
  c.restore()
  if(!boss&&e.hp<e.max){rect(c,e.x-11,mid(e)-21,22,2,night);rect(c,e.x-11,mid(e)-21,22*e.hp/e.max,2,'#ff8c71')}
}
export function portrait(canvas:HTMLCanvasElement,name:string,expr:Expression='neutral'){
  const c=canvas.getContext('2d')!;c.imageSmoothingEnabled=false
  c.clearRect(0,0,canvas.width,canvas.height)
  const img=asset('portraits/'+slug(name))
  if(img)c.drawImage(img,0,0,64,64)
  else if(['Iris','Radio'].includes(name)){
    const waveCol=expr==='alert'?gold:cyan
    for(let n=-20;n<=20;n++){
      const h=(20-Math.abs(n))*(name==='Radio'?.2+Math.abs(Math.sin(n)):.9)
      rect(c,n+32,32-h,1,2*h,n<0?waveCol:'#815dea')
    }
    glow(c,32,32,26,expr==='alert'?'#ffca7577':'#98fff777')
  }else if(name==='Sentinel'){
    c.save();c.translate(32,51);c.scale(1.5,1.5)
    robot(c,{x:0,y:29,boss:true,role:'sentinel',dir:1,hp:1,max:1,open:0,warning:0,flash:0} as Enemy,0)
    c.restore()
  }else{
    c.save();c.scale(3,3);portraitPose(c,name,expr);c.restore()
  }
}
export function seedling(c:Pen,x:number,y:number,t:number){
  const sway=Math.round(Math.sin(t*2.1))
  c.save();c.translate(Math.round(x),Math.round(y))
  disk(c,0,0,7,'#0b0b2388',.38)
  rect(c,-5,-8,10,8,night);rect(c,-4,-7,8,6,'#995453');rect(c,-5,-9,10,2,'#c7755f')
  rect(c,-3,-9,6,2,'#3f282a')
  // Two fresh sprout leaves and one closed violet-rose bud (unopened in demo).
  rect(c,-1,-15,2,7,'#4e9e68')
  rect(c,-5+sway,-14,4,2,'#78b872');rect(c,1+sway,-13,4,2,'#9fe5aa')
  rect(c,-1+sway,-17,3,3,'#c394ff');rect(c,sway,-16,1,1,'#ffd2ea')
  c.restore()
}
export function walker(c:Pen,name:string,x:number,y:number,a:number,t:number,step=0,gun=false,loadout?:Loadout){
  const style=coats[loadout?.look||'envoy']
  const [cloth,trim,hair,skin]=name==='NICRIS'?[style.cloth,style.trim,style.hair,'#c88163']:styles[name]||styles.Survivor
  const north=Math.sin(a)<-.5,side=Math.abs(Math.cos(a))>.64,dir=Math.cos(a)<0?-1:1
  const pic=asset('sprites/characters/'+slug(name))
  c.save();c.translate(Math.round(x),Math.round(y));c.scale(dir,1)
  disk(c,0,-1,11,'#0b0b23a9',.4)
  if(pic){
    const frame=gun?5:step?1+Math.floor(step/2)%4:0
    const row=north?2:side?1:0
    c.drawImage(pic,pic.width>64*frame?64*frame:0,pic.height>row*64?64*row:0,64,64,-18,-36,36,36)
    c.restore();return
  }
  const b=(u:number,v:number,w:number,h:number,col:string)=>rect(c,u,v,w,h,col)
  const k=Math.round(Math.sin(step)*2.5)
  for(const d of [-1,1]){b(d*4-3,-9,6,8+k*d,night);b(d*4-2,-5+k*d,4,2,'#776980')}
  c.translate(0,Math.round(step?Math.abs(k)*-.52:Math.sin(t*2)*.55))
  b(-8,-19,16,13,night);b(-6,-20,12,12,cloth)
  b(-6,-10,12,2,'#866157');b(-1,-10,3,2,gold)
  b(-9,-19,18,4,'#babbcc');b(-9,-16,4,6,cloth);b(6,-16,4,6,cloth)
  b(-9,-12,4,3,skin);b(6,-12,4,3,skin);b(-9,-14,4,2,cyan)
  if(name==='NICRIS'||name==='Lina'){
    const dx=side?-8:north?1:7
    for(let j=0;j<10;j++)b(dx-j*.4+Math.sin(t*5+j*.35)*2,-17+j,5,1,trim)
  }
  b(-7,-19,14,3,trim)
  if(north){b(-5,-16,10,7,trim);b(-1,-16,2,5,cyan)}
  b(-9,-30,18,11,night);b(-7,-32,14,14,hair);b(-5,-33,10,2,hair)
  b(-8,-30,16,10,hair)
  if(!north){
    const dx=side?3:0
    b(dx-6,-26,13,7,skin);b(dx-5,-19,10,1,skin)
    b(dx-6,-28,5,4,hair);b(dx-3,-28,5,3,hair)
    for(const f of [-1,1]){b(dx+4*f,-24,2,3,night);b(dx+4*f,-24,1,1,ice)}
    if(name==='Sol'||name==='Rook'){b(dx-6,-25,13,4,night);b(dx-5,-24,11,2,trim)}
  }
  b(-6,-31,9,2,'#ffffff30')
  if(name==='NICRIS'){b(1,-32,4,3,ice);b(3,-29,3,2,'#c5bfd7');b(-1,-16,2,3,cyan)}
  if(name==='Lina'){b(-10,-29,4,12,hair);b(-9,-28,5,2,gold);b(-4,-16,8,7,'#c394ff')}
  if(name==='Ivara'){b(-10,-29,4,12,hair);b(-9,-28,5,2,gold);b(-10,-20,4,4,gold);b(6,-20,4,4,gold)}
  if(name==='Bram'){b(-6,-37,12,6,'#f2f6ff');b(-7,-33,14,2,'#c7c2d6');b(-4,-16,8,8,'#f8e2b5')}
  if(name==='Tala'){b(-8,-32,16,4,'#ffca75');b(-9,-27,3,6,'#e898a8');b(4,-16,5,6,'#b87c54')}
  if(name==='Nera'){b(-7,-31,14,3,'#7efaf1');b(-8,-17,4,8,'#254557');b(-10,-16,3,5,cyan)}
  if(name==='Vey'){b(-8,-20,16,10,'#2c334a');b(-9,-20,4,3,gold);b(5,-20,4,3,gold)}
  if(name==='Sera'||name==='Dock operator'){b(-8,-31,16,5,gold);b(-6,-27,17,2,trim)}
  if(gun){
    const u=Math.abs(Math.cos(a)),v=Math.sin(a)
    line(c,u*6-2,-13+v*6,u*19-2,-13+v*19,night,5)
    line(c,u*9,-12+v*9,u*19,-12+v*19,cyan,2)
  }
  c.restore()
}
