// Original deterministic higher-detail procedural textures for OG's optional Realistic 3D pack.
// Zero third-party pixels, zero external URLs; all patterns are synthesized in-memory using periodic
// tileable noise, wood grain, masonry relief, woven linen, veined foliage and water caustics.
import {rand,type Pen} from './paint.ts'
import type {Region} from './data.ts'
import type {TexKey} from './textures3d.ts'

type RGB=[number,number,number]

function hex(h:string):RGB{
  const s=h[0]==='#'?h.slice(1):h
  return [parseInt(s.slice(0,2),16),parseInt(s.slice(2,4),16),parseInt(s.slice(4,6),16)]
}
const clamp255=(v:number)=>v<0?0:v>255?255:v|0
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t
const mixRGB=(a:RGB,b:RGB,t:number):RGB=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)]
const mulRGB=(a:RGB,k:number):RGB=>[clamp255(a[0]*k),clamp255(a[1]*k),clamp255(a[2]*k)]
const smooth=(t:number)=>t*t*(3-2*t)

// Periodic integer lattice hash -> [0, 1).
function phash(ix:number,iy:number,px:number,py:number,seed:number){
  const x=((ix%px)+px)%px,y=((iy%py)+py)%py
  let h=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(seed,1442695041)
  h=(h^(h>>>13))>>>0
  h=Math.imul(h,1274126177)>>>0
  return ((h^(h>>>16))>>>0)/4294967296
}

// Cache a small, wrapped lattice per octave instead of hashing four corners per texel.
// Float64 preserves the original deterministic values, including the repeated last row.
const lattice:({fx:number,fy:number,table:Float64Array}|undefined)[][]=[]
function grid(fx:number,fy:number,seed:number){
  const levels=lattice[seed]??=[]
  const cached=levels[fx]
  if(cached&&cached.fx===fx&&cached.fy===fy)return cached.table
  const table=new Float64Array((fx+1)*(fy+1))
  for(let y=0,i=0;y<=fy;y++)for(let x=0;x<=fx;x++)table[i++]=phash(x,y,fx,fy,seed)
  levels[fx]={fx,fy,table}
  return table
}
function pNoise(u:number,v:number,fx:number,fy:number,seed:number){
  const x=u*fx,y=v*fy
  const x0=Math.floor(x),y0=Math.floor(y)
  const tx=smooth(x-x0),ty=smooth(y-y0)
  const g=grid(fx,fy,seed)
  const j=(y0%fy)*(fx+1)+x0%fx
  const a=g[j],b=g[j+1],c=g[j+fx+1],d=g[j+fx+2]
  return lerp(lerp(a,b,tx),lerp(c,d,tx),ty)
}

function pFbm(u:number,v:number,base:number,octaves:number,seed:number){
  let sum=0,amp=0.5,norm=0,f=base
  for(let i=0;i<octaves;i++){
    sum+=amp*pNoise(u,v,f,f,seed+i*31)
    norm+=amp;amp*=0.5;f*=2
  }
  return sum/norm
}

function makeCanvas(size:number):[HTMLCanvasElement,Pen]{
  const c=typeof document==='undefined'?new OffscreenCanvas(size,size) as unknown as HTMLCanvasElement:document.createElement('canvas')
  c.width=size;c.height=size
  const ctx=c.getContext('2d')!
  return [c,ctx]
}

function paintPixels(size:number,fn:(x:number,y:number,u:number,v:number,out:Uint8ClampedArray,i:number)=>void):HTMLCanvasElement{
  const [canvas,ctx]=makeCanvas(size)
  const img=ctx.createImageData(size,size)
  const d=img.data
  const inv=1/size
  for(let y=0;y<size;y++){
    const v=(y+0.5)*inv
    for(let x=0;x<size;x++){
      fn(x,y,(x+0.5)*inv,v,d,(y*size+x)*4)
    }
  }
  ctx.putImageData(img,0,0)
  return canvas
}

function setPx(d:Uint8ClampedArray,i:number,r:number,g:number,b:number,a=255){
  d[i]=clamp255(r);d[i+1]=clamp255(g);d[i+2]=clamp255(b);d[i+3]=clamp255(a)
}

