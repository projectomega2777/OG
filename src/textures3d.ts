// Original deterministic procedural pixel-art textures for the retro 3D renderer.
// Zero third-party pixels or image assets; all patterns use crisp nearest-neighbor texels
// harmonised with Aven's warm limestone, slate shingle, violet banner and blossom palette.
import {rand,pen,rect,disk,line,type Pen} from './paint.ts'
import type {Region} from './data.ts'
import {buildRealisticBank} from './textures3dRealistic.ts'

export type TexPack3D = 'classic' | 'realistic'

export type TexKey =
  | 'cobble' | 'grass' | 'ashlar' | 'slate' | 'tealRoof' | 'clayRoof'
  | 'timber' | 'doorWood' | 'windowLit' | 'cliff' | 'water' | 'waterfall'
  | 'bannerPurple' | 'bannerRose' | 'awningAmber' | 'awningTeal' | 'awningRose'
  | 'awningPlum' | 'awningViolet' | 'foliageBlossom' | 'foliageWisteria'
  | 'foliageGreen' | 'foliageCypress' | 'flowerBed' | 'mossPatch' | 'capeBack'
  | 'floorParquet' | 'floorOps' | 'wallRoom' | 'rug' | 'bookshelf' | 'stoneCap'
  | 'crateApple' | 'crateBread' | 'crateCloth' | 'steelPlate' | 'snowGround' | 'sandGround' | 'tarmac' | 'caution'

function make(size:number,draw:(c:Pen)=>void):HTMLCanvasElement{
  const c=pen(size,size)
  c.imageSmoothingEnabled=false
  draw(c)
  return c.canvas
}
const pick=<T>(r:ReturnType<typeof rand>,a:T[]):T=>a[Math.floor(r(a.length))]

// Tileable cobblestone paving with subtle mortar cracks, warm highlights and tiny moss tufts.
// Broken courses with wrapped joints. One atlas carries dozens of differently
// cut stones. Secondary mineral patches cross the courses to break up the grid.
function masonry(c:Pen,tones:string[],mortar:string,seed:number,roof=false,path=false){
  const r=rand(seed),S=c.canvas.width
  rect(c,0,0,S,S,mortar)
  for(let y=0;y<S;){
    const h=Math.min(S-y,roof?8:path?9+Math.floor(r(6)):13+Math.floor(r(7)))
    const offset=Math.floor(r(15))
    for(let i=0;i<S;){
      const w=Math.min(S-i,Math.floor(roof?10+r(8):path?13+r(17):21+r(28)))
      for(const x of [i-offset,i-offset+S]){
        if(x>S||x+w<0)continue
        const tone=pick(r,tones)
        rect(c,x,y,w-1,h-1,tone)
        rect(c,x+1,y,w-3,1,'#fff2cf38')
        rect(c,x+1,y+h-2,w-1,1,'#36283e30')
        if(!roof){
          rect(c,x,y,1,2,mortar)
          rect(c,x+w-2,y+h-2,1,1,mortar)
          if(r()<.24)rect(c,x+1,y+h-2,3,1,mortar)
        }
        for(let k=0;k<w*h/14;k++){
          rect(c,x+r(w-2),y+r(h-2),1+r(4),1+r(2),r()<.5?'#ffe9c720':'#33244019')
        }
      }
      i+=w
    }
    y+=h
  }
  for(let i=0;i<S*S/54;i++){
    const x=r(S),y=r(S),t=r()<.48?'#fff1cb15':'#3c314715'
    rect(c,x,y,6+r(9),2+r(4),t)
    rect(c,x-3,y+3,6,4,t)
  }
}
function drawCobble(c:Pen,tones:string[],mortar:string){
  masonry(c,tones,mortar,17,false,true)
}
function drawGrass(c:Pen,tones:string[],flowerA:string,flowerB:string,seed=23){
  const r=rand(seed),S=c.canvas.width
  rect(c,0,0,S,S,tones[2])
  for(const scale of [18,8,3]){
    for(let i=0;i<S*S/(scale*scale)*.8;i++){
      const x=r(S),y=r(S),col=pick(r,tones)
      c.globalAlpha=scale===3?.35:.23
      for(const dx of [0,-S])for(const dy of [0,-S]){
        rect(c,x+dx,y+dy,scale*1.8,scale,col)
        rect(c,x+dx+scale*.5,y+dy+scale,scale*.9,scale*.5,col)
      }
    }
  }
  c.globalAlpha=1
  for(let i=0;i<S*S/54;i++){
    const x=r(S),y=r(S)
    rect(c,x,y,4,1,tones[1])
    rect(c,x+2,y-1,2,1,tones[3])
    if(r()<.035)rect(c,x,y-1,1,1,i%2?flowerA:flowerB)
  }
}
function drawAshlar(c:Pen,tones:string[],mortar:string,seed=41){
  masonry(c,tones,mortar,seed)
}
function drawShingles(c:Pen,tones:string[],dark:string,hi:string,seed=59){
  masonry(c,tones,dark,seed,true)
  for(let i=1;i<64;i+=8)rect(c,0,i,64,1,hi)
}
function drawTimber(c:Pen,base:string,dark:string,hi:string,seed=71){
  const r=rand(seed)
  rect(c,0,0,64,64,base)
  for(let x=0;x<64;x+=8){
    rect(c,x,0,1,64,dark)
    rect(c,x+1,0,1,64,hi+'88')
    const y=r(55)
    if(r()<.45){rect(c,x+3,y,3,6,dark+'88');rect(c,x+4,y+1,1,3,hi)}
    for(let j=0;j<19;j++)rect(c,x+1+r(6),r(64),1,2+r(14),j%2?dark+'46':hi+'47')
  }
}

