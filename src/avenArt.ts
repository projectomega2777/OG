// Aven's cut stone, timber and plants. All pieces draw in local whole pixels.
// Static sprites are built once. Their origin is the centre of the south edge.
import {type Pen,rect as box,disk,line,rand} from './paint.ts'
import {polygon as poly} from './illustration.ts'
import type {Prop} from './world.ts'

type Rng=ReturnType<typeof rand>
const ink='#292334',dark='#443542',stone='#d7bfa7',pale='#fae3bf',shade='#84717a'
const oak='#754735',honey='#cf9559',brass='#ebb66c'
const limestone=['#c9ad98','#d9bfa3','#ccb19f','#d0b6a1','#c5ac9e','#dfc4a6']
const slate=['#545475','#585a78','#636481','#494d6b','#60657f','#525673']
const moss=['#232f36','#314a39','#506233','#708333','#94a53b','#bfd04e','#dada6b']
const laurel=['#1f2c38','#25423e','#366046','#507e42','#769b46','#9dbd52','#c5d96c']
const blossom=['#462942','#683859','#884878','#b05f99','#d17abb','#ee99d6','#ffc3e9']
const wisteria=['#432947','#643b67','#884d91','#a868b4','#cc81d3','#e79de5','#ffc8f1']
const cedar=['#212737','#24373e','#2c4c47','#386350','#548157','#7b9b56','#b1bc68']
const pick=(r:Rng,a:string[])=>a[Math.floor(r(a.length))]

export function ashlar(c:Pen,r:Rng,x:number,y:number,w:number,h:number,tones=limestone,rh=7){
  box(c,x,y,w,h,shade)
  for(let b=0;b<h;b+=rh){
    for(let a=0;a<w;){
      const k=Math.min(w-a,Math.floor((a?1.4:.4)*rh+r(rh*1.3))),l=Math.min(h-b,rh)
      const u=x+a,v=y+b
      box(c,u,v,k-1,l-1,pick(r,tones))
      box(c,u+1,v,k-2,1,'#ffe9bf77')
      box(c,u,v+1,1,l-2,'#fff5de48')
      box(c,u+k-2,v+1,1,l-2,'#54435444')
      if(k>5){
        box(c,u+1+r(k-4),v+r(l-1),2,1,'#6c51542e')
        if(r()<.36)box(c,u+k-3,v+l-2,2,1,'#6c59677a')
      }
      a+=k
    }
  }
}
export function ledge(c:Pen,x:number,y:number,w:number){
  box(c,x-1,y-1,w+2,6,dark)
  box(c,x,y,w,4,'#af9390')
  box(c,x,y,w,2,stone);box(c,x+1,y,w-2,1,pale)
  box(c,x+1,y+3,w-2,1,shade)
}
export function pennon(c:Pen,x:number,y:number,h=38,color='#703c67'){
  for(let i=-8;i<=8;i++){
    const length=h-Math.floor(Math.abs(i)*.8)
    box(c,x+i,y,1,length+1,ink)
    if(Math.abs(i)<8)box(c,x+i,y,1,length-1,brass)
    if(Math.abs(i)<7)box(c,x+i,y,1,length-3,color)
  }
  box(c,x-6,y,3,h-9,'#29173955');box(c,x+3,y,2,h-8,'#f4a4c22d')
  box(c,x-10,y-1,21,2,ink);box(c,x-10,y-1,21,1,honey)
  const b=y+Math.floor(h*.42)
  for(const d of [-1,1]){
    line(c,x+d*5,b-1,x,b+4,brass)
    line(c,x+d*4,b+3,x,b+7,brass)
    line(c,x+d*2,b,x,b-4,pale)
  }
  box(c,x,b-1,1,12,brass);box(c,x-1,b-1,3,3,pale)
}

