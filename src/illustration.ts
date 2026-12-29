// Original pixel illustrations for the material, architecture and prop library.
import {rect,line,rand,disk,glow,gold,cyan,ice,type Pen} from './paint.ts'
import type {Region} from './data.ts'
import type {Prop} from './world.ts'
export type Point=[number,number]
export function polygon(c:Pen,color:string,points:Point[]){
  // Scan-convert directly onto whole pixels, including curved roof and leaf silhouettes.
  const rows=points.map(p=>p[1])
  c.fillStyle=color
  for(let y=Math.floor(Math.min(...rows));y<Math.ceil(Math.max(...rows));y++){
    const xs:number[]=[]
    for(let i=0,j=points.length-1;i<points.length;j=i++){
      const [x1,y1]=points[j],[x2,y2]=points[i],v=y+.5
      if((y1<=v&&v<y2)||(y2<=v&&v<y1))xs.push(x1+(x2-x1)*(v-y1)/(y2-y1))
    }
    xs.sort((a,b)=>a-b)
    for(let i=0;i+1<xs.length;i+=2)c.fillRect(Math.round(xs[i]),y,Math.round(xs[i+1])-Math.round(xs[i]),1)
  }
}
const ink='#201b2f',bronze='#9e7058',cream='#efca89'
type Rng=ReturnType<typeof rand>
function stone(c:Pen,x:number,y:number,w:number,h:number,r:Rng,light=true,palette?:string[]){
  const faces=palette||(light?['#c2aa9c','#cdb6a5','#b8aaa5','#b6a29b','#c5b7ac']:['#726d79','#827886','#79717e','#8e7e87','#857782'])
  rect(c,x,y,w,h,palette?'#4d393d':light?'#92848a':'#575162')
  for(let v=y;v<y+h;v+=5){
    for(let u=x;u<x+w;){
      const len=Math.min(x+w-u,Math.floor(7+r(13))),dy=Math.min(h+y-v,5)
      rect(c,u,v,len-1,dy-1,faces[Math.floor(r(faces.length))])
      if(len>4&&r()<.6)rect(c,u+1,v,2+r(len-4),1,light?'#ddcbb566':'#ac98a788')
      if(len>7&&r()<.12){rect(c,u+3,v+1,2,1,'#6c646977');rect(c,u+5,v+2,2,1,'#72686e77')}
      u+=len
    }
  }
}
// Pointed leaded windows, with a sky reflection above warm interior light.
function lancet(c:Pen,x:number,base:number,w:number,h:number,door=false){
  const n=Math.floor(w/2)
  for(let i=-n;i<=n;i++){
    const rise=Math.round(h-(Math.abs(i)/n)**1.54*(n+3))
    rect(c,x+i,base-rise,1,rise,ink)
    const inset=rise-3
    if(Math.abs(i)<n-1)rect(c,x+i,base-inset,1,inset-2,door?'#514550':i<0?'#71aab0':'#4b7688')
    if(Math.abs(i)<n-2&&!door){
      rect(c,x+i,base-inset+1,1,Math.max(1,inset*.42),i<0?'#9ccac8':'#769da9')
      rect(c,x+i,base-10+(i%3),1,8-(i%3),i<0?'#d69866':'#946b5c')
    }
    rect(c,x+i,base-rise-1,1,2,i<1?cream:'#a18b80')
  }
  for(let j=-n+3;j<n;j+=5)line(c,x+j,base-h+9,x+j,base-2,door?'#362e3d':'#3f5865')
  rect(c,x,base-h+2,1,h-3,'#bba383')
  rect(c,x-n,base-12,w,2,'#5c555e')
  rect(c,x-n-2,base,w+4,2,'#e0c4a5')
  if(door){rect(c,x+3,base-9,2,3,cream);rect(c,x-3,base-23,6,1,'#92eeea')}
}
function slateRoof(c:Pen,x:number,y:number,w:number,h:number,colors:string[],r:Rng){
  for(let j=0;j<h;j+=4){
    const inset=(1-j/h)*Math.min(24,w*.19)
    const left=x+inset,right=x+w-inset
    rect(c,left,y+j,right-left,4,colors[0])
    let a=left
    while(a<right){
      const len=Math.min(right-a,4+r(6))
      rect(c,a,y+j,len-1,3,colors[1+Math.floor(r(3))])
      if(r()<.64)rect(c,a,y+j+2,len*.68,1,colors[4])
      a+=len
    }
    rect(c,left,y+j,2,4,'#d5aa7d')
    rect(c,right-2,y+j,2,4,'#574754')
  }
  rect(c,x-2,y+h,w+4,4,ink);rect(c,x-3,y+h,w+6,1,cream)
  rect(c,x+18,y-2,w-36,2,bronze)
}
function lanternDome(c:Pen,x:number,base:number,radius:number,tones?:string[]){
  const h=radius*1.1
  const pal=tones||['#658c93','#74abb0','#a5c9be','#9dc6bf','#78a9aa','#54808f','#406273','#385365','#304859','#293a50']
  for(let j=0;j<h;j++){
    const ratio=j/h
    const radiusAtY=Math.max(1,Math.sin(ratio*Math.PI/2)**.8*radius)
    for(let k=-5;k<5;k++){
      const left=x+Math.sin(k*Math.PI/10)*radiusAtY
      const right=x+Math.sin((k+1)*Math.PI/10)*radiusAtY
      rect(c,left,base-h+j,right-left+1,1,pal[k+5])
      rect(c,left,base-h+j,1,1,k<0?'#e6cfa0':'#534d5f')
    }
    if(j%8===4)rect(c,x-radiusAtY,base-h+j,2*radiusAtY,1,'#574e5caa')
  }
  rect(c,x-radius-2,base,radius*2+4,3,bronze)
  rect(c,x-radius-2,base,radius*2+4,1,cream)
  line(c,x,base-h-12,x,base-h,bronze,2);disk(c,x,base-h-11,2,cream)
}
function cornice(c:Pen,x:number,y:number,w:number){
  rect(c,x-2,y,w+4,4,'#625867');rect(c,x-3,y-1,w+6,2,'#e4c9a8')
  for(let i=2;i<w-2;i+=7)rect(c,x+i,y+2,3,3,'#ac9388')
}
const roofColors=[
 ['#393d50','#5e6479','#6a687e','#555b71','#9a96a6'],
 ['#344956','#57777b','#678582','#4d696f','#93aba0'],
 ['#513d51','#95636c','#a37370','#7f5363','#c89886']
]

