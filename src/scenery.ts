// Original elevated 2.5D pixel geometry cached per map.
// Aven sits perched atop a terraced mountain cliff above misty valleys;
// Neris, Thalos, Veyra and Outer Port each carry distinct architecture & props.
import {type Pen,pen,rect,line,disk,grade,glow,rand,gold,cyan,night,ice} from './paint.ts'
import {specimenTree,residence,flowers,polygon,wallSegment,rockCluster} from './illustration.ts'
import {groundCover,flagstones,riverGorge} from './terrain.ts'
import type {Region} from './data.ts'
import type {World,Prop} from './world.ts'
import {avenObject} from './avenArt.ts'
import {avenueStones,gorge,plateau} from './avenTerrain.ts'

const ink='#1e192d'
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
  if(m.region==='aven')avenueStones(c,mask,m)
  else flagstones(c,mask,m)
  if(m.region==='aven'){
    for(const [x,y] of m.rings){
      const rx=x>1200?149:92,ry=Math.round(rx*.72)
      for(let i=-3;i<=3;i++){
        rect(c,x+i*14-3,y-ry+6,6,2,i%2?'#ffc57266':'#7efaf144')
        rect(c,x+i*14-3,y+ry-6,6,2,i%2?'#ffc57266':'#7efaf144')
      }
    }
  }else if(m.region==='port'){
    // Landing apron radial hazard markings for evac shuttles
    for(const [x,y] of m.rings){
      for(let i=0;i<16;i++){
        const a=i*Math.PI/8
        rect(c,x+Math.cos(a)*106-3,y+Math.sin(a)*76-2,6,4,i%2?'#e0a24a88':'#f5e8cc55')
      }
    }
  }
  const ringCol=m.region==='veyra'?'#e0a672':m.region==='neris'?'#d9a157':m.region==='thalos'?'#9ce3f5':'#cbb592'
  for(const [x,y] of m.rings){
    const rad=x>1200?149:92
    for(const z of [rad,rad-4,rad*.5,rad*.46,rad*.17])ellipse(c,x,y,z,z===rad?ringCol:z===rad*.5?'#6a587a':'#4e4260',.72,2)
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6
      line(c,x+Math.cos(a)*rad*.54,y+Math.sin(a)*rad*.39,x+Math.cos(a)*rad*.89,y+Math.sin(a)*rad*.64,'#534869')
      disk(c,x+Math.cos(a)*rad,y+Math.sin(a)*rad*.72,4,ink)
      disk(c,x+Math.cos(a)*rad,y+Math.sin(a)*rad*.72,2,i%3===0?gold:m.region==='veyra'?'#ff8269':cyan)
    }
  }
}

