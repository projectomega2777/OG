// Original elevated 2.5D pixel geometry cached per map.
// Aven sits perched atop a terraced mountain cliff above misty valleys.
import {type Pen,pen,rect,line,disk,grade,glow,rand,gold,cyan,night,ice} from './paint.ts'
import {specimenTree,residence,flowers,polygon} from './illustration.ts'
import {groundCover,flagstones,riverGorge} from './terrain.ts'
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
  const mask=pen(m.w,m.h)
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
  flagstones(c,mask,m)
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
    const width=b-a
    for(let x=0;x<width;x++){
      const d=Math.min(x,width-x)/width
      const colors=['#537c79','#4c7878','#487982','#427384','#3b6a7a','#356377','#335c73']
      rect(c,a+x,0,1,m.h,colors[Math.min(6,Math.floor(d*19))])
    }
    for(let y=0;y<m.h;y+=2){
      const turn=Math.sin(y*.056)+Math.sin(y*.017)*2
      for(let n=0;n<4;n++){
        const x=a+2+r(width-13),length=2+r(8),shade=n%2?'#97bdba70':'#324d6663'
        line(c,x,y,x+length,y+Math.round(turn*.32),shade)
      }
      for(const side of [-1,1]){
        const bank=side===1?a:b,x=bank+side*(5+turn*1.4+r(3))
        rect(c,x,y,side*(2+r(12)),1,'#2e514e65')
        if(y%6===0)rect(c,x+side*10,y,4,1,'#d2d3af6b')
      }
    }
    for(const x of [a,b]){
      const d=x===a?1:-1
      for(let y=0;y<m.h;){
        const h=5+Math.floor(r(10)),w=4+r(5)
        polygon(c,'#53535b',[[x-d*4,y],[x+d*w,y+2],[x+d*(w-1),y+h],[x-d*4,y+h+1]])
        line(c,x-d*4,y,x+d*(w-2),y+1,'#b7a89a');rect(c,x-d*3,y+2,3,h-3,'#8c8883')
        if(r()<.34){
          for(let k=0;k<4;k++){
            const rx=x+d*(3+r(4)),l=3+r(5)
            line(c,rx,y+h,rx+d*(k-2),y+h-l,'#71966c');rect(c,rx+d*(k-2),y+h-l,1,2,'#bab78b')
          }
        }
        y+=h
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
      const span=b-a,mid=(a+b)/2
      for(let x=a-8;x<b+8;x++){
        const f=Math.min(1,Math.abs((x-mid)/(span*.5))),drop=4+Math.pow(f,2.8)*16
        rect(c,x,y+40,1,drop,'#524c60');rect(c,x,y+40+drop,1,2,'#b8a69b')
        if((x-a)%9===0)rect(c,x,y+42,1,drop-2,'#9b898a')
        if(x%3===0)rect(c,x,y+54+drop+(x%5),2,2,'#284d6160')
      }
      for(const k of [-1,1]){
        const yy=y+k*40
        for(let x=a-10;x<b+10;x+=13){
          line(c,x,yy-5,x+6,yy-12,'#61525a',2);line(c,x+6,yy-12,x+12,yy-5,'#917c71',2)
          rect(c,x+5,yy-12,3,2,'#d5b387')
        }
        rect(c,a-12,yy-14,b-a+24,2,'#5c4c57');rect(c,a-12,yy-15,b-a+24,1,'#d8b388')
        for(const x of [a-9,b+7]){
          rect(c,x-3,yy-18,6,19,'#746672');rect(c,x-2,yy-17,2,16,'#c5b4a1')
          disk(c,x,yy-20,4,'#8b7566');disk(c,x-1,yy-21,2,'#efd0a1')
        }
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
  groundCover(c,m)
  paving(c,m);water(c,m)
  // The estate family's small compass rose is set flush into the entry walk.
  if(m.region==='aven'){
    for(const x of [369,419])for(let y=252;y<327;y+=6){
      rect(c,x,y,1,5,'#d5bda2');rect(c,x+1,y,1,5,'#76676e')
    }
    const x=394,y=308
    disk(c,x,y,21,'#82777e',.7);ellipse(c,x,y,21,'#d6bfa1',.7)
    ellipse(c,x,y,17,'#b6a794',.7)
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,n=i%2?11:18,u=Math.cos(a),v=Math.sin(a)
      polygon(c,'#c8b89e',[[x,y],[x+u*n,y+v*n*.7],[x-v*3,y+u*2]])
      polygon(c,'#726772',[[x,y],[x+v*3,y-u*2],[x+u*n,y+v*n*.7]])
    }
    for(const side of [-1,1]){
      // Curved beds of low alpine ground cover grow along the path; all are walkable.
      for(let j=0;j<135;j++){
        const f=r(),bx=x+side*(34+23*f+Math.sin(f*3.1)*11)+r(6),by=252+f*60+r(3)
        disk(c,bx,by,2+r(1.8),'#4c665a',.58);rect(c,bx-1,by-1,3,1,'#9aa67d')
        if(j%4===0)rect(c,bx-1,by-2,2,2,j%3?'#e4b896':'#ba9cae')
      }
    }
  }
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
  clifftopEdges(c,m);riverGorge(c,m)
  return c.canvas
}
function lantern(c:Pen,x:number,y:number){
  rect(c,x-5,y-16,10,15,night);rect(c,x-4,y-14,8,11,'#eb833d')
  rect(c,x-2,y-13,4,8,'#ffffc3');rect(c,x-6,y-17,12,3,'#453055')
  rect(c,x-2,y-20,4,3,gold);glow(c,x,y-9,24,'#ff9d4182')
}
export function object(c:Pen,o:Prop){
  const r=rand(o.seed),w=o.w,h=o.h
  switch(o.kind){
    case 'tree':case 'pine':specimenTree(c,o);break
    case 'house':residence(c,o);break
    case 'lamp':
      rect(c,-4,-5,8,6,night);rect(c,-2,-27,4,25,night);rect(c,-1,-26,1,24,'#ca9177');lantern(c,0,-22);break
    case 'fountain':{
      const y=-h*.46,radius=w*.56
      for(let i=0;i<8;i++)disk(c,0,y-i,radius,['#454152','#6e6777','#867d87','#aaa1a0','#d1bdab','#918689','#e0cdb2','#706b78'][i],.5)
      disk(c,0,y-8,radius-5,'#467481',.5);disk(c,0,y-9,radius-8,'#729899',.45)
      for(let j=0;j<32;j++){
        const a=j*Math.PI/16,u=Math.cos(a),v=Math.sin(a)*.5
        line(c,u*(radius-4),y-8+v*(radius-4),u*radius,y-8+v*radius,'#706572')
        const rx=(r()+r()-1)*(radius-9)
        rect(c,rx,y-8+(r()+r()-1)*(radius*.29),2+r(5),1,'#b8d2c480')
      }
      disk(c,0,y-10,12,'#514c5e',.48);disk(c,0,y-13,10,'#c9b396',.5)
      polygon(c,'#7b685f',[[-7,y-15],[-4,y-24],[-4,y-39],[0,y-47],[4,y-39],[4,y-23],[7,y-15]])
      line(c,-3,y-36,-3,y-16,'#e3c896',2)
      for(let k=-1;k<=1;k+=2){
        line(c,0,y-26,k*10,y-32,'#856651',3);line(c,k*10,y-32,k*12,y-43,'#bd986c',2)
        for(let j=0;j<17;j++){
          const f=j/16
          rect(c,k*(12+f*16),y-43-10*f+44*f*f,1,1+j/12,'#d6e8de')
        }
        ellipse(c,k*27,y-10,6,'#c4ded3',.4)
      }
      ellipse(c,0,y-46,9,'#b69569',.71,2);ellipse(c,0,y-46,4,'#e5c795',1.5)
      disk(c,0,y-46,2,'#85d8cf');break
    }
    case 'flower':flowers(c,o);break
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
      for(let x=-w/2-3;x<w/2+3;x++){
        const f=(x+w/2+3)/8,fold=Math.sin(f*Math.PI),sag=Math.round(3*Math.sin((x+w/2)/w*Math.PI)),y=-h-24+sag
        rect(c,x,y,1,18+sag,Math.floor(f)%3?aw:st)
        rect(c,x,y+3,1,3,'#ffe3ae38');rect(c,x,y+9+sag,1,5,'#432f4329')
        rect(c,x,y+17+sag,1,3+Math.abs(fold)*3,Math.floor(f)%3?aw:st)
        if(fold>.8)rect(c,x,y+1,1,15,'#ffe4c337')
      }
      for(let j=0;j<32;j++){
        const x=r(w-12)-w/2+5,y=-10-r(5)
        disk(c,x,y,2,j%3?'#c58452':'#899865',.8);rect(c,x-1,y-1,1,1,'#eeb68b')
      }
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