// --- 1. Weathered flagstone / cobblestone paving with recessed mortar, bevels & mossy crevices ---
function realCobble(size:number,tones:string[],mortarHex:string,mossHex:string,seed:number,withMoss:boolean){
  const pal=tones.map(hex),mort=hex(mortarHex),moss=hex(mossHex)
  const rows=14
  const rowOffsets=[0,0.43,0.18,0.67,0.31,0.79,0.09,0.55,0.24,0.72,0.12,0.61,0.37,0.85]
  const rowCols=[9,11,10,12,9,11,10,12,9,10,11,12,10,11]
  return paintPixels(size,(_x,_y,u,v,d,i)=>{
    // Subtle organic warp so joints feel hand-laid rather than CAD-straight
    const warpU=(pNoise(u,v,12,12,seed)-0.5)*0.011
    const warpV=(pNoise(u,v,12,12,seed+17)-0.5)*0.011
    const uu=((u+warpU)%1+1)%1
    const vv=((v+warpV)%1+1)%1
    const ry=vv*rows
    const rIdx=Math.floor(ry)%rows
    const fy=ry-Math.floor(ry)
    const cols=rowCols[rIdx]
    const rx=((uu+rowOffsets[rIdx])%1)*cols
    const cIdx=Math.floor(rx)%cols
    const fx=rx-Math.floor(rx)
    const hVal=phash(cIdx,rIdx,cols,rows,seed+53)
    const edgeX=Math.min(fx,1-fx),edgeY=Math.min(fy,1-fy)
    const mortarW=0.029+0.028*pNoise(u,v,20,20,seed+101)
    const inMortar=edgeX<mortarW*0.75||edgeY<mortarW
    const grain=pFbm(u,v,12,4,seed+71)
    const micro=pNoise(u,v,48,48,seed+113)
    const macro=pFbm(u,v,3,2,seed+131)
    if(inMortar){
      const mGrowth=withMoss?Math.max(0,(pFbm(u,v,9,3,seed+191)-0.48)*2.4):0
      let col=mulRGB(mort,0.72+grain*0.42)
      if(mGrowth>0.12)col=mixRGB(col,mulRGB(moss,0.75+micro*0.45),Math.min(0.85,mGrowth))
      setPx(d,i,col[0],col[1],col[2])
      return
    }
    const base=pal[Math.floor(hVal*pal.length)%pal.length]
    const chamfer=Math.min(1,Math.min((edgeX-mortarW*0.75)/0.14,(edgeY-mortarW)/0.16))
    // Sunlit upper-left bevel lip & shadowed bottom-right edge for crisp tactile relief
    const bevel=(fy<0.22?0.10:0)+(fx<0.18?0.06:0)-(fy>0.82?0.12:0)-(fx>0.85?0.07:0)
    const shade=(0.76+chamfer*0.24)+bevel+(grain-0.5)*0.22+(micro-0.5)*0.11+(macro-0.5)*0.14
    const speck=micro>0.88?1.08:micro<0.12?.78:.91+pNoise(u,v,154,154,seed+75)*.17
    const col=mulRGB(base,shade*speck)
    setPx(d,i,col[0],col[1],col[2])
  })
}

// --- 2. Lush soil + dense layered grass blades, clover & tiny wildflowers ---
function realGrass(size:number,tones:string[],flowerA:string,flowerB:string,seed:number,withBlades=true){
  const pal=tones.map(hex)
  const fa=hex(flowerA),fb=hex(flowerB)
  const canvas=paintPixels(size,(_x,_y,u,v,d,i)=>{
    const macro=pFbm(u,v,4,3,seed)
    const mid=pFbm(u,v,12,3,seed+37)
    const fine=pNoise(u,v,32,32,seed+83)
    const soilMix=Math.max(0,0.42-macro)*1.25
    const t=Math.min(0.999,Math.max(0,macro*0.58+mid*0.32+fine*0.10))
    const idx=t*(pal.length-1)
    const c0=pal[Math.floor(idx)],c1=pal[Math.min(pal.length-1,Math.floor(idx)+1)]
    let col=mixRGB(c0,c1,idx-Math.floor(idx))
    col=mixRGB(col,mulRGB(pal[0],0.78),soilMix)
    setPx(d,i,col[0],col[1],col[2])
  })
  const ctx=canvas.getContext('2d')!
  if(withBlades){
    const r=rand(seed+211)
    const count=Math.floor(size*size/18)
    for(let k=0;k<count;k++){
      const x=r(size),y=r(size),len=3+r(size*0.032)
      const tilt=(r()-0.5)*len*0.85
      const shade=r()
      const col=shade<0.28?tones[0]:shade<0.62?tones[Math.min(2,tones.length-1)]:tones[tones.length-1]
      ctx.strokeStyle=col
      ctx.globalAlpha=0.38+r()*0.38
      ctx.lineWidth=size>=256?1.15:0.9
      for(const dx of [0,-size,size]){
        if(x+dx<-10||x+dx>size+10)continue
        for(const dy of [0,-size,size]){
          if(y+dy<-10||y+dy>size+10)continue
          ctx.beginPath()
          ctx.moveTo(x+dx,y+dy)
          ctx.quadraticCurveTo(x+dx+tilt*0.5,y+dy-len*0.6,x+dx+tilt,y+dy-len)
          ctx.stroke()
        }
      }
    }
    ctx.globalAlpha=1
    // Tiny delicate wildflower clusters
    const fCount=Math.floor(size/18)
    for(let k=0;k<fCount;k++){
      const fx=r(size),fy=r(size),fc=k%2?fa:fb
      const rad=size>=256?2.2:1.4
      ctx.fillStyle=`rgba(${fc[0]},${fc[1]},${fc[2]},0.92)`
      for(let p=0;p<4;p++){
        const a=p*Math.PI*0.5+r(0.4)
        ctx.beginPath()
        ctx.arc(fx+Math.cos(a)*rad,fy+Math.sin(a)*rad,rad*0.72,0,Math.PI*2)
        ctx.fill()
      }
      ctx.fillStyle='#fff4be'
      ctx.beginPath()
      ctx.arc(fx,fy,rad*0.5,0,Math.PI*2)
      ctx.fill()
    }
  }
  return canvas
}