function water(c:Pen,m:World){
  const r=rand(77+m.region.charCodeAt(0)*13)
  const waterTones=m.region==='veyra'?['#4d5a70','#465e73','#3f6578','#386075','#305369','#2a475e','#253c52']
    :m.region==='neris'?['#3a5263','#354f63','#2e4a5e','#274459','#223e54','#1d374d','#193045']
    :['#537c79','#4c7878','#487982','#427384','#3b6a7a','#356377','#335c73']
  for(const {left:a,right:b,crossings} of m.waters){
    const width=b-a
    for(let x=0;x<width;x++){
      const d=Math.min(x,width-x)/width
      rect(c,a+x,0,1,m.h,waterTones[Math.min(6,Math.floor(d*19))])
    }
    for(let y=0;y<m.h;y+=2){
      const turn=Math.sin(y*.056)+Math.sin(y*.017)*2
      for(let n=0;n<4;n++){
        const x=a+2+r(width-13),length=2+r(8),shade=n%2?'#97bdba66':'#2c455d63'
        line(c,x,y,x+length,y+Math.round(turn*.32),shade)
      }
      for(const side of [-1,1]){
        const bank=side===1?a:b,x=bank+side*(5+turn*1.4+r(3))
        rect(c,x,y,side*(2+r(10)),1,'#294a4855')
        if(y%8===0)rect(c,x+side*10,y,3,1,'#d2d3af58')
      }
    }
    // Distinct embankment walls (steel quay pilings on Neris/Port, warm ochre stone on Veyra, mossy river stones on Aven).
    const industrial=m.region==='neris'||m.region==='port'
    for(const x of [a,b]){
      const d=x===a?1:-1
      if(industrial){
        rect(c,x-d*4,0,6,m.h,'#303647')
        for(let y=0;y<m.h;y+=16){
          rect(c,x-d*5,y,7,14,'#4d5669')
          rect(c,x-d*4,y+1,5,2,'#d99a4e66')
          rect(c,x+d*1,y+4,4,8,'#212633')
        }
      }else{
        for(let y=0;y<m.h;){
          const h=6+Math.floor(r(9)),w=4+r(4)
          polygon(c,m.region==='veyra'?'#633d3a':'#4e4c56',[[x-d*4,y],[x+d*w,y+2],[x+d*(w-1),y+h],[x-d*4,y+h+1]])
          line(c,x-d*4,y,x+d*(w-2),y+1,m.region==='veyra'?'#cfa282':'#b7a89a')
          rect(c,x-d*3,y+2,3,h-3,m.region==='veyra'?'#966353':'#8c8883')
          if(m.region==='aven'&&r()<.30){
            for(let k=0;k<3;k++){
              const rx=x+d*(3+r(4)),l=3+r(5)
              line(c,rx,y+h,rx+d*(k-1),y+h-l,'#6f9968');rect(c,rx+d*(k-1),y+h-l,1,2,'#c7bf8f')
            }
          }
          y+=h
        }
      }
    }
    // Region-distinct bridges!
    for(let idx=0;idx<crossings.length;idx++){
      const y=crossings[idx]
      // Soft underwater shadow beneath bridge span
      rect(c,a-4,y+38,b-a+8,16,'#0e152677')
      // Stone/steel bridge abutment shoulders seamlessly meeting road edge
      rect(c,a-14,y-41,b-a+28,82,ink)
      for(let x=a-12;x<b+10;x+=8){
        const deck=industrial?(r()<.4?'#505869':'#5d677a')
          :m.region==='veyra'?(r()<.4?'#a36752':'#b8785e')
          :idx===1?(r()<.4?'#655c78':'#756c8a')
          :(r()<.4?'#8f6a60':'#9e776a')
        const plankHi=industrial?'#8996ab':m.region==='veyra'?'#e6b68a':idx===1?'#a8a2ba':'#d6aa82'
        rect(c,x,y-37,8,74,'#302236')
        rect(c,x,y-36,7,72,deck)
        rect(c,x,y-35,1,70,plankHi)
        rect(c,x+3,y-28,1,r(52),'#3c2b3e55')
      }
      // Subtle civic trim strictly matching locale
      if(m.region==='aven'&&idx===1){
        for(let x=a-8;x<b+8;x+=18){rect(c,x,y-1,8,2,'#345c6e');rect(c,x+1,y-1,6,1,cyan)}
      }else if(industrial){
        for(let x=a-10;x<b+8;x+=16){
          polygon(c,'#e0a04c',[[x,y-36],[x+8,y-36],[x+4,y-30],[x-4,y-30]])
          polygon(c,'#e0a04c',[[x,y+30],[x+8,y+30],[x+4,y+36],[x-4,y+36]])
        }
      }
      // Arched underside stone lip on south face
      const span=b-a,mid=(a+b)/2
      for(let x=a-8;x<b+8;x++){
        const f=Math.min(1,Math.abs((x-mid)/(span*.5))),drop=3+Math.pow(f,2.6)*14
        rect(c,x,y+38,1,drop,industrial?'#394052':m.region==='veyra'?'#6e3d3a':'#524c60')
        rect(c,x,y+38+drop,1,2,industrial?'#8b96a8':m.region==='veyra'?'#c99c80':'#b8a69b')
      }
      // Clean aligned top & bottom parapets/railings + posts
      for(const k of [-1,1]){
        const yy=y+k*39
        rect(c,a-14,yy-4,b-a+28,7,ink)
        rect(c,a-14,yy-5,b-a+28,2,industrial?'#d99a4e':m.region==='veyra'?'#e3b58c':idx===1?'#90d9d9':gold)
        for(let x=a-10;x<b+10;x+=14){
          line(c,x,yy-4,x+6,yy-11,industrial?'#4d5669':'#66545c',2)
          line(c,x+6,yy-11,x+12,yy-4,industrial?'#8794a8':'#998479',2)
          if(m.region==='veyra'){
            // Hanging warm glowing crimson/gold paper festival lanterns!
            disk(c,x+6,yy-10,3,'#e8685a');disk(c,x+5,yy-11,1.5,'#ffefc0')
          }else if(m.region==='aven'&&idx===0){
            rect(c,x+2,yy-8,8,4,'#4d3440');rect(c,x+3,yy-10,6,2,'#e67390')
          }
        }
        rect(c,a-12,yy-12,b-a+24,2,industrial?'#41495c':'#5c4c57')
        rect(c,a-12,yy-13,b-a+24,1,industrial?'#a2b0c2':'#d8b388')
        for(const x of [a-10,b+8]){
          rect(c,x-3,yy-17,6,18,ink)
          rect(c,x-2,yy-16,2,15,industrial?'#8c98ab':'#c7b5a1')
          disk(c,x,yy-19,4,industrial?'#d99a4e':'#8b7566')
          disk(c,x-1,yy-20,2,'#ffebc2')
        }
      }
    }
  }
}