// A canopy consists of shadowed lobes and small stepped leaf sprays. Each
// crown has a different scaffold. The brightest leaves sit on sunward edges.
export function spray(c:Pen,r:Rng,x:number,y:number,size:number,p=moss,light=0){
  const n=Math.floor(size*1.5)
  disk(c,x,y+1,size*.85,p[0],.73)
  for(let i=0;i<n;i++){
    const a=r(6.28),u=x+Math.cos(a)*size*.76,v=y+Math.sin(a)*size*.53
    disk(c,u,v,2+r(size*.23),p[1],.85)
  }
  for(let i=0;i<n*2;i++){
    const a=r(6.28),dist=Math.sqrt(r())*size
    const dx=Math.cos(a)*dist,dy=Math.sin(a)*dist*.73
    const u=Math.round(x+dx),v=Math.round(y+dy)
    const tone=Math.max(1,Math.min(5,Math.floor(2.1+light+r(1.8)-(dy+dx*.32)*2/size)))
    const k=2+Math.floor(r(3))
    box(c,u-2,v-1,k+1,k-1,p[tone-1])
    box(c,u-1,v-2,k,k,p[tone]);box(c,u-2,v,k+1,2,p[tone])
    box(c,u,v-3,2,2,p[tone+(r()<.44?1:0)])
    if(r()<.5)box(c,u+3,v-2,2,2,p[tone])
  }
}
function blooms(c:Pen,r:Rng,x:number,y:number,w:number,n:number,color='#fff5db'){
  for(let i=0;i<n;i++){
    const a=x+r(w),b=y+r(7)
    box(c,a,b,1,6,'#476535');box(c,a-2,b+3,2,2,'#a4b548')
    box(c,a-2,b-1,5,3,'#8a565979');box(c,a-1,b-2,3,5,color)
    box(c,a-2,b-1,5,3,color);box(c,a,b,2,2,'#be7540');box(c,a,b,1,1,'#ffd762')
  }
}
function vine(c:Pen,r:Rng,x:number,y:number,len:number){
  for(let j=0;j<len;j+=2){
    x+=Math.round(r(2.6)-1.3)
    const w=1+(len-j)/len*4
    box(c,x-w,y+j,2*w,4,moss[0])
    for(let i=0;i<4;i++){
      const u=x+r(2*w)-w,v=y+j+r(4)
      box(c,u,v,3,3,moss[1+Math.floor(r(4))])
      box(c,u,v,2,1,moss[4+Math.floor(r(2))])
    }
  }
}
export function planter(c:Pen,r:Rng,x:number,y:number,w:number,rose=false){
  box(c,x-1,y-15,w+2,16,ink)
  ashlar(c,r,x,y-11,w,11)
  ledge(c,x-2,y-14,w+4)
  box(c,x+1,y-9,w-2,2,'#5f475978')
  for(let a=7;a<w;a+=10)spray(c,r,x+a,y-19,8,laurel)
  blooms(c,r,x+4,y-26,w-8,Math.floor(w*.29),rose?'#ffacc6':'#fff9df')
}
export function lamp(c:Pen,x:number,y:number){
  box(c,x-4,y-6,9,7,ink);box(c,x-2,y-39,5,37,ink)
  box(c,x-1,y-33,1,26,'#93847d')
  for(const d of [6,10,31,34]){box(c,x-3,y-d,7,2,ink);box(c,x-2,y-d,4,1,'#97817a')}
  poly(c,ink,[[x-7,y-48],[x+8,y-48],[x+5,y-34],[x-4,y-34]])
  box(c,x-4,y-46,9,9,'#bc6d3b');box(c,x-3,y-45,7,7,'#ffd078')
  box(c,x-2,y-44,3,6,'#fff3ba');box(c,x+2,y-46,1,9,oak)
  poly(c,ink,[[x-8,y-47],[x-1,y-56],[x+2,y-56],[x+9,y-47]])
  line(c,x-5,y-49,x-1,y-53,'#9b8491',2)
  box(c,x-7,y-48,14,1,'#776577');disk(c,x,y-56,2,ink);box(c,x-1,y-57,2,1,brass)
}
export function railing(c:Pen,r:Rng,x:number,y:number,w:number,wood=false){
  if(wood){
    for(const b of [6,14]){
      box(c,x,y-b,w,5,dark);box(c,x,y-b,w,3,oak);box(c,x,y-b,w,1,honey)
    }
    const n=Math.ceil(w/23)
    for(let i=0;i<=n;i++){
      const a=x+Math.round((w-6)*i/n)
      box(c,a-1,y-20,8,21,ink);box(c,a,y-19,6,18,oak);box(c,a,y-19,2,18,honey)
      box(c,a,y-19,6,2,'#e3b879');box(c,a+2,y-14,2,2,dark)
    }
    return
  }
  box(c,x,y-10,w,11,dark);ashlar(c,r,x,y-8,w,8)
  for(let a=4;a<w-4;a+=9){
    box(c,x+a-1,y-21,6,12,shade);box(c,x+a,y-21,3,11,stone)
    box(c,x+a-1,y-17,5,4,stone);box(c,x+a,y-17,2,4,pale)
  }
  ledge(c,x-1,y-23,w+2);ledge(c,x-1,y-11,w+2)
  const n=Math.ceil(w/56)
  for(let j=0;j<=n;j++){
    const u=x+Math.round((w-10)*j/n)
    box(c,u-1,y-26,12,27,dark);ashlar(c,r,u,y-25,10,25)
    ledge(c,u-2,y-28,14);ledge(c,u-1,y-5,12)
  }
}

