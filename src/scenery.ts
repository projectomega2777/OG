// Original elevated 2.5D pixel geometry cached per map.
// Aven sits perched atop a terraced mountain cliff above misty valleys.
import {type Pen,pen,rect,line,disk,grade,glow,rand,gold,cyan,night,ice} from './paint.ts'
import type {World,Prop} from './world.ts'
const themes={
  aven:['#243d48','#2e5352','#203647','#48745c','#34304b','#756b8c','#9384a0','#5f5579'],
  neris:['#2f344b','#3d435a','#252940','#5f596c','#20253a','#756179','#918194','#5d5274'],
  thalos:['#244c5c','#2f6172','#22395a','#478284','#192846','#6884a0','#92b2c3','#4c6e8e'],
  veyra:['#52304c','#6b3854','#452743','#a05557','#3c213b','#9e636d','#bc8680','#724d61'],
  port:['#352538','#543454','#2c203b','#603852','#261b34','#7f5570','#996382','#5f4365']
}
const cliffPalettes={
  aven:{rim:'#7d6e8f',cap:'#53486b',face:'#2d2542',deep:'#19142b',abyss:'#0f0d1f',mist:'#5f5884',ridge:'#231d38',pine:'#1f3a42'},
  neris:{rim:'#636f86',cap:'#3b455d',face:'#20293d',deep:'#131e33',abyss:'#0b1529',mist:'#416178',ridge:'#1a2a42',pine:'#294456'},
  thalos:{rim:'#97bed0',cap:'#5c829b',face:'#2c4b68',deep:'#182a45',abyss:'#0f1a32',mist:'#6da0ba',ridge:'#233b5a',pine:'#3a6782'},
  veyra:{rim:'#be7f7b',cap:'#804754',face:'#4c253d',deep:'#2b152b',abyss:'#180c1d',mist:'#a8646e',ridge:'#3a1c33',pine:'#6e3a4a'},
  port:{rim:'#866785',cap:'#503c5c',face:'#2d213d',deep:'#1a132a',abyss:'#0f0b1d',mist:'#604a73',ridge:'#241a34',pine:'#352a48'}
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
  for(const [x,y] of m.rings){
    mask.fillStyle='#fff';mask.beginPath()
    mask.ellipse(x,y,x>1200?184:115,x>1200?135:85,0,0,7);mask.fill()
  }
  const pixels=mask.getImageData(0,0,m.w,m.h).data
  function paved(x:number,y:number){
    if(x<0||y<0||x>=m.w||y>=m.h)return false
    return pixels[(x+y*m.w)*4+3]>130
  }
  for(let y=0;y<m.h;y+=6)for(let x=(y%12?5:0);x<m.w;x+=11){
    const road=paved(x,y)
    if(!road){
      if(paved(x+11,y)||paved(x-11,y)||paved(x,y-6)||paved(x,y+6)){
        rect(c,x-5,y-3,11,6,'#242138')
        rect(c,x-4,y-2,10,4,'#5a506d')
        if(r()<.28)rect(c,x-4,y-2,4,1,'#7d7392')
        if(m.region==='aven'&&r()<.16)rect(c,x-2,y+2,4,2,'#365f4f')
      }
      continue
    }
    rect(c,x-5,y-3,11,6,'#262039')
    rect(c,x-5,y-3,10,5,r()<.4?palette[7]:palette[5])
    rect(c,x-5,y-3,8,1,r()<.55?palette[6]:palette[5])
    if(r()<.12)rect(c,x-4,y-2,3,2,'#39264c4a')
    if(r()<.04)rect(c,x+2,y+1,2,1,'#8d84a1')
  }
  // Tactical chevrons for Aven field training range and Proving Ground arena.
  if(m.region==='aven'){
    for(const [x,y] of m.rings){
      const rx=x>1200?149:92,ry=Math.round(rx*.72)
      for(let i=-3;i<=3;i++){
        rect(c,x+i*14-3,y-ry+6,6,2,i%2?'#ffc57266':'#7efaf144')
        rect(c,x+i*14-3,y+ry-6,6,2,i%2?'#ffc57266':'#7efaf144')
      }
    }
  }
  for(const [x,y] of m.rings){
    const rad=x>1200?149:92
    for(const z of [rad,rad-4,rad*.5,rad*.46,rad*.17])ellipse(c,x,y,z,z===rad?'#cbb592':z===rad*.5?'#6a587a':'#4e4260',.72,2)
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6
      line(c,x+Math.cos(a)*rad*.54,y+Math.sin(a)*rad*.39,x+Math.cos(a)*rad*.89,y+Math.sin(a)*rad*.64,'#534869')
      disk(c,x+Math.cos(a)*rad,y+Math.sin(a)*rad*.72,4,night)
      disk(c,x+Math.cos(a)*rad,y+Math.sin(a)*rad*.72,2,i%3===0?gold:cyan)
    }
  }
}
function water(c:Pen,m:World){
  const r=rand(77)
  for(const {left:a,right:b,crossings} of m.waters){
    rect(c,a,0,b-a,m.h,'#142f4b')
    for(let j=0;j<m.h;j+=3){
      rect(c,a,j,b-a,3,j%6?'#1b4664':'#173f5b')
      for(let n=0;n<5;n++)rect(c,a+r(b-a-18),j+r(2),3+r(18),1,r()<.72?'#2c6782':'#4897a6')
    }
    // Natural bank embankments with wet masonry stones, foam lines and reeds.
    for(const x of [a,b]){
      const d=x===a?1:-1
      rect(c,x,0,d*10,m.h,'#0d223999')
      rect(c,x+d*6,0,d*2,m.h,'#90e1dd44')
      for(let y=0;y<m.h;y+=11){
        rect(c,x-5,y,11,11,night);rect(c,x-4,y,9,9,'#494560');rect(c,x-5,y,4,10,'#887b97')
        if(r()<.24){
          disk(c,x+d*13,y,7,'#224a5e',.5)
          disk(c,x+d*13,y-2,6,'#49a68f',.52)
          rect(c,x+d*13,y-3,3,2,r()<.5?'#ffd5bd':'#ef88ad')
        }
        if(r()<.22)rect(c,x+d*16,y+r(5),2,4,'#3e7a62')
      }
    }
    // Three distinct bridge styles across crossings.
    for(let idx=0;idx<crossings.length;idx++){
      const y=crossings[idx]
      rect(c,a-14,y-43,b-a+28,96,'#0d0a24a8')
      for(let x=a-12;x<b+10;x+=8){
        const deck=idx===1?(r()<.4?'#5f5675':'#726887'):idx===0?(r()<.4?'#8f6765':'#a3766c'):(r()<.4?'#76585c':'#8a6864')
        const plankHi=idx===1?'#9a95ae':'#d9a582'
        rect(c,x,y-38,8,76,'#372338')
        rect(c,x,y-37,7,74,deck)
        rect(c,x,y-36,1,72,plankHi)
        rect(c,x+3,y-30,1,r(58),'#51384f')
      }
      // Subtle cyan center guide inlay on middle civic bridge.
      if(idx===1){
        for(let x=a-8;x<b+8;x+=14){rect(c,x,y-2,8,4,'#22445e');rect(c,x+1,y-1,6,2,cyan)}
      }
      for(const k of [-1,1]){
        const yy=y+k*40
        rect(c,a-14,yy-6,b-a+28,10,'#241c36')
        rect(c,a-14,yy-7,b-a+28,2,idx===1?'#89e8e6':gold)
        for(let x=a-9;x<b+18;x+=26){
          rect(c,x,yy-13,7,15,night);rect(c,x-1,yy-14,9,4,'#af7992')
          rect(c,x+1,yy-15,5,2,gold)
          if(idx===0){rect(c,x+10,yy-9,10,5,'#4f3443');rect(c,x+11,yy-11,8,3,'#e06b8e')}
        }
      }
      // Soft underwater reflection below south parapet.
      rect(c,a,y+44,b-a,7,'#0c1a3066')
      for(let x=a+8;x<b-8;x+=26)rect(c,x,y+46,4,8,'#ffc5722b')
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
// Mountain cliff rim, stratified rock drops, distant valley ridges and waterfall plumes.
function clifftopEdges(c:Pen,m:World){
  const r=rand(4207+m.region.length*71),cp=cliffPalettes[m.region]
  const w=m.w,h=m.h
  const hasRiver=(x:number)=>m.waters.some(b=>x>=b.left-2&&x<=b.right+2)
  // North edge: deep misty valley sky behind stone parapet edge & distant peaks.
  rect(c,0,0,w,25,cp.abyss)
  for(let i=0;i<w;i+=2){
    const ridge1=Math.round(8+Math.sin(i*.012)*6+Math.sin(i*.037)*3)
    rect(c,i,0,2,ridge1,cp.ridge)
    if(m.region==='aven'&&i%16===0){
      rect(c,i,ridge1-1,4,4,cp.pine);rect(c,i+1,ridge1-3,2,3,'#2a5458')
    }
  }
  rect(c,0,14,w,11,grade(c,14,25,cp.mist+'33',cp.abyss+'aa'))
  // Natural north rocky lip framing the plateau edge.
  for(let x=0;x<w;x+=8){
    if(hasRiver(x))continue
    const drop=Math.round(r(4))
    rect(c,x,21+drop,8,4,cp.deep)
    rect(c,x,23+drop,8,3,cp.cap)
    rect(c,x,22+drop,7,2,cp.rim)
    if(m.region==='aven'&&r()<.35)rect(c,x+r(4),24+drop,4,3,'#3e735c')
  }
  // Scenic guardrail at Star terrace north overlook (x=545..655).
  if(m.region==='aven'){
    for(let x=546;x<=654;x+=12){
      rect(c,x,17,4,9,night);rect(c,x+1,18,2,6,'#9c94ad')
      if(x<654)rect(c,x+4,20,8,2,gold)
    }
  }
  // South edge: sheer dramatic stratified cliff face plunging into misty valley!
  rect(c,0,h-26,w,26,cp.abyss)
  for(let x=0;x<w;x+=6){
    if(hasRiver(x))continue
    const jitter=Math.round(Math.sin(x*.05)*2+r(2))
    const lip=h-25+jitter
    // Top mossy overhang lip
    rect(c,x,lip-3,6,3,'#386855')
    rect(c,x,lip,6,3,cp.rim)
    // Upper dressed rock stratum with bright sunlit ledge edge
    rect(c,x,lip+3,6,5,r()<.45?cp.cap:cp.face)
    if(r()<.4)rect(c,x+1,lip+3,4,1,'#b8b0cc88')
    // Middle recessed cliff shelf
    rect(c,x,lip+8,6,7,r()<.5?cp.face:cp.deep)
    if(r()<.28)rect(c,x,lip+8,6,1,cp.cap)
    // Hanging cliff moss vine
    if(m.region==='aven'&&r()<.30)rect(c,x+1,lip-2,3,6,'#4d8e6b')
    // Deep valley mist drop
    rect(c,x,lip+15,6,h-(lip+15),cp.abyss)
  }
  // Luminous twilight valley mist band & distant mountain peak silhouettes far below.
  rect(c,0,h-11,w,11,grade(c,h-11,h,cp.mist+'55','#12132cf0'))
  for(let i=0;i<w;i+=16){
    if(hasRiver(i))continue
    const py=h-4-Math.round(r(5))
    rect(c,i+r(8),py,5,4,cp.pine)
    rect(c,i+r(8)+1,py-2,3,3,'#32676b')
  }
  // West & East edges: sheer rocky ledges tapering down into mist.
  for(let y=22;y<h-22;y+=6){
    const jL=Math.round(Math.sin(y*.04)*2+r(2)),jR=Math.round(Math.cos(y*.045)*2+r(2))
    // West cliff drop
    rect(c,0,y,24+jL,6,cp.abyss)
    rect(c,18+jL,y,5,6,cp.rim)
    rect(c,12+jL,y,6,6,r()<.45?cp.cap:cp.face)
    rect(c,6+jL,y,6,6,r()<.5?cp.face:cp.deep)
    rect(c,0,y,6+jL,6,cp.mist+'44')
    if(m.region==='aven'&&r()<.24)rect(c,19+jL,y+1,4,4,'#3c7158')
    // East cliff drop
    const rx=w-24-jR
    rect(c,rx,y,24+jR,6,cp.abyss)
    rect(c,rx,y,5,6,cp.rim)
    rect(c,rx+5,y,6,6,r()<.45?cp.cap:cp.face)
    rect(c,rx+11,y,6,6,r()<.5?cp.face:cp.deep)
    rect(c,rx+17,y,7+jR,6,cp.mist+'44')
    if(m.region==='aven'&&r()<.24)rect(c,rx+1,y+1,4,4,'#3d725a')
  }
  // Corner misty outcrops for rounded natural island-ridge feel.
  for(const [cx,cy] of [[14,14],[w-14,14],[14,h-14],[w-14,h-14]]){
    disk(c,cx,cy,26,cp.abyss,.9)
    disk(c,cx,cy,18,cp.deep,.85)
  }
  // River northern waterfall spring & southern cliff plunge cascades!
  for(const b of m.waters){
    const rw=b.right-b.left
    // North spring foam
    rect(c,b.left,0,rw,22,'#193e5d')
    rect(c,b.left+2,16,rw-4,9,'#5cb9c7')
    for(let x=b.left+6;x<b.right-6;x+=9)rect(c,x,18+r(5),4,6,'#b7f7f2')
    // South abyss waterfall plunge
    rect(c,b.left,h-26,rw,26,'#1f5978')
    for(let x=b.left+2;x<b.right-2;x+=4){
      rect(c,x,h-26,2,26,r()<.45?'#85e8ea':'#3b97ad')
    }
    rect(c,b.left-4,h-26,rw+8,4,'#c9fffb')
    glow(c,(b.left+b.right)/2,h-10,rw*.6,'#92f4f235')
  }
  // Scenic safety posts at Old jetty (west) and South overlook (east).
  if(m.region==='aven'){
    for(let y=936;y<=1016;y+=16){
      rect(c,20,y,4,10,night);rect(c,21,y+1,2,7,'#b98a73')
    }
    for(let x=1560;x<=1670;x+=14){
      rect(c,x,h-28,4,9,night);rect(c,x+1,h-27,2,6,gold)
    }
  }
}
export function landscape(m:World){
  const c=pen(m.w,m.h),r=rand(8921),p=themes[m.region]
  rect(c,0,0,m.w,m.h,m.room?'#0c0b1d':p[0])
  if(m.room){
    const office=m.room==='Command'||m.room==='Observatory'
    const obs=m.room==='Observatory'
    for(let y=30;y<294;y+=12)for(let x=28;x<542;x+=29){
      rect(c,x,y,28,11,r()<.62?'#4f3d56':'#5e445a');rect(c,x,y,27,1,'#906378')
      if(r()<.12)rect(c,x+3,y+3,5,1,'#3a2b42')
    }
    // Cutaway walls around room perimeter
    rect(c,24,18,528,59,'#261e36')
    for(let x=32;x<543;x+=26){rect(c,x,24,24,49,'#453150');rect(c,x,25,24,2,'#936483')}
    rect(c,24,18,8,282,'#1e172f');rect(c,544,18,8,282,'#1e172f')
    rect(c,24,292,528,12,'#1a1428')
    for(const x of [168,395]){
      rect(c,x-20,22,40,51,night);rect(c,x-17,25,34,45,obs?'#252a59':'#565283')
      for(let j=0;j<24;j++)rect(c,x-15+r(30),26+r(35),1,1,ice)
      for(let j=0;j<33;j+=4)rect(c,x-16+j,70,4,-r(12),'#151735')
      rect(c,x-1,25,2,45,night);rect(c,x-17,47,34,2,night)
      rect(c,x-22,71,44,4,'#b9908d')
      for(const side of [-1,1])lantern(c,x+side*29,59)
    }
    // Plush rug or tactical floor deck
    rect(c,154,96,270,147,'#2d2040');rect(c,157,99,264,141,'#cd9268')
    // Distinct warm/cool rug & hearth glow for expanded neighborhood buildings
    const market=m.room==='Market Hall',bakery=m.room==='Cliff Bakery'
    rect(c,159,101,260,137,office?'#1c3f52':market?'#523850':bakery?'#633a3c':m.room==='Iris Row'?'#344c5c':'#743855')
    for(let x=169;x<412;x+=12){rect(c,x,108,6,3,gold);rect(c,x,228,6,3,gold)}
    for(const n of [44,47,61])ellipse(c,288,169,n,office?'#54b5c6':'#d89070')
    for(const x of [186,389])for(const y of [121,213]){
      for(let j=-7;j<=7;j++)rect(c,x-Math.abs(j)*.55,y+j,Math.abs(j)+1,1,office?'#7efaf1':'#c68470')
    }
    // Exactly four known planets displayed on office wall (NO 5th world!).
    if(office)for(let j=0;j<4;j++){
      const x=234+j*36,y=51-Math.sin(j)*8
      disk(c,x,y,9,['#78efef','#ffb974','#9283ff','#e76d9a'][j])
      ellipse(c,x,y,12,'#f1ebce',1)
    }
    // Exit mat pointing south
    rect(c,259,248,58,54,'#8b5964');rect(c,259,285,58,4,gold)
    rect(c,278,266,20,3,cyan);rect(c,284,270,8,3,cyan)
    return c.canvas
  }
  // Organic grass/soil/moss patches
  for(let i=0;i<3300;i++){
    const x=r(m.w),y=r(m.h)
    disk(c,x,y,r(32)+4,p[Math.floor(r(3))],.64)
  }
  for(let i=0;i<43000;i++){
    const x=r(m.w),y=r(m.h)
    rect(c,x,y,1+r(4),1+r(2),r()<.45?p[3]:p[2])
    if(i%6===0){rect(c,x,y-2,1,3,p[3]);rect(c,x+2,y-1,1,2,p[3])}
    if(i%36===0){
      rect(c,x+1,y-2,2,2,i%3===0?'#df719b':i%2?'#c697ff':'#ffc78e')
      rect(c,x+4,y,1,2,'#fabdd0')
    }
  }
  // Lush petal carpets around Aven's garden and West orchard.
  if(m.region==='aven'){
    for(const [gx,gy,rad] of [[660,313,125],[139,351,95],[531,297,75]]){
      for(let i=0;i<90;i++){
        const a=r(6.28),d=r(rad),px=gx+Math.cos(a)*d,py=gy+Math.sin(a)*d*.7
        rect(c,px,py,2,1,i%3===0?'#e6739d':i%3===1?'#c99dff':'#ffd08e')
      }
    }
  }
  paving(c,m);water(c,m)
  if(m.region==='aven')for(const f of m.finds)landmark(c,f.x,f.y,f.label)
  // Soft contact shadows & warm window spill ovals beneath houses.
  for(const o of m.props){
    const {x,y,w,h}=o
    disk(c,x+7,y-2,w*.76,'#0c0e2754',.27)
    if(o.kind==='house'){
      rect(c,x-w/2+8,y-h+8,w,h,'#100d2988')
      for(const s of [-1,1])glow(c,x+s*30,y+12,24,'#ffaf4728')
      for(let a=0;a<4;a++){
        rect(c,x-19-a*3,y+14-a*4,38+a*6,5,'#493956')
        rect(c,x-19-a*3,y+14-a*4,38+a*6,2,'#a099ad')
      }
    }
    if(o.kind==='tree'||o.kind==='pine')disk(c,x+10,y-2,29,'#15122f60',.49)
  }
  clifftopEdges(c,m)
  return c.canvas
}
const grove=[
 ['#182438','#204044','#2e6360','#418675','#78bc8c'],
 ['#261938','#4f2859','#8d487d','#c86e96','#ffabc1'],
 ['#211c41','#353164','#514a88','#826ab5','#b89ee6'],
 ['#20233c','#2c4d4a','#40785e','#6ea872','#b7d48e']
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
  const roof=o.label==='Command'||o.label==='Watchtower'?'#2b546b':elite?'#46416d':o.label==='Iris Row'||o.label==='Courier House'?'#36556d':o.label==='Market Hall'?'#7c4e3d':o.label==='Cliff Bakery'?'#8e4e4a':o.label==='South Lodge'?'#684378':'#82445e'
  rect(c,-h,-87,w,88,night);rect(c,-h+3,-65,w-6,61,'#514363')
  for(let x=-h+4;x<h-4;x+=16)for(let y=-43;y<-5;y+=8){
    rect(c,x,y,13,6,((x+y)%3)?'#61526d':'#584964')
  }
  // Climbing garden ivy on estate and residences.
  if(o.label==='Vale Estate'||o.label==='Lantern House'){
    for(let iy=-44;iy<-8;iy+=4){
      rect(c,-h+6,iy,5,4,'#2f6351');rect(c,-h+7,iy+1,2,2,'#6ea872')
      if(iy%8===0)rect(c,-h+8,iy+1,2,2,'#e06b8e')
    }
  }
  rect(c,-h,-7,w,5,'#897388')
  for(const s of [-1,1]){
    for(let n=0;n<(elite?2:1);n++){
      const x=s*(29+n*22)
      rect(c,x-7,-37,15,27,night);rect(c,x-5,-35,11,22,'#bd645e')
      rect(c,x-4,-32,9,17,gold);rect(c,x,-34,1,21,'#574052');rect(c,x-5,-26,11,2,'#7b4654')
      rect(c,x-8,-13,17,3,'#b09499');glow(c,x,-24,25,'#ffb34549')
    }
    rect(c,s*(h-7)-4,-56,9,55,'#2b2546')
    rect(c,s*(h-7)-2,-54,4,52,'#a68685')
  }
  // Recessed cyan-transom doorway indicating enterable building.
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
      for(let i=0;i<w*1.4;i++){
        const x=r(w-5)-w/2,y=-r(h)-8
        rect(c,x,y,5,7,i%2?'#305660':'#5c9576')
        rect(c,x,y,4,3,i%4===0?gold:i%4===1?'#e06b8e':i%4===2?'#c394ff':'#f59b78')
        rect(c,x,y,2,1,'#ffe4ea')
      }break
    case 'stall': {
      const aw=o.label==='teal'?'#368393':o.label==='rose'?'#b8587b':o.label==='violet'?'#7450a6':'#c97b3f'
      const st=o.label==='teal'?'#86f8ed':o.label==='rose'?'#ffc3d6':o.label==='violet'?'#d2b6ff':'#ffda88'
      rect(c,-w/2,-h-6,w,h+6,night)
      rect(c,-w/2+2,-h-4,w-4,h+2,'#5e4246')
      rect(c,-w/2+2,-14,w-4,10,'#8d5c50')
      for(let i=-w/2+6;i<w/2-8;i+=11){
        rect(c,i,-12,7,5,i%2?gold:'#8be8e4')
        rect(c,i+1,-14,5,3,'#e88b9c')
      }
      // Corner timber poles
      for(const s of [-1,1])rect(c,s*(w/2-3)-2,-h-22,4,h+22,'#4d313d')
      // Striped angled fabric awning
      for(let i=0;i<w+6;i+=6)rect(c,-w/2-3+i,-h-22,6,18,(Math.floor(i/6)%2)?aw:st)
      rect(c,-w/2-3,-h-22,w+6,2,night)
      rect(c,-w/2-3,-h-5,w+6,3,night)
      lantern(c,-w/2+6,-h-2)
      break
    }
    case 'bench':
      rect(c,-w/2,-h-2,w,h+2,night)
      rect(c,-w/2+2,-h-1,w-4,3,'#a8715d')
      rect(c,-w/2+1,-h+3,w-2,5,'#875547')
      rect(c,-w/2+1,-h+3,w-2,1,'#d49b72')
      for(const s of [-1,1])rect(c,s*(w/2-4)-1,-4,3,5,'#352941')
      break
    case 'rock':
      disk(c,0,-6,13,'#28223e',.7);disk(c,-1,-10,11,'#5b5471',.64)
      disk(c,-4,-13,6,'#867995',.5);rect(c,-5,-15,4,2,'#49845e');break
    case 'wall':
      for(let x=-w/2;x<w/2;x+=15){
        rect(c,x,-22,15,22,'#282139');rect(c,x,-20,14,15,'#645472');rect(c,x-1,-24,15,9,'#a397aa')
        if(r()<.3)rect(c,x+2,-19,4,2,'#49845e')
      }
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