function landmark(c:Pen,x:number,y:number,label:string){
  const r=rand(x*43+y)
  if(label==='Old jetty'){
    for(let i=-4;i<=4;i++){
      rect(c,x-39,y+i*7-4,78,7,ink)
      rect(c,x-39,y+i*7-3,78,6,i%2?'#9e6a5e':'#815858')
      rect(c,x-36+r(22),y+i*7-2,r(40),1,'#c78b69')
      for(const side of [-1,1])rect(c,x+side*36,y+i*7,2,2,gold)
    }
    for(const offset of [0,4,8])ellipse(c,x-21,y+11,offset+5,'#eeb783',.7)
    return
  }
  const color=label==='West orchard'?'#ffab99':label==='River shrine'?cyan:label==='Glasswood'?'#c5a7ff':gold
  disk(c,x,y,38,ink,.69);disk(c,x,y-2,37,'#655671',.66)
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
  glow(c,x,y,20,color+'1c')
}

function clifftopEdges(c:Pen,m:World){
  const r=rand(4207+m.region.length*71),cp=cliffPalettes[m.region]
  const w=m.w,h=m.h
  const hasRiver=(x:number)=>m.waters.some(b=>x>=b.left-2&&x<=b.right+2)
  // North valley backdrop
  rect(c,0,0,w,25,cp.abyss)
  for(let i=0;i<w;i+=2){
    const ridge1=Math.round(8+Math.sin(i*.012)*6+Math.sin(i*.037)*3)
    rect(c,i,0,2,ridge1,cp.ridge)
    if(m.region==='aven'&&i%16===0){
      rect(c,i,ridge1-1,4,4,cp.pine);rect(c,i+1,ridge1-3,2,3,'#2a5458')
    }
  }
  rect(c,0,14,w,11,grade(c,14,25,cp.mist+'33',cp.abyss+'aa'))
  for(let x=0;x<w;x+=8){
    if(hasRiver(x))continue
    const drop=Math.round(r(3))
    rect(c,x,21+drop,8,4,cp.deep)
    rect(c,x,23+drop,8,3,cp.cap)
    rect(c,x,22+drop,7,2,cp.rim)
    if(m.region==='aven'&&r()<.35)rect(c,x+r(4),24+drop,4,3,'#3e735c')
  }
  if(m.region==='aven'){
    for(let x=546;x<=654;x+=12){
      rect(c,x,17,4,9,ink);rect(c,x+1,18,2,6,'#9c94ad')
      if(x<654)rect(c,x+4,20,8,2,gold)
    }
  }
  // Smooth south stratified cliff drop (eliminates alternating cyan/purple edge stripe!)
  rect(c,0,h-26,w,26,cp.abyss)
  for(let x=0;x<w;x+=8){
    if(hasRiver(x))continue
    const jitter=Math.round(Math.sin(x*.05)*1.5+r(1.5))
    const lip=h-25+jitter
    if(m.region==='aven')rect(c,x,lip-3,8,3,'#386855')
    rect(c,x,lip,8,3,cp.rim)
    rect(c,x,lip+3,8,5,r()<.45?cp.cap:cp.face)
    rect(c,x,lip+8,8,7,r()<.5?cp.face:cp.deep)
    if(m.region==='aven'&&r()<.26)rect(c,x+2,lip-2,3,6,'#4d8e6b')
  }
  rect(c,0,h-12,w,12,grade(c,h-12,h,cp.mist+'3d',cp.abyss+'f5'))
  // West & East cliff edges
  for(let y=22;y<h-22;y+=8){
    const jL=Math.round(Math.sin(y*.04)*1.5+r(1.5)),jR=Math.round(Math.cos(y*.045)*1.5+r(1.5))
    rect(c,0,y,24+jL,8,cp.abyss)
    rect(c,18+jL,y,5,8,cp.rim);rect(c,12+jL,y,6,8,r()<.45?cp.cap:cp.face);rect(c,6+jL,y,6,8,cp.deep)
    const rx=w-24-jR
    rect(c,rx,y,24+jR,8,cp.abyss)
    rect(c,rx,y,5,8,cp.rim);rect(c,rx+5,y,6,8,r()<.45?cp.cap:cp.face);rect(c,rx+11,y,6,8,cp.deep)
  }
  for(const [cx,cy] of [[14,14],[w-14,14],[14,h-14],[w-14,h-14]]){
    disk(c,cx,cy,26,cp.abyss,.9);disk(c,cx,cy,18,cp.deep,.85)
  }
  for(const b of m.waters){
    const rw=b.right-b.left
    rect(c,b.left,0,rw,22,'#193e5d')
    rect(c,b.left+2,16,rw-4,8,'#5cb9c7')
    for(let x=b.left+6;x<b.right-6;x+=9)rect(c,x,18+r(4),4,5,'#c8f7f2')
    rect(c,b.left,h-26,rw,26,'#1f5978')
    for(let x=b.left+2;x<b.right-2;x+=4)rect(c,x,h-26,2,26,r()<.45?'#85e8ea':'#3b97ad')
    rect(c,b.left-4,h-26,rw+8,4,'#d9fffb')
    glow(c,(b.left+b.right)/2,h-10,rw*.32,'#92f4f21c')
  }
  if(m.region==='aven'){
    for(let y=936;y<=1016;y+=16){rect(c,20,y,4,10,ink);rect(c,21,y+1,2,7,'#b98a73')}
    for(let x=1560;x<=1670;x+=14){rect(c,x,h-28,4,9,ink);rect(c,x+1,h-27,2,6,gold)}
  }
}

