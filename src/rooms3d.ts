import type {Buf} from './mesh3d.ts'
import type {World,Prop} from './world.ts'
import type {TexKey} from './textures3d.ts'

type Tint=[number,number,number]
type Batch=(key:TexKey)=>Buf
type Fixture='archive'|'hearth'|'oven'|'pantry'|'herbs'|'cot'|'parcels'|'console'|'press'|'bench'|'feast'|'shrine'|'rack'|'tea'|'orrery'|'desk'|'lamps'|'grain'|'flowers'|'engine'
type Plan={floor:TexKey;accent:Tint;runner:number[];stations:Fixture[]}
const oak:TexKey='floorParquet',iron:TexKey='floorOps',tile:TexKey='stoneCap'
const rose:Tint=[1.32,.79,.78],jade:Tint=[.49,1.24,1.05],gold:Tint=[1.36,1.04,.61],blue:Tint=[.61,.94,1.45],iris:Tint=[1,.71,1.36]
const plan=(floor:TexKey,accent:Tint,runner:number[],...stations:Fixture[]):Plan=>({floor,accent,runner,stations})
// The eight furniture bays correspond to existing solids, read from left
// to right (north/middle/south on each side, back wall, then service island).
// Rugs are walkable. No new obstacles, save fields or interactables.
export const rooms:Record<string,Plan>={
  'Vale Estate':plan(oak,iris,[288,163,252,159],'archive','tea','flowers','shrine','desk','lamps','hearth','desk'),
  Observatory:plan(iron,blue,[287,143,185,183],'archive','console','lamps','desk','console','engine','orrery'),
  'Iris Row':plan(oak,jade,[223,161,135,148],'cot','desk','herbs','lamps','bench','flowers','archive','tea'),
  'Lantern House':plan(oak,gold,[287,159,280,97],'lamps','tea','flowers','cot','lamps','herbs','hearth','lamps'),
  'South Lodge':plan(tile,rose,[332,174,159,142],'rack','bench','lamps','cot','tea','flowers','hearth','feast'),
  Command:plan(iron,jade,[288,172,125,182],'rack','console','engine','archive','console','lamps','console'),
  'Market Hall':plan(tile,gold,[283,188,272,68],'pantry','parcels','herbs','archive','feast','grain','lamps','pantry'),
  'Cliff Bakery':plan(oak,rose,[232,183,113,122],'grain','bench','grain','pantry','tea','flowers','oven','feast'),
  'Courier House':plan(oak,blue,[310,199,216,74],'archive','desk','lamps','parcels','press','parcels','parcels','desk'),
  Watchtower:plan(iron,gold,[272,146,162,115],'engine','desk','rack','rack','archive','lamps','console','orrery'),
  Windmill:plan(oak,gold,[288,181,138,135],'grain','press','grain','engine','bench','lamps','grain','engine'),
  Greenhouse:plan(tile,jade,[220,146,95,181],'herbs','flowers','herbs','flowers','bench','flowers','herbs','flowers'),
  Granary:plan(oak,gold,[282,195,199,97],'grain','grain','grain','pantry','desk','parcels','grain','press'),
  'East Tavern':plan(oak,rose,[303,161,224,151],'pantry','feast','lamps','hearth','feast','grain','pantry','feast'),
  'Carpenter Shop':plan(oak,gold,[205,160,69,160],'rack','press','grain','bench','bench','lamps','rack','bench'),
  'Lantern Guild':plan(tile,iris,[288,175,176,145],'lamps','bench','lamps','rack','press','lamps','lamps','lamps'),
  Bookbindery:plan(oak,iris,[327,170,195,133],'archive','bench','parcels','archive','desk','lamps','archive','press'),
  'Orchard Villa':plan(oak,jade,[288,158,262,135],'cot','tea','flowers','pantry','herbs','flowers','hearth','pantry'),
  'Cliffside Chapel':plan(tile,iris,[288,158,103,194],'shrine','bench','lamps','shrine','bench','lamps','shrine','shrine'),
  'South Gatehouse':plan('tarmac',rose,[258,163,156,168],'rack','engine','lamps','cot','bench','rack','console','desk'),
  'Tea House':plan(oak,rose,[306,175,239,112],'herbs','tea','flowers','pantry','tea','herbs','lamps','tea'),
  'River Cottage':plan(oak,blue,[318,152,161,150],'hearth','tea','herbs','cot','desk','lamps','rack','bench'),
  'Botanist Lodge':plan(oak,jade,[289,155,240,102],'archive','press','flowers','herbs','desk','herbs','flowers','herbs'),
  'Guard Post':plan(iron,rose,[290,155,261,69],'rack','bench','rack','cot','tea','lamps','rack','console'),
  'Dock office':plan('tarmac',blue,[233,172,121,176],'parcels','console','engine','rack','parcels','parcels','archive','console'),
  'Festival Hall':plan(tile,rose,[288,155,292,174],'lamps','feast','flowers','pantry','feast','lamps','shrine','flowers'),
  'North shelter':plan(tile,blue,[285,155,108,132],'cot','cot','grain','cot','cot','lamps','pantry','tea'),
  Station:plan(iron,iris,[277,159,203,110],'console','bench','lamps','parcels','bench','engine','engine','console'),
  'Command HQ':plan(tile,gold,[288,168,268,144],'archive','console','lamps','rack','desk','flowers','console','desk'),
  'Command HQ F2':plan(iron,jade,[288,166,260,136],'archive','console','engine','rack','bench','lamps','console','press'),
  'Command HQ F3':plan(iron,blue,[288,168,248,148],'archive','console','herbs','archive','desk','flowers','console','orrery'),
  // Expanded Neris 5x industrial harbor interiors (8 unique station layouts, clear thresholds)
  'Cargo Warehouse':plan('tarmac',gold,[288,170,256,120],'parcels','parcels','grain','rack','parcels','bench','parcels','desk'),
  'Fuel Depot':plan(iron,rose,[288,168,240,128],'engine','console','engine','rack','engine','lamps','console','engine'),
  'Rail Dispatch':plan(iron,blue,[288,166,244,132],'archive','console','lamps','console','desk','parcels','console','orrery'),
  'Shipwright Hall':plan(oak,gold,[288,170,252,130],'rack','bench','press','bench','rack','grain','press','bench'),
  'Harbor Canteen':plan(oak,rose,[288,170,248,136],'pantry','feast','tea','hearth','feast','pantry','oven','tea'),
  'Freight Exchange':plan(tile,gold,[288,168,260,136],'archive','desk','parcels','pantry','desk','lamps','archive','feast'),
  'Customs House':plan(iron,iris,[288,168,248,132],'archive','console','rack','desk','archive','lamps','console','parcels'),
  'Polar Lab':plan(tile,blue,[288,150,212,180],'archive','console','lamps','herbs','bench','cot','orrery','console'),
  'Relay Shop':plan(iron,gold,[288,167,149,134],'rack','press','parcels','desk','console','lamps','engine','bench'),
  'Echo Annex':plan(iron,iris,[280,177,257,86],'archive','console','engine','archive','orrery','lamps','console','desk'),
  'Rescue Hangar':plan(tile,jade,[281,190,206,79],'rack','cot','herbs','engine','bench','parcels','console','rack'),
  'Orchard Store':plan(oak,jade,[288,190,199,120],'grain','herbs','flowers','pantry','parcels','grain','flowers','desk'),
  'Lamp Works':plan(tile,gold,[288,155,211,129],'lamps','press','rack','lamps','bench','parcels','engine','lamps'),
  'Water Depot':plan(iron,blue,[270,169,228,112],'engine','tea','parcels','rack','console','grain','lamps','console'),
  'Lift Shed':plan(oak,rose,[277,141,165,101],'rack','press','lamps','parcels','engine','rack','bench','desk'),
  'Sea Watch':plan(iron,jade,[288,166,236,136],'rack','console','lamps','desk','bench','engine','orrery','console')
}