// Industrial riveted steel harbor building for Neris Dock Office.
function industrialHall(c:Pen,o:Prop){
  const r=rand(o.seed),half=o.w/2,high=46
  rect(c,-half-1,-high-1,o.w+2,high+1,ink)
  rect(c,-half,-high,o.w,high,'#475266')
  // Vertical corrugated iron seams & weathered steel banding
  for(let x=-half+2;x<half-2;x+=6){
    rect(c,x,-high+2,3,high-6,x%12===0?'#58657a':'#3b4457')
    rect(c,x,-high+2,1,high-6,'#7d8b9e66')
  }
  // Yellow/amber harbor caution stripe plinth
  rect(c,-half,-7,o.w,7,'#2c3342')
  for(let x=-half+2;x<half-6;x+=12)polygon(c,'#d99a4e',[[x,-7],[x+6,-7],[x+2,0],[x-4,0]])
  // Corrugated sloped roof + skylight vents + rooftop exhaust stack
  rect(c,-half-4,-high-22,o.w+8,23,ink)
  for(let j=0;j<20;j+=4){
    rect(c,-half-2,-high-20+j,o.w+4,3,j===0?'#8796ab':'#59667a')
    for(let x=-half+6;x<half-8;x+=16)rect(c,x,-high-20+j,2,3,'#323b4d')
  }
  rect(c,-half-4,-high-22,o.w+8,2,'#b8c6d8')
  // Twin industrial exhaust stacks & blinking amber harbor beacon
  for(const sx of [-half*.55,-half*.34]){
    rect(c,sx-4,-high-42,8,22,ink);rect(c,sx-3,-high-40,6,20,'#5d697c')
    rect(c,sx-5,-high-43,10,3,'#b89060')
  }
  line(c,half*.5,-high-22,half*.5,-high-46,'#8592a6',2)
  disk(c,half*.5,-high-46,3,gold);glow(c,half*.5,-high-46,12,'#ffc57255')
  // Overhead steel roller shutter cargo bay + warm amber porthole windows
  rect(c,-22,-32,44,32,ink);rect(c,-19,-29,38,29,'#2e3545')
  for(let y=-27;y<0;y+=4)rect(c,-18,y,36,2,'#4a556a')
  rect(c,-24,-34,48,4,'#d99a4e')
  for(const wx of [-half+16,half-30]){
    rect(c,wx,-32,14,14,ink);rect(c,wx+2,-30,10,10,'#e89a56');rect(c,wx+3,-29,5,5,'#fff0ba')
    glow(c,wx+7,-25,18,'#ffaa5040')
  }
  if(r()>.5)rect(c,-half+8,-high-12,18,4,'#78e4e6')
}