export function landscape(m:World){
  const c=pen(m.w,m.h),r=rand(8921),p=themes[m.region]
  rect(c,0,0,m.w,m.h,m.room?'#0c0b1d':p[0])
  if(m.room){
    const office=m.room==='Command'||m.room==='Observatory'||m.room==='Watchtower'
    const obs=m.room==='Observatory'
    const market=m.room==='Market Hall'||m.room==='Festival Hall'
    const dock=m.room==='Dock office'
    const dayWindow=!office&&!dock
    // Region- & room-matched flooring (warm oak parquet, checkered slate, mosaic tile, steel deckplate)
    for(let y=30;y<294;y+=12)for(let x=28;x<542;x+=28){
      if(office){
        const alt=((x/28)+(y/12))%2===0
        rect(c,x,y,27,11,alt?'#2f3b52':'#384660');rect(c,x,y,27,1,'#6b829e55')
      }else if(dock){
        rect(c,x,y,27,11,r()<.5?'#3d4557':'#464f63');rect(c,x+2,y+2,2,2,'#232836')
      }else if(market){
        rect(c,x,y,27,11,r()<.5?'#7d534a':'#8d5d50');rect(c,x,y,27,1,'#c7947666')
      }else{
        // Warm cozy estate parquet timber planks
        const wood=r()<.4?'#6b4c46':r()<.5?'#7a564c':'#5e4240'
        rect(c,x,y,27,11,wood);rect(c,x,y,27,1,'#a87e6455');rect(c,x,y+10,27,1,'#3a272966')
      }
    }
    // Wainscoted cutaway walls & sunlit vs starlit windows
    rect(c,24,18,528,59,'#261e36')
    for(let x=32;x<543;x+=26){
      rect(c,x,24,24,49,office?'#363e5c':market?'#5c3d46':'#4f3d52')
      rect(c,x,25,24,2,office?'#7f98b8':'#a88276')
      rect(c,x+2,52,20,18,office?'#282f47':market?'#422a33':'#3a2b3d')
    }
    rect(c,24,18,8,282,'#1e172f');rect(c,544,18,8,282,'#1e172f')
    rect(c,24,292,528,12,'#1a1428')
    for(const x of [168,395]){
      rect(c,x-21,22,42,51,ink)
      if(dayWindow){
        rect(c,x-18,25,36,45,grade(c,25,70,'#6ba6c4','#a3cfe0','#f0d9b8'))
        // Soft sunlit distant mountain silhouette + warm morning cloud
        polygon(c,'#5d7e8a',[[x-18,70],[x-8,52],[x+4,60],[x+18,48],[x+18,70]])
        rect(c,x-12,34,14,3,'#fff8e688');rect(c,x+2,41,10,2,'#fff8e666')
      }else{
        rect(c,x-18,25,36,45,obs?'#202652':'#38385e')
        for(let j=0;j<24;j++)rect(c,x-15+r(30),26+r(35),1,1,ice)
        polygon(c,'#151735',[[x-18,70],[x-10,56],[x+6,62],[x+18,52],[x+18,70]])
      }
      rect(c,x-1,25,2,45,ink);rect(c,x-18,47,36,2,ink)
      rect(c,x-23,71,46,4,'#c4a294')
      for(const side of [-1,1])lantern(c,x+side*30,59)
    }
    // Ornate woven carpet with double-trimmed geometric border & center compass medallion
    rect(c,152,96,272,147,'#2d2040');rect(c,155,99,266,141,office?'#6e98a8':'#d4a672')
    rect(c,159,103,258,133,office?'#1f4354':market?'#693d4e':m.room==='Cliff Bakery'?'#734440':m.room==='Iris Row'?'#34505e':'#6e3a52')
    rect(c,165,109,246,121,'#ffffff12')
    for(let x=169;x<410;x+=12){rect(c,x,107,6,3,gold);rect(c,x,229,6,3,gold)}
    for(const n of [40,48,60])ellipse(c,288,169,n,office?'#6bc8d6':'#e6b682',.72,1)
    for(const [dx,dy] of [[0,-36],[0,36],[-50,0],[50,0]]){
      polygon(c,office?'#7efaf1':'#f0c47a',[[288+dx,169+dy-5],[288+dx+5,169+dy],[288+dx,169+dy+5],[288+dx-5,169+dy]])
    }
    // Framed cozy wall tapestry / four known planets chart!
    if(office)for(let j=0;j<4;j++){
      const x=234+j*36,y=51-Math.sin(j)*8
      disk(c,x,y,9,['#78efef','#ffb974','#9283ff','#e76d9a'][j])
      ellipse(c,x,y,12,'#f1ebce',1)
    }
    // Exit mat pointing south
    rect(c,259,248,58,54,'#8b5964');rect(c,259,285,58,4,gold)
    // South cutaway follows the same threshold as the 3D door.
    for(const x of [257,313]){
      rect(c,x,288,7,17,'#ccab88');rect(c,x+1,290,5,12,'#795963')
    }
    rect(c,264,294,49,5,'#53323b')
    rect(c,264,299,49,4,'#b19b89')
    rect(c,266,303,45,3,'#837786')
    rect(c,278,266,20,3,cyan);rect(c,284,270,8,3,cyan)
    return c.canvas
  }
  groundCover(c,m)
  paving(c,m)
  if(m.region!=='aven')water(c,m)
  if(m.region==='aven'){
    const x=394,y=327
    disk(c,x,y,21,'#82777e',.7);ellipse(c,x,y,21,'#d6bfa1',.7)
    ellipse(c,x,y,17,'#b6a794',.7)
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,n=i%2?11:18,u=Math.cos(a),v=Math.sin(a)
      polygon(c,'#c8b89e',[[x,y],[x+u*n,y+v*n*.7],[x-v*3,y+u*2]])
      polygon(c,'#726772',[[x,y],[x+v*3,y-u*2],[x+u*n,y+v*n*.7]])
    }
  }
  if(m.region==='aven')for(const f of m.finds)landmark(c,f.x,f.y,f.label)
  // Soft feathered ground ambient occlusion beneath props — NO ugly hard-edged box shadow!
  for(const o of m.props){
    const {x,y,w}=o
    if(o.kind==='house'){
      disk(c,x,y+2,w*.58,'#15102838',.20)
      rect(c,x-w/2+2,y-4,w-4,7,'#16122940')
      if(m.region==='aven')continue
      for(const s of [-1,1])glow(c,x+s*30,y+12,12,'#ffaf4712')
      for(let a=0;a<4;a++){
        rect(c,x-19-a*3,y+14-a*4,38+a*6,5,'#493956')
        rect(c,x-19-a*3,y+14-a*4,38+a*6,2,'#a099ad')
      }
    }else if(o.kind==='tree'||o.kind==='pine'){
      disk(c,x+8,y-2,28,'#15122f50',.45)
    }else{
      disk(c,x+4,y-1,w*.56,'#0c0e2740',.28)
    }
  }
  if(m.region==='aven'){plateau(c,m);gorge(c,m)}
  else{clifftopEdges(c,m);riverGorge(c,m)}
  return c.canvas
}