export function drawStairs(m:World,get:Batch,light:Buf){
  if(!m.stairs.length)return
  const wood=get('timber'),cap=get('stoneCap'),metal=get('steelPlate')
  const brass:Tint=[1.15,.83,.45]
  for(const st of m.stairs){
    const up=st.dir==='up',dir=up?1:-1
    const baseZ=st.y
    // Outer stone landing & brass side balustrades framed strictly inside wall bounds
    cap.box(st.x,0,baseZ,44,2.4,50,24,[.92,.89,.95])
    if(up){
      // 6 ascending timber/stone steps climbing toward the outer wall landing
      for(let i=0;i<6;i++){
        const h=5+i*7
        const sx=st.x+(i-2.5)*6*dir
        wood.box(sx,0,baseZ,7,h,40,26,[.92,.86,.82])
        cap.box(sx,h,baseZ,7.4,1.6,41,22,brass)
      }
      // Flanking dark-iron & brass handrails
      for(const sz of [-21,21]){
        metal.box(st.x,0,baseZ+sz,44,22,3,24,[.34,.36,.48])
        cap.box(st.x,22,baseZ+sz,46,2.5,4,18,brass)
      }
      light.box(st.x-dir*14,1.8,baseZ,2.4,1.4,34,12,[.38,.96,.98])
    }else{
      // Recessed descending stairwell landing with safety curb & glowing amber edge strip
      cap.box(st.x,0,baseZ,44,3,48,22,[.20,.19,.28])
      for(let i=0;i<5;i++){
        const sx=st.x+(2-i)*6*dir
        wood.box(sx,.6+i*.4,baseZ,6,1.2,36,20,[.42-.05*i,.36-.04*i,.36-.03*i])
      }
      for(const sz of [-22,22]){
        metal.box(st.x,0,baseZ+sz,44,18,3,24,[.34,.36,.48])
        cap.box(st.x,18,baseZ+sz,46,2.4,4,18,brass)
      }
      light.box(st.x-dir*15,2.2,baseZ,2.4,1.4,34,12,[1,.78,.38])
    }
    // Tall wall doorway/arch marker leading to next floor (winding faces inward!)
    const archX=up?m.w-32:32
    if(up)get('doorWood').quad(archX-.4,2,baseZ-18,archX-.4,2,baseZ+18,archX-.4,62,baseZ+18,archX-.4,62,baseZ-18,0,1,1,0,[1.2,1.15,1.12])
    else get('doorWood').quad(archX+.4,2,baseZ+18,archX+.4,2,baseZ-18,archX+.4,62,baseZ-18,archX+.4,62,baseZ+18,0,1,1,0,[1.2,1.15,1.12])
    cap.box(archX,62,baseZ,5,4,44,24,brass)
  }
}