function drawWindow(c:Pen){
  const S=64
  rect(c,0,0,S,S,'#87757f')
  rect(c,2,2,S-4,S-4,'#b8a397')
  rect(c,8,8,S-16,S-14,'#2f2436')
  // Inner arched pane silhouette
  rect(c,12,14,S-24,S-22,'#2a334a')
  disk(c,32,20,16,'#2a334a')
  // Subtle leaded diamond glass panes
  for(let y=12;y<52;y+=10)for(let x=14;x<50;x+=10){
    rect(c,x,y,8,8,(x+y)%20===0?'#3b4b6b':'#445373')
    rect(c,x+1,y+1,3,2,'#99aec848')
  }
  // Subtle warm candle tint in lower panes
  rect(c,18,34,28,16,'#f0b36348')
  rect(c,22,38,20,10,'#ffd78a52')
  // Timber mullions & outer arch keystone
  rect(c,30,6,4,52,'#292030')
  rect(c,12,30,40,4,'#292030')
  rect(c,8,54,48,6,'#d8c2ae')
  rect(c,8,54,48,2,'#faebd2')
  rect(c,28,2,8,8,'#d8c2ae')
}

function drawDoor(c:Pen){
  const S=64
  rect(c,0,0,S,S,'#8b7a82')
  rect(c,8,6,48,58,'#4a322d')
  for(let x=10;x<54;x+=8){
    rect(c,x,8,7,56,x%16===2?'#6e4736':'#623f30')
    rect(c,x+1,8,1,56,'#9e6e50')
  }
  rect(c,8,20,48,5,'#352a38');rect(c,8,44,48,5,'#352a38')
  for(let x=12;x<52;x+=10){rect(c,x,21,2,2,'#b8b0c0');rect(c,x,45,2,2,'#b8b0c0')}
  disk(c,44,35,4,'#d6a354');disk(c,44,34,2,'#ffdf8e')
  rect(c,31,9,2,55,'#382934')
  for(let i=0;i<7;i++){
    const w=8+i*3
    rect(c,32-w,2+i*2,w*2,2,'#67504a')
    rect(c,33-w,2+i*2,w*2-3,1,'#a57650')
  }
  disk(c,32,13,5,'#432e33');disk(c,32,13,3,'#d5a062')
  rect(c,31,11,2,4,'#fff0b3')
}