function lantern(c:Pen,x:number,y:number){
  rect(c,x-5,y-16,10,15,ink);rect(c,x-4,y-14,8,11,'#d98445')
  rect(c,x-2,y-13,4,8,'#f7e2a8');rect(c,x-6,y-17,12,3,'#453055')
  rect(c,x-2,y-20,4,3,gold);glow(c,x,y-9,9,'#ff9d4126')
}

// Region-specific cargo props (corrugated shipping containers, cryo pods, amphorae, evac barricades!)
function drawCargo(c:Pen,o:Prop,region:Region){
  const r=rand(o.seed),v=Math.floor(r(3)),{w,h}=o
  if(region==='neris'){
    if(v===0){
      // Corrugated harbor shipping container (teal / rust / ochre)
      const cols=[['#2b5d6b','#438594','#74bfbd'],['#754138','#a35b4c','#d99173'],['#7d6238','#b08a4c','#ebd08a']][Math.floor(r(3))]
      rect(c,-w/2,-h-16,w,h+16,ink)
      rect(c,-w/2+2,-h-14,w-4,8,cols[2])
      rect(c,-w/2+2,-h-6,w-4,h+4,cols[1])
      for(let x=-w/2+5;x<w/2-5;x+=5)rect(c,x,-h-5,2,h+2,cols[0])
      rect(c,-w/2+4,-14,w-8,2,'#282a38')
    }else{
      // Stacked industrial steel fuel drums + rope coil
      for(const [dx,col] of [[-8,'#3a6378'],[6,'#a35644']] as const){
        disk(c,dx,-18,7,ink,.55);rect(c,dx-7,-18,14,18,ink)
        rect(c,dx-6,-17,12,16,col);rect(c,dx-6,-11,12,2,'#d9c8ae')
        disk(c,dx,-17,6,'#8c98a8',.5)
      }
    }
    return
  }
  if(region==='thalos'){
    // Varied frosted pressurized cryo-pods & insulated sample crates
    if(v===0){
      rect(c,-w/2+2,-h-12,w-4,h+12,ink)
      rect(c,-w/2+4,-h-10,w-8,h+8,'#6c94a8')
      rect(c,-w/2+6,-h-8,6,h+4,'#b8e4f0')
      rect(c,-w/2+1,-h-14,w-2,5,'#354c61');rect(c,-w/2+1,-5,w-2,5,'#354c61')
      rect(c,-6,-h-2,12,10,ink);rect(c,-4,-h,8,6,cyan);glow(c,0,-h+3,8,'#7efaf11e')
    }else if(v===1){
      // Twin blue-steel cryo canisters with frost cap
      for(const dx of [-8,6]){
        rect(c,dx-6,-22,12,22,ink);rect(c,dx-4,-20,8,18,'#5b879e')
        rect(c,dx-3,-18,2,14,'#cbeeff');rect(c,dx-5,-23,10,4,'#d9f0fa')
      }
    }else{
      // Low frosted equipment bank
      rect(c,-w/2,-16,w,16,ink);rect(c,-w/2+2,-14,w-4,12,'#507287')
      rect(c,-w/2+2,-16,w-4,4,'#b5dbe8');rect(c,-w/2+6,-9,12,3,cyan)
    }
    return
  }
  if(region==='veyra'){
    // Terracotta festival amphorae & woven spice baskets
    for(const [dx,dy,s] of [[-8,0,1.0],[5,-2,.9],[0,-10,.8]] as const){
      disk(c,dx,dy-6*s,7*s,ink,.9);disk(c,dx,dy-6*s,5.5*s,dx<0?'#b85f4a':'#d98d59',.9)
      rect(c,dx-3*s,dy-14*s,6*s,4*s,ink);rect(c,dx-2*s,dy-13*s,4*s,2*s,'#f0c48a')
    }
    return
  }
  if(region==='port'){
    // Armored evac blast barricade with amber caution chevrons
    polygon(c,ink,[[-w/2-2,0],[-w/2+4,-h-6],[w/2-4,-h-6],[w/2+2,0]])
    polygon(c,'#4f4b5c',[[-w/2,0],[-w/2+5,-h-4],[w/2-5,-h-4],[w/2,0]])
    rect(c,-w/2+5,-h-4,w-10,5,'#e0a04c')
    for(let x=-w/2+6;x<w/2-8;x+=10)rect(c,x,-h-4,4,5,'#262130')
    rect(c,-4,-10,8,4,gold);return
  }
  // Aven timber supply chest
  rect(c,-w/2,-h-14,w,h+14,ink);rect(c,-w/2+2,-h-12,w-4,h+10,'#896256')
  rect(c,-w/2+2,-h-12,w-4,5,'#bd8c6e');rect(c,-w/2+4,-12,w-8,2,gold)
}