// --- 3. Dressed ashlar stonework with rain weathering, chisel pitting & recessed mortar ---
function realAshlar(size:number,tones:string[],mortarHex:string,seed:number){
  const pal=tones.map(hex),mort=hex(mortarHex)
  const courses=6
  return paintPixels(size,(_x,_y,u,v,d,i)=>{
    const warp=(pNoise(u,v,14,14,seed+9)-0.5)*0.006
    const vv=((v+warp)%1+1)%1
    const cy=vv*courses
    const row=Math.floor(cy)%courses
    const fy=cy-Math.floor(cy)
    const blocks=row%2?4:3
    const cx=((1+u+(row%2?0.25:0.0)+warp)%1)*blocks
    const colIdx=Math.floor(cx)%blocks
    const fx=cx-Math.floor(cx)
    const hVal=phash(colIdx,row,blocks,courses,seed+41)
    const mx=Math.min(fx,1-fx),my=Math.min(fy,1-fy)
    const mW=0.032
    const grain=pFbm(u,v,14,4,seed+73)
    const micro=pNoise(u,v,48,48,seed+97)
    // Vertical rain streak weathering
    const streak=pNoise(u,v,24,2,seed+139)
    if(mx<mW*0.75||my<mW){
      const mc=mulRGB(mort,0.72+grain*0.36)
      setPx(d,i,mc[0],mc[1],mc[2]);return
    }
    const base=pal[Math.floor(hVal*pal.length)%pal.length]
    const ch=Math.min(1,Math.min((mx-mW*0.75)/0.08,(my-mW)/0.09))
    const grime=(1-ch)*.12+streak*.12
    const edgeHi=(fy<0.12?0.09:0)-(fy>0.88?0.10:0)
    const fleck=pNoise(u,v,112,112,seed+13)
    const pit=micro<0.12?.72:fleck>.86?1.12:.91+fleck*.17
    const shade=(0.80+ch*0.20+edgeHi+(grain-0.5)*0.18+(micro-0.5)*0.08-grime)*pit
    const out=mulRGB(base,shade)
    setPx(d,i,out[0],out[1],out[2])
  })
}

// --- 4. Overlapping scalloped roof shingles with ridge shadow & subtle lichen ---
function realShingles(size:number,tones:string[],shadowHex:string,lichenHex:string,seed:number){
  const pal=tones.map(hex),shd=hex(shadowHex),lic=hex(lichenHex)
  const rows=8,cols=6
  return paintPixels(size,(_x,_y,u,v,d,i)=>{
    const ry=v*rows
    const rIdx=Math.floor(ry)%rows
    const fy=ry-Math.floor(ry)
    const rx=((u+(rIdx%2?0.5/cols:0))%1)*cols
    const cIdx=Math.floor(rx)%cols
    const fx=rx-Math.floor(rx)
    const hVal=phash(cIdx,rIdx,cols,rows,seed+19)
    const scallop=Math.abs(fx-0.5)*2
    const underLip=fy>(0.90-scallop*0.06)
    const grain=pFbm(u,v,18,3,seed+43)
    const streak=pNoise(u*0.7,v,28,8,seed+89)
    if(underLip||Math.min(fx,1-fx)<0.045){
      const sc=mulRGB(shd,0.68+grain*0.30)
      setPx(d,i,sc[0],sc[1],sc[2]);return
    }
    const base=pal[Math.floor(hVal*pal.length)%pal.length]
    const overlapShade=0.74+0.26*Math.min(1,fy/0.35)+(fy<0.16?-0.14:0)+(fy>0.72?0.09:0)
    const ridge=Math.sin(fx*Math.PI)*0.08
    let col=mulRGB(base,overlapShade+ridge+(grain-0.5)*0.16+(streak-0.5)*0.08)
    const mossM=Math.max(0,(pFbm(u,v,7,3,seed+167)-0.66)*2.1)*Math.max(0,1-fy*1.4)
    if(mossM>0.05)col=mixRGB(col,lic,Math.min(0.45,mossM))
    setPx(d,i,col[0],col[1],col[2])
  })
}

// --- 5. Organic wood grain planks with knots, fiber lines, bevels & recessed nails ---
function realTimber(size:number,baseHex:string,darkHex:string,hiHex:string,seed:number){
  const base=hex(baseHex),dark=hex(darkHex),hi=hex(hiHex)
  const planks=6
  return paintPixels(size,(_x,_y,u,v,d,i)=>{
    const px=u*planks
    const pIdx=Math.floor(px)%planks
    const fx=px-Math.floor(px)
    const pv=phash(pIdx,0,planks,1,seed+11)
    const seam=Math.min(fx,1-fx)
    if(seam<0.04){
      const sc=mulRGB(dark,0.62)
      setPx(d,i,sc[0],sc[1],sc[2]);return
    }
    // Wood knot distortion per plank
    const kx=0.35+phash(pIdx,1,planks,2,seed+29)*0.3
    const ky=0.25+phash(pIdx,2,planks,3,seed+47)*0.5
    const dy=v-ky,dyWrap=dy>0.5?dy-1:dy<-0.5?dy+1:dy
    const kDist=Math.hypot((fx-kx)*2.4,dyWrap*0.95)
    const knotWave=Math.exp(-kDist*kDist*32)*0.45
    const grainCoord=fx*11+pFbm(u,v,4,3,seed+pIdx*13)*3.2+knotWave*5
    const rings=0.5+0.5*Math.sin(grainCoord*Math.PI*2)
    const fibers=pNoise(u,v,52,6,seed+83)
    const bev=(fx<0.10?0.09:0)-(fx>0.90?0.10:0)
    const toneShift=0.84+pv*0.32+bev
    let col=mixRGB(mulRGB(dark,1.15),base,0.35+rings*0.65)
    col=mixRGB(col,hi,Math.pow(rings,4)*0.22+fibers*0.12)
    if(kDist<0.08)col=mixRGB(col,dark,0.58*(1-kDist/0.08))
    // Subtle dark nail heads near top/bottom plank ends
    const nearY=Math.abs(v-(.14+pv*.68))
    const nearX=Math.min(Math.abs(fx-0.19),Math.abs(fx-0.81))
    if(nearY<0.014&&nearX<0.025)col=mulRGB(dark,0.45)
    col=mulRGB(col,toneShift)
    setPx(d,i,col[0],col[1],col[2])
  })
}