// Vertically fractured cliff rock with cool slate shadows, warm ochre ledges & mossy top band.
function drawCliff(c:Pen,seed=89){
  const r=rand(seed),S=64
  const rock=['#36334a','#454159','#575166','#6d6375','#847684','#9a8c92','#ae9e9a']
  rect(c,0,0,S,S,rock[1])
  for(let x=0;x<S;){
    const w=4+Math.floor(r(7))
    const colBase=1+Math.floor(r(3))
    for(let y=0;y<S;y+=6){
      const depthFade=Math.floor((y/S)*2.2)
      const t=Math.max(0,Math.min(rock.length-1,colBase+3-depthFade+(r()<.3?1:0)))
      rect(c,x,y,w,6,rock[t])
      rect(c,x,y,1,6,rock[Math.min(rock.length-1,t+1)])
      if(w>4)rect(c,x+w-1,y,1,6,rock[Math.max(0,t-1)])
      rect(c,x+r(w),y,2,2+r(6),'#e8bf981c')
      rect(c,x-1,y+1,2+r(4),3,'#372f4c38')
      if(r()<.22)rect(c,x+1,y+4,w-2,1,'#29243855')
    }
    x+=w
  }
  // Overhanging olive moss lip at top edge
  for(let x=0;x<S;x+=3){
    const drop=3+Math.floor(r(6))
    rect(c,x,0,4,drop,'#5f7337')
    rect(c,x,0,3,Math.max(2,drop-2),'#8da144')
    rect(c,x,0,2,2,'#c0c960')
  }
}

// Seamless animated blue-teal water texture with crisp whitewater foam streaks.
function drawWater(c:Pen,seed=101){
  const r=rand(seed),S=64
  rect(c,0,0,S,S,'#285b7c')
  for(let i=0;i<98;i++){
    const x=Math.floor(r(S)),y=Math.floor(r(S)),w=6+Math.floor(r(12))
    const col=r()<.5?'#3c779a':r()<.75?'#538aa5':'#295676'
    for(const wx of [x,x-S]){rect(c,wx,y,w,2,col)}
  }
  for(let i=0;i<20;i++){
    const x=Math.floor(r(S)),y=Math.floor(r(S)),w=4+Math.floor(r(8))
    for(const wx of [x,x-S]){rect(c,wx,y,w,1,i%3===0?'#e6ffffcc':'#8cd6e8aa')}
  }
}

function drawWaterfall(c:Pen,seed=107){
  const r=rand(seed),S=64
  rect(c,0,0,S,S,'#58a0c2')
  for(let x=0;x<S;x+=2){
    const col=r()<.3?'#b9e8f5':r()<.65?'#85cae3':'#4688ad'
    rect(c,x,0,2,S,col)
  }
  for(let i=0;i<55;i++){
    const x=Math.floor(r(S)),y=Math.floor(r(S)),h=8+Math.floor(r(18))
    for(const wy of [y,y-S]){rect(c,x,wy,2,h,i%3===0?'#f4ffffdd':'#cbeff8aa')}
  }
}

// Royal purple / rose hanging heraldic guild banner with pale diamond emblem & notched swallowtail!
function drawBanner(c:Pen,primary:string,shadow:string,highlight:string,trim:string){
  const S=64
  // Transparent canvas for alpha cutout notched bottom!
  c.clearRect(0,0,S,S)
  // Top timber crossbar shadow
  rect(c,10,0,44,4,'#3e2a29')
  // Banner body (width 44, tapers slightly with swallowtail notch)
  rect(c,10,2,44,50,primary)
  rect(c,10,2,8,50,shadow)
  rect(c,46,2,8,50,highlight+'55')
  // Side borders
  rect(c,12,2,2,48,trim);rect(c,50,2,2,48,trim)
  // Swallowtail triangle tips
  for(let y=0;y<10;y++){
    const gap=Math.floor(y*1.7)
    rect(c,10,52+y,Math.max(0,20-gap),1,primary)
    rect(c,34+gap,52+y,Math.max(0,20-gap),1,primary)
  }
  // Center diamond/lozenge heraldic emblem matching Image 3!
  const cx=32,cy=26
  for(let j=-13;j<=13;j++){
    const hw=Math.round((13-Math.abs(j))*.75)
    rect(c,cx-hw,cy+j,hw*2,1,trim)
  }
  for(let j=-9;j<=9;j++){
    const hw=Math.round((9-Math.abs(j))*.72)
    rect(c,cx-hw,cy+j,hw*2,1,primary)
  }
  for(let j=-4;j<=4;j++){
    const hw=Math.round((4-Math.abs(j))*.75)
    rect(c,cx-hw,cy+j,hw*2,1,trim)
  }
  rect(c,cx-1,10,2,5,trim);rect(c,cx-1,40,2,6,trim)
}