// Region-specific pylons / towers (mooring bollards, relay dishes, festival lantern totems, floodlight masts!)
function drawPylon(c:Pen,o:Prop,region:Region){
  if(region==='neris'){
    // Heavy harbor mooring beacon bollard
    rect(c,-11,-8,22,9,ink);rect(c,-8,-34,16,28,ink)
    rect(c,-6,-32,12,24,'#4d576b');rect(c,-6,-24,12,4,'#d99a4e')
    rect(c,-3,-38,6,6,gold);glow(c,0,-36,9,'#ffc5722e');return
  }
  if(region==='thalos'){
    // Varied arctic relay dishes (facing left/right) & glowing telemetry pylons!
    const flip=o.seed%2===0?-1:1
    if(o.seed%3===0){
      rect(c,-9,-8,18,9,ink);rect(c,-5,-42,10,36,ink)
      rect(c,-3,-40,6,32,'#6b96ad');rect(c,-1,-37,2,26,cyan);glow(c,0,-26,8,'#7efaf124');return
    }
    c.save();c.scale(flip,1)
    rect(c,-10,-7,20,8,ink);rect(c,-3,-34,6,30,'#5d7d94')
    polygon(c,ink,[[-15,-42],[6,-54],[14,-34],[-7,-22]])
    polygon(c,'#9ec6d9',[[-13,-41],[5,-51],[11,-35],[-6,-25]])
    line(c,-1,-37,11,-46,ink,2);disk(c,11,-46,2.5,cyan);glow(c,11,-46,7,'#7efaf12a')
    c.restore();return
  }
  if(region==='veyra'){
    // Tall carved wooden & brass festival lantern totem!
    rect(c,-8,-6,16,7,ink);rect(c,-3,-44,6,40,'#5e3438');rect(c,-11,-40,22,3,'#9e6850')
    for(const sx of [-9,9]){
      disk(c,sx,-32,4.5,'#d9695b');disk(c,sx-1,-33,2,'#f7e2b2');glow(c,sx,-32,8,'#ff944d2a')
    }
    rect(c,-4,-48,8,6,gold);return
  }
  if(region==='port'){
    // Varied height twin evac floodlight masts & warning strobes (tight localized pools)
    const h=o.seed%2===0?52:40,strobe=o.seed%3===0
    rect(c,-9,-6,18,7,ink);rect(c,-3,-h+4,6,h-4,'#4b495c')
    if(strobe){
      rect(c,-7,-h-2,14,8,ink);rect(c,-5,-h,10,4,'#e06253');glow(c,0,-h,11,'#ff594030')
    }else{
      rect(c,-13,-h-4,26,8,ink);rect(c,-11,-h-2,9,4,'#efe1bc');rect(c,2,-h-2,9,4,'#e8c67e')
      glow(c,0,-h,12,'#ffe09c26')
    }
    return
  }
  rect(c,-12,-10,24,11,ink);rect(c,-9,-45,18,40,'#3d3852');rect(c,-5,-40,10,32,'#23263e')
  rect(c,-2,-37,4,24,cyan);rect(c,-8,-45,16,4,gold);glow(c,0,-28,11,'#6ce5ff2e')
}