export function crownSize(o:Prop){
  return o.w===21||o.label==='orchard'||[179,607,818,231,443,849,1745,2150].includes(o.x)?64:36+(o.seed%18)
}
function tree(c:Pen,o:Prop,r:Rng){
  const size=crownSize(o),h=Math.round(size*1.43)
  const flower=o.w===21||o.x===818||o.x===179||o.x===2150||o.seed%7===0
  const p=flower?(o.x%3?wisteria:blossom):o.seed%2?moss:laurel
  const bend=(r()-.5)*size*.5
  // Tapered crooked branches with a warm lit seam and broken bark.
  function bough(a:number,b:number,x:number,y:number,width:number){
    for(const layer of [0,1])for(let i=0;i<=48;i++){
      const v=i/48,u=a+(x-a)*v+Math.sin(v*7)*width*.42,t=b+(y-b)*v,k=width*(1-.65*v)
      if(!layer)box(c,u-k-1,t-1,2*k+3,5,ink)
      else{
        box(c,u-k,t,2*k+1,3,'#604039')
        box(c,u-k,t,k*.68,3,'#936445');box(c,u+k*.45,t,k*.62,3,'#402f36')
        if(i%18<10)box(c,u-k*.76,t,1,2,'#c08d5e')
      }
    }
  }
  bough(0,-4,bend,-h, size*.13)
  for(const d of [-1,1]){
    const fork=.34+r(.22)
    bough(d*size*(.16+r(.12)),-3,bend*.12,-12,2.5)
    bough(bend*fork,-h*fork,d*size*(.4+r(.26)),-h*.93,3+r(2))
    bough(d*size*.27,-h*.65,d*size*.32,-h,3)
  }
  // Continuous fluted bark joins the forks and roots into one trunk.
  for(let i=0;i<=h*.66;i++){
    const dx=bend*i/h+Math.sin(i*.12)*1.1,k=Math.max(2,size*.105-i*.055)
    box(c,dx-k,-i-3,k*2,2,'#583935')
    box(c,dx-k,-i-3,2,2,'#916046')
    if(Math.sin(i*.23)>.1)box(c,dx+1,-i-3,1,2,'#372733')
  }
  for(let i=0;i<8;i++)box(c,r(20)-10,-r(6),3,1,p[2])
  spray(c,r,bend,-h,size*.57,p,-.7)
  for(let k=0;k<3;k++){
    const n=6-2*k
    for(let i=0;i<n;i++){
      const a=(i/(n-1)-.5)*(1.5-k*.55)
      const x=bend+a*size+(r()-.5)*9,y=-h+size*(.25-k*.34)+(r()-.5)*size*.47
      spray(c,r,x,y,size*(.31+r(.15)),p,k*.52-.36)
    }
  }
  for(let j=0;j<7;j++){
    const u=r(size*1.55)-size*.78
    spray(c,r,u+bend,-h+size*(r(.51)+.04),6+r(8),p,-.45)
  }
}
function pine(c:Pen,r:Rng){
  const h=92+Math.floor(r(52))
  box(c,-4,-h,8,h,ink);box(c,-3,-h,4,h,oak)
  for(let i=0;i<10;i++){
    const y=-13-(h-28)*i/10,w=(1-i*.088)*h*.27
    for(let k=0;k<8;k++){
      const x=(k/7-.5)*w*2
      const b=y+r(8)-4
      line(c,0,y-17,x,b,cedar[0],4)
      for(let j=0;j<w*.68+4;j++){
        const u=r(),a=x*u+r(6)-3,v=b-(1-u)*18-r(9)
        box(c,a,v,3,6,cedar[1+Math.floor(r(2))])
        box(c,a,v,2,3,cedar[(x>0?2:3)+Math.floor(r(2))])
      }
    }
  }
}