// Cape back texture matching NICRIS's Image 3 royal-violet cape with pale lilac diamond crest!
function drawCapeBack(c:Pen){
  const S=64
  rect(c,0,0,S,S,'#5f3782')
  for(let y=0;y<S;y+=3){
    const fold=Math.round(Math.sin(y*.091)*3)
    rect(c,9+fold,y,9,3,'#77488d')
    rect(c,18+fold,y,5,3,'#673d80')
    rect(c,44-fold,y,8,3,'#48295e')
    rect(c,54-fold,y,3,3,'#744693')
  }
  rect(c,0,0,S,4,'#8c5bb8')
  rect(c,2,0,3,S,'#c8a9e8')
  rect(c,59,0,3,S,'#c8a9e8')
  rect(c,0,58,S,4,'#d2b5f0')
  rect(c,0,62,S,2,'#341d4a')
  // Bold lilac lozenge heraldic crest near lower hem!
  const cx=32,cy=40
  for(let j=-13;j<=13;j++){
    const hw=Math.round((13-Math.abs(j))*.82)
    rect(c,cx-hw,cy+j,hw*2,1,'#d8bcf5')
  }
  for(let j=-8;j<=8;j++){
    const hw=Math.round((8-Math.abs(j))*.80)
    rect(c,cx-hw,cy+j,hw*2,1,'#5e3680')
  }
  rect(c,cx-2,cy-2,4,4,'#f0e2ff')
  rect(c,cx-1,21,2,7,'#d8bcf5');rect(c,cx-1,51,2,6,'#d8bcf5')
}

function drawAwning(c:Pen,stripeA:string,stripeB:string){
  const S=64
  c.clearRect(0,0,S,S)
  for(let x=0;x<S;x+=8){
    const col=(x/8)%2===0?stripeA:stripeB
    rect(c,x,0,8,56,col)
    rect(c,x,0,2,56,'#fff8e624')
    rect(c,x,42,8,4,'#1c132833')
    rect(c,x+5,0,2,56,'#2917331a')
    for(let y=3;y<56;y+=6)rect(c,x+2,y,3,1,'#fff4db24')
    // Scalloped hem cutout
    rect(c,x+1,56,6,6,col)
    rect(c,x+2,62,4,2,col)
  }
}

// Alpha-tested pixel foliage cluster for lush layered blossom/wisteria/green/cypress trees!
function drawFoliage(c:Pen,palette:string[],seed=131){
  const r=rand(seed),S=64
  c.clearRect(0,0,S,S)
  disk(c,32,32,20,palette[2],.76)
  // Soft rounded cluster silhouette with crispy scalloped leaf edges
  for(let i=0;i<145;i++){
    const a=r(Math.PI*2),rad=Math.sqrt(r())*23
    const x=Math.round(32+Math.cos(a)*rad),y=Math.round(32+Math.sin(a)*rad*.92)
    const size=2+Math.floor(r(5))
    const tone=Math.max(0,Math.min(palette.length-1,Math.floor(((32-y)/46+.55)*(palette.length-1)+r(1.1)-.4)))
    rect(c,x-size/2,y-size/2,size,size,palette[tone])
    if(r()<.45)rect(c,x-size/2,y-size/2,Math.max(1,size-2),2,palette[Math.min(palette.length-1,tone+1)])
  }
  for(let i=0;i<24;i++){
    const a=r(Math.PI*2),rad=20+r(8)
    const x=Math.round(32+Math.cos(a)*rad),y=Math.round(32+Math.sin(a)*rad*.88)
    rect(c,x-2,y-2,4,4,palette[Math.floor(1+r(palette.length-2))])
  }
}

function drawFlowers(c:Pen,leaf:string,hiLeaf:string,petalA:string,petalB:string,seed=149){
  const r=rand(seed),S=64
  c.clearRect(0,0,S,S)
  for(let x=4;x<60;x+=5){
    const h=14+Math.floor(r(18))
    rect(c,x,S-h,4,h,leaf)
    rect(c,x+1,S-h-3,2,h,hiLeaf)
    if(r()<.78){
      const fy=S-h-2-Math.floor(r(5))
      const col=r()<.55?petalA:petalB
      rect(c,x-2,fy,6,4,col)
      rect(c,x-1,fy-1,4,6,col)
      rect(c,x,fy+1,2,2,'#fff3bd')
    }
  }
}

