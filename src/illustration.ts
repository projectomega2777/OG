// Original pixel illustrations for the material and architectural fallback library.
import {rect,line,rand,disk,type Pen} from './paint.ts'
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
const ink='#252337',bronze='#9e7058',cream='#efca89',slate='#44445a'
type Rng=ReturnType<typeof rand>
function stone(c:Pen,x:number,y:number,w:number,h:number,r:Rng,light=true){
  const faces=light?['#c2aa9c','#cdb6a5','#b8aaa5','#b6a29b','#c5b7ac']:['#726d79','#827886','#79717e','#8e7e87','#857782']
  rect(c,x,y,w,h,light?'#92848a':'#575162')
  for(let v=y;v<y+h;v+=5){
    for(let u=x;u<x+w;){
      const len=Math.min(x+w-u,Math.floor(7+r(13))),dy=Math.min(h+y-v,5)
      rect(c,u,v,len-1,dy-1,faces[Math.floor(r(5))])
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
  // Hipped tile courses with staggered mitres and a brighter west slope.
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
function lanternDome(c:Pen,x:number,base:number,radius:number){
  const h=radius*1.1
  for(let j=0;j<h;j++){
    const ratio=j/h
    const radiusAtY=Math.max(1,Math.sin(ratio*Math.PI/2)**.8*radius)
    for(let k=-5;k<5;k++){
      const left=x+Math.sin(k*Math.PI/10)*radiusAtY
      const right=x+Math.sin((k+1)*Math.PI/10)*radiusAtY
      const tones=['#658c93','#74abb0','#a5c9be','#9dc6bf','#78a9aa','#54808f','#406273','#385365','#304859','#293a50']
      rect(c,left,base-h+j,right-left+1,1,tones[k+5])
      rect(c,left,base-h+j,1,1,k<0?'#d7c797':'#53767b')
    }
    if(j%8===4)rect(c,x-radiusAtY,base-h+j,2*radiusAtY,1,'#57777caa')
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
export function residence(c:Pen,o:Prop){
  const r=rand(o.seed),half=o.w/2,estate=o.label==='Vale Estate',observatory=o.label==='Observatory'
  const halls=o.w>136,market=o.label==='Market Hall',tower=o.label==='Watchtower'
  const high=halls?57:43
  const colors=roofColors[estate?0:observatory?1:market?2:Math.floor(r(3))]
  stone(c,-half,-high,o.w,high,r)
  polygon(c,'#45414c55',[[half-14,-high],[half,-high-3],[half,0],[half-14,0]])
  cornice(c,-half,-high,o.w);rect(c,-half,-4,o.w,4,'#706674')
  // Local ashlar piers and alternating buttresses frame the colonnade.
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
    // Opposite wing is a mullioned glass conservatory with a copper hip.
    const wing=observatory?-half*.62:half*.62,gw=observatory?18:26
    stone(c,wing-gw,-high-15,gw*2,22,r)
    for(let k=-1;k<=1;k++)lancet(c,wing+k*(gw*.59),-high+3,gw*.5,18)
    lanternDome(c,wing,-high-16,gw+2)
  }else if(tower||o.label==='Command'){
    stone(c,-15,-high-68,30,48,r,false)
    for(const x of [-8,2,10])lancet(c,x,-high-30,6,28)
    slateRoof(c,-21,-high-89,42,23,colors,r)
    line(c,0,-high-97,0,-high-89,cream)
  }else{
    const x=half*.52
    stone(c,x,-high-47,9,23,r,false);cornice(c,x,-high-48,9)
    if(!market){slateRoof(c,-half*.7,-high-24,26,18,colors,r);lancet(c,-half*.7+13,-high-6,11,16)}
  }
  // Central porch: shallow steps, a deep arch and a split pediment.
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
export function specimenTree(c:Pen,o:Prop){
  const r=rand(o.seed),pine=o.kind==='pine',palette=leafSets[pine?0:Math.floor(r(4))]
  const lean=r(12)-6,top=-(pine?66:53)-r(14)
  // Tapered forked trunk with broken illuminated bark.
  polygon(c,'#42363c',[[-7,1],[-3,-12],[-4,-30],[lean,top+10],[lean+4,top+9],[1,-25],[3,-7],[8,1],[3,-1],[-1,0]])
  line(c,-2,-7,-1,-32,'#88725a',2);line(c,-3,-8,-6,0,'#b09b76')
  if(pine){
    for(let j=0;j<13;j++){
      const y=-14-j*4.1,l=(13-j)*1.8,x=lean*j/13
      for(let d of [-1,1]){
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