// --- 6. Vertically fractured cliff rock with mineral strata & overhanging moss lip ---
function realCliff(size:number,seed:number){
  const rock=[hex('#2f2c40'),hex('#433e56'),hex('#5a5369'),hex('#756a7c'),hex('#91828e'),hex('#ac9d9e')]
  const moss=[hex('#485e2a'),hex('#6d8538'),hex('#9cb04a')]
  return paintPixels(size,(_x,_y,u,v,d,i)=>{
    const cracks=pFbm(u,v*0.42,8,4,seed)
    const strata=pFbm(u*0.45,v,6,3,seed+53)
    const micro=pNoise(u,v,40,40,seed+91)
    const ledge=Math.sin(v*28+cracks*5)*0.5+0.5
    const ridge=Math.abs(pNoise(u,v*0.5,14,8,seed+127)-0.5)*2
    const fiss=ridge<0.07?0.56:1.0
    const depthShade=1.0-v*0.32
    const idx=Math.min(0.999,Math.max(0,(cracks*0.50+strata*0.30+ledge*0.20)*depthShade))*(rock.length-1)
    const c0=rock[Math.floor(idx)],c1=rock[Math.min(rock.length-1,Math.floor(idx)+1)]
    let col=mulRGB(mixRGB(c0,c1,idx-Math.floor(idx)),fiss*(0.88+micro*0.24))
    // Overhanging organic mossy turf lip at top
    const mossEdge=0.075+pFbm(u,0.5,10,3,seed+201)*0.11
    if(v<mossEdge){
      const mt=Math.min(1,(mossEdge-v)/0.07)
      const mc=mixRGB(moss[0],moss[2],Math.min(1,0.3+mt*0.5+(micro-0.5)*0.3))
      col=mixRGB(col,mc,Math.min(1,mt*1.4))
    }
    setPx(d,i,col[0],col[1],col[2])
  })
}

// --- 7. Natural caustic water & silky directional waterfall ---
function realWater(size:number,seed:number){
  const deep=hex('#1c4866'),mid=hex('#2b6b8d'),shallow=hex('#4ca0ba'),foam=hex('#dff8ff')
  return paintPixels(size,(_x,_y,u,v,d,i)=>{
    const n1=pFbm(u,v,6,3,seed)
    const n2=pFbm(u+0.31,v+0.19,10,3,seed+47)
    // Dual-layer Voronoi-like caustic interference ridges
    const cA=Math.abs(Math.sin((u*6+n1*2.4)*Math.PI)*Math.sin((v*6+n2*2.2)*Math.PI))
    const cB=Math.abs(Math.sin((u*4-n2*1.9)*Math.PI)*Math.cos((v*5+n1*1.7)*Math.PI))
    const caustic=Math.pow(1-Math.min(cA,cB),5)
    let col=mixRGB(deep,mid,n1*0.75+0.15)
    col=mixRGB(col,shallow,Math.max(0,n2-0.42)*1.1+caustic*0.42)
    if(caustic>0.72)col=mixRGB(col,foam,(caustic-0.72)*1.8)
    setPx(d,i,col[0],col[1],col[2])
  })
}

function realWaterfall(size:number,seed:number){
  const deep=hex('#387ba3'),mid=hex('#6db8d6'),hi=hex('#dff8ff')
  return paintPixels(size,(_x,_y,u,v,d,i)=>{
    const streaky=pFbm(u*1.8,v*0.25,14,4,seed)
    const froth=pFbm(u,v,10,3,seed+77)
    const ribbon=0.5+0.5*Math.sin(u*Math.PI*14+pNoise(u,v,6,6,seed+13)*2.2)
    let col=mixRGB(deep,mid,Math.min(1,streaky*0.85+ribbon*0.3))
    const crest=Math.max(0,(streaky*0.6+froth*0.4-0.55)*2.6)
    col=mixRGB(col,hi,Math.min(0.9,crest))
    setPx(d,i,col[0],col[1],col[2])
  })
}

// --- 8. Brushed riveted metal plates / tarmac / caution ---
function realSteel(size:number,tones:string[],seamHex:string,seed:number){
  const pal=tones.map(hex),seam=hex(seamHex)
  return paintPixels(size,(_x,_y,u,v,d,i)=>{
    const rows=4,cols=2
    const ry=v*rows,rIdx=Math.floor(ry)%rows,fy=ry-Math.floor(ry)
    const rx=((u+(rIdx%2?0.5/cols:0))%1)*cols,cIdx=Math.floor(rx)%cols,fx=rx-Math.floor(rx)
    const edge=Math.min(fx,1-fx,fy*0.7,(1-fy)*0.7)
    const brush=pNoise(u,v,3,80,seed+19)
    const grime=pFbm(u,v,8,3,seed+57)
    if(edge<0.032){
      const sc=mulRGB(seam,0.72+grime*0.32)
      setPx(d,i,sc[0],sc[1],sc[2]);return
    }
    const base=pal[Math.floor(phash(cIdx,rIdx,cols,rows,seed+103)*pal.length)%pal.length]
    const bevel=(fy<0.12||fx<0.08?0.08:0)-(fy>0.88||fx>0.92?0.09:0)
    let col=mulRGB(base,0.88+brush*0.14+(grime-0.5)*0.16+bevel)
    const oxide=Math.max(0,(grime-.52)*3.4)*(1-Math.min(1,edge*7))
    col=mixRGB(col,[118,72,45],oxide*.65)
    // Domed corner rivets
    const rxD=Math.min(Math.abs(fx-0.09),Math.abs(fx-0.91))
    const ryD=Math.min(Math.abs(fy-0.16),Math.abs(fy-0.84))
    const rDist=Math.hypot(rxD*2,ryD)
    if(rDist<0.055)col=rDist<0.025?mulRGB(base,1.28):mulRGB(seam,0.65)
    setPx(d,i,col[0],col[1],col[2])
  })
}