function drawCrateGoods(c:Pen,kind:'apple'|'bread'|'cloth'){
  const S=64
  rect(c,0,0,S,S,'#6d432e')
  rect(c,3,3,S-6,S-6,'#4d2e20')
  const r=rand(kind==='apple'?19:kind==='bread'?29:37)
  if(kind==='apple'){
    for(let y=6;y<58;y+=9)for(let x=6;x<58;x+=9){
      disk(c,x+3,y+3,4,r()<.2?'#8f2428':'#c93836')
      rect(c,x+2,y+1,2,2,'#ff8c75')
    }
  }else if(kind==='bread'){
    for(let y=8;y<56;y+=14)for(let x=6;x<58;x+=16){
      rect(c,x,y,13,9,'#c88442')
      rect(c,x+2,y+1,9,3,'#f2c478')
      line(c,x+4,y+2,x+8,y+6,'#925326')
    }
  }else{
    const cols=['#9e4c70','#4c8a91','#d4a254','#7c5da6']
    for(let y=6;y<58;y+=12){
      rect(c,4,y,S-8,10,cols[(y/12)%cols.length])
      rect(c,6,y+1,S-12,2,'#fff8e644')
    }
  }
}

function drawRug(c:Pen){
  const S=64
  rect(c,0,0,S,S,'#69354d')
  rect(c,3,3,S-6,S-6,'#e3ba7c')
  rect(c,7,7,S-14,S-14,'#532a42')
  rect(c,12,12,S-24,S-24,'#7a3f5c')
  for(let j=-12;j<=12;j++){
    const hw=Math.round((12-Math.abs(j))*.8)
    rect(c,32-hw,32+j,hw*2,1,'#f2cd8c')
  }
  for(let j=-7;j<=7;j++){
    const hw=Math.round((7-Math.abs(j))*.8)
    rect(c,32-hw,32+j,hw*2,1,'#4d8999')
  }
}

function drawBookshelf(c:Pen){
  const S=64,r=rand(211)
  rect(c,0,0,S,S,'#3a2528')
  for(let y=0;y<S;y+=16){
    rect(c,0,y+13,S,3,'#8a5a42')
    rect(c,0,y+13,S,1,'#be8a62')
    for(let x=2;x<S-4;x+=5){
      const bh=8+Math.floor(r(5))
      const col=pick(r,['#8c4a6b','#446380','#5b8570','#ba7654','#9b78a8'])
      rect(c,x,y+13-bh,4,bh,col)
      rect(c,x,y+13-bh+2,4,1,'#f2cb80')
    }
  }
}

function drawSteelPlate(c:Pen,tones:string[],seam:string,seed=223){
  const r=rand(seed),S=64
  rect(c,0,0,S,S,seam)
  for(let y=0;y<S;y+=16)for(let x=0;x<S;x+=32){
    const ox=(y/16)%2?16:0
    const col=pick(r,tones)
    for(const wx of [x+ox,x+ox-S]){
      rect(c,wx+1,y+1,30,14,col)
      rect(c,wx+1,y+1,30,1,'#d4e4f235')
      rect(c,wx+3,y+3,2,2,'#1e2333')
      rect(c,wx+27,y+11,2,2,'#1e2333')
    }
  }
}

