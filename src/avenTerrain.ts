import {type Pen,rect as box,disk,line,rand,pen} from './paint.ts'
import {type World,type Water,halfBridge} from './world.ts'
import {spray,ashlar,ledge,lamp,pennon} from './avenArt.ts'
type Rng=ReturnType<typeof rand>

const flags=['#c7b1a5','#d2bbaa','#cbb5ab','#c4b0a9','#d2beae','#cbb6a7','#c2aea6','#d6bfaa']
const gravel=['#978470','#b6a16e','#a8a15e','#9da151','#a9ae48','#788539']
const rock=['#3a354f','#49465d','#5b566c','#746b7d','#8e8190','#a39490','#b7a499']
const blue=['#214562','#285775','#2e6587','#387ca2','#508fae','#72b6ca','#98dbdf']
const pick=(r:Rng,a:string[])=>a[Math.floor(r(a.length))]

function pavers(c:Pen,r:Rng,x:number,y:number,w:number,h:number){
  for(let j=0;j<h;j+=7){
    for(let i=0;i<w;){
      const u=x+i,v=y+j,k=Math.min(w-i,Math.floor((i?9:3)+r(8)))
      const tone=pick(r,flags)
      box(c,u,v,k,7,'#a59493')
      box(c,u+1,v,k-2,6,tone);box(c,u,v+1,k-1,4,tone)
      box(c,u+1,v,k-3,1,'#f7dec273')
      box(c,u+2,v+5,k-2,1,'#885d6344')
      if(k>5){
        if(r()<.55)box(c,u+r(k-3),v+2+r(3),2,1,'#fff3da45')
        if(r()<.56)box(c,u+1,v+6,2+r(k-4),1,'#cbb6a8')
        if(r()<.22)box(c,u+k-4,v+5,2,1,'#a28c89')
      }
      i+=k
    }
  }
}

// Break up the exact road mask only at its edge. The coarse alpha probe
// avoids a full map readback and keeps the actual footpath clear.
export function avenueStones(c:Pen,mask:Pen,m:World){
  const r=rand(730),tile=pen(372,231)
  pavers(tile,r,0,0,372,231)
  const w=Math.ceil(m.w/4),h=Math.ceil(m.h/4),probe=pen(w,h)
  probe.drawImage(mask.canvas,0,0,w,h)
  const pixels=probe.getImageData(0,0,w,h).data
  const boundary:number[]=[]
  for(let b=1;b<h-1;b++)for(let a=1;a<w-1;a++){
    const j=a+b*w,i=j*4+3
    if(pixels[i]||!(pixels[i+4]||pixels[i-4]||pixels[i+4*w]||pixels[i-4*w]))continue
    boundary.push(j)
    const x=a*4,y=b*4
    box(mask,x-r(4),y-r(3),4+r(7),3+r(5),'#ffffff')
  }
  mask.globalCompositeOperation='source-in'
  mask.fillStyle=mask.createPattern(tile.canvas,'repeat')!
  mask.fillRect(0,0,m.w,m.h)
  c.drawImage(mask.canvas,0,0)
  for(const j of boundary){
    const x=(j%w)*4,y=Math.floor(j/w)*4
    for(let i=0;i<6;i++){
      const u=x+r(13)-5,v=y+r(12)-4
      box(c,u,v,r(4)+1,1+r(2),pick(r,gravel))
      if(i===1&&r()<.48){
        box(c,u,v-2,2,3,'#818735');box(c,u+1,v-3,2,3,'#b5ba53')
        box(c,u+4,v-2,1,2,'#dada70')
      }
    }
    if(r()<.18)box(c,x-3,y-2,4+r(5),3,pick(r,flags))
  }
  for(const o of m.props){
    if(o.kind==='house'){
      const n=o.label==='Vale Estate'?8:4
      for(let i=0;i<n;i++){
        const w=(o.w>135?54:36)+i*2,x=o.x-w/2,y=o.y+i*5
        box(c,x-1,y-1,w+2,7,'#645365')
        box(c,x,y,w,4,'#bca59c');box(c,x,y,w,2,'#e4ceba')
        box(c,x,y+3,w,1,'#928085')
        for(let j=4+(i%2)*9;j<w;j+=20)box(c,x+j,y,1,4,'#a08c90')
      }
    }
    if(o.kind==='wall'||o.kind==='tree'||o.kind==='rock'||o.kind==='stall'){
      const count=o.kind==='wall'?Math.floor(o.w/12):o.kind==='tree'?4:2
      for(let i=0;i<count;i++){
        const u=o.x+(o.kind==='wall'?(i+.5)*12-o.w/2:
          (i%2?1:-1)*(o.w/2+2+r(10))),v=o.y-4-r(7)
        disk(c,u,v,14,'#38333e53',.55)
        spray(c,r,u,v,6+r(8))
        if(r()<.33)for(let j=0;j<6;j++){
          const a=u+r(14)-6,b=v+r(8)-6
          box(c,a,b,2,3,'#fff6c5');box(c,a-1,b+1,4,1,'#fffbe9')
        }
      }
    }
  }
}

