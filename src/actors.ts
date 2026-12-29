import {type Pen,rect,line,disk,glow,gold,cyan,ice,night} from './paint.ts'
import {type Enemy,shielding,mid} from './enemies.ts'
import {coats,type Loadout} from './equipment.ts'
import {figure,likeness,type Motion} from './costume.ts'
import {polygon} from './illustration.ts'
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
  if(!pic&&r!=='target'){
    const lift=warning?2:flash?-2:Math.round(Math.sin(t*4)*.6)
    c.save();c.translate(0,lift)
    for(const side of [-1,1]){
      const length=boss?17:r==='scout'?15:10
      polygon(c,flash?ice:boss?'#817991':'#746476',[[side*3,-8],[side*9,-12],[side*length,-10],[side*(length-3),-3],[side*9,0],[side*8,-5]])
      line(c,side*9,-11,side*length,-10,flash?ice:'#c5b9b7')
      line(c,side*(length-2),-8,side*(length-5),-4,col)
      if(boss){line(c,side*6,5,side*10,9,'#8e8190',3);line(c,side*10,9,side*13,12,'#574c66',3);rect(c,side*10,9,2,2,col)}
    }
    polygon(c,flash?ice:'#8e8899',[[-6,-6],[-4,-9],[4,-9],[7,-6],[5,-2],[0,2],[-5,-2]])
    polygon(c,'#3b3a50',[[0,-6],[5,-6],[4,-3],[0,0],[-2,-3]])
    line(c,-3,-5,3,-5,col,2);rect(c,0,-5,2,1,ice);c.restore()
  }
  if(warning>0){rect(c,-1,-28,2,6,gold);rect(c,-1,-21,2,2,ice);glow(c,0,-7,22,'#ff74577c')}
  c.restore()
  if(!boss&&e.hp<e.max){rect(c,e.x-11,mid(e)-21,22,2,night);rect(c,e.x-11,mid(e)-21,22*e.hp/e.max,2,'#ff8c71')}
}
export function portrait(canvas:HTMLCanvasElement,name:string,expr:Expression='neutral'){
  const c=canvas.getContext('2d')!;c.imageSmoothingEnabled=false
  c.clearRect(0,0,canvas.width,canvas.height)
  const img=asset('portraits/'+slug(name)+'-'+expr)||asset('portraits/'+slug(name))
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
    likeness(c,name,expr,styles[name]||styles.Survivor)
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
export function walker(c:Pen,name:string,x:number,y:number,a:number,t:number,step=0,gun=false,loadout?:Loadout,action?:Motion){
  const style=coats[loadout?.look||'envoy']
  const colors=name==='NICRIS'?[style.cloth,style.trim,style.hair,'#bc805f']:styles[name]||styles.Survivor
  const motion:Motion=action||{pose:gun?'recoil':step?'walk':'idle',phase:Math.floor((step?step/6.28:t*.48)*8)%8,blade:loadout?.blade||'pulse'}
  const base='sprites/characters/'+slug(name),sheet=asset(base+'-'+motion.pose)
  const d=(Math.round(a/(Math.PI/4))+8)%8
  if(sheet&&sheet.width>=512&&sheet.height>=512){
    c.drawImage(sheet,motion.phase*64,d*64,64,64,Math.round(x)-32,Math.round(y)-56,64,64);return
  }
  const pic=asset(base)
  if(pic){
    const frame=gun?5:step?1+Math.floor(step/2)%4:0
    const row=Math.sin(a)<-.5?2:Math.abs(Math.cos(a))>.64?1:0
    c.save();c.translate(Math.round(x),Math.round(y));c.scale(Math.cos(a)<0?-1:1,1)
    c.drawImage(pic,pic.width>64*frame?64*frame:0,pic.height>row*64?64*row:0,64,64,-18,-36,36,36)
    c.restore();return
  }
  figure(c,name,colors,x,y,a,motion)
}