// Warm adobe/timber outer-colony hall for Veyra (Boundary 01 Festival World!).
function veyraHall(c:Pen,o:Prop){
  const r=rand(o.seed),half=o.w/2,halls=o.w>125,high=halls?48:38
  const clay=['#c2866f','#cc9278','#b57a67','#cf9a80','#a86f60']
  const domePal=['#c76961','#d97f6c','#ebb084','#e5a27a','#bf625a','#9e4c53','#7a394b','#632f42','#4d2538','#3d1e30']
  stone(c,-half,-high,o.w,high,r,true,clay)
  // Painted dark timber lintel band & warm saffron frieze
  rect(c,-half-2,-high-2,o.w+4,5,'#4a2835')
  for(let x=-half+4;x<half-6;x+=12)rect(c,x,-high,6,2,gold)
  // Curved staggered terracotta roof tiles
  for(let j=0;j<24;j+=4){
    const inset=(1-j/24)*Math.min(20,o.w*.18)
    const left=-half-4+inset,right=half+4-inset
    rect(c,left,-high-22+j,right-left,4,'#7a333d')
    let u=left
    while(u<right){
      const tw=Math.min(right-u,6+Math.floor(r(4)))
      const tileCol=['#a84f4c','#b85e54','#944146','#c46c5c'][Math.floor(r(4))]
      rect(c,u,-high-22+j,tw-1,3,tileCol)
      rect(c,u,-high-22+j,tw-1,1,'#ebaa8655')
      u+=tw
    }
  }
  rect(c,-half-6,-high,o.w+12,3,ink)
  // Terracotta ribbed festival cupola dome
  lanternDome(c,0,-high-20,halls?24:16,domePal)
  // Carved timber veranda arches & warm glowing festival windows
  for(let x=-half+10;x<half-14;x+=24){
    if(Math.abs(x)<18)continue
    disk(c,x+6,-22,6,ink);rect(c,x,-22,12,14,ink)
    disk(c,x+6,-21,4,'#f0b36b');rect(c,x+2,-21,8,11,'#d98457')
    rect(c,x+3,-20,3,6,'#ffebc2');rect(c,x-1,-10,14,2,'#5e3438')
  }
  // Open arched entry doorway with warm amber lantern drape
  disk(c,0,-24,13,ink);rect(c,-13,-24,26,24,ink)
  disk(c,0,-22,10,'#3e2230');rect(c,-10,-22,20,22,'#522d3a')
  rect(c,-2,-22,4,22,'#2d1926');rect(c,-14,-4,28,4,'#e3b58c')
  // Hanging crimson & gold festival pennant garland across façade!
  for(let x=-half+6;x<half-8;x+=10){
    const dip=Math.round(Math.sin((x+half)/o.w*Math.PI)*5)
    polygon(c,Math.floor(x/10)%2?'#e0586d':'#f7bd63',[[x,-high+3],[x+8,-high+3],[x+4,-high+11+dip]])
  }
  for(const lx of [-half+8,half-8]){
    disk(c,lx,-28,4,'#f0685d');disk(c,lx-1,-29,2,'#ffe9a6');glow(c,lx,-28,14,'#ff8c4d55')
  }
}

