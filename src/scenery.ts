// Temporary geometry for the elevated district view. Cached on a per-map basis.
import {type Pen,pen,rect,line,disk,grade,glow,rand,gold,cyan,night,ice} from './paint.ts'
import type {World,Prop} from './world.ts'
const themes={
  aven:['#28404a','#315054','#253849','#426458','#34304b','#7d7291','#92829a','#665c80'],
  neris:['#32354c','#40445b','#272a42','#605969','#22263b','#796279','#918092','#605575'],
  thalos:['#28505e','#336372','#273c5e','#437e80','#1b2947','#69859f','#8caabb','#4e718e'],
  veyra:['#54324d','#6c3854','#472845','#9e5356','#3e223c','#9d626c','#b6817d','#734f62'],
  port:['#392738','#573656','#31233e','#603851','#281c35','#815772','#955f7f','#614567']
}
export function ellipse(c:Pen,x:number,y:number,r:number,color:string,aspect=.67,thick=1){
  for(let i=0;i<r*7;i++)rect(c,x+r*Math.cos(i/r),y+aspect*r*Math.sin(i/r),thick,thick,color)
}
function paving(c:Pen,m:World){
  const r=rand(768),palette=themes[m.region],mask=pen(m.w,m.h)
  mask.strokeStyle='#fff';mask.lineCap='round';mask.lineJoin='round'
  for(const road of m.roads){
    mask.beginPath();mask.lineWidth=road.width
    for(const [x,y] of road.points)mask.lineTo(x,y)
    mask.stroke()
  }
  for(const [x,y] of m.rings){mask.fillStyle='#fff';mask.beginPath();mask.ellipse(x,y,x>1200?184:115,x>1200?135:85,0,0,7);mask.fill()}
  const pixels=mask.getImageData(0,0,m.w,m.h).data
  function paved(x:number,y:number){return pixels[(x+y*m.w)*4+3]>130}
  for(let y=0;y<m.h;y+=6)for(let x=(y%12?5:0);x<m.w;x+=11){
    const road=paved(x,y)
    if(!road){
      if(paved(x+11,y)||paved(x-11,y)||paved(x,y-6)||paved(x,y+6)){
        rect(c,x-5,y-3,11,6,'#28273e')
        rect(c,x-4,y-2,10,4,'#554c67')
      }
      continue
    }
    rect(c,x-5,y-3,11,6,palette[5])
    rect(c,x-5,y-3,10,5,r()<.43?palette[7]:palette[5])
    rect(c,x-5,y-3,8,1,r()<.52?palette[6]:palette[5])
    if(r()<.15)rect(c,x-4,y-2,3,2,'#39264c4a')
  }
  for(const [x,y] of m.rings){
    const rad=x>1200?149:92
    for(const z of [rad,rad-4,rad*.5,rad*.46,rad*.17])ellipse(c,x,y,z,z===rad?'#cbb592':'#534462',.72,2)
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6
      line(c,x+Math.cos(a)*rad*.54,y+Math.sin(a)*rad*.39,x+Math.cos(a)*rad*.89,y+Math.sin(a)*rad*.64,'#504765')
      disk(c,x+Math.cos(a)*rad,y+Math.sin(a)*rad*.72,4,night)
      disk(c,x+Math.cos(a)*rad,y+Math.sin(a)*rad*.72,2,cyan)
    }
  }
}
function water(c:Pen,m:World){
  const r=rand(77)
  for(const {left:a,right:b,crossings} of m.waters){
    rect(c,a,0,b-a,m.h,'#163551')
    for(let j=0;j<m.h;j+=3){
      rect(c,a,j,b-a,3,j%6?'#19445e':'#16415a')
      for(let n=0;n<4;n++)rect(c,a+r(b-a-18),j+r(2),3+r(17),1,r()<.75?'#2b627a':'#3b8590')
    }
    for(const x of [a,b]){
      const d=x===a?1:-1
      rect(c,x,0,d*9,m.h,'#0f263f91')
      for(let y=0;y<m.h;y+=11){
        rect(c,x-5,y,11,11,night);rect(c,x-4,y,9,9,'#494560');rect(c,x-5,y,4,10,'#837590')
        if(r()<.2){disk(c,x+d*13,y,7,'#295569',.5);disk(c,x+d*13,y-2,6,'#48a58e',.52);rect(c,x+d*13,y-3,3,2,'#ffd5bd')}
      }
    }
    for(const y of crossings){
      rect(c,a-13,y-42,b-a+26,94,'#100d2b99')
      for(let x=a-12;x<b+10;x+=8){
        rect(c,x,y-38,8,76,'#41293f')
        rect(c,x,y-37,7,74,r()<.4?'#98625e':'#ac7363')
        rect(c,x,y-36,1,72,'#dc9f78');rect(c,x+3,y-30,1,r(58),'#784554')
      }
      for(const k of [-1,1]){
        const yy=y+k*40
        rect(c,a-13,yy-6,b-a+26,9,'#261e39')
        rect(c,a-13,yy-7,b-a+26,2,gold)
        for(let x=a-9;x<b+18;x+=26){rect(c,x,yy-13,7,15,night);rect(c,x-1,yy-14,9,4,'#af7992');rect(c,x+1,yy-15,5,2,gold)}
      }
    }
  }
}
// Walkable inlays at survey sites. They never imply a solid footprint.
function landmark(c:Pen,x:number,y:number,label:string){
  const r=rand(x*43+y)
  if(label==='Old jetty'){
    for(let i=-4;i<=4;i++){
      rect(c,x-39,y+i*7-4,78,7,night)
      rect(c,x-39,y+i*7-3,78,6,i%2?'#9e6a5e':'#815858')
      rect(c,x-36+r(22),y+i*7-2,r(40),1,'#c78b69')
      for(const side of [-1,1])rect(c,x+side*36,y+i*7,2,2,gold)
    }
    for(const offset of [0,4,8])ellipse(c,x-21,y+11,offset+5,'#eeb783',.7)
    return
  }
  const color=label==='West orchard'?'#ffab99':label==='River shrine'?cyan:label==='Glasswood'?'#c5a7ff':gold
  disk(c,x,y,38,night,.69);disk(c,x,y-2,37,'#655671',.66)
  disk(c,x,y-2,33,'#322b4a',.66);ellipse(c,x,y-2,34,color,.66)
  if(label==='Star terrace'){
    for(const rad of [10,18,27]){
      ellipse(c,x,y-2,rad,'#87739d',.67)
      disk(c,x+Math.cos(rad)*rad,y-2+Math.sin(rad)*rad*.67,2,cyan)
    }
    for(let i=0;i<18;i++)rect(c,x-20+r(40),y-13+r(24),1,1,ice)
  }else if(label==='West orchard'){
    for(let i=0;i<50;i++){
      const a=r(6.28),d=22+r(10),u=x+Math.cos(a)*d,v=y+Math.sin(a)*d*.64
      disk(c,u,v,4,'#2e6856',.77)
      rect(c,u-1,v-2,3,3,i%3?'#ffa295':'#ffc16f')
    }
  }else if(label==='River shrine'){
    for(let j=-2;j<=2;j++)for(let i=-22;i<=22;i++)rect(c,x+i,y+j*5+Math.sin(i*.17)*3,1,1,cyan)
  }else{
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8,rad=i%2?17:30,u=Math.cos(a),v=Math.sin(a)*.66
      line(c,x-v*5,y+u*4,x+u*rad,y+v*rad,color)
      line(c,x+v*5,y-u*4,x+u*rad,y+v*rad,'#807899')
    }
  }
  glow(c,x,y,38,color+'42')
}
export function landscape(m:World){
  const c=pen(m.w,m.h),r=rand(8921),p=themes[m.region]
  rect(c,0,0,m.w,m.h,m.room?'#100f24':p[0])
  if(m.room){
    const office=m.room==='Command'||m.room==='Observatory'
    for(let y=30;y<294;y+=12)for(let x=28;x<542;x+=29){
      rect(c,x,y,28,11,r()<.62?'#524057':'#60465c');rect(c,x,y,27,1,'#936576')
    }
    rect(c,31,21,514,56,'#292139')
    for(let x=32;x<543;x+=26){rect(c,x,24,24,49,'#473352');rect(c,x,25,24,2,'#916181')}
    for(const x of [168,395]){
      rect(c,x-20,22,40,51,night);rect(c,x-17,25,34,45,'#565283')
      for(let j=0;j<19;j++)rect(c,x-15+r(30),26+r(35),1,1,ice)
      for(let j=0;j<33;j+=4)rect(c,x-16+j,70,4,-r(11),'#151735')
      rect(c,x-1,25,2,45,night);rect(c,x-17,47,34,2,night)
      rect(c,x-22,71,44,4,'#b9908d')
      for(const side of [-1,1])lantern(c,x+side*29,59)
    }
    rect(c,154,96,270,147,'#302244');rect(c,157,99,264,141,'#cd9268');rect(c,159,101,260,137,office?'#214558':m.room==='Iris Row'?'#354d5d':'#773a58')
    for(let x=169;x<412;x+=12){rect(c,x,108,6,3,gold);rect(c,x,228,6,3,gold)}
    for(const n of [44,47,61])ellipse(c,288,169,n,'#d89070')
    for(const x of [186,389])for(const y of [121,213]){
      for(let j=-7;j<=7;j++)rect(c,x-Math.abs(j)*.55,y+j,Math.abs(j)+1,1,'#c68470')
    }
    if(office)for(let j=0;j<4;j++){
      const x=234+j*36,y=51-Math.sin(j)*8
      disk(c,x,y,9,['#78efef','#ffb974','#9283ff','#e76d9a'][j])
      ellipse(c,x,y,12,'#f1ebce',1)
    }
    rect(c,259,248,58,54,'#8b5964');rect(c,259,285,58,4,gold)
    return c.canvas
  }
  for(let i=0;i<3100;i++){
    const x=r(m.w),y=r(m.h)
    disk(c,x,y,r(32)+4,p[Math.floor(r(3))],.64)
  }
  for(let i=0;i<41500;i++){
    const x=r(m.w),y=r(m.h)
    rect(c,x,y,1+r(4),1+r(2),r()<.45?p[3]:p[2])
    if(i%6===0){rect(c,x,y-2,1,3,p[3]);rect(c,x+2,y-1,1,2,p[3])}
    if(i%39===0){rect(c,x+1,y-2,2,2,i%4?'#cb85af':'#ffc78e');rect(c,x+4,y,1,2,'#fabdd0')}
  }
  paving(c,m);water(c,m)
  if(m.region==='aven')for(const f of m.finds)landmark(c,f.x,f.y,f.label)
  for(const o of m.props){
    const {x,y,w,h}=o
    disk(c,x+7,y-2,w*.76,'#0c0e2754',.27)
    if(o.kind==='house'){
      rect(c,x-w/2+8,y-h+8,w,h,'#100d2988')
      for(let a=0;a<4;a++){
        rect(c,x-19-a*3,y+14-a*4,38+a*6,5,'#493956')
        rect(c,x-19-a*3,y+14-a*4,38+a*6,2,'#a099ad')
      }
    }
    if(o.kind==='tree'||o.kind==='pine')disk(c,x+10,y-2,29,'#15122f60',.49)
  }
  for(let j=0;j<20;j++){
    rect(c,j,j,m.w-2*j,1,'#16132b');rect(c,j,m.h-1-j,m.w-2*j,1,'#16132b')
    rect(c,j,0,1,m.h,'#16132b');rect(c,m.w-1-j,0,1,m.h,'#16132b')
  }
  return c.canvas
}
const grove=[
 ['#182438','#204044','#2e6360','#418675','#71b58c'],
 ['#261938','#4f2859','#8d487d','#c36890','#ffabc1'],
 ['#211c41','#353164','#514a88','#8068b1','#b096e1'],
 ['#22223d','#2d4948','#427060','#73a473','#b4cf8c']
]
function crown(c:Pen,o:Prop){
  const r=rand(o.seed),p=grove[o.kind==='pine'?0:Math.floor(r(4))],height=28+r(14)
  rect(c,-5,-height,10,height,'#211833');rect(c,-3,-height,3,height,'#6b4550')
  line(c,0,-11,14,-26,'#302039',4);line(c,-1,-8,-14,-25,'#302039',4)
  if(o.kind==='pine'){
    for(let k=0;k<4;k++)for(let j=0;j<19;j++){
      const w=(21-j)*(1-k*.13)
      rect(c,-w,-14-j-k*11,w*2,1,p[j<3?0:1])
      rect(c,-w,-14-j-k*11,w,1,p[j<3?1:2])
      rect(c,-w,-14-j-k*11,r(7),1,p[3])
    }
    return
  }
  for(let k=0;k<10;k++){
    const x=k<4?(k-1.5)*12:r(31)-17,y=-height+4-Math.floor(k/4)*11-r(6)
    const size=10+r(6)
    disk(c,x,y,size+1,p[0],.89);disk(c,x,y-3,size,p[1],.87)
    disk(c,x-2,y-6,size*.88,p[2],.79)
    for(let j=0;j<21;j++){
      const dx=r(2)-1,dy=r(1.5)-1.1
      if(dx*dx+dy*dy>1)continue
      rect(c,x+dx*size-3,y+dy*size-6,2+r(4),2+r(3),p[dy<-.6&&dx<.5?4:dy<-.2?3:2])
    }
  }
}
function lantern(c:Pen,x:number,y:number){
  rect(c,x-5,y-16,10,15,night);rect(c,x-4,y-14,8,11,'#eb833d')
  rect(c,x-2,y-13,4,8,'#ffffc3');rect(c,x-6,y-17,12,3,'#453055')
  rect(c,x-2,y-20,4,3,gold);glow(c,x,y-9,24,'#ff9d4182')
}
function dome(c:Pen,x:number,y:number,r:number){
  for(let j=0;j<=r;j++){
    const w=Math.sqrt(r*r-j*j)
    rect(c,x-w,y-j,2*w,1,j<6?'#18334d':j<r*.4?'#265274':j<r*.75?'#397f96':'#64bdd0')
    rect(c,x-w,y-j,3,1,gold);rect(c,x-w*.55,y-j,2,1,'#9ec7b0')
    rect(c,x+w*.58,y-j,2,1,'#172843');rect(c,x,y-j,2,1,'#f1ae80')
    if(j%11===0)rect(c,x-w,y-j,2*w,1,'#9efff766')
  }
  rect(c,x-r-3,y-2,r*2+6,6,night);rect(c,x-r-4,y-3,r*2+8,2,gold)
  rect(c,x-1,y-r-14,3,15,night);disk(c,x,y-r-14,3,cyan);glow(c,x,y-r-14,17,'#5ef9ff9c')
}
function house(c:Pen,o:Prop){
  const w=o.w,h=w/2,elite=w>=135,obs=o.label==='Observatory'
  const roof=o.label==='Command'?'#2b546b':elite?'#46416d':o.label==='Iris Row'?'#36556d':o.label==='South Lodge'?'#684378':'#82445e'
  rect(c,-h,-87,w,88,night);rect(c,-h+3,-65,w-6,61,'#514363')
  for(let x=-h+4;x<h-4;x+=16)for(let y=-43;y<-5;y+=8){
    rect(c,x,y,13,6,((x+y)%3)?'#61526d':'#584964')
  }
  rect(c,-h,-7,w,5,'#897388')
  for(let s of [-1,1]){
    for(let n=0;n<(elite?2:1);n++){
      const x=s*(29+n*22)
      rect(c,x-7,-37,15,27,night);rect(c,x-5,-35,11,22,'#bd645e')
      rect(c,x-4,-32,9,17,gold);rect(c,x,-34,1,21,'#574052');rect(c,x-5,-26,11,2,'#7b4654')
      rect(c,x-8,-13,17,3,'#b09499');glow(c,x,-24,25,'#ffb34549')
    }
    rect(c,s*(h-7)-4,-56,9,55,'#2b2546')
    rect(c,s*(h-7)-2,-54,4,52,'#a68685')
  }
  rect(c,-15,-34,30,35,night);rect(c,-12,-32,24,31,'#885467')
  rect(c,-9,-30,18,29,'#221b38');rect(c,-9,-30,18,3,cyan);rect(c,-9,-26,2,24,'#4f969e')
  rect(c,4,-14,2,4,gold);rect(c,-13,-1,26,2,gold)
  for(let j=0;j<47;j++){
    const y=-49-j,l=h+7-j*.51
    rect(c,-l,y,l*2,1,j%6===1?'#211c3b':j%6===2?'#a4748a':roof)
    for(let x=-l+4;x<l-3;x+=9)rect(c,x+j%2,y,1,1,'#292443')
    rect(c,-l,y,3,1,'#f6bc85');rect(c,l-3,y,3,1,'#816282')
  }
  rect(c,-h-8,-51,w+16,5,'#291d3e');rect(c,-h-9,-52,w+18,2,'#d39977')
  rect(c,-h+12,-98,w-24,5,'#2d2447');rect(c,-h+11,-99,w-22,2,'#ffc987')
  if(elite){
    for(const s of [-1,1]){
      const x=s*(h-14)
      rect(c,x-16,-85,32,78,'#312847');rect(c,x-13,-81,25,70,'#736282')
      rect(c,x-8,-73,15,45,night);rect(c,x-5,-69,9,37,'#467b94')
      rect(c,x-3,-67,3,33,cyan);rect(c,x-8,-51,15,2,gold)
      dome(c,x,-81,18)
    }
    if(o.label==='Command'){
      rect(c,-30,-115,60,39,night);rect(c,-27,-110,54,28,'#4b7288')
      for(let i=-2;i<=2;i++)rect(c,i*9-2,-105,5,16,cyan)
      for(let s=-1;s<=1;s+=2){rect(c,s*23,-139,2,25,night);disk(c,s*23,-139,2,gold)}
    }else dome(c,0,-84,obs?47:37)
  }else{
    rect(c,h-31,-109,14,32,'#362741');rect(c,h-34,-110,20,5,'#b47777')
    rect(c,h-29,-104,3,27,'#99647a')
  }
  for(let j=0;j<=28;j++){
    rect(c,-30+j,-35-j,61-j*2,1,'#312446')
    rect(c,-30+j,-35-j,3,1,gold);rect(c,27-j,-35-j,3,1,'#bb8a86')
  }
  disk(c,0,-46,6,'#9c8688');disk(c,0,-46,4,cyan);glow(c,0,-46,17,'#4dc5fc87')
  lantern(c,-18,-11);lantern(c,18,-11)
}
export function object(c:Pen,o:Prop){
  const r=rand(o.seed),w=o.w,h=o.h
  switch(o.kind){
    case 'tree':case 'pine':crown(c,o);break
    case 'house':house(c,o);break
    case 'lamp':
      rect(c,-4,-5,8,6,night);rect(c,-2,-27,4,25,night);rect(c,-1,-26,1,24,'#ca9177');lantern(c,0,-22);break
    case 'fountain':
      for(let j=0;j<7;j++)disk(c,0,-h/2-j,w*.59,j<2?night:'#9789a7',.55)
      disk(c,0,-h/2-7,w*.51,'#234863',.55);disk(c,0,-h/2-6,w*.46,'#36afbe',.55)
      ellipse(c,0,-h/2-6,18,cyan,.52)
      rect(c,-6,-49,12,25,'#454564');rect(c,-4,-49,3,25,'#9dc9c4')
      disk(c,0,-48,14,night,.47);disk(c,0,-50,13,cyan,.45)
      for(let y=-12;y<=12;y++)rect(c,-(12-Math.abs(y))/2,-67+y,12-Math.abs(y),1,y<0?ice:cyan)
      glow(c,0,-65,29,'#59fffc80');break
    case 'flower':
      rect(c,-w/2,-h,w,h,night);rect(c,-w/2,-h-3,w,h,'#5b405c')
      for(let i=0;i<w*1.3;i++){
        const x=r(w-5)-w/2,y=-r(h)-8
        rect(c,x,y,5,7,i%2?'#305660':'#5c9576')
        rect(c,x,y,4,3,i%4?'#d5689e':gold);rect(c,x,y,2,1,'#ffced6')
      }break
    case 'rock':
      disk(c,0,-6,13,'#28223e',.7);disk(c,-1,-10,11,'#5b5471',.64);disk(c,-4,-13,6,'#867995',.5);break
    case 'wall':
      for(let x=-w/2;x<w/2;x+=15){rect(c,x,-22,15,22,'#282139');rect(c,x,-20,14,15,'#645472');rect(c,x-1,-24,15,9,'#a397aa')}
      break
    case 'pylon':case 'crystal':
      rect(c,-12,-10,24,11,night);rect(c,-9,-45,18,40,'#3d3852');rect(c,-5,-40,10,32,'#23263e')
      rect(c,-2,-37,4,24,cyan);rect(c,-8,-45,16,4,gold);glow(c,0,-28,27,'#6ce5ff62');break
    case 'screen':
      rect(c,-w/2,-45,w,45,night);rect(c,-w/2+4,-42,w-8,29,'#276075')
      for(let i=0;i<25;i++)rect(c,r(w-23)-w/2+5,-37+r(22),r(14)+2,1,cyan)
      rect(c,-w/2,-9,w,4,'#7783a6')
      for(let i=0;i<7;i++)rect(c,i*4-w/2+4,-8,3,1,i%3?cyan:gold)
      ellipse(c,17,-29,11,cyan,.8)
      rect(c,16,-37,2,17,cyan);glow(c,16,-30,39,'#39e2f055');break
    case 'shuttle':
      for(let j=0;j<63;j++){
        const l=w*.49-j*.83
        rect(c,-l,-j,l*2,1,j<16?'#1f1e32':j<41?'#736789':'#a599b2')
      }
      rect(c,-29,-54,58,23,'#23203e');rect(c,-25,-52,50,15,'#54b5c6')
      rect(c,-14,-26,28,26,night);rect(c,-11,-23,22,4,gold)
      for(const x of [-54,54]){rect(c,x-12,-50,24,45,'#36334d');rect(c,x-10,-14,20,5,cyan);glow(c,x,-12,22,'#7bfffd8a')}
      break
    case 'table':
      rect(c,-w/2,-h-4,w,h+3,night)
      rect(c,-w/2+1,-h-10,w-2,h,'#996456')
      for(let i=0;i<5;i++)rect(c,-w/2+1,-h-10+i*6,w-2,1,'#bb8462')
      rect(c,-24,-35,18,15,'#eee2c9');rect(c,-22,-32,13,2,'#b48383')
      rect(c,-21,-27,10,1,'#8e7274');rect(c,2,-31,17,10,'#413251')
      rect(c,5,-29,11,6,cyan);lantern(c,24,-21);break
    case 'shelf':
      rect(c,-w/2,-h-24,w,h+25,night)
      for(let z=-45;z<-3;z+=15){
        rect(c,-w/2+2,z+9,w-4,3,'#996856')
        for(let j=-w/2+4;j<w/2-6;j+=5){
          const h=6+r(7)
          rect(c,j,z+9-h,4,h,['#875476','#515b7c','#5d8690','#b87868','#9c6b56'][Math.floor(r(5))])
          rect(c,j,z+5,3,1,'#f3bb82')
        }
      }
      rect(c,-w/2-1,-h-26,w+2,4,'#ac776e');break
    default:
      rect(c,-w/2,-h-17,w,h+17,night);rect(c,-w/2+2,-h-15,w-4,h-2,'#89657b')
      rect(c,-w/2+2,-15,w-4,11,'#563951');rect(c,-w/2+4,-14,9,2,gold)
      for(let i=0;i<w-9;i+=8)rect(c,i-w/2+5,-h-13,3,h-8,'#714965')
  }
}