// --- 9. Woven linen / velvet textiles (awnings, banners, cape, rug) ---
function realAwning(size:number,aHex:string,bHex:string,seed:number){
  const a=hex(aHex),b=hex(bHex)
  return paintPixels(size,(_x,_y,u,v,d,i)=>{
    const stripe=Math.floor(u*8)%2===0?a:b
    const warp=Math.sin(u*size*1.4)*0.045
    const weft=Math.sin(v*size*1.4)*0.045
    const fold=Math.sin(u*Math.PI*8)*0.06
    const n=pNoise(u,v,12,12,seed)
    const scalloped=v<0.86||(Math.sin(((u*8)%1)*Math.PI)>=(v-0.86)/0.14)
    if(!scalloped){setPx(d,i,stripe[0],stripe[1],stripe[2],0);return}
    const stitch=Math.abs(v-0.83)<0.012?0.80:1.0
    const col=mulRGB(stripe,(0.92+warp+weft+fold+(n-0.5)*0.08)*stitch)
    setPx(d,i,col[0],col[1],col[2],255)
  })
}

function realBanner(size:number,primary:string,shadow:string,trim:string){
  const [canvas,ctx]=makeCanvas(size)
  const img=ctx.createImageData(size,size),d=img.data
  const pr=hex(primary),sh=hex(shadow),tr=hex(trim)
  for(let y=0;y<size;y++){
    const v=(y+0.5)/size
    for(let x=0;x<size;x++){
      const u=(x+0.5)/size,i=(y*size+x)*4
      const inBody=u>=0.15&&u<=0.85
      const swallow=v>0.78&&(Math.abs(u-0.5)<(v-0.78)*1.55)
      if(!inBody||swallow){setPx(d,i,pr[0],pr[1],pr[2],0);continue}
      const warp=Math.sin(u*size*1.6)*0.04+Math.sin(v*size*1.6)*0.04
      const drape=Math.sin(u*Math.PI*5)*0.08
      const base=u<0.28?mixRGB(sh,pr,(u-0.15)/0.13):pr
      let col=mulRGB(base,0.94+warp+drape)
      if(v<0.06){col=hex('#3e2a29')}
      else if(Math.abs(u-0.19)<0.018||Math.abs(u-0.81)<0.018)col=tr
      else{
        const md=Math.abs(u-0.5)/0.20+Math.abs(v-0.41)/0.23
        if((md>0.76&&md<1.0)||md<0.28)col=tr
        else if(Math.abs(u-0.5)<0.02&&v>0.16&&v<0.68)col=tr
      }
      setPx(d,i,col[0],col[1],col[2],255)
    }
  }
  ctx.putImageData(img,0,0)
  return canvas
}

function realCapeBack(size:number){
  const pr=hex('#613885'),sh=hex('#432459'),hi=hex('#8858b2'),tr=hex('#dfc4f7')
  return paintPixels(size,(_x,_y,u,v,d,i)=>{
    const warp=Math.sin(u*size*1.4)*0.035+Math.sin(v*size*1.4)*0.035
    const fold=Math.sin(u*Math.PI*7+Math.sin(v*Math.PI*2)*0.45)*0.11
    let col=mixRGB(sh,pr,0.55+fold*2.2)
    col=mixRGB(col,hi,Math.max(0,fold*1.4))
    if(u<0.06||u>0.94||v>0.92&&v<0.97)col=tr
    else if(v>=0.97)col=hex('#2d1940')
    else if(v<0.06)col=hi
    else{
      const md=Math.abs(u-0.5)/0.22+Math.abs(v-0.61)/0.22
      if((md>0.72&&md<1.0)||md<0.26)col=tr
      else if(md<0.72)col=mulRGB(pr,0.88)
      else if(Math.abs(u-0.5)<0.018&&v>0.33&&v<0.86)col=tr
    }
    col=mulRGB(col,0.96+warp)
    setPx(d,i,col[0],col[1],col[2])
  })
}

// --- 10. Hero Door, Arched Leaded Window, Rug, Bookshelf, Crates ---
function realDoor(size:number){
  const wood=realTimber(size,'#6b4432','#3b231b','#9f6f4d',77)
  const ctx=wood.getContext('2d')!
  const s=size/64
  // Stone arch frame
  ctx.fillStyle='#8c7c80';ctx.fillRect(0,0,size,6*s)
  ctx.fillRect(0,0,8*s,size);ctx.fillRect(56*s,0,8*s,size)
  ctx.strokeStyle='#b8a79c';ctx.lineWidth=2*s
  ctx.strokeRect(7*s,5*s,50*s,60*s)
  // Recessed center seam & beveled moldings
  ctx.fillStyle='#2a1a16';ctx.fillRect(31.2*s,6*s,1.6*s,58*s)
  ctx.strokeStyle='#3d2620';ctx.lineWidth=2*s
  ctx.strokeRect(12*s,11*s,16*s,22*s);ctx.strokeRect(36*s,11*s,16*s,22*s)
  ctx.strokeRect(12*s,39*s,16*s,20*s);ctx.strokeRect(36*s,39*s,16*s,20*s)
  // Brushed iron straps + rivets
  for(const y of [20,44]){
    const gr=ctx.createLinearGradient(0,y*s,0,(y+5)*s)
    gr.addColorStop(0,'#5d5669');gr.addColorStop(0.5,'#352f3d');gr.addColorStop(1,'#241f2a')
    ctx.fillStyle=gr;ctx.fillRect(8*s,y*s,48*s,5*s)
    for(const rx of [12,22,42,52]){
      ctx.fillStyle='#9e97ad';ctx.beginPath();ctx.arc(rx*s,(y+2.5)*s,1.3*s,0,Math.PI*2);ctx.fill()
    }
  }
  // Brass ring knocker with subtle shadow
  ctx.fillStyle='#231515';ctx.beginPath();ctx.arc(45*s,36*s,4.2*s,0,Math.PI*2);ctx.fill()
  const br=ctx.createRadialGradient(43.5*s,33.5*s,0.5*s,44*s,34.5*s,4.2*s)
  br.addColorStop(0,'#fff0b5');br.addColorStop(0.5,'#d4a253');br.addColorStop(1,'#7d5326')
  ctx.fillStyle=br;ctx.beginPath();ctx.arc(44*s,34.5*s,4*s,0,Math.PI*2);ctx.fill()
  return wood
}