export function residence(c:Pen,o:Prop,region:Region='aven'){
  if(region==='neris'){industrialHall(c,o);return}
  if(region==='veyra'){veyraHall(c,o);return}
  const r=rand(o.seed),half=o.w/2,estate=o.label==='Vale Estate',observatory=o.label==='Observatory'
  const halls=o.w>136,market=o.label==='Market Hall',tower=o.label==='Watchtower',bakery=o.label==='Cliff Bakery',courier=o.label==='Courier House'
  const high=halls?57:43
  const colors=roofColors[estate?0:observatory?1:market||bakery?2:courier?1:Math.floor(r(3))]
  stone(c,-half,-high,o.w,high,r)
  polygon(c,'#45414c55',[[half-14,-high],[half,-high-3],[half,0],[half-14,0]])
  cornice(c,-half,-high,o.w);rect(c,-half,-4,o.w,4,'#706674')
  for(let x=-half+4;x<half-4;x+=19){
    if(Math.abs(x)<16)continue
    lancet(c,x+5,-12,10,halls?31:25)
    rect(c,x-4,-high,3,high-4,'#817783')
    rect(c,x-5,-high+3,2,high-8,'#dcc6ad');rect(c,x-7,-7,7,4,'#a09190')
  }
  slateRoof(c,-half-3,-high-34,o.w+6,31,colors,r)
  if(estate||observatory){
    const x=observatory?0:-half*.48,rr=observatory?34:23
    stone(c,x-rr+2,-high-60,rr*2-4,30,r,false)
    for(let k=-2;k<=2;k++)lancet(c,x+k*8,-high-31,6,20)
    lanternDome(c,x,-high-59,rr)
    const wing=observatory?-half*.62:half*.62,gw=observatory?18:26
    stone(c,wing-gw,-high-15,gw*2,22,r)
    for(let k=-1;k<=1;k++)lancet(c,wing+k*(gw*.59),-high+3,gw*.5,18)
    lanternDome(c,wing,-high-16,gw+2)
  }else if(tower||o.label==='Command'){
    stone(c,-15,-high-68,30,48,r,false)
    for(const x of [-8,2,10])lancet(c,x,-high-30,6,28)
    slateRoof(c,-21,-high-89,42,23,colors,r)
    line(c,0,-high-97,0,-high-89,cream)
    if(tower){disk(c,0,-high-98,4,gold);glow(c,0,-high-98,16,'#ffc57266')}
  }else{
    const x=half*.52
    stone(c,x,-high-47,9,23,r,false);cornice(c,x,-high-48,9)
    if(!market){slateRoof(c,-half*.7,-high-24,26,18,colors,r);lancet(c,-half*.7+13,-high-6,11,16)}
    if(bakery){
      // Cozy chimney puff & hanging golden loaf sign!
      disk(c,x+4,-high-53,4,'#e8dfd899');disk(c,x+7,-high-58,5,'#f4ece466')
      rect(c,24,-26,14,10,ink);rect(c,25,-25,12,8,'#d99c5e');rect(c,27,-23,8,4,'#f5cf93')
    }else if(market){
      // Festive market pennant string along front eaves
      for(let px=-half+6;px<half-8;px+=11){
        polygon(c,Math.floor(px/11)%2?'#e86f86':'#ffd278',[[px,-high+3],[px+9,-high+3],[px+4,-high+10]])
      }
    }else if(courier){
      rect(c,22,-28,12,14,ink);rect(c,23,-27,10,12,'#2f6278');rect(c,25,-23,6,4,cyan)
    }
  }
  stone(c,-19,-42,38,42,r,false)
  lancet(c,0,0,23,36,true)
  for(const side of [-1,1]){
    rect(c,side*16-2,-38,5,36,'#736273');rect(c,side*16-2,-37,2,35,'#e5c8a6')
    cornice(c,side*16-2,-39,5)
  }
  polygon(c,ink,[[-24,-39],[-17,-43],[0,-55],[18,-44],[25,-39],[0,-46]])
  line(c,-24,-41,0,-57,cream,2);line(c,0,-57,24,-41,'#b58c74',2)
  disk(c,0,-45,4,bronze);disk(c,0,-46,2,'#8de1d8')
  for(let i=0;i<(estate?100:35);i++){
    const x=-half+2+r(16),y=-17-r(30)+Math.sin(x)*4
    rect(c,x,y,2+r(3),2,r()<.44?'#65775e':'#87945f')
    if(r()<.21)rect(c,x,y-2,2,2,'#e2aaa0')
  }
}