// A fractured rock face under a turf lip. The vertical mineral seams get
// progressively colder and darker towards the water.
function crag(c:Pen,r:Rng,x:number,y:number,w:number,h:number){
  box(c,x-1,y,w+2,h,rock[0])
  for(let i=0;i<w;){
    const k=Math.min(w-i,Math.floor(3+r(9))),shade=Math.floor(r(3))
    for(let j=0;j<h;j+=4){
      const tone=Math.max(1,5-shade-Math.floor(j*2.7/h+r(.6)))
      box(c,x+i,y+j,k,4,rock[tone])
      box(c,x+i,y+j,1,4,rock[tone+1])
      if(k>4&&r()<.6)box(c,x+i+k-2,y+j,2,4,rock[tone-1])
      if(r()<.28)box(c,x+i+1,y+j,2,2,rock[tone+1])
    }
    i+=k
  }
  box(c,x,y-2,w,4,rock[6])
  for(let i=0;i<w;i+=3){
    const u=x+i,v=y+r(5)-6
    box(c,u,v,5,4,'#60703b');box(c,u,v-1,4,3,'#96a440')
    box(c,u+1,v-2,2,2,'#c2c654')
    if(r()<.2)box(c,u,v,2,6+r(6),'#656d38')
  }
}
function cascade(c:Pen,r:Rng,b:Water,y:number,end:number){
  const mid=(b.left+b.right)/2
  for(let i=-40;i<40;i++){
    const dx=Math.abs(i)
    const col=dx>32?'#4286ac':dx>24?'#67b1d5':r()<.36?'#b7e1ed':'#97d1e6'
    box(c,mid+i,y,1,end-y,col)
    box(c,mid+i,y+3+r(32),1,13+r(46),'#e5fff77f')
    box(c,mid+i,y-r(3),1,4+r(7),'#e4ffff')
  }
  for(let i=0;i<66;i++){
    const x=mid+r(80)-40,v=end+r(13)-8
    disk(c,x,v,2+r(7),'#96cfdfbb',.62)
    box(c,x,v-3,4+r(6),2,'#e6ffffcc')
  }
}
function viaduct(c:Pen,r:Rng,b:Water,y:number,index:number){
  const a=b.left-10,w=b.right-b.left+20,mid=a+w/2
  const top=y-halfBridge,lip=y+halfBridge
  pavers(c,r,a,top,w,halfBridge*2)
  // Radial voussoirs and a central keystone cast into the gorge.
  for(let x=a;x<a+w;x++){
    const dx=(x-mid)/(w*.38),drop=Math.floor(42-34*Math.sqrt(Math.max(0,1-dx*dx)))
    box(c,x,lip,1,drop+10,'#14183377')
    box(c,x,lip,1,drop+4,'#362d46')
    box(c,x,lip,1,drop,x<mid?'#736677':'#544c65')
    box(c,x,lip,1,drop-3,'#9b8587')
    box(c,x,lip+drop-8,1,7,'#cfb5a4')
    box(c,x,lip+drop-8,1,1,'#f2d6b7')
  }
  for(let i=0;i<=16;i++){
    const t=i*Math.PI/16,dx=Math.cos(t),dy=Math.sin(t)
    line(c,mid+dx*w*.38,lip+41-34*dy,mid+dx*w*.32,lip+41-42*dy,'#574557')
  }
  for(const v of [top,lip]){
    ashlar(c,r,a,v-10,w,12);ledge(c,a-1,v-13,w+2)
    box(c,a,v+2,w,2,'#5b4759')
    for(const x of [a,a+w-12]){
      box(c,x-1,v-19,14,24,'#493644')
      ashlar(c,r,x,v-18,12,22);ledge(c,x-2,v-21,16);ledge(c,x-2,v-3,16)
      if(v===top)lamp(c,x+6,v-22)
    }
  }
  for(const d of [-1,1])pennon(c,mid+d*54,lip,31,index%2?'#38566b':'#643768')
  for(const u of [a,a+w-18]){
    ashlar(c,r,u,lip+5,18,34,['#a08c8b','#b79987','#917e82','#9e8d89'])
    ledge(c,u-1,lip+35,20)
    spray(c,r,u+8,lip+41,8)
  }
  box(c,mid-8,lip-11,17,21,'#695566');box(c,mid-7,lip-10,15,18,'#dac2ae')
  disk(c,mid,lip-2,6,'#8b7377');line(c,mid,lip-7,mid,lip+3,'#f5deba',2)
  line(c,mid-4,lip-2,mid+5,lip-2,'#f5deba',2)
}
export function plateau(c:Pen,m:World){
  const r=rand(4407)
  // Ledges share the district's outer collision line. Beyond the northern
  // rim, silhouettes step down into the valley in three ribbons of haze.
  box(c,0,0,m.w,24,'#abcee2')
  for(let i=0;i<3;i++)for(let x=0;x<m.w;x+=2){
    const y=6+Math.sin(x*.07+i)*3+Math.sin(x*.024+i)*4+r(3)+i*5
    box(c,x,y,2,26-y,['#8aa3bf','#647f9e','#465f79'][i])
  }
  for(let x=0;x<m.w;x+=12){
    box(c,x,22+r(3),12,3,'#817379')
    if(r()<.57)spray(c,r,x,24,4+r(6))
    crag(c,r,x,m.h-23+r(4),14,29)
  }
  for(const side of [-1,1]){
    const a=side>0?0:m.w-24
    box(c,a,0,24,m.h,'#52647c')
    for(let y=20;y<m.h;y+=9+r(12)){
      const k=12+r(14)
      crag(c,r,a+(side===1?24-k:0),y,k,21+r(23))
      if(r()<.47)spray(c,r,a+(side===1?20:3),y+1,5+r(6))
    }
  }
}
export function gorge(c:Pen,m:World){
  const r=rand(9103)
  for(const b of m.waters){
    const {left:a,right:z}=b,w=z-a
    box(c,a,0,w,m.h,blue[1])
    for(let y=0;y<m.h;y+=2){
      const dx=Math.sin(y*.027)*7
      for(let i=0;i<15;i++){
        const x=a+dx+16+r(w-48)
        const tone=r()<.72?2:3
        box(c,x,y,4+r(12),2,blue[tone])
        if(i<2)box(c,x,y-1,5+r(5),1,blue[4])
      }
    }
    // Atmospheric depth above the source. Distant ridges, high aqueduct,
    // then the near falls. All scenery stays inside the impassable ravine.
    box(c,a,0,w,126,'#b9daef')
    for(let j=0;j<4;j++)for(let u=0;u<w;u++){
      const y=17+j*25+Math.sin(u*.065+j)*9+Math.sin(u*.12)*5+r(4)
      box(c,a+u,y,1,130-y,['#95b8d6','#7b9fbc','#628aa1','#507891'][j])
    }
    for(let i=0;i<w;i++){
      const len=26-Math.sqrt(Math.max(0,13**2-(i%31-15)**2))*1.5
      box(c,a+i,73,1,len,'#69819d');box(c,a+i,72,1,3,'#b9bcd0')
    }
    for(const [lip,end] of b.falls)cascade(c,r,b,lip,end)
    for(const side of [-1,1]){
      const bank=side===1?a:z
      for(let y=0;y<m.h;y+=9+Math.floor(r(10))){
        const distance=Math.min(...b.crossings.map(v=>Math.abs(v-y)))
        if(distance<halfBridge+4)continue
        const k=Math.round(21+Math.sin(y*.026+side)*8+Math.sin(y*.083)*6+r(12))
        const h=Math.min(28+Math.floor(r(40)),...b.crossings.filter(v=>v>y).map(v=>v-y-halfBridge))
        const x=bank+(side>0?-3:-k+3)
        crag(c,r,x,y,k,h)
        const u=bank+side*(k-4)
        if(r()<.6)spray(c,r,bank+side*r(k*.56),y-7,6+r(7))
        if(h>24&&y>=(b.falls[0]?.[1]??0)&&b.falls.every(([start,end])=>y+h<start||y>end)){
          disk(c,u,y+h,8,'#293752',.5);disk(c,u,y+h-3,6,rock[3],.6)
          box(c,u-4,y+h-6,6,2,rock[5]);box(c,u-4,y+h+2,10,1,'#92cfdf')
        }
      }
    }
    b.crossings.forEach((y,i)=>viaduct(c,r,b,y,i))
  }
}
export function current(c:Pen,b:Water,t:number,row:(y:number)=>number,start:number,end:number){
  const mid=(b.left+b.right)/2
  for(let j=Math.floor(start/3)-1;j<end/3;j++){
    const y=j*3+Math.floor(t*20)%3
    if(y<128||b.crossings.some(k=>Math.abs(k-y)<halfBridge+15)||b.falls.some(([a,z])=>y>a-3&&y<z+9))continue
    const phase=j-Math.floor(t*20/3)
    const x=mid+Math.sin(phase*127)*23+Math.cos(y*.06)*6
    box(c,x,row(y),5+4*Math.sin(t*4+phase),1,j%4?'#73d2e491':'#c7f6ffbb')
  }
  for(const [a,z] of b.falls){
    if(z+12<start||a>end)continue
    for(let i=0;i<38;i++){
      const x=mid+(i*113)%61-30
      const f=(i*.127+t*(.68+i%4*.13))%1
      box(c,x,row(a+f*f*(z-a-15)),1+i%2,3+f*12,'#f1fffb93')
      const d=(i*.39+t*1.8)%1
      box(c,x+Math.sin(i)*d*11,row(z-16*d*(1-d)*3),2,2,'#e5fcffdc')
      box(c,x,row(z+2+d*10),3+d*5,1,'#c7effe')
    }
  }
}