function realWindow(size:number){
  const [canvas,ctx]=makeCanvas(size)
  const s=size/64
  // Chiseled stone frame
  ctx.drawImage(realAshlar(size,['#9e8f8b','#b8a599','#8a7b79'],'#6d5e5e',181),0,0)
  ctx.fillStyle='#2b2232';ctx.fillRect(8*s,8*s,48*s,48*s)
  // Deep glass pane gradient with warm lower hearth light + cool sky diagonal reflection
  const glass=ctx.createLinearGradient(0,8*s,0,54*s)
  glass.addColorStop(0,'#243550');glass.addColorStop(0.45,'#354c6f');glass.addColorStop(0.75,'#a67b56');glass.addColorStop(1,'#ffd58a')
  ctx.fillStyle=glass;ctx.fillRect(11*s,11*s,42*s,43*s)
  // Subtle sky reflection sheen streak
  ctx.fillStyle='rgba(200,224,250,0.22)'
  ctx.beginPath()
  ctx.moveTo(14*s,11*s);ctx.lineTo(26*s,11*s);ctx.lineTo(11*s,36*s);ctx.lineTo(11*s,22*s);ctx.closePath();ctx.fill()
  // Leaded diamond muntins
  ctx.strokeStyle='rgba(36,28,44,0.72)';ctx.lineWidth=1.4*s
  for(let k=-40;k<80;k+=12){
    ctx.beginPath();ctx.moveTo(k*s,11*s);ctx.lineTo((k+44)*s,54*s);ctx.stroke()
    ctx.beginPath();ctx.moveTo((k+44)*s,11*s);ctx.lineTo(k*s,54*s);ctx.stroke()
  }
  // Timber cross mullions & stone sill
  ctx.fillStyle='#261e2e';ctx.fillRect(30.5*s,8*s,3*s,48*s);ctx.fillRect(8*s,30*s,48*s,3.2*s)
  const sill=ctx.createLinearGradient(0,53*s,0,61*s)
  sill.addColorStop(0,'#faf0de');sill.addColorStop(0.45,'#d4beaa');sill.addColorStop(1,'#7c6c6c')
  ctx.fillStyle=sill;ctx.fillRect(6*s,53*s,52*s,8*s)
  return canvas
}

// --- 11. Crisp cutout veined leaf & petal clusters (zero blurry blobs, clean alpha) ---
function realFoliage(size:number,palette:string[],seed:number,blossom=false){
  const [canvas,ctx]=makeCanvas(size)
  const r=rand(seed)
  ctx.clearRect(0,0,size,size)
  const s=size/64
  const leafCount=blossom?245:340
  for(let i=0;i<leafCount;i++){
    const a=r(Math.PI*2),rad=Math.pow(r(),0.58)*24.5*s
    const x=32*s+Math.cos(a)*rad,y=32*s+Math.sin(a)*rad*0.92
    const t=Math.max(0,Math.min(1,((32*s-y)/(46*s)+0.52)*0.82+(rad/(28*s))*0.18+r(0.26)-0.12))
    const col=palette[Math.min(palette.length-1,Math.floor(t*palette.length))]
    const hi=palette[Math.min(palette.length-1,Math.floor(t*palette.length)+1)]
    ctx.save()
    ctx.translate(x,y);ctx.rotate(a+r(1.6)-0.8)
    if(blossom){
      const pr=(1.4+r(1.3))*s
      ctx.fillStyle=col
      for(let p=0;p<5;p++){
        const pa=p*Math.PI*2/5
        ctx.beginPath()
        ctx.ellipse(Math.cos(pa)*pr*0.62,Math.sin(pa)*pr*0.62,pr*0.62,pr*0.42,pa,0,Math.PI*2)
        ctx.fill()
      }
      ctx.fillStyle=r()<0.30?'#fff3c4':hi
      ctx.beginPath();ctx.arc(0,0,pr*0.30,0,Math.PI*2);ctx.fill()
    }else{
      const lw=(2.1+r(1.6))*s,lh=(1.2+r(0.85))*s
      ctx.fillStyle=col
      ctx.beginPath();ctx.ellipse(0,0,lw,lh,0,0,Math.PI*2);ctx.fill()
      ctx.strokeStyle=hi;ctx.globalAlpha=0.52;ctx.lineWidth=0.55*s
      ctx.beginPath();ctx.moveTo(-lw*0.72,0);ctx.lineTo(lw*0.72,0);ctx.stroke()
    }
    ctx.restore()
  }
  return canvas
}