export function buildTextureBank(region:Region,pack:TexPack3D='classic',quality=2):Record<TexKey,HTMLCanvasElement>{
  if(pack==='realistic')return buildRealisticBank(region,quality)
  const cobbleTones=region==='veyra'?['#c48e76','#b87f6d','#cf9b82','#b37868']
    :region==='thalos'?['#7b98ad','#8faec0','#6f8ca3','#a2c0cf']
    :region==='neris'?['#697282','#757f91','#5c6575','#818b9c']
    :region==='port'?['#544f5e','#4a4554','#615a6a','#45404f']
    :['#b5a8a1','#c0b3a3','#b5aaa1','#c8b9ae','#aa9ca0','#c9bbaa']
  const grassTones=region==='veyra'?['#5c353a','#7d4949','#9c5e50','#b87559']
    :region==='thalos'?['#456982','#5c849c','#7ea4b8','#b8d8e6']
    :region==='neris'?['#2c3342','#394254','#465063','#566075']
    :region==='port'?['#282433','#342f40','#403b4f','#4c465c']
    :['#455532','#637437','#778846','#9daa57','#b5b65f']

  const cobbleMortar=region==='aven'?'#938886':region==='thalos'?'#4e6d82':region==='veyra'?'#6b3e3b':region==='neris'?'#363d4d':'#2c2b3a'
  return {
    cobble:make(256,c=>drawCobble(c,cobbleTones,cobbleMortar)),
    grass:make(256,c=>drawGrass(c,grassTones,region==='aven'?'#f7e088':'#d4e4f2',region==='aven'?'#c98ce0':'#ffa07a')),
    ashlar:make(64,c=>drawAshlar(c,['#b3a098','#bfa99d','#a8948c','#c7b2a4','#9c8a84'],'#8f7e7b')),
    slate:make(64,c=>drawShingles(c,['#515771','#575e77','#60667e','#4b506b'],'#44435a','#8a91ad3a')),
    tealRoof:make(64,c=>drawShingles(c,['#345966','#426c7a','#4d7b87','#2c4d59'],'#1e333c','#9fd0d942',61)),
    clayRoof:make(64,c=>drawShingles(c,['#8e4842','#a3584b','#b56752','#7f3e3b'],'#4c2424','#f2b68840',67)),
    timber:make(64,c=>drawTimber(c,'#754b37','#422720','#a87450')),
    doorWood:make(64,drawDoor),
    windowLit:make(64,drawWindow),
    cliff:make(64,drawCliff),
    water:make(64,drawWater),
    waterfall:make(64,drawWaterfall),
    bannerPurple:make(64,c=>drawBanner(c,'#6e4290','#492766','#9a6bc2','#e0c2f5')),
    bannerRose:make(64,c=>drawBanner(c,'#8f3b58','#5c2139','#b85c79','#f2d6a0')),
    awningAmber:make(64,c=>drawAwning(c,'#ab6336','#dfd0be')),
    awningTeal:make(64,c=>drawAwning(c,'#367674','#d8e0de')),
    awningRose:make(64,c=>drawAwning(c,'#9c4459','#e3d3d6')),
    awningPlum:make(64,c=>drawAwning(c,'#73467a','#ded3e0')),
    awningViolet:make(64,c=>drawAwning(c,'#55477e','#dad3e6')),
    foliageBlossom:make(64,c=>drawFoliage(c,['#4a284c','#733c70','#9c5499','#c974c4','#e89ee0','#ffd1f5'],131)),
    foliageWisteria:make(64,c=>drawFoliage(c,['#3e284d','#633f7d','#885aa8','#ae7fd1','#d2a6ed','#f2d8ff'],137)),
    foliageGreen:make(64,c=>drawFoliage(c,['#22332c','#314d38','#486e3f','#6a8f46','#94b357','#c2d672'],139)),
    foliageCypress:make(64,c=>drawFoliage(c,['#18262b','#213a3a','#2c5247','#3e6c52','#5e8c5e','#8ea868'],143)),
    flowerBed:make(64,c=>drawFlowers(c,'#3f5932','#6b8a3f','#f5e68c','#d998e8',149)),
    mossPatch:make(64,c=>drawFlowers(c,'#3d5932','#739441','#fff0b8','#c4d665',151)),
    capeBack:make(64,drawCapeBack),
    floorParquet:make(64,c=>drawTimber(c,'#745044','#452c26','#a87a60',163)),
    floorOps:make(64,c=>drawSteelPlate(c,['#2e3c54','#384966','#27344a'],'#1d2638',167)),
    wallRoom:make(64,c=>drawAshlar(c,['#4a3b52','#57455f','#403247'],'#2a2033',173)),
    rug:make(64,drawRug),
    bookshelf:make(64,drawBookshelf),
    stoneCap:make(64,c=>drawAshlar(c,['#cec0b4','#dbccc0','#c2b4a8'],'#8c7d78',181)),
    crateApple:make(64,c=>drawCrateGoods(c,'apple')),
    crateBread:make(64,c=>drawCrateGoods(c,'bread')),
    crateCloth:make(64,c=>drawCrateGoods(c,'cloth')),
    steelPlate:make(64,c=>drawSteelPlate(c,['#5a6578','#677387','#4e5869'],'#2a303d',223)),
    snowGround:make(64,c=>drawGrass(c,['#6287a0','#7ea4b8','#9ec2d4','#d6ecf5'],'#e8fbff','#8bd4f2',227)),
    sandGround:make(64,c=>drawGrass(c,['#6d3f44','#8a514c','#ad6b59','#cf8e6e'],'#f5aa89','#ffd894',229)),
    tarmac:make(64,c=>drawSteelPlate(c,['#3e3a4a','#474354','#353140'],'#211d29',233)),
    caution:make(64,c=>{
      rect(c,0,0,64,64,'#e0a04c')
      for(let i=-64;i<128;i+=16){
        for(let y=0;y<64;y++)rect(c,i+y,y,8,1,'#262130')
      }
    })
  }
}