const leafSets=[
 ['#263e45','#34564f','#47745c','#698d61','#8ea571','#c1bd81'],
 ['#36434a','#495856','#64775f','#849466','#a8ad79','#d6c793'],
 ['#4a374b','#67465d','#8e586f','#b87584','#d89699','#f3beb2'],
 ['#35364e','#4b4863','#64627a','#898298','#ada0ad','#cec1c1']
]
export function specimenTree(c:Pen,o:Prop,region:Region='aven'){
  const r=rand(o.seed),pine=o.kind==='pine'
  const palette=region==='veyra'?leafSets[r()<.55?2:1]:leafSets[pine?0:Math.floor(r(4))]
  const lean=r(12)-6,top=-(pine?66:53)-r(14)
  polygon(c,'#42363c',[[-7,1],[-3,-12],[-4,-30],[lean,top+10],[lean+4,top+9],[1,-25],[3,-7],[8,1],[3,-1],[-1,0]])
  line(c,-2,-7,-1,-32,'#88725a',2);line(c,-3,-8,-6,0,'#b09b76')
  if(pine){
    for(let j=0;j<13;j++){
      const y=-14-j*4.1,l=(13-j)*1.8,x=lean*j/13
      for(const d of [-1,1]){
        const n=l*(.7+r(.45)),tipX=x+d*n,tipY=y+4+r(4)
        line(c,x,y-5,tipX,tipY,'#394348',2)
        polygon(c,palette[1],[[x,y-16],[x+d*n*.56,y-4],[tipX,tipY],[x+d*n*.52,tipY-2],[x,tipY+1]])
        for(let k=0;k<18;k++){
          const f=r(),bx=x+d*n*f,by=y-8+f*14+r(4)
          line(c,bx,by,bx+d*(2+r(3)),by+2,palette[d<0?2+Math.floor(r(3)):1+Math.floor(r(2))])
        }
      }
    }
    return
  }
  const lobes:{x:number,y:number,s:number}[]=[]
  for(let j=0;j<21;j++){
    const a=j*2.4,spread=Math.sqrt(j/21),x=lean+Math.cos(a)*25*spread,y=top+16+Math.sin(a)*16*spread
    line(c,0,-20,x*.5,-31,'#655147',3);line(c,x*.5,-31,x,y,'#58494b',2)
    lobes.push({x,y,s:8+r(8)})
  }
  lobes.sort((a,b)=>b.y-a.y)
  for(const l of lobes){
    const {x,y,s}=l
    for(let j=0;j<36;j++){
      const angle=r(6.28),length=Math.sqrt(r())*s,dx=Math.cos(angle)*length,dy=Math.sin(angle)*length*.78
      const level=Math.max(0,Math.min(4,Math.floor(2.3-(dx+dy)/(s*.7)+r(1.5))))
      disk(c,x+dx,y+dy,2+r(3),palette[level],.67)
      if(j%3===0)line(c,x+dx-2,y+dy-1,x+dx,y+dy-2,palette[level+1])
    }
  }
}