function realFlowers(size:number,leaf:string,hiLeaf:string,petalA:string,petalB:string,seed:number){
  const [canvas,ctx]=makeCanvas(size)
  const r=rand(seed),s=size/64
  ctx.clearRect(0,0,size,size)
  for(let x=4;x<60;x+=4.5){
    const h=(14+r(20))*s,bx=x*s
    ctx.strokeStyle=r()<0.5?leaf:hiLeaf;ctx.lineWidth=2.2*s
    ctx.beginPath();ctx.moveTo(bx,size);ctx.quadraticCurveTo(bx+(r()-0.5)*4*s,size-h*0.6,bx+(r()-0.5)*6*s,size-h);ctx.stroke()
    if(r()<0.82){
      const fy=size-h,fc=r()<0.55?petalA:petalB,pr=(2.8+r(1.5))*s
      ctx.fillStyle=fc
      for(let p=0;p<5;p++){
        const pa=p*Math.PI*2/5+r(0.4)
        ctx.beginPath();ctx.arc(bx+Math.cos(pa)*pr*0.65,fy+Math.sin(pa)*pr*0.65,pr*0.58,0,Math.PI*2);ctx.fill()
      }
      ctx.fillStyle='#fff4b8';ctx.beginPath();ctx.arc(bx,fy,pr*0.36,0,Math.PI*2);ctx.fill()
    }
  }
  return canvas
}

function realRug(size:number){
  const cr=hex('#69354d'),gd=hex('#e5be7e'),dk=hex('#4f263e'),tl=hex('#438496')
  return paintPixels(size,(_x,_y,u,v,d,i)=>{
    const warp=Math.sin(u*size*2.2)*0.055+Math.sin(v*size*2.2)*0.055
    const b=Math.min(u,1-u,v,1-v)
    let col=cr
    if(b<0.05)col=dk
    else if(b<0.10)col=gd
    else if(b<0.17)col=dk
    else{
      const md=Math.abs(u-0.5)+Math.abs(v-0.5)
      if(md<0.16)col=tl
      else if(md<0.24)col=gd
      else if(md<0.31)col=dk
    }
    col=mulRGB(col,0.95+warp)
    setPx(d,i,col[0],col[1],col[2])
  })
}

function realBookshelf(size:number){
  const [canvas,ctx]=makeCanvas(size)
  const r=rand(211),s=size/64
  ctx.fillStyle='#2a1a1d';ctx.fillRect(0,0,size,size)
  for(let y=0;y<64;y+=16){
    const sh=ctx.createLinearGradient(0,(y+12)*s,0,(y+16)*s)
    sh.addColorStop(0,'#b8825b');sh.addColorStop(0.6,'#7a4c36');sh.addColorStop(1,'#3e241b')
    ctx.fillStyle=sh;ctx.fillRect(0,(y+12.5)*s,size,3.5*s)
    for(let x=2;x<60;x+=4.5){
      const bh=(8+r(4.5))*s,bw=(3.4+r(0.9))*s
      const cols=['#7d3c5b','#365270','#4c7560','#aa6545','#886699','#5d4658']
      ctx.fillStyle=cols[Math.floor(r(cols.length))]
      ctx.fillRect(x*s,(y+12.5)*s-bh,bw,bh)
      ctx.fillStyle='rgba(255,255,255,0.12)';ctx.fillRect(x*s,(y+12.5)*s-bh,bw*0.28,bh)
      ctx.fillStyle='#e5c176';ctx.fillRect(x*s,(y+14.5)*s-bh,bw,0.9*s)
      ctx.fillRect(x*s,(y+10.5)*s,bw,0.7*s)
    }
  }
  return canvas
}

function realCrateGoods(size:number,kind:'apple'|'bread'|'cloth'){
  const base=realTimber(size,'#6d432e','#3b2116','#9e6a46',kind==='apple'?19:kind==='bread'?29:37)
  const ctx=base.getContext('2d')!,r=rand(kind==='apple'?19:kind==='bread'?29:37),s=size/64
  ctx.fillStyle='#3d2318';ctx.fillRect(4*s,4*s,56*s,56*s)
  if(kind==='apple'){
    for(let y=10;y<58;y+=9.5)for(let x=10;x<58;x+=9.5){
      const g=ctx.createRadialGradient((x-1.5)*s,(y-1.5)*s,0.5*s,x*s,y*s,4.4*s)
      g.addColorStop(0,'#ff8c75');g.addColorStop(0.35,r()<0.25?'#a3272b':'#cf3937');g.addColorStop(1,'#5e1418')
      ctx.fillStyle=g;ctx.beginPath();ctx.arc(x*s,y*s,4.2*s,0,Math.PI*2);ctx.fill()
    }
  }else if(kind==='bread'){
    for(let y=8;y<56;y+=14)for(let x=7;x<56;x+=16.5){
      const g=ctx.createLinearGradient(x*s,y*s,x*s,(y+10)*s)
      g.addColorStop(0,'#f4c97e');g.addColorStop(0.55,'#c7823e');g.addColorStop(1,'#7d4420')
      ctx.fillStyle=g;ctx.beginPath();ctx.roundRect(x*s,y*s,13.5*s,9.5*s,3*s);ctx.fill()
      ctx.strokeStyle='#6e3c1b';ctx.lineWidth=1*s
      ctx.beginPath();ctx.moveTo((x+3)*s,(y+2)*s);ctx.lineTo((x+9)*s,(y+7)*s);ctx.stroke()
    }
  }else{
    const cols=['#9e4c70','#4c8a91','#d4a254','#7c5da6']
    for(let y=6;y<58;y+=12){
      const g=ctx.createLinearGradient(0,y*s,0,(y+10)*s)
      g.addColorStop(0,'#ffffff38');g.addColorStop(0.5,'#00000000');g.addColorStop(1,'#00000040')
      ctx.fillStyle=cols[(y/12)%cols.length];ctx.fillRect(5*s,y*s,54*s,10*s)
      ctx.fillStyle=g;ctx.fillRect(5*s,y*s,54*s,10*s)
    }
  }
  return base
}