export const doorway={x:288,z:294,width:53,height:61}
export function entrance(m:World,get:Batch,light:Buf,rich:boolean){
  const wall=get('wallRoom'),stone=get('stoneCap'),wood=get('timber')
  const {x,z,width:w,height:h}=doorway
  const edge=x-w/2
  const tint=rich?rooms[m.room]?.accent:undefined
  const brass:Tint=[1.15,.83,.45]
  // Closed double doors align with the interact boundary. The transom and
  // inset lights show the outdoor sky over a short stone balcony.
  for(const side of [-1,1]){
    const p=x+side*(w+edge)/2
    wall.box(p,0,z+12,edge,128,24,48)
    wood.box(p,0,z-1,edge,12,2,47)
    wood.box(p,68,z-1,edge,4,3,47)
    const post=x+side*(w/2+3)
    stone.box(post,0,z,6,67,7,32)
    stone.box(post,0,z,9,9,9,29)
    stone.box(post,57,z,9,4,9,29,brass)
    wood.box(x+side*12,61,z+2,1.5,14,3,22)
    wood.box(x+side*1.4,61,z+2,1.4,14,3,22)
    const sx=x+side*53
    get('windowLit').quad(sx+13,20,z-.4,sx-13,20,z-.4,sx-13,58,z-.4,sx+13,58,z-.4,0,1,1,0)
    stone.box(sx,17,z-1,32,3,5,32)
    if(rich){
      const k=x+side*39
      wood.box(k,28,z-2,4,20,4,35)
      light.box(k,32,z-5,4,10,4,12,[1,.73,.38])
      for(const y of [30,42])stone.box(k,y,z-5,7,2,6,26,brass)
      get('bannerPurple').card(x+side*85,23,z-3,20,44,Math.PI,tint)
    }
  }
  wall.box(x,75,z+12,w,53,24,48)
  stone.box(x,h-3,z,w+14,4,8,34,brass)
  stone.box(x,74,z,w+16,5,8,36)
  get('doorWood').quad(x+w/2,1,z+1,x-w/2,1,z+1,x-w/2,h,z+1,x+w/2,h,z+1,0,1,1,0,[1.35,1.25,1.17])
  wood.box(x,1,z,.9,57,2,44)
  for(const s of [-1,1])stone.box(x+s*3.7,24,z-1,1.6,8,2.2,16,brass)
  stone.box(x,0,z-4,w+3,1.3,10,36)
  stone.box(x,0,z+55,121,50,6,44)
  for(const s of [-1,1])get(m.region==='veyra'?'foliageBlossom':'foliageGreen').card(x+s*22,46,z+51,36,23,Math.PI)
  if(rich){
    get('rug').boxExactUV(x,.26,266,58,.31,46,tint)
    for(const s of [-1,1])light.box(x+s*26,.58,267,1,.18,39,8,[.49,.87,.84])
  }else light.quad(260,.4,284,316,.4,284,316,.4,248,260,.4,248,0,0,1,1,[.35,.92,.92])
}