export function flowers(c:Pen,o:Prop){
  const r=rand(o.seed),{w,h}=o
  polygon(c,'#756b75',[[-w/2,-h],[w/2-4,-h-3],[w/2,-2],[w/2-4,1],[-w/2,1]])
  rect(c,-w/2+2,-h,w-4,h-3,'#503c42')
  for(let i=0;i<w*h*.28;i++){
    const x=r(w-6)-w/2+3,y=-r(h-5)-3
    rect(c,x,y,2+r(4),1,r()<.5?'#704b47':'#473c3c')
  }
  const shade=['#3d6654','#538665','#8fa576','#b6ba7e']
  for(let i=0;i<w*.54;i++){
    const x=r(w-6)-w/2+3,y=-r(h-6)-3,stem=5+r(9)
    line(c,x,y,x-1,y-stem,shade[0]);line(c,x-1,y-3,x-4,y-7,shade[1],2)
    line(c,x-1,y-5,x+3,y-9,shade[2],2)
    if(i%3===0){
      for(let k=0;k<4;k++)rect(c,x-2+(k%2)*2,y-stem-k*1.4,2,2,['#a36c9a','#b584ae','#d4a6c7','#f0cddd'][k])
    }else{
      const col=i%4?'#dc927e':'#d4ac79'
      disk(c,x-1,y-stem,3,'#99666d',.65);rect(c,x-3,y-stem-2,4,2,col);rect(c,x-1,y-stem-2,2,1,'#f6d5aa')
    }
  }
}

// Handcrafted replacement for flat box/rock/wall/plot/parcel placeholders!
export function gardenPlanter(c:Pen,x:number,y:number,wet:boolean,t:number){
  const sway=Math.round(Math.sin(t*2+x*.1))
  c.save();c.translate(Math.round(x),Math.round(y))
  disk(c,0,1,16,'#110d2470',.32)
  // Raised dressed-stone/timber frame
  polygon(c,ink,[[-15,-11],[15,-11],[16,1],[-16,1]])
  polygon(c,'#7c6c6e',[[-14,-10],[14,-10],[15,0],[-15,0]])
  rect(c,-14,-10,28,2,'#c7b09d')
  rect(c,-12,-8,24,7,wet?'#2d493f':'#6e4c3b')
  // Soil ridges
  for(let rx=-9;rx<=9;rx+=6)rect(c,rx-1,-7,3,5,wet?'#203832':'#573a2d')
  // Plants (parched sage shoots -> lush green leaves & blossoms!)
  for(const ox of [-8,0,8]){
    const h=wet?8:4
    line(c,ox,-5,ox+sway*.5,-5-h,wet?'#4ea36a':'#8e784c',2)
    if(wet){
      rect(c,ox-3,-8,3,2,'#77cf88');rect(c,ox+1,-9,3,2,'#a4eab0')
      disk(c,ox+sway*.5,-13,2.5,ox===0?'#eb8db5':'#ffd47e')
      rect(c,ox-1+sway*.5,-14,1,1,ice)
    }else{
      rect(c,ox-2,-8,2,2,'#b89b63');rect(c,ox+1,-7,2,1,'#a38655')
    }
  }
  if(wet)glow(c,0,-10,16,'#7efaf12c')
  c.restore()
}

export function courierParcel(c:Pen,x:number,y:number){
  c.save();c.translate(Math.round(x),Math.round(y))
  disk(c,0,1,10,'#110d2477',.35)
  polygon(c,ink,[[-9,-11],[7,-13],[10,-9],[10,0],[-8,2],[-10,-2]])
  polygon(c,'#b88860',[[-8,-10],[6,-12],[9,-9],[-6,-7]])
  polygon(c,'#946648',[[-8,-10],[-6,-7],[-6,1],[-9,-2]])
  polygon(c,'#7d523a',[[-6,-7],[9,-9],[9,-1],[-6,1]])
  // Tied twine & gold wax seal!
  line(c,-1,-11,-1,0,gold,2);line(c,-7,-4,9,-5,gold,2)
  disk(c,1,-4,2.5,'#c94c5b');rect(c,0,-5,1,1,'#ffd2b0')
  c.restore()
}