export function object(c:Pen,o:Prop,region:Region='aven'){
  if(region==='aven'&&avenObject(c,o))return
  const r=rand(o.seed),w=o.w,h=o.h
  switch(o.kind){
    case 'tree':case 'pine':specimenTree(c,o,region);break
    case 'house':residence(c,o,region);break
    case 'lamp':
      rect(c,-4,-5,8,6,ink);rect(c,-2,-27,4,25,ink);rect(c,-1,-26,1,24,'#ca9177');lantern(c,0,-22);break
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
      rect(c,-w/2,-h-6,w,h+6,ink)
      rect(c,-w/2+2,-h-4,w-4,h+2,'#5e4246')
      rect(c,-w/2+2,-14,w-4,10,'#8d5c50')
      for(let i=-w/2+6;i<w/2-8;i+=11){
        rect(c,i,-12,7,5,i%2?gold:'#8be8e4')
        rect(c,i+1,-14,5,3,'#e88b9c')
      }
      for(const s of [-1,1])rect(c,s*(w/2-3)-2,-h-22,4,h+22,'#4d313d')
      for(let x=-w/2-3;x<w/2+3;x++){
        const f=(x+w/2+3)/8,fold=Math.sin(f*Math.PI),sag=Math.round(3*Math.sin((x+w/2)/w*Math.PI)),y=-h-24+sag
        rect(c,x,y,1,18+sag,Math.floor(f)%3?aw:st)
        rect(c,x,y+3,1,3,'#ffe3ae38');rect(c,x,y+9+sag,1,5,'#432f4329')
        rect(c,x,y+17+sag,1,3+Math.abs(fold)*3,Math.floor(f)%3?aw:st)
      }
      for(let j=0;j<32;j++){
        const x=r(w-12)-w/2+5,y=-10-r(5)
        disk(c,x,y,2,j%3?'#c58452':'#899865',.8);rect(c,x-1,y-1,1,1,'#eeb68b')
      }
      lantern(c,-w/2+6,-h-2);break
    }
    case 'bench':
      rect(c,-w/2,-h-2,w,h+2,ink)
      rect(c,-w/2+2,-h-1,w-4,3,'#a8715d')
      rect(c,-w/2+1,-h+3,w-2,5,'#875547')
      rect(c,-w/2+1,-h+3,w-2,1,'#d49b72')
      for(const s of [-1,1])rect(c,s*(w/2-4)-1,-4,3,5,'#352941')
      break
    case 'rock':rockCluster(c,o.seed,region);break
    case 'wall':wallSegment(c,w,region);break
    case 'pylon':case 'crystal':drawPylon(c,o,region);break
    case 'screen':
      rect(c,-w/2,-45,w,45,ink);rect(c,-w/2+4,-42,w-8,29,region==='thalos'?'#1f5c73':'#276075')
      for(let i=0;i<25;i++)rect(c,r(w-23)-w/2+5,-37+r(22),r(14)+2,1,region==='thalos'?'#b8f8ff':cyan)
      rect(c,-w/2,-9,w,4,'#7783a6')
      for(let i=0;i<7;i++)rect(c,i*4-w/2+4,-8,3,1,i%3?cyan:gold)
      ellipse(c,17,-29,11,cyan,.8)
      rect(c,16,-37,2,17,cyan);glow(c,16,-30,15,'#39e2f024');break
    case 'shuttle':
      for(let j=0;j<63;j++){
        const l=w*.49-j*.83
        rect(c,-l,-j,l*2,1,j<16?'#1f1e32':j<41?'#736789':'#a599b2')
      }
      rect(c,-29,-54,58,23,'#23203e');rect(c,-25,-52,50,15,'#54b5c6')
      rect(c,-14,-26,28,26,ink);rect(c,-11,-23,22,4,gold)
      for(const x of [-54,54]){rect(c,x-12,-50,24,45,'#36334d');rect(c,x-10,-14,20,5,cyan);glow(c,x,-12,10,'#7bfffd38')}
      break
    case 'table':
      rect(c,-w/2,-h-4,w,h+3,ink)
      rect(c,-w/2+1,-h-10,w-2,h,'#996456')
      for(let i=0;i<5;i++)rect(c,-w/2+1,-h-10+i*6,w-2,1,'#bb8462')
      if(w>=64){
        rect(c,-24,-35,18,15,'#eee2c9');rect(c,-22,-32,13,2,'#b48383')
        rect(c,-21,-27,10,1,'#8e7274');rect(c,2,-31,17,10,'#413251')
        rect(c,5,-29,11,6,cyan);lantern(c,22,-21)
      }else{
        rect(c,-w/2+6,-h-6,15,11,'#eee2c9');rect(c,-w/2+8,-h-3,10,2,'#b48383')
        rect(c,4,-h-5,13,8,'#413251');rect(c,6,-h-3,9,4,cyan)
      }
      break
    case 'shelf':
      rect(c,-w/2,-h-24,w,h+25,ink)
      for(let z=-45;z<-3;z+=15){
        rect(c,-w/2+2,z+9,w-4,3,'#996856')
        for(let j=-w/2+4;j<w/2-6;j+=5){
          const bh=6+r(7)
          rect(c,j,z+9-bh,4,bh,['#875476','#515b7c','#5d8690','#b87868','#9c6b56'][Math.floor(r(5))])
          rect(c,j,z+5,3,1,'#f3bb82')
        }
      }
      rect(c,-w/2-1,-h-26,w+2,4,'#ac776e');break
    default:drawCargo(c,o,region)
  }
}