export function furnish(m:World,get:Batch,light:Buf,room:Plan){
  const {floor,accent,runner:[rx,rz,rw,rd]}=room
  get(floor).quad(0,0,m.h,m.w,0,m.h,m.w,0,0,0,0,0,0,0,m.w/74,m.h/74)
  get('rug').boxExactUV(rx,.08,rz,rw,.18,rd,accent)
  const wood=get('timber'),cap=get('stoneCap'),metal=get('steelPlate')
  for(const x of [57,211,365,519]){
    wood.box(x,0,33,8,99,6,39)
    cap.box(x,57,34,11,4,7,33,accent)
    light.box(x,44,37,4,11,4,28,[1,.79,.51])
  }
  for(const x of [33,543]){
    wood.box(x,0,162,5,14,263,42)
    for(const z of [76,158,240])get(floor==='floorOps'?'bannerPurple':'bannerRose').card(x,32,z,28,48,Math.PI/2,accent)
  }
  wood.box(288,86,33,517,6,7,48)
  for(const [i,o] of m.props.entries())station(o,room.stations[i],accent,get,light)
  function station(o:Prop,item:Fixture,a:Tint,get:Batch,l:Buf){
    const {x,w,h}=o,z=o.y-h/2
    const brass:Tint=[1.12,.78,.43],dark:Tint=[.48,.44,.61]
    const top=item==='cot'?9:item==='shrine'?26:19
    const base=floor==='floorOps'||floor==='tarmac'?metal:wood
    if(item==='hearth'||item==='oven'){
      get('ashlar').box(x,0,z,w,48,h,46)
      cap.box(x,44,z,w,4,h,36)
      cap.box(x,4,o.y-.9,w*.68,26,2,37,[.19,.14,.22])
      for(let j=-2;j<=2;j++)l.box(x+j*4,6,o.y+.2,3.9,10+7*Math.cos(j*2),.9,12,[1,.44+.08*j,.16])
      if(item==='oven')for(let j=-1;j<=1;j++)get('crateBread').boxExactUV(x+j*26,48,z,23,7,17)
      return
    }
    if(item==='archive'){
      wood.box(x,0,z,w,55,h,40)
      get('bookshelf').boxExactUV(x,3,o.y-1,w-5,49,2.5)
      for(const y of [0,53])cap.box(x,y,z,w,3,h,31,a)
      return
    }
    if(item==='cot'){
      wood.box(x,0,z,w,top,h)
      cap.box(x,top,z,w,5,h,65,[1,.94,.87])
      get('rug').boxExactUV(x+6,top+4,z,w-12,2,h,a)
      cap.box(x-w*.36,top+5,z,10,4,h-7,54)
      return
    }
    for(const s of [-1,1])for(const t of [-1,1])base.box(x+s*(w/2-3),0,z+t*(h/2-3),4,top,4,32)
    base.box(x,top-3,z,w,3,h,46)
    if(item==='console'){
      metal.box(x,top,z-5,w-4,23,6,41)
      l.box(x,top+3,z-1.8,w-10,17,.7,9,[.12,.38,.47])
      for(let j=-3;j<=3;j++)l.box(x+w*.094*j,top+5,z-1,2,6+4*Math.cos(j),.6,8,[.45,.95,.98])
      metal.box(x,top,z+5,w*.65,2,7,28)
    }else if(item==='desk'){
      for(let j=0;j<3;j++)cap.box(x-7+j*2,top+j*.6,z,15,.6,11,38)
      wood.cylinder(x+11,top,z,3,2,5,8,16)
      cap.box(x+11,top+5,z,1,9,1,20,brass)
    }else if(item==='orrery'||item==='shrine'){
      cap.cylinder(x,top,z,10,6,7,8,28,a)
      metal.box(x,top+7,z,2,15,2)
      if(item==='orrery')for(let j=0;j<4;j++){
        const dx=(j-1.5)*w*.21
        metal.box(x+dx/2,top+12,z,Math.abs(dx),1,1)
        metal.box(x+dx,top+12,z,1,7+j*3,1)
        l.box(x+dx,top+18+j*3,z,6,6,6,18,[[.43,.96,.88],[1,.68,.37],[.64,.53,1],[1,.41,.55]][j] as Tint)
      }else get('bannerPurple').card(x,top+8,z+2,w*.44,31,0,a)
    }else if(item==='herbs'||item==='flowers'){
      for(const t of [-1,1]){
        wood.cylinder(x+t*w*.24,top,z,5,7,9,7,24)
        for(const r of [0,1.5])get(item==='herbs'?'foliageGreen':'flowerBed').card(x+t*w*.24,top+6,z,Math.min(w/2,24),item==='herbs'?25:18,r)
      }
    }else if(item==='lamps'){
      for(const j of [-1,0,1]){
        const y=top+12+Math.abs(j)*8
        metal.box(x+j*w*.31,top,z,2,y-top,2)
        l.box(x+j*w*.31,y,z,6,9,6,18,[1,.68,.34])
        for(const k of [-2,9])cap.box(x+j*w*.31,y+k,z,8,2,8,19,brass)
      }
    }else if(item==='engine'||item==='press'){
      for(const t of [-1,1])metal.box(x+t*w*.29,top,z,4,27,6)
      metal.box(x,top+23,z,w*.75,4,8)
      metal.cylinder(x,top,z,9,8,16,8,24,a)
      if(item==='engine')l.cylinder(x,top+10,z,9,9,3,8,23,[.4,.79,.97])
      else wood.box(x,top+16,z,4,17,4)
    }else if(item==='rack'||item==='bench'){
      for(let j=-2;j<=2;j++){
        const xx=x+w*.17*j
        if(item==='rack'){
          wood.box(xx,top,z,2,28,2)
          cap.box(xx,top+25,z,4,9,3,23)
        }else wood.box(xx,top,z,4,2+(j+2)%3,h-3,27)
      }
      if(item==='rack')wood.box(x,top+12,z+2,w,3,2)
      else metal.box(x,top+6,z,11,4,4)
    }else if(item==='tea'||item==='feast'){
      get('rug').boxExactUV(x,top,z,w*.7,.5,h,a)
      for(const t of [-1,1]){
        cap.cylinder(x+t*w*.27,top+.5,z,6,7,1,10,32)
        cap.cylinder(x+t*w*.27,top+1,z,2,3,4,8,22,brass)
      }
      if(item==='tea')cap.cylinder(x,top+1,z,6,4,8,8,30,a)
      else get('crateBread').boxExactUV(x,top+1,z,15,5,13)
    }else for(const j of [-1,0,1]){
      const xx=x+j*w*.31
      if(item==='grain')wood.cylinder(xx,top,z,w*.14,w*.11,14+Math.abs(j)*5,8,27,brass)
      else if(item==='parcels'){
        wood.box(xx,top,z,w*.29,14-j*3,h*.71,34)
        cap.box(xx,top,z,2,14.5-j*3,h*.74,28,a)
      }else get(j?'crateApple':'crateBread').boxExactUV(xx,top,z,w*.29,8,h*.85)
    }
  }
}