// Only grass and paving vary by planet. Retain one quality level of common canvases.
let shared:{quality:number;bank:Record<TexKey,HTMLCanvasElement>}|undefined
export function buildRealisticBank(region:Region,quality=2):Record<TexKey,HTMLCanvasElement>{
  // Power-of-two resolutions required for WebGL 1 mipmap generation!
  const hero=quality<=0?128:quality===1?256:512
  const mid=quality<=0?128:256
  const prop=quality<=0?64:quality===1?128:256

  const cobbleTones=region==='veyra'?['#c48e76','#b87f6d','#cf9b82','#b37868']
    :region==='thalos'?['#7b98ad','#8faec0','#6f8ca3','#a2c0cf']
    :region==='neris'?['#697282','#757f91','#5c6575','#818b9c']
    :region==='port'?['#544f5e','#4a4554','#615a6a','#45404f']
    :['#b5a8a1','#c0b3a3','#b5aaa1','#c8b9ae','#aa9ca0','#c9bbaa']
  const grassTones=region==='veyra'?['#5c353a','#7d4949','#9c5e50','#b87559']
    :region==='thalos'?['#456982','#5c849c','#7ea4b8','#b8d8e6']
    :region==='neris'?['#2c3342','#394254','#465063','#566075']
    :region==='port'?['#282433','#342f40','#403b4f','#4c465c']
    :['#3f512e','#5c6f33','#738740','#94a652','#b3bb62']
  const cobbleMortar=region==='aven'?'#6e6463':region==='thalos'?'#425b6e':region==='veyra'?'#5e3431':region==='neris'?'#2b313e':'#23212e'

  const ground={
    cobble:realCobble(hero,cobbleTones,cobbleMortar,'#586e34',17,region==='aven'),
    grass:realGrass(hero,grassTones,region==='aven'?'#f7e088':'#d4e4f2',region==='aven'?'#c98ce0':'#ffa07a',23,region==='aven'),
  }
  if(shared?.quality===quality)return {...shared.bank,...ground}
  const bank={
    ...ground,
    ashlar:realAshlar(hero,['#b3a098','#bfa99d','#a8948c','#c7b2a4','#9c8a84'],'#6f6160',41),
    slate:realShingles(mid,['#4d546e','#575e78','#636b84','#464b64'],'#2f2e40','#6e7a5a',59),
    tealRoof:realShingles(mid,['#2f5663','#3f6978','#4e7d8a','#264552'],'#192b33','#6d8f7e',61),
    clayRoof:realShingles(mid,['#8d463f','#a3574a','#b86953','#7a3b37'],'#421d1d','#8f8c54',67),
    timber:realTimber(hero,'#764c38','#3d221a','#ad7a56',71),
    doorWood:realDoor(prop),
    windowLit:realWindow(prop),
    cliff:realCliff(mid,89),
    water:realWater(hero,101),
    waterfall:realWaterfall(mid,107),
    bannerPurple:realBanner(prop,'#6e4290','#43235d','#e3c7f8'),
    bannerRose:realBanner(prop,'#8f3b58','#551e34','#f5da9f'),
    awningAmber:realAwning(prop,'#ab6336','#dfd0be',113),
    awningTeal:realAwning(prop,'#367674','#d8e0de',119),
    awningRose:realAwning(prop,'#9c4459','#e3d3d6',121),
    awningPlum:realAwning(prop,'#73467a','#ded3e0',127),
    awningViolet:realAwning(prop,'#55477e','#dad3e6',129),
    foliageBlossom:realFoliage(prop,['#4a284c','#733c70','#9c5499','#c974c4','#e89ee0','#ffd1f5'],131,true),
    foliageWisteria:realFoliage(prop,['#3e284d','#633f7d','#885aa8','#ae7fd1','#d2a6ed','#f2d8ff'],137,true),
    foliageGreen:realFoliage(prop,['#1f3028','#2f4b35','#456b3c','#658b43','#8eaf53','#bdd46e'],139,false),
    foliageCypress:realFoliage(prop,['#152328','#1e3737','#2a5045','#3b6950','#5a885b','#8aa665'],143,false),
    flowerBed:realFlowers(prop,'#36502a','#658438','#f5e68c','#d998e8',149),
    mossPatch:realFlowers(prop,'#37522c','#6e903d','#fff0b8','#c4d665',151),
    capeBack:realCapeBack(prop),
    floorParquet:realTimber(mid,'#745044','#402821','#ab7e63',163),
    floorOps:realSteel(mid,['#2e3c54','#384966','#27344a'],'#1a2233',167),
    wallRoom:realAshlar(mid,['#4a3b52','#57455f','#403247'],'#261d2e',173),
    rug:realRug(prop),
    bookshelf:realBookshelf(prop),
    stoneCap:realAshlar(mid,['#cec0b4','#dbccc0','#c2b4a8'],'#80716c',181),
    crateApple:realCrateGoods(prop,'apple'),
    crateBread:realCrateGoods(prop,'bread'),
    crateCloth:realCrateGoods(prop,'cloth'),
    steelPlate:realSteel(mid,['#5a6578','#677387','#4e5869'],'#252b36',223),
    snowGround:realGrass(mid,['#6287a0','#7ea4b8','#9ec2d4','#d6ecf5'],'#e8fbff','#8bd4f2',227,false),
    sandGround:realGrass(mid,['#6d3f44','#8a514c','#ad6b59','#cf8e6e'],'#f5aa89','#ffd894',229,false),
    tarmac:realSteel(mid,['#3e3a4a','#474354','#353140'],'#1f1b26',233),
    caution:paintPixels(prop,(_x,_y,u,v,d,i)=>{
      const stripe=((u+v)*6)%1<0.5
      const wear=pNoise(u,v,20,20,241)
      const col=mulRGB(stripe?hex('#e0a04c'):hex('#262130'),0.88+wear*0.24)
      setPx(d,i,col[0],col[1],col[2])
    })
  }
  shared={quality,bank}
  return bank
}