export function supplyCrate(c:Pen,x:number,y:number,region:Region){
  const body=region==='thalos'?'#4e6d82':region==='neris'?'#5c4a52':region==='veyra'?'#8a524c':'#5e4f58'
  const lid=region==='thalos'?'#89b8cc':region==='neris'?'#a87e65':region==='veyra'?'#c78862':'#9e8474'
  const glowCol=region==='veyra'?gold:cyan
  c.save();c.translate(Math.round(x),Math.round(y))
  disk(c,0,1,13,'#0e0b2270',.32)
  polygon(c,ink,[[-11,-20],[11,-20],[12,-2],[10,1],[-10,1],[-12,-2]])
  rect(c,-10,-19,20,6,lid);rect(c,-10,-19,20,2,'#f2dec466')
  rect(c,-10,-13,20,12,body)
  for(const s of [-8,6])rect(c,s,-19,2,18,'#2c2438')
  rect(c,-4,-9,8,4,ink);rect(c,-3,-8,6,2,glowCol);rect(c,-1,-10,2,6,glowCol)
  c.restore()
}

export function wallSegment(c:Pen,w:number,region:Region){
  const h=21
  const main=region==='veyra'?'#8a5c53':region==='thalos'?'#4e697d':region==='neris'?'#4e5361':'#695e74'
  const cap=region==='veyra'?'#c99c84':region==='thalos'?'#9bc0d1':region==='neris'?'#8b96a6':'#b3a3ad'
  rect(c,-w/2,-h,w,h,ink)
  for(let x=-w/2;x<w/2;x+=14){
    const sw=Math.min(14,w/2-x)
    rect(c,x+1,-h+5,sw-2,h-6,main)
    rect(c,x+1,-h+1,sw-1,5,cap)
    rect(c,x+1,-h+1,sw-2,2,'#f2e2ce55')
    if(region==='aven'&&((x*7)&3)===0){
      rect(c,x+2,-h+4,4,4,'#4f805c');rect(c,x+3,-h+5,3,3,'#79a86e')
    }else if(region==='neris'||region==='port'){
      rect(c,x+2,-6,Math.max(2,sw-6),2,'#e09d4a')
    }
  }
}

export function rockCluster(c:Pen,seed:number,region:Region){
  const r=rand(seed)
  if(region==='thalos'){
    // Faceted glowing cryo-ice crystal spire cluster!
    for(const [dx,h,w] of [[-7,17,6],[5,14,5],[0,23,8]] as const){
      polygon(c,ink,[[dx-w,-1],[dx-w*.5,-h*.75],[dx,-h],[dx+w*.7,-h*.6],[dx+w,-1]])
      polygon(c,'#4f8ea8',[[dx-w+1,-2],[dx-w*.4,-h*.7],[dx,-h+2],[dx,-2]])
      polygon(c,'#9ce0ee',[[dx,-h+2],[dx+w*.55,-h*.58],[dx+w-1,-2],[dx,-2]])
      line(c,dx,-h+2,dx-1,-4,ice)
    }
    return
  }
  const base=region==='veyra'?'#6e3a39':region==='neris'?'#3b4252':'#413c52'
  const mid=region==='veyra'?'#a66353':region==='neris'?'#5c6778':'#68617a'
  const lit=region==='veyra'?'#dba07d':region==='neris'?'#919fae':'#9e93ad'
  disk(c,0,0,14,'#14102460',.42)
  polygon(c,ink,[[-14,-2],[-11,-12],[-3,-17],[7,-14],[13,-6],[12,1],[-11,1]])
  polygon(c,base,[[-12,-2],[-9,-11],[-2,-15],[6,-13],[11,-6],[10,0],[-9,0]])
  polygon(c,mid,[[-11,-3],[-8,-10],[-2,-14],[4,-11],[2,-3]])
  polygon(c,lit,[[-7,-10],[-2,-14],[3,-11],[-1,-7]])
  if(region==='aven'&&r()<.75){
    rect(c,-6,-14,5,3,'#4d805c');rect(c,-4,-15,4,2,'#82ad72')
  }
}