const teal=['#37505a','#426270','#507480','#49717a','#436775']
const clay=['#934d44','#a45e4d','#b36950','#90504a','#a05745']
function roof(c:Pen,r:Rng,x:number,y:number,w:number,h:number,p=slate,hip=14){
  // Shingle courses follow the slopes, clipped to the receding hipped sides.
  for(let row=0;row<h;row+=6){
    const inset=Math.round(hip*row/h)
    const a=x+inset,b=x+w-inset,t=y-row
    box(c,a-1,t-6,b-a+2,7,ink)
    for(let u=a;u<b;){
      const k=Math.min(b-u,Math.floor((u===a&&row%12?4:9)+r(4)))
      box(c,u,t-6,k-1,5,pick(r,p))
      box(c,u+1,t-2,k-2,2,'#1b1c324b');box(c,u+1,t-6,k-2,1,'#f6e7d935')
      if(k>5&&r()<.5)box(c,u+2,t-4,3,1,'#17112925')
      u+=k
    }
  }
  for(const d of [-1,1]){
    const a=x+(d>0?w-3:0),b=a-d*hip
    line(c,a-1,y-2,b-1,y-h,ink,5);line(c,a,y-2,b,y-h,p[0],3)
    line(c,a,y-2,b,y-h,'#9c94a2')
  }
  box(c,x+hip-3,y-h-4,w-hip*2+6,6,ink)
  for(let i=hip-2;i<w-hip+1;i+=12){
    box(c,x+i,y-h-3,11,4,p[2]);box(c,x+i,y-h-3,11,1,'#b4a7ad')
  }
  box(c,x,y,w,3,ink);box(c,x+1,y,w-2,1,'#92818a')
}
function gable(c:Pen,x:number,y:number,w:number,h:number,p=slate){
  poly(c,shade,[[x-w,y],[x,y-h],[x+w,y]])
  poly(c,stone,[[x-w+4,y],[x,y-h+4],[x+w-4,y]])
  for(const d of [-1,1]){
    line(c,x+d*w-2,y-3,x-2,y-h-4,ink,6)
    line(c,x+d*w-1,y-3,x-1,y-h-3,p[0],4)
    line(c,x+d*w-1,y-3,x-1,y-h-3,p[2],2)
    line(c,x+d*w-1,y-4,x-1,y-h-4,'#aba1a7')
  }
}
function glass(c:Pen,x:number,y:number,w:number,h:number){
  box(c,x-2,y-2,w+4,h+5,shade);box(c,x-1,y-1,w+2,h+2,oak);box(c,x,y,w,h,ink)
  box(c,x+1,y+2,w-2,h-3,'#37435b')
  for(let i=2;i<w-3;i+=6){
    box(c,x+i,y+2,2,h-4,'#47516a');line(c,x+i,y+6,x+i+3,y+3,'#828499')
    if(i>2)box(c,x+i-2,y,2,h,oak)
  }
  box(c,x,y+h*.47,w,3,dark);box(c,x,y+h*.47,w,1,'#ad8061')
  ledge(c,x-3,y+h,w+6)
}
function portal(c:Pen,x:number,y:number,w:number,h:number,door=false){
  const radius=w/2,b=y-h
  for(let i=radius+6;i>=radius;i--){
    const col=[ink,dark,'#ad9283',stone,pale,shade,dark][i-radius]
    disk(c,x,b,i,col,1.05);box(c,x-i,b,2*i+1,h,col)
  }
  for(let j=0;j<=10;j++){
    const a=j*Math.PI/10,u=Math.cos(a),v=-Math.sin(a)
    line(c,x+u*(radius+2),b+v*(radius+2),x+u*(radius+6),b+v*(radius+6),shade)
  }
  box(c,x-2,b-radius-7,5,8,pale)
  if(!door)glass(c,x-radius+1,b+1,w-2,h-3)
  else{
    for(let u=1-radius;u<radius;u+=4){
      const v=Math.sqrt(radius**2-u*u)*.78
      box(c,x+u,b-v,3,h+v,u%3?oak:'#664035');box(c,x+u,b-v,1,h+v,'#90634a')
    }
    box(c,x,b-radius,2,h+radius,ink)
    for(const d of [-1,1]){
      for(const k of [b+4,y-8]){
        box(c,x+(d===1?3:-radius),k,radius-2,3,dark)
        box(c,x+d*6,k,1,1,honey)
      }
      disk(c,x+d*3,y-16,2,dark);box(c,x+d*3,y-17,2,2,brass)
    }
    box(c,x-3,b-11,7,7,ink);disk(c,x,b-8,2,'#79e2e1')
  }
}
function dormer(c:Pen,x:number,y:number,p:string[]){
  box(c,x-11,y-18,25,24,'#19192f88')
  box(c,x-10,y-19,20,22,dark);box(c,x-9,y-19,18,21,stone)
  glass(c,x-5,y-15,11,13)
  gable(c,x,y-16,13,14,p)
}
function chimney(c:Pen,r:Rng,x:number,y:number){
  box(c,x-8,y-25,17,29,dark);ashlar(c,r,x-7,y-24,15,27)
  box(c,x+4,y-23,4,26,'#55405466')
  ledge(c,x-9,y-26,19);box(c,x-6,y-27,13,2,ink)
}
function commandHQ(c:Pen,o:Prop,r:Rng){
  const w=o.w,left=-Math.floor(w/2),wingW=Math.floor((w-136)/2),h=118,ch=134
  box(c,left-6,-10,w+12,10,ink);ashlar(c,r,left-5,-9,w+10,8)
  // Twin 3-story slate-roofed flanking wings
  for(const sx of [-1,1]){
    const wx=sx<0?left:68
    box(c,wx-1,-h,wingW+2,h,ink);ashlar(c,r,wx,-h,wingW,h)
    for(const y of [-10,-46,-82,-h+3])ledge(c,wx-2,y,wingW+4)
    for(const ry of [-36,-72,-106]){
      for(const off of [Math.round(wingW*.24),Math.round(wingW*.68)])glass(c,wx+off-7,ry,14,20)
    }
    roof(c,r,wx-6,-h-1,wingW+12,38,slate,16)
    chimney(c,r,wx+(sx<0?20:wingW-36),-h-18)
    dormer(c,wx+Math.round(wingW*.5),-h-6,slate)
    pennon(c,wx+Math.round(wingW*.5),-h+8,42,'#663c74')
    planter(c,r,wx+Math.round(wingW*.5)-16,-3,32,false)
  }
  // Central 3-story pavilion + grand portico + teal-domed observatory rotunda
  box(c,-68,-ch,136,ch,ink);ashlar(c,r,-67,-ch,134,ch)
  for(const y of [-10,-46,-82,-ch+4])ledge(c,-70,y,140)
  for(const px of [-54,-24,24,54]){
    box(c,px-4,-52,9,52,ink);box(c,px-3,-51,6,50,stone);box(c,px-3,-51,2,50,pale)
  }
  ledge(c,-62,-56,124);gable(c,0,-56,64,20,slate)
  portal(c,0,0,36,42,true)
  for(const ry of [-80,-114])for(const ox of [-36,0,36])glass(c,ox-7,ry,14,20)
  pennon(c,-60,-ch+10,44,'#82374d');pennon(c,60,-ch+10,44,'#82374d')
  // Rotunda drum + teal dome + glowing cyan beacon spire
  box(c,-48,-ch-38,96,38,ink);ashlar(c,r,-47,-ch-36,94,36)
  ledge(c,-51,-ch-39,102)
  for(const ox of [-28,0,28])glass(c,ox-5,-ch-28,10,18)
  const y=-ch-39
  disk(c,0,y,48,ink)
  for(let u=-47;u<=47;u++){
    const v=Math.round(Math.sqrt(47*47-u*u))
    box(c,u,y-v,1,v,teal[Math.max(0,Math.min(4,Math.floor((48-u)/21)))])
    if(u%12===0)box(c,u,y-v,1,v,honey)
  }
  line(c,0,y-47,0,y-64,oak,3);disk(c,0,y-66,5,ink);disk(c,0,y-66,3,'#79e2e1')
}
function house(c:Pen,o:Prop,r:Rng){
  if(o.label==='Command HQ'){commandHQ(c,o,r);return}
  const {label,w}=o
  const estate=label==='Vale Estate',market=label==='Market Hall',command=label==='Command'
  const bakery=label==='Cliff Bakery',tower=label==='Watchtower',obs=label==='Observatory'
  const mill=label==='Windmill',greenhouse=label==='Greenhouse',tavern=label==='East Tavern'
  const chapel=label==='Cliffside Chapel',gatehouse=label==='South Gatehouse',granary=label==='Granary'
  const big=estate||command||market||obs||greenhouse||tavern||label==='Orchard Villa'||chapel||label==='Lantern Guild'||gatehouse
  const p=obs||label==='Courier House'||label==='Bookbindery'||label==='Botanist Lodge'||greenhouse?teal
    :bakery||label==='South Lodge'||granary||label==='Tea House'?clay:slate
  const h=estate?88:big?80:label==='Iris Row'?86:68
  const left=-Math.floor(w/2)
  box(c,left-2,-h,w+4,h,ink);ashlar(c,r,left,-h,w,h)
  for(const y of [-9,-h+3])ledge(c,left-2,y,w+4)
  for(const d of [-1,1]){
    const x=d*(w/2-5)
    ashlar(c,r,x-5,-h,10,h)
    box(c,x+4,-h,3,h,'#43344866')
    ledge(c,x-6,-8,13);ledge(c,x-6,-h+7,13)
    const u=d*(big?Math.round(w*.34):Math.round(w*.32))
    if(big){
      portal(c,u,-17,18,23)
      if(estate||market||tavern||label==='Lantern Guild'||gatehouse)pennon(c,d*38,-h+8,42,market||tavern?'#82374d':'#663c74')
    }else{
      glass(c,u-7,-38,14,18)
      if(h>68)glass(c,u-7,-68,14,17)
    }
    planter(c,r,u-13,-3,26,!big&&d===1)
  }
  if(greenhouse){
    // Arched glass conservatory panes across the south wall
    for(let gx=left+16;gx<-left-18;gx+=22){
      box(c,gx,-h+16,18,h-34,'#609aa8');box(c,gx+2,-h+18,14,h-38,'#9be0de')
      line(c,gx+2,-h+18,gx+14,-h+42,'#e6ffff88',2)
    }
  }
  box(c,left,-h,w,9,'#4132426b')
  for(let x=left+4;x<-left;x+=9){box(c,x,-h,4,6,dark);box(c,x,-h,2,5,honey)}
  roof(c,r,left-8,-h-1,w+16,big?54:42,p,bakery||granary?5:18)
  if(!obs&&!command&&!mill&&!greenhouse)chimney(c,r,left+23,-h-23)
  for(const d of [-1,1])if(!tower&&!mill&&!chapel)dormer(c,d*Math.round(w*.29),-h-10,p)
  if(mill){
    // Iconic stone windmill drum + rotating timber/linen sails silhouette!
    const topY=-h-42
    box(c,-26,topY,52,h+42,ink);ashlar(c,r,-25,topY+2,50,h+38)
    roof(c,r,-30,topY,60,26,clay,16)
    const cy=topY+14
    for(let k=0;k<4;k++){
      const a=k*Math.PI/2+.55,cs=Math.cos(a),sn=Math.sin(a)
      line(c,0,cy,cs*66,cy+sn*66,ink,5);line(c,0,cy,cs*66,cy+sn*66,oak,3)
      poly(c,'#f2e6cf',[[cs*14,cy+sn*14],[cs*62,cy+sn*62],[cs*62-sn*14,cy+sn*62+cs*14],[cs*14-sn*14,cy+sn*14+cs*14]])
    }
    disk(c,0,cy,6,ink);disk(c,0,cy,4,brass)
  }else if(chapel){
    // Tall stone bell gable with hanging bronze bell
    ashlar(c,r,-18,-h-56,36,56);gable(c,0,-h-56,22,22,slate)
    box(c,-8,-h-38,16,22,ink);disk(c,0,-h-26,5,brass);box(c,-4,-h-26,8,7,brass)
  }else if(gatehouse){
    // Twin stone battlements flanking south road gate
    for(const d of [-1,1]){
      ashlar(c,r,d*(w*.34)-18,-h-44,36,h+44)
      for(let b=-14;b<=10;b+=12)box(c,d*(w*.34)+b,-h-52,9,9,stone)
    }
  }else if(estate||command||tower||obs){
    const b=tower?128:obs?102:h
    box(c,-30,-b,60,b,ink);ashlar(c,r,-29,-b,58,b)
    for(const d of [-1,1]){
      box(c,d*26-5,-b,10,b,'#826a70')
      box(c,d*26-4,-b,7,b,stone);box(c,d*26-3,-b,2,b,pale)
      for(const y of [-9,-15,-b+4])ledge(c,d*26-6,y,13)
    }
    if(tower||obs){
      for(const u of [-14,0,14])glass(c,u-4,-b+8,8,18)
      const y=-b
      disk(c,0,y,34,ink)
      for(let u=-33;u<=33;u++){
        const v=Math.round(Math.sqrt(33*33-u*u))
        box(c,u,y-v,1,v,teal[Math.max(0,Math.min(4,Math.floor((34-u)/15)))])
        if(u%10===0)box(c,u,y-v,1,v,honey)
      }
      box(c,-34,y,69,35,stone);ledge(c,-36,y,72)
      for(const u of [-14,0,14])glass(c,u-4,y+9,8,16)
      ledge(c,-31,y+29,62);line(c,0,y-34,0,y-47,oak,2);disk(c,0,y-44,3,brass)
    }else{
      gable(c,0,-b+2,36,27,p)
      ledge(c,-34,-b,69)
      disk(c,0,-b-6,11,shade);disk(c,0,-b-6,9,pale);disk(c,0,-b-6,7,'#967877')
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4,k=i%2?4:7
        line(c,0,-b-6,k*Math.cos(a),-b-6+k*Math.sin(a),pale)
      }
      disk(c,0,-b-6,2,brass)
    }
  }
  portal(c,0,0,big?30:22,big?35:26,true)
  if(market||bakery||tavern||label==='Tea House'||label==='Lantern House')awning(c,-w*.44,-h+5,w*.88,market||tavern?19:13,bakery?'#bc6046':market||tavern?'#a04967':label==='Tea House'?'#397f7c':'#705078')
  if(!command){
    vine(c,r,left+6,-h+1,32+r(28))
    vine(c,r,-left-9,-h+1,15+r(34))
    vine(c,r,-left-16,-h+3,14)
  }
}
function awning(c:Pen,x:number,y:number,w:number,h:number,tone:string){
  const n=2*Math.floor(w/24)+1
  for(let i=0;i<n;i++){
    const a=x+w*i/n,b=x+w*(i+1)/n,col=i%2?'#f1d6b3':tone
    poly(c,ink,[[a-1,y-2],[b+1,y-2],[b+6,y+h+2],[a+3,y+h+2]])
    poly(c,col,[[a,y],[b,y],[b+5,y+h],[a+5,y+h]])
    line(c,a,y,a+5,y+h,'#4422444d')
    box(c,a+5,y+h,b-a,8,ink);box(c,a+6,y+h+7,b-a-2,2,ink)
    box(c,a+5,y+h,b-a-1,7,col);box(c,a+6,y+h+6,b-a-3,2,col)
    box(c,a+5,y+h,b-a-1,7,'#48224350');box(c,a+4,y+h-1,b-a,1,'#fff9df99')
  }
}
function stall(c:Pen,o:Prop,r:Rng){
  const w=o.w,x=-Math.floor(w/2)
  const tone=({teal:'#397f7c',amber:'#cc743e',plum:'#925886',rose:'#b24c60',violet:'#655791'} as Record<string,string>)[o.label]
  box(c,x+5,-54,w-10,50,ink)
  for(let u=x+7;u<-x-7;u+=6){
    box(c,u,-52,5,45,'#51333a');box(c,u,-52,1,45,'#754737')
  }
  for(const d of [-1,1]){
    box(c,d*(w/2-6)-3,-60,7,61,ink)
    box(c,d*(w/2-6)-2,-59,4,58,oak)
    box(c,d*(w/2-6)-2,-59,1,58,honey)
  }
  awning(c,x-5,-68,w+6,20,tone)
  for(let i=0;i<3;i++){
    const k=Math.floor(w/3),a=x+i*k,y=i===1?-14:-18
    box(c,a,y,k,2-y,ink)
    for(let u=1;u<k-1;u+=5){
      box(c,a+u,y+1,4,-y,oak);box(c,a+u,y+2,1,-y-2,'#916044')
    }
    box(c,a+1,y+1,k-2,3,honey);box(c,a+1,y+1,k-2,1,'#f1bb78')
    box(c,a+1,-3,k-2,2,'#573b39')
    if(o.label==='rose'&&i!==1){blooms(c,r,a+2,y-8,k-5,11);continue}
    if(o.label==='violet'){
      for(let j=0;j<4;j++){
        const u=a+3+5*j
        box(c,u,y-11,5,12,dark)
        box(c,u,y-9,4,8,['#bb4962','#77aaa4','#e2ac57','#9772b4'][(i+j)%4])
        box(c,u+1,y-11,2,2,'#dfb885');box(c,u+1,y-7,2,5,'#fff7dc55')
      }
      continue
    }
    if(o.label==='amber'){
      for(let j=0;j<3;j++){
        const u=a+5+j*7,v=y-3-r(3)
        disk(c,u,v,4,ink,1.7);disk(c,u,v,3,'#c67f3f',1.9)
        for(let k=0;k<3;k++)line(c,u-2,v-3+k*3,u+1,v-4+k*3,'#f8d289')
      }
      continue
    }
    const fruit=[['#b73c38','#ff8050'],['#81a136','#d4d954'],['#cb7730','#ffcd67']][(i+o.seed)%3]
    for(let j=0;j<15;j++){
      const u=a+3+r(k-6),v=y-1-r(7)
      disk(c,u,v,3,dark);disk(c,u,v,2,fruit[0]);box(c,u-1,v-2,2,2,fruit[1]);box(c,u+1,v-3,2,1,moss[3])
    }
  }
  // Counter bell and pennant, hanging from the beam.
  line(c,x+11,-45,x+11,-34,ink,2)
  box(c,x+7,-36,9,11,ink);box(c,x+9,-34,5,7,brass);box(c,x+10,-33,2,5,pale)
}
export function avenObject(c:Pen,o:Prop){
  const r=rand(o.seed)
  switch(o.kind){
    case 'tree':tree(c,o,r);break
    case 'pine':pine(c,r);break
    case 'house':house(c,o,r);break
    case 'wall':railing(c,r,-Math.floor(o.w/2),0,o.w,o.label==='rail');break
    case 'lamp':lamp(c,0,0);break
    case 'stall':stall(c,o,r);break
    case 'flower':planter(c,r,-Math.floor(o.w/2),0,o.w,o.seed%3===0);break
    default:return false
  }
  return true
}
