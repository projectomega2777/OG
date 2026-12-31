// Real low-poly pixel-textured 3D geometry builder driven directly by OG's World data.
// Zero separate collision or map data: every building, road, bridge, river, cliff, stall,
// lamp, wall, tree and room comes straight from World.
import {rooms,entrance,furnish,drawStairs} from './rooms3d.ts'
import {type World,type Prop,halfBridge} from './world.ts'
import type {TexKey} from './textures3d.ts'
import {rand,pen} from './paint.ts'
import {crownSize} from './avenArt.ts'

// Interleaved vertex format: [x, y, z, nx, ny, nz, u, v, r, g, b] = 11 floats
export const VSTRIDE=11

export interface ChunkMesh {
  cx:number; cz:number; minX:number; minZ:number; maxX:number; maxZ:number
  batches:Map<TexKey,Float32Array>
  emissive:Float32Array
  water:Float32Array
  waterfall:Float32Array
  terrain:Float32Array
}
export interface WorldMesh {
  batches:Map<TexKey,Float32Array>
  emissive:Float32Array
  water:Float32Array
  waterfall:Float32Array
  roadMask:HTMLCanvasElement
  terrain:Float32Array
  chunks:ChunkMesh[]
  isRoom:boolean
  w:number;h:number
}

type RGB=[number,number,number]
const WHITE:RGB=[1,1,1]

export class Buf {
  data:number[]=[]
  push(x:number,y:number,z:number,nx:number,ny:number,nz:number,u:number,v:number,c:RGB=WHITE){
    this.data.push(x,y,z,nx,ny,nz,u,v,c[0],c[1],c[2])
  }
  quad(
    ax:number,ay:number,az:number,
    bx:number,by:number,bz:number,
    cx:number,cy:number,cz:number,
    dx:number,dy:number,dz:number,
    u0=0,v0=0,u1=1,v1=1,c:RGB=WHITE,cBottom?:RGB
  ){
    // Compute outward normal from (B - A) x (C - A)
    const ux=bx-ax,uy=by-ay,uz=bz-az
    const vx=cx-ax,vy=cy-ay,vz=cz-az
    let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx
    const l=Math.hypot(nx,ny,nz)||1
    nx/=l;ny/=l;nz/=l
    const cb=cBottom||c
    this.push(ax,ay,az,nx,ny,nz,u0,v0,cb)
    this.push(bx,by,bz,nx,ny,nz,u1,v0,cb)
    this.push(cx,cy,cz,nx,ny,nz,u1,v1,c)
    this.push(ax,ay,az,nx,ny,nz,u0,v0,cb)
    this.push(cx,cy,cz,nx,ny,nz,u1,v1,c)
    this.push(dx,dy,dz,nx,ny,nz,u0,v1,c)
  }
  tri(
    ax:number,ay:number,az:number,
    bx:number,by:number,bz:number,
    cx:number,cy:number,cz:number,
    u0=0,v0=0,u1=1,v1=0,u2=.5,v2=1,col:RGB=WHITE
  ){
    const ux=bx-ax,uy=by-ay,uz=bz-az
    const vx=cx-ax,vy=cy-ay,vz=cz-az
    let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx
    const l=Math.hypot(nx,ny,nz)||1
    nx/=l;ny/=l;nz/=l
    this.push(ax,ay,az,nx,ny,nz,u0,v0,col)
    this.push(bx,by,bz,nx,ny,nz,u1,v1,col)
    this.push(cx,cy,cz,nx,ny,nz,u2,v2,col)
  }
  box(
    x:number,y0:number,z:number,w:number,h:number,d:number,
    tile=48,c:RGB=WHITE,aoBottom=0.78,skipBottom=true,skipTop=false
  ){
    const x0=x-w/2,x1=x+w/2,z0=z-d/2,z1=z+d/2,y1=y0+h
    const cb:RGB=[c[0]*aoBottom,c[1]*aoBottom,c[2]*aoBottom]
    const uw=w/tile,ud=d/tile,vh=h/tile
    // Front (+Z south)
    this.quad(x0,y0,z1, x1,y0,z1, x1,y1,z1, x0,y1,z1, 0,vh,uw,0,c,cb)
    // Back (-Z north)
    this.quad(x1,y0,z0, x0,y0,z0, x0,y1,z0, x1,y1,z0, 0,vh,uw,0,c,cb)
    // Right (+X east)
    this.quad(x1,y0,z1, x1,y0,z0, x1,y1,z0, x1,y1,z1, 0,vh,ud,0,c,cb)
    // Left (-X west)
    this.quad(x0,y0,z0, x0,y0,z1, x0,y1,z1, x0,y1,z0, 0,vh,ud,0,c,cb)
    // Top (+Y)
    if(!skipTop)this.quad(x0,y1,z1, x1,y1,z1, x1,y1,z0, x0,y1,z0, 0,0,uw,ud,c,c)
    // Bottom (-Y)
    if(!skipBottom)this.quad(x0,y0,z0, x1,y0,z0, x1,y0,z1, x0,y0,z1, 0,0,uw,ud,cb,cb)
  }
  boxExactUV(
    x:number,y0:number,z:number,w:number,h:number,d:number,
    c:RGB=WHITE,aoBottom=0.82
  ){
    const x0=x-w/2,x1=x+w/2,z0=z-d/2,z1=z+d/2,y1=y0+h
    const cb:RGB=[c[0]*aoBottom,c[1]*aoBottom,c[2]*aoBottom]
    this.quad(x0,y0,z1, x1,y0,z1, x1,y1,z1, x0,y1,z1, 0,1,1,0,c,cb)
    this.quad(x1,y0,z0, x0,y0,z0, x0,y1,z0, x1,y1,z0, 0,1,1,0,c,cb)
    this.quad(x1,y0,z1, x1,y0,z0, x1,y1,z0, x1,y1,z1, 0,1,1,0,c,cb)
    this.quad(x0,y0,z0, x0,y0,z1, x0,y1,z1, x0,y1,z0, 0,1,1,0,c,cb)
    this.quad(x0,y1,z1, x1,y1,z1, x1,y1,z0, x0,y1,z0, 0,0,1,1,c,c)
  }
  // Vertical double-sided card (for hanging banners, foliage sprays, flower tufts).
  card(
    cx:number,y0:number,cz:number,w:number,h:number,angleY:number,
    c:RGB=WHITE,tiltX=0,cBottom?:RGB
  ){
    const cs=Math.cos(angleY),sn=Math.sin(angleY)
    const hw=w*.5,dx=cs*hw,dz=-sn*hw
    const tx=sn*Math.sin(tiltX)*h,tz=cs*Math.sin(tiltX)*h,ty=Math.cos(tiltX)*h
    const cb=cBottom||c
    // Front
    this.quad(
      cx-dx,y0,cz-dz, cx+dx,y0,cz+dz,
      cx+dx+tx,y0+ty,cz+dz+tz, cx-dx+tx,y0+ty,cz-dz+tz,
      0,1,1,0,c,cb
    )
    // Culling is off and the foliage shader uses two-sided light.
  }
  // Pitched gable roof with overhanging eaves + front/back triangular masonry gables.
  pitchedRoof(
    x:number,yBase:number,z:number,w:number,d:number,ridgeH:number,overhang:number,
    tile:number,roofCol:RGB,gableBuf:Buf
  ){
    const hw=w/2+overhang,hd=d/2+overhang
    const x0=x-hw,x1=x+hw,z0=z-hd,z1=z+hd,yt=yBase+ridgeH
    const slope=Math.hypot(hd,ridgeH)
    const uw=(x1-x0)/tile,vs=slope/tile
    const shade:RGB=[roofCol[0]*.84,roofCol[1]*.84,roofCol[2]*.84]
    // South slope (+Z)
    this.quad(x0,yBase,z1, x1,yBase,z1, x1,yt,z, x0,yt,z, 0,vs,uw,0,roofCol,shade)
    // North slope (-Z)
    this.quad(x1,yBase,z0, x0,yBase,z0, x0,yt,z, x1,yt,z, 0,vs,uw,0,roofCol,shade)
    // Gable end triangles (masonry stone)
    const gx0=x-w/2,gx1=x+w/2,gz0=z-d/2,gz1=z+d/2
    gableBuf.tri(gx1,yBase,gz0, gx1,yBase,gz1, gx1,yt,z, 0,1,d/tile,1,d/(tile*2),0,WHITE)
    gableBuf.tri(gx0,yBase,gz1, gx0,yBase,gz0, gx0,yt,z, 0,1,d/tile,1,d/(tile*2),0,WHITE)
    // Under-eave soffit strips
    this.quad(x0,yBase,z0, x1,yBase,z0, x1,yBase,z1, x0,yBase,z1, 0,0,uw,1,shade,shade)
  }
  // Hipped slate roof (for grand manor & large civic halls)
  hippedRoof(x:number,yBase:number,z:number,w:number,d:number,ridgeH:number,overhang:number,inset:number,tile:number,col:RGB=WHITE){
    const hw=w/2+overhang,hd=d/2+overhang
    const x0=x-hw,x1=x+hw,z0=z-hd,z1=z+hd,yt=yBase+ridgeH
    const rx0=Math.min(x-2,x0+inset),rx1=Math.max(x+2,x1-inset)
    const s=Math.hypot(hd,ridgeH)/tile
    const dark:RGB=[col[0]*.80,col[1]*.80,col[2]*.80]
    this.quad(x0,yBase,z1, x1,yBase,z1, rx1,yt,z, rx0,yt,z, 0,s,(x1-x0)/tile,0,col,dark)
    this.quad(x1,yBase,z0, x0,yBase,z0, rx0,yt,z, rx1,yt,z, 0,s,(x1-x0)/tile,0,col,dark)
    this.tri(x1,yBase,z1, x1,yBase,z0, rx1,yt,z, 0,s,(z1-z0)/tile,s,(z1-z0)/(tile*2),0,col)
    this.tri(x0,yBase,z0, x0,yBase,z1, rx0,yt,z, 0,s,(z1-z0)/tile,s,(z1-z0)/(tile*2),0,col)
    // Soffit underside
    this.quad(x0,yBase,z0, x1,yBase,z0, x1,yBase,z1, x0,yBase,z1, 0,0,1,1,dark,dark)
  }
  cylinder(x:number,y0:number,z:number,rBot:number,rTop:number,h:number,seg:number,tile=40,c:RGB=WHITE,capTop=true){
    const y1=y0+h
    for(let i=0;i<seg;i++){
      const a0=(i/seg)*Math.PI*2,a1=((i+1)/seg)*Math.PI*2
      const c0=Math.cos(a0),s0=Math.sin(a0),c1=Math.cos(a1),s1=Math.sin(a1)
      const u0=(i/seg)*(rBot*6.28/tile),u1=((i+1)/seg)*(rBot*6.28/tile)
      this.quad(
        x+c0*rBot,y0,z+s0*rBot, x+c1*rBot,y0,z+s1*rBot,
        x+c1*rTop,y1,z+s1*rTop, x+c0*rTop,y1,z+s0*rTop,
        u0,h/tile,u1,0,c,[c[0]*.84,c[1]*.84,c[2]*.84]
      )
      if(capTop&&rTop>0.5){
        this.tri(x,y1,z, x+c1*rTop,y1,z+s1*rTop, x+c0*rTop,y1,z+s0*rTop, .5,.5, 1,0, 0,0, c)
      }
    }
  }
  dome(x:number,y0:number,z:number,radius:number,h:number,seg=10,rings=4,c:RGB=WHITE){
    for(let r=0;r<rings;r++){
      const t0=(r/rings)*Math.PI*.5,t1=((r+1)/rings)*Math.PI*.5
      const r0=Math.cos(t0)*radius,r1=Math.cos(t1)*radius
      const yy0=y0+Math.sin(t0)*h,yy1=y0+Math.sin(t1)*h
      for(let i=0;i<seg;i++){
        const a0=(i/seg)*Math.PI*2,a1=((i+1)/seg)*Math.PI*2
        const shade=0.82+0.18*(r/rings)
        const col:RGB=[c[0]*shade,c[1]*shade,c[2]*shade]
        this.quad(
          x+Math.cos(a0)*r0,yy0,z+Math.sin(a0)*r0,
          x+Math.cos(a1)*r0,yy0,z+Math.sin(a1)*r0,
          x+Math.cos(a1)*r1,yy1,z+Math.sin(a1)*r1,
          x+Math.cos(a0)*r1,yy1,z+Math.sin(a0)*r1,
          i/seg*2,1-r/rings,(i+1)/seg*2,1-(r+1)/rings,col,col
        )
      }
    }
  }
  toArray(){return new Float32Array(this.data)}
}

function buildRoadMask(m:World):HTMLCanvasElement{
  const scale=m.w>2400?6:4
  const mw=Math.ceil(m.w/scale),mh=Math.ceil(m.h/scale)
  const c=pen(mw,mh)
  c.fillStyle='#000'
  c.fillRect(0,0,mw,mh)
  c.save()
  c.scale(1/scale,1/scale)
  // Red channel = cobblestone road/plaza mask
  c.strokeStyle='#ff0000';c.fillStyle='#ff0000'
  c.lineCap='round';c.lineJoin='round'
  for(const road of m.roads){
    c.beginPath();c.lineWidth=road.width
    for(const [x,y] of road.points)c.lineTo(x,y)
    c.stroke()
  }
  for(const [x,y] of m.rings){
    c.beginPath()
    c.ellipse(x,y,x>1200?184:115,x>1200?135:85,0,0,Math.PI*2)
    c.fill()
  }
  // Soft cobblestone apron around houses and plazas
  for(const o of m.props){
    if(o.kind==='house'){
      c.fillRect(o.x-o.w*.56,o.y-4,o.w*1.12,34)
    }else if(o.kind==='fountain'){
      c.beginPath();c.ellipse(o.x,o.y-o.h*.5,o.w*.9,o.w*.75,0,0,Math.PI*2);c.fill()
    }
  }
  // Subtle green channel = discovery/landmark stone pads & ring highlights
  c.fillStyle='#ff9900'
  for(const f of m.finds){
    c.beginPath();c.ellipse(f.x,f.y,36,36,0,0,Math.PI*2);c.fill()
  }
  // Blue stores static contact occlusion plus penumbrae cast northeast
  // of each footprint's center line, away from the common western key.
  c.globalCompositeOperation='lighter'
  for(const o of m.props){
    const tree=o.kind==='tree'||o.kind==='pine',house=o.kind==='house'
    const x=o.x,z=o.y-o.h*.5
    const span=tree?Math.max(26,o.w*1.5):house?46:o.kind==='lamp'?24:12
    for(let i=0;i<5;i++){
      const pad=i*2
      c.fillStyle='#00001c'
      if(tree){
        c.beginPath()
        c.ellipse(x+span*.45,z-span*.36,span*.72+pad,span*.6+pad,0,0,2*Math.PI)
        c.fill()
      }else{
        c.fillRect(x-o.w/2-pad,z-o.h/2-span*.66-pad,o.w+span+2*pad,o.h+span*.66+2*pad)
      }
    }
    c.fillStyle='#000041'
    c.fillRect(x-o.w*.52-2,o.y-o.h-3,o.w*1.04+4,o.h+6)
  }
  c.restore()
  return c.canvas
}

function addLamp(x:number,y:number,z:number,timber:Buf,cap:Buf,emissive:Buf,h=46){
  // Stone pedestal base + slender iron post + scrolled crossarm + glowing warm lantern housing
  cap.box(x,y,z,8,6,8,20,[.86,.82,.84])
  cap.box(x,y+6,z,3.2,h-6,3.2,24,[.24,.22,.28])
  cap.box(x,y+h-6,z+5,2.4,2.4,10,20,[.24,.22,.28])
  // Lantern cage hanging under arm
  emissive.boxExactUV(x,y+h-15,z+8,6.5,8,6.5,[1,.82,.42],0.95)
  cap.box(x,y+h-7,z+8,9,2.8,9,18,[.22,.20,.26])
  cap.box(x,y+h-4.5,z+8,4.5,2.5,4.5,18,[.24,.22,.28])
  cap.box(x,y+h-16.5,z+8,7.5,2,7.5,18,[.22,.20,.26])
  for(const dx of [-3,3])for(const dz of [-3,3])
    timber.box(x+dx,y+h-15,z+8+dz,.85,8,.85,12,[.46,.42,.42])
  cap.box(x,y+h-19,z+8,3,3,3,12,[.48,.36,.26])
  cap.box(x,y+h-2,z,4,3,4,14,[.6,.46,.28])
}

function addBanner(x:number,yTop:number,z:number,angleY:number,w:number,h:number,timber:Buf,bannerBuf:Buf){
  const cs=Math.cos(angleY),sn=Math.sin(angleY)
  // Horizontal timber mounting arm sticking out cleanly from wall
  timber.box(x-sn*4,yTop,z-cs*4,w+6,3,3,18,[.46,.30,.24])
  // Hanging cloth banner swaying slightly away from wall
  bannerBuf.card(x+sn*4,yTop-h,z+cs*4,w,h,angleY,WHITE,0.03,[.88,.84,.94])
}

function addTree(
  o:Prop,timber:Buf,foliage:Map<TexKey,Buf>,aven:boolean
){
  const r=rand(o.seed),cx=o.x,cz=o.y-o.h*.5
  if(o.kind==='pine'){
    // Tall slender alpine cypress / pine (moderately taller relative to NICRIS)
    const h=aven?108+Math.floor(r(44)):84+Math.floor(r(38))
    timber.cylinder(cx,0,cz,aven?4.8:4.2,2.2,h*.42,6,28,[.55,.39,.32])
    const fBuf=foliage.get('foliageCypress')!
    timber.cylinder(cx,12,cz,3.4,.7,h-26,5,32,[.62,.58,.57])
    const tiers=aven?9:8
    for(let i=0;i<tiers;i++){
      const frac=i/(tiers-1)
      const yy=14+frac*(h-28)
      const rad=(1-frac*.78)*(aven?25:23)+r(3)
      for(let k=0;k<3;k++){
        const a=r(Math.PI*2)+(k*Math.PI)/3
        const shade=0.78+frac*0.26
        fBuf.card(cx,yy,cz,rad*2.15,rad*2.55+10,a,[shade,shade*1.02,shade],0.16,[shade*.78,shade*.80,shade*.82])
      }
    }
    return
  }
  const size=aven?crownSize(o):30+(o.seed%16)
  const isBlossom=aven&&(o.w===21||o.x===818||o.x===179||o.x===2150||o.seed%7===0)
  const key:TexKey=isBlossom?(o.x%3?'foliageWisteria':'foliageBlossom'):'foliageGreen'
  const fBuf=foliage.get(key)!
  const trunkH=Math.round(size*(.72+r(.32)))
  // Tapered organic bark trunk rising neatly inside the blossom canopy (no floating box stubs!)
  timber.cylinder(cx,0,cz,Math.max(4.8,size*.14),Math.max(2.6,size*.075),trunkH+8,7,28,[.93,.83,.8])
  for(let j=0;j<4;j++){
    const a=1.57*j+r(.7),dx=Math.cos(a)*size*.35,dz=Math.sin(a)*size*.35
    const h=trunkH*(.36+r(.26))
    for(let k=0;k<5;k++){
      const f=k/5
      timber.box(cx+dx*f,h+f*(trunkH-h),cz+dz*f,7-3*f,(trunkH-h)/5+5,7-3*f,28,[.87,.79,.74])
    }
    timber.box(cx+dx*.35,0,cz+dz*.35,7,4+r(4),7,23,[.86,.74,.74])
  }
  // Lush layered intersecting alpha-tested blossom/leaf cards (volumetric from ALL 360°!)
  const clusters=10
  for(let i=0;i<clusters;i++){
    const a=(i/clusters)*Math.PI*2+r(.5)
    const dist=(i<2?0:size*(.24+r(.36)))
    const ox=cx+Math.cos(a)*dist,oz=cz+Math.sin(a)*dist
    const oy=trunkH-14+(i<3?size*.47:r(size*.38))
    const cardW=size*(i<2?1.45:0.98+r(.38))
    const cardH=cardW*0.86
    const lit=1.0+((oy-trunkH)/(size*.8))*0.22
    const col:RGB=[lit,lit,lit]
    fBuf.card(ox,oy,oz,cardW,cardH,a,col,0.08,[lit*.81,lit*.76,lit*.82])
    fBuf.card(ox,oy,oz,cardW,cardH,a+Math.PI*.5,col,-0.08,[lit*.81,lit*.76,lit*.82])
  }
}

function addCommandHQ(o:Prop,get:(k:TexKey)=>Buf,emissive:Buf){
  const ashlar=get('ashlar'),timber=get('timber'),win=get('windowLit'),door=get('doorWood')
  const cap=get('stoneCap'),slate=get('slate'),teal=get('tealRoof')
  const cx=o.x,cz=o.y-o.h*.5,frontZ=o.y,backZ=o.y-o.h,w=o.w,d=o.h
  const wingW=(w-140)/2,wallH=118,centerH=134
  const brass:RGB=[1.08,.84,.48]
  // Broad stepped civic plinth + main masonry block
  cap.box(cx,0,cz,w+18,8,d+16,40,[.89,.85,.88])
  cap.box(cx,8,cz,w+8,4,d+8,36,[.94,.90,.92])
  // Twin 3-story flanking wings
  for(const sx of [-1,1]){
    const wx=cx+sx*(70+wingW/2)
    ashlar.box(wx,12,cz,wingW,wallH-12,d,48,WHITE,0.82)
    for(const fy of [48,84,wallH-2])cap.box(wx,fy,cz,wingW+5,4,d+5,32,[.95,.91,.90])
    for(const qx of [-1,1])for(const qz of [-1,1]){
      cap.box(wx+qx*(wingW/2-3),12,cz+qz*(d/2-3),10,wallH-12,10,28,[.96,.92,.90])
    }
    // Hipped slate wing roofs + chimneys + front dormers
    slate.hippedRoof(wx,wallH,cz,wingW+4,d+6,42,9,24,38)
    ashlar.box(wx+sx*(wingW*.3),wallH+10,cz-8,16,42,16,26)
    cap.box(wx+sx*(wingW*.3),wallH+52,cz-8,20,5,20,20)
    ashlar.box(wx,wallH+10,frontZ-10,24,22,22,28)
    win.quad(wx-7,wallH+13,frontZ+1.6,wx+7,wallH+13,frontZ+1.6,wx+7,wallH+28,frontZ+1.6,wx-7,wallH+28,frontZ+1.6,0,1,1,0)
    slate.pitchedRoof(wx,wallH+31,frontZ-8,28,26,14,4,26,WHITE,ashlar)
    // 3 full stories of arched windows on South, North & outer side walls
    for(const ry of [18,55,90]){
      for(const off of [-wingW*.26,wingW*.26]){
        for(const axis of ['S','N'] as const){
          const wz=axis==='S'?frontZ:backZ,s=axis==='S'?1:-1
          cap.box(wx+off,ry-1,wz+s*1.2,19,2.4,4,26)
          cap.box(wx+off,ry+23,wz+s*1.2,20,2.4,4,26)
          if(axis==='S')win.quad(wx+off-8,ry,wz+.7,wx+off+8,ry,wz+.7,wx+off+8,ry+23,wz+.7,wx+off-8,ry+23,wz+.7,0,1,1,0)
          else win.quad(wx+off+8,ry,wz-.7,wx+off-8,ry,wz-.7,wx+off-8,ry+23,wz-.7,wx+off+8,ry+23,wz-.7,0,1,1,0)
        }
      }
      const ex=wx+sx*(wingW/2)
      if(sx>0)win.quad(ex+.7,ry,cz+8,ex+.7,ry,cz-8,ex+.7,ry+22,cz-8,ex+.7,ry+22,cz+8,0,1,1,0)
      else win.quad(ex-.7,ry,cz-8,ex-.7,ry,cz+8,ex-.7,ry+22,cz+8,ex-.7,ry+22,cz-8,0,1,1,0)
    }
    // Royal banners between wing piers
    addBanner(wx,wallH-6,frontZ+2.6,0,16,38,timber,get('bannerPurple'))
    // Entry flank planters
    cap.box(wx,0,frontZ+7,32,10,10,24,[.90,.86,.86])
    get('flowerBed').card(wx,10,frontZ+7,28,14,0,WHITE,.1)
  }
  // Central monumental pavilion
  ashlar.box(cx,12,cz,144,centerH-12,d+10,48,[1,.98,.96],0.84)
  for(const fy of [48,84,centerH-4])cap.box(cx,fy,cz,150,5,d+16,32,[.96,.92,.90])
  // Grand pillared entrance portico & double arched doors (door contact stays right at frontZ+23!)
  for(const px of [-54,-24,24,54]){
    cap.box(cx+px,0,frontZ+10,10,8,10,24,[.92,.88,.88])
    cap.cylinder(cx+px,8,frontZ+10,4.6,4.2,40,8,28,[.98,.95,.92])
    cap.box(cx+px,48,frontZ+10,11,4,11,22,brass)
  }
  cap.box(cx,52,frontZ+9,126,6,14,28,[.96,.92,.90])
  slate.pitchedRoof(cx,58,frontZ+10,130,20,16,4,28,WHITE,ashlar)
  for(let i=0;i<3;i++)cap.box(cx,0,frontZ+6+i*4.5,64+i*10,(3-i)*1.4,6,28,[.94,.90,.88])
  const dw=38,dh=42
  door.quad(cx-dw/2,4,frontZ+5.8,cx+dw/2,4,frontZ+5.8,cx+dw/2,4+dh,frontZ+5.8,cx-dw/2,4+dh,frontZ+5.8,0,1,1,0,[1.08,1.02,.98])
  cap.box(cx-dw/2-3,4,frontZ+6.2,5,dh+2,4,20,brass)
  cap.box(cx+dw/2+3,4,frontZ+6.2,5,dh+2,4,20,brass)
  cap.box(cx,4+dh+3,frontZ+6.5,dw+12,5,5,20,brass)
  // Upper central arched rose/command windows
  for(const ry of [62,96]){
    for(const ox of [-36,0,36]){
      win.quad(cx+ox-9,ry,frontZ+5.8,cx+ox+9,ry,frontZ+5.8,cx+ox+9,ry+24,frontZ+5.8,cx+ox-9,ry+24,frontZ+5.8,0,1,1,0)
      win.quad(cx+ox+9,ry,backZ-5.8,cx+ox-9,ry,backZ-5.8,cx+ox-9,ry+24,backZ-5.8,cx+ox+9,ry+24,backZ-5.8,0,1,1,0)
    }
  }
  addBanner(cx-64,centerH-8,frontZ+7,0,15,40,timber,get('bannerRose'))
  addBanner(cx+64,centerH-8,frontZ+7,0,15,40,timber,get('bannerRose'))
  // Soaring 3rd-tier octagonal Observatory Rotunda & teal-slate dome + brass beacon spire
  ashlar.cylinder(cx,centerH,cz,54,50,42,10,44,[.96,.94,.96])
  cap.cylinder(cx,centerH+40,cz,58,58,6,10,32,brass)
  for(let k=0;k<8;k++){
    const a=k*Math.PI/4,nx=Math.cos(a),nz=Math.sin(a)
    const rx=cx+nx*52,rz=cz+nz*52,tx=-nz*7,tz=nx*7
    win.quad(rx-tx,centerH+8,rz-tz,rx+tx,centerH+8,rz+tz,rx+tx,centerH+32,rz+tz,rx-tx,centerH+32,rz-tz,0,1,1,0)
  }
  teal.dome(cx,centerH+46,cz,54,44,12,5,[.88,1.0,1.0])
  cap.box(cx,centerH+90,cz,6,22,6,14,brass)
  emissive.box(cx,centerH+112,cz,10,8,10,14,[.46,.98,.98])
}

function addHouse(
  o:Prop,get:(k:TexKey)=>Buf,region:World['region'],emissive?:Buf
){
  if(o.label==='Command HQ'){addCommandHQ(o,get,emissive||get('stoneCap'));return}
  const ashlar=get('ashlar'),timber=get('timber'),win=get('windowLit'),door=get('doorWood')
  const cap=get('stoneCap')
  const {label,w,h:d}=o
  const cx=o.x,cz=o.y-d*.5,frontZ=o.y,backZ=o.y-d
  const estate=label==='Vale Estate',market=label==='Market Hall',command=label==='Command'
  const bakery=label==='Cliff Bakery',tower=label==='Watchtower',obs=label==='Observatory'
  const mill=label==='Windmill',greenhouse=label==='Greenhouse',tavern=label==='East Tavern'
  const chapel=label==='Cliffside Chapel',gatehouse=label==='South Gatehouse',granary=label==='Granary'
  const villa=label==='Orchard Villa',guild=label==='Lantern Guild',books=label==='Bookbindery'
  const big=estate||command||market||obs||greenhouse||tavern||villa||chapel
  const roofKey:TexKey=obs||label==='Courier House'||books||label==='Botanist Lodge'||greenhouse?'tealRoof'
    :bakery||label==='South Lodge'||granary||label==='Tea House'||region==='veyra'?'clayRoof':'slate'
  const roofBuf=get(roofKey)
  const wallH=region==='aven'?(estate?94:big?82:label==='Iris Row'?84:68):(estate?78:big?66:label==='Iris Row'?72:56)
  const stoneTint:RGB=region==='veyra'?[1.06,.86,.78]:region==='thalos'?[.84,.95,1.04]:region==='neris'?[.76,.80,.88]:WHITE

  // Grounded stone plinth & foundation
  cap.box(cx,0,cz,w+8,6,d+8,36,[.86,.82,.84])
  // Main stone masonry block
  ashlar.box(cx,6,cz,w,wallH-6,d,48,stoneTint,0.80)
  // Corner stone quoins & horizontal cornice belt
  for(const sx of [-1,1])for(const sz of [-1,1]){
    cap.box(cx+sx*(w/2-2),6,cz+sz*(d/2-2),9,wallH-6,9,28,[.96,.92,.90])
  }
  cap.box(cx,wallH-3,cz,w+6,4.5,d+6,32,[.94,.88,.86])
  cap.box(cx,Math.round(wallH*.5),cz,w+3,3,d+3,32,[.92,.88,.86])

  // Front stone step flight leading right to door contact (o.y + 23 is free walk approach!)
  const steps=estate?4:2
  // Keep the entrance behind the shared walk boundary, including under
  // a north-facing camera. A deep decorative porch hid the door on approach.
  const doorFaceZ=estate?frontZ+1.5:frontZ
  for(let i=0;i<steps;i++){
    const sw=(big?44:30)+i*8
    cap.box(cx,0,doorFaceZ+4+i*4.5,sw,(steps-i)*.42,6,28,[.94,.90,.88])
  }
  // Carved arched wooden front door (placed cleanly ON Vale Estate's protruding wing!)
  const dw=big?28:22,dh=big?34:28
  door.quad(cx-dw/2,2,doorFaceZ+.6, cx+dw/2,2,doorFaceZ+.6, cx+dw/2,2+dh,doorFaceZ+.6, cx-dw/2,2+dh,doorFaceZ+.6, 0,1,1,0,WHITE,[.84,.80,.86])
  // Stone door frame surround
  cap.box(cx-dw/2-2.5,2,doorFaceZ+1.2,4,dh+2,3,18)
  cap.box(cx+dw/2+2.5,2,doorFaceZ+1.2,4,dh+2,3,18)
  cap.box(cx,2+dh+2,doorFaceZ+1.5,dw+10,4.5,4,20)

  // Stepped limestone relieving arch, brass keystone and recessed oak jambs.
  for(const side of [-1,1]){
    timber.box(cx+side*(dw*.38),4,doorFaceZ+1.3,1.8,dh-2,2,26)
    for(let i=0;i<5;i++){
      const a=i*.31
      cap.box(cx+side*Math.cos(a)*(dw*.56),dh-5+Math.sin(a)*11,doorFaceZ+3,5.2,5,4,32)
    }
    timber.box(cx+side*w*.43,6,frontZ+2,3,wallH-10,4,36,[.77,.72,.7])
  }
  cap.box(cx,dh+5,doorFaceZ+4,5,8,6,32,[1,.84,.58])
  timber.box(cx,wallH-1,frontZ+4,w+9,3,9,40,[.65,.64,.7])
  // Arched leaded windows on ALL FOUR walls (so 360° camera orbit looks handcrafted everywhere!)
  const addWin=(wx:number,wy:number,wz:number,ww:number,wh:number,normalAxis:'S'|'N'|'E'|'W')=>{
    if(normalAxis==='S'){
      cap.box(wx,wy-1,wz+1,ww+2,2.3,4,28)
      for(const side of [-1,1])cap.box(wx+side*(ww*.5),wy,wz+1,1.4,wh,2.8,30)
      cap.box(wx,wy+wh,wz+1,ww+3,1.9,3,31)
    }
    if(normalAxis==='S')win.quad(wx-ww/2,wy,wz+.55, wx+ww/2,wy,wz+.55, wx+ww/2,wy+wh,wz+.55, wx-ww/2,wy+wh,wz+.55,0,1,1,0)
    else if(normalAxis==='N')win.quad(wx+ww/2,wy,wz-.55, wx-ww/2,wy,wz-.55, wx-ww/2,wy+wh,wz-.55, wx+ww/2,wy+wh,wz-.55,0,1,1,0)
    else if(normalAxis==='E')win.quad(wx+.55,wy,wz+ww/2, wx+.55,wy,wz-ww/2, wx+.55,wy+wh,wz-ww/2, wx+.55,wy+wh,wz+ww/2,0,1,1,0)
    else win.quad(wx-.55,wy,wz-ww/2, wx-.55,wy,wz+ww/2, wx-.55,wy+wh,wz+ww/2, wx-.55,wy+wh,wz-ww/2,0,1,1,0)
  }
  const winCount=big?2:1
  for(let i=0;i<winCount;i++){
    const off=big?(w*.24+(i*.14*w)):w*.30
    for(const side of [-1,1]){
      addWin(cx+side*off,22,frontZ,15,22,'S')
      addWin(cx+side*off,22,backZ,15,22,'N')
      if(big||wallH>64){
        addWin(cx+side*off,49,frontZ,14,19,'S')
        addWin(cx+side*off,49,backZ,14,19,'N')
      }
      // Side facade windows
      if(i===0){
        addWin(cx+side*(w/2),24,cz,15,22,side>0?'E':'W')
      }
    }
  }
  // Timber brackets & flower planter window boxes
  for(const side of [-1,1]){
    const px=cx+side*(w*.31)
    cap.box(px,0,frontZ+5.5,24,10,9,24,[.90,.86,.86])
    get('flowerBed').card(px,10,frontZ+5.5,22,12,0,WHITE,0.12)
    // Hanging guild banner centered cleanly on solid piers BETWEEN windows (zero overlap!)
    if(estate){
      const ivy=get('foliageGreen')
      for(let j=0;j<7;j++){
        const x=cx+side*(w*.44+Math.sin(j)*3)
        ivy.card(x,wallH-17-6*j,frontZ+7,17-j,19,0,WHITE,.07)
      }
      for(let j=0;j<3;j++){
        const width=18-j*5
        get('foliageCypress').card(cx+side*w*.51,6+j*17,frontZ+6,width+4,38,0)
      }
      addBanner(cx+side*34,wallH-4,frontZ+12.8,0,14,34,timber,get('bannerPurple'))
    }else if(market||command||tavern||guild||gatehouse){
      addBanner(cx+side*(w*.43),wallH-6,frontZ+2.2,0,14,34,timber,get(market||tavern?'bannerRose':'bannerPurple'))
    }
  }
  if(greenhouse){
    // Arched conservatory glass panes & lush interior foliage visible from outside
    for(let i=-2;i<=2;i++){
      const gx=cx+i*(w*.17)
      win.quad(gx-10,16,frontZ+.9,gx+10,16,frontZ+.9,gx+10,wallH-12,frontZ+.9,gx-10,wallH-12,frontZ+.9,0,1,1,0,[.86,1,1],[.74,.92,.96])
      get('foliageGreen').card(gx,16,cz,24,38,i*.5)
    }
  }
  if(tavern){
    // Timber-framed overhanging upper balcony + hanging tavern lantern bracket
    timber.box(cx,wallH*.5-1,frontZ+8,w*.78,3.5,14,28,[.62,.42,.34])
    timber.box(cx,wallH*.5+12,frontZ+14,w*.78,2.6,2.6,24,[.52,.34,.28])
    for(let i=-3;i<=3;i++)timber.box(cx+i*(w*.11),wallH*.5+2,frontZ+14,2.4,11,2.4,18)
    cap.box(cx+w*.46,44,frontZ+12,10,12,4,16,[.98,.78,.42])
  }

  if(region==='veyra'){
    // Festival silk and paired bronze bell frames.
    for(const side of [-1,1]){
      const x=cx+side*(w*.42)
      timber.box(x,0,frontZ+6,4,67,4,36)
      timber.box(x,60,frontZ+6,22,3,4,34)
      cap.cylinder(x+side*7,49,frontZ+6,4,2,11,6,22,[1,.69,.34])
      addBanner(x-side*9,54,frontZ+7,0,12,32,timber,get('bannerRose'))
    }
    for(let j=-4;j<=4;j++)get(j%2?'awningAmber':'awningRose').card(cx+j*9,43+j*j*.4,frontZ+7,8,8,0)
  }
  // Distinct Roof silhouettes
  if(mill){
    // Iconic tapered stone Windmill tower + 4 large timber & cream-linen rotating sails!
    ashlar.cylinder(cx,wallH,cz,34,26,52,8,40,stoneTint)
    cap.cylinder(cx,wallH+50,cz,30,30,5,8,28)
    roofBuf.dome(cx,wallH+55,cz,29,24,8,3,[1,.88,.76])
    const hy=wallH+36,hz=cz+33
    timber.box(cx,hy-2,hz,6,6,14,18,[.46,.32,.26])
    for(let k=0;k<4;k++){
      const a=k*Math.PI/2+.55,cs=Math.cos(a),sn=Math.sin(a)
      const tipX=cx+cs*64,tipY=hy+sn*64
      timber.quad(cx-sn*2,hy+cs*2,hz+4,cx+sn*2,hy-cs*2,hz+4,tipX+sn*2,tipY-cs*2,hz+4,tipX-sn*2,tipY+cs*2,hz+4,0,0,1,1,[.56,.38,.28])
      cap.quad(cx+cs*16,hy+sn*16,hz+5,cx+cs*62,hy+sn*62,hz+5,cx+cs*62-sn*16,hy+sn*62+cs*16,hz+5,cx+cs*16-sn*16,hy+sn*16+cs*16,hz+5,0,0,1,1,[.96,.92,.82],[.86,.80,.70])
    }
    return
  }
  if(chapel){
    roofBuf.pitchedRoof(cx,wallH,cz,w,d,38,9,36,WHITE,ashlar)
    ashlar.box(cx,wallH+22,frontZ-14,34,54,28,32,stoneTint)
    roofBuf.pitchedRoof(cx,wallH+74,frontZ-14,36,30,22,4,26,WHITE,ashlar)
    cap.cylinder(cx,wallH+46,frontZ-10,7,4,14,8,18,[.94,.76,.42])
    return
  }
  if(gatehouse){
    roofBuf.hippedRoof(cx,wallH,cz,w,d,24,7,18,36)
    for(const sx of [-1,1]){
      const tx=cx+sx*(w*.36)
      ashlar.box(tx,6,cz,34,wallH+44,d+10,36,stoneTint)
      for(let m=-1;m<=1;m++)cap.box(tx+m*12,wallH+50,frontZ+4,8,10,8,20,[.92,.88,.86])
    }
    return
  }
  if(obs||tower){
    const drumH=tower?(region==='aven'?134:114):(region==='aven'?112:98)
    const drumR=Math.min(w,d)*.42
    ashlar.cylinder(cx,6,cz,drumR,drumR*.94,drumH-6,10,44,stoneTint)
    cap.cylinder(cx,drumH-2,cz,drumR*1.04,drumR*1.04,5,10,32,[.96,.92,.90])
    if(obs){
      roofBuf.dome(cx,drumH+3,cz,drumR*1.02,38,12,5,[.88,1.0,1.0])
      // Brass spire finial
      cap.box(cx,drumH+41,cz,3,16,3,12,[.92,.76,.44])
      cap.box(cx,drumH+56,cz,6,6,6,12,[1,.86,.48])
    }else{
      roofBuf.hippedRoof(cx,drumH+3,cz,drumR*1.9,drumR*1.9,28,7,drumR*.9,32)
      cap.box(cx,drumH+31,cz,3,14,3,12,[.92,.76,.44])
    }
    return
  }

  if(estate){
    // Grand monumental Manor estate with hipped slate roof, central pedimented gable, buttresses & chimneys!
    roofBuf.hippedRoof(cx,wallH,cz,w,d,54,10,34,40,[1.02,1.0,1.05])
    // Shallow central bay below the pediment.
    ashlar.box(cx,6,doorFaceZ-8,66,wallH+4,16,44,stoneTint)
    addWin(cx,48,doorFaceZ,18,24,'S')
    roofBuf.pitchedRoof(cx,wallH+8,frontZ+2,64,34,26,6,34,WHITE,ashlar)
    // Flanking buttresses on south face
    for(const bx of [-34,34]){
      cap.box(cx+bx,6,frontZ+6,10,wallH-2,14,32,[.94,.90,.88])
      cap.box(cx+bx,wallH+4,frontZ+6,12,5,16,24,[1,.95,.92])
    }
    // Tall stone chimneys
    for(const sx of [-1,1]){
      ashlar.box(cx+sx*(w*.34),wallH+12,cz-6,15,44,15,28,[.94,.90,.88])
      cap.box(cx+sx*(w*.34),wallH+56,cz-6,19,4.5,19,20,[.98,.94,.90])
    }
    // Dormer windows projecting out of main slate roof
    for(const dx of [-w*.29,w*.29]){
      ashlar.box(cx+dx,wallH+10,frontZ-8,20,22,22,28)
      addWin(cx+dx,wallH+14,frontZ+3,12,14,'S')
      roofBuf.pitchedRoof(cx+dx,wallH+30,frontZ-6,22,26,12,3,26,WHITE,ashlar)
    }
  }else if(big){
    roofBuf.hippedRoof(cx,wallH,cz,w,d,42,9,24,38)
    ashlar.box(cx-w*.30,wallH+10,cz-4,13,34,13,26)
    cap.box(cx-w*.30,wallH+44,cz-4,17,4,17,20)
    // Dormers
    for(const dx of [-w*.24,w*.24]){
      ashlar.box(cx+dx,wallH+8,frontZ-10,18,18,20,28)
      addWin(cx+dx,wallH+10,frontZ,11,12,'S')
      roofBuf.pitchedRoof(cx+dx,wallH+24,frontZ-8,20,22,10,3,24,WHITE,ashlar)
    }
  }else{
    roofBuf.pitchedRoof(cx,wallH,cz,w,d,34,9,36,WHITE,ashlar)
    ashlar.box(cx+w*.28,wallH+8,cz-4,12,30,12,26)
    cap.box(cx+w*.28,wallH+38,cz-4,16,3.5,16,18)
  }

  // Striped cloth awnings over Market Hall / Bakery / Lantern House / Tavern / Tea House entrances
  if(market||bakery||tavern||label==='Tea House'||label==='Lantern House'){
    const awKey:TexKey=bakery||granary?'awningAmber':market||tavern?'awningRose':label==='Tea House'?'awningTeal':'awningPlum'
    const aw=get(awKey)
    const awW=w*.72
    aw.quad(cx-awW/2,36,frontZ+19, cx+awW/2,36,frontZ+19, cx+awW/2,46,frontZ+.6, cx-awW/2,46,frontZ+.6, 0,.86,1,0)
    aw.card(cx,27,frontZ+19,awW,9,0,WHITE,0)
    timber.box(cx-awW/2+2,0,frontZ+18,3,36,3,18)
    timber.box(cx+awW/2-2,0,frontZ+18,3,36,3,18)
  }
}

function addStall(o:Prop,get:(k:TexKey)=>Buf){
  const timber=get('timber'),cx=o.x,cz=o.y-o.h*.5,w=o.w,d=o.h
  const frontZ=o.y,backZ=o.y-d
  const awKey:TexKey=o.label==='teal'?'awningTeal':o.label==='rose'?'awningRose':o.label==='plum'?'awningPlum':o.label==='violet'?'awningViolet':'awningAmber'
  const aw=get(awKey)
  // 4 stout timber corner posts trimmed neatly BELOW the sloped awning (zero poke-through!)
  for(const sx of [-1,1])for(const sz of [-1,1]){
    timber.box(cx+sx*(w/2-3.5),0,cz+sz*(d/2-3.5),4.5,sz<0?58:44,4.5,24)
  }
  // Timber back wall half-panel
  timber.box(cx,0,backZ+2,w-4,24,3.5,32,[.84,.74,.70])
  // Sloped striped cloth awning roof + scalloped front valance
  aw.quad(cx-w/2-4,44,frontZ+9, cx+w/2+4,44,frontZ+9, cx+w/2+4,60,backZ-5, cx-w/2-4,60,backZ-5, 0,.86,1,0)
  aw.card(cx,36,frontZ+9,w+8,9,0,WHITE,0)
  // Solid wooden market counter
  timber.box(cx,0,frontZ-8,w-6,19,17,28,[1.02,.96,.92])
  // Crates bursting with apples / bread / cloth on top of counter!
  const goods:TexKey=o.label==='amber'?'crateBread':o.label==='violet'?'crateCloth':'crateApple'
  for(let i=-1;i<=1;i++){
    const gx=cx+i*(w*.26)
    get(goods).boxExactUV(gx,19,frontZ-8,18,8,13,WHITE,0.88)
  }
  for(const s of [-1,1]){
    timber.box(cx,8+s*6,frontZ+1,w-3,2,2,26,[.8,.7,.64])
    timber.box(cx+s*(w/2-4),0,frontZ+1,3,20,2,24,[1.22,1.18,1.04])
    for(let j=0;j<3;j++){
      const x=cx+s*(w/2-7)
      get('stoneCap').cylinder(x,31-j*2,frontZ-4-j*4,1.8,1,5,5,14,[1,.68,.36])
    }
  }
  for(let j=-1;j<=1;j++)for(let k=0;k<3;k++){
    const tint:RGB=goods==='crateBread'?[1,.8,.44]:goods==='crateCloth'?[.63,.46,.89]:k===1?[.73,.87,.34]:[1,.35,.23]
    get('stoneCap').box(cx+j*w*.26+k*4-4,26,frontZ-7,3.6,k%2?4:3,6,22,tint)
  }
  // Side pennant / crossbar hanging banner
  if(o.label==='plum'||o.label==='violet'||o.label==='teal'){
    addBanner(cx+w/2-1,44,frontZ+2,Math.PI*.5,12,26,timber,get(o.label==='plum'?'bannerRose':'bannerPurple'))
  }
}

function addBridge(
  b:{left:number;right:number},y:number,idx:number,
  get:(k:TexKey)=>Buf,emissive:Buf
){
  const ashlar=get('ashlar'),cobble=get('cobble'),cap=get('stoneCap'),timber=get('timber')
  const a=b.left-10,zEnd=b.right+10,span=zEnd-a,mid=(a+zEnd)/2
  const z0=y-halfBridge,z1=y+halfBridge,depth=halfBridge*2
  const waterY=-52

  // Walkable cobble bridge deck at EXACT Y = 0
  cobble.quad(a,0.08,z1, zEnd,0.08,z1, zEnd,0.08,z0, a,0.08,z0, 0,0,span/40,depth/40,[1.02,.98,.96])
  // Side arch stone masonry walls (north & south faces) with true curved semicircular cutout!
  const segs=14
  const archR=span*.40,archCenterY=-48,archDropBase=-11
  for(let i=0;i<segs;i++){
    const x0=a+(i/segs)*span,x1=a+((i+1)/segs)*span
    const f0=(x0-mid)/archR,f1=(x1-mid)/archR
    const bottom0=Math.abs(f0)<1?Math.max(waterY,archCenterY+Math.sqrt(1-f0*f0)*38+archDropBase*.0):waterY
    const bottom1=Math.abs(f1)<1?Math.max(waterY,archCenterY+Math.sqrt(1-f1*f1)*38+archDropBase*.0):waterY
    const b0=Math.min(-6,bottom0),b1=Math.min(-6,bottom1)
    const u0=(x0-a)/48,u1=(x1-a)/48
    // South face (+Z)
    ashlar.quad(x0,b0,z1, x1,b1,z1, x1,0.1,z1, x0,0.1,z1, u0,-b0/48,u1,0,[.98,.95,.92],[.72,.70,.76])
    // North face (-Z)
    ashlar.quad(x1,b1,z0, x0,b0,z0, x0,0.1,z0, x1,0.1,z0, u1,-b1/48,u0,0,[.98,.95,.92],[.72,.70,.76])
    // Vault ceiling underside (deep shaded stone arch!)
    ashlar.quad(x0,b0,z0, x1,b1,z0, x1,b1,z1, x0,b0,z1, u0,0,u1,depth/48,[.52,.50,.60],[.46,.44,.54])
    // Trim keystone ring edge along both facades
    cap.quad(x0,b0-1.5,z1+.8, x1,b1-1.5,z1+.8, x1,b1+3.5,z1+.8, x0,b0+3.5,z1+.8, u0,0,u1,.2,[1,.96,.92])
    cap.quad(x1,b1-1.5,z0-.8, x0,b0-1.5,z0-.8, x0,b0+3.5,z0-.8, x1,b1+3.5,z0-.8, u1,0,u0,.2,[1,.96,.92])
  }
  // Low stone parapets along north & south edges of the bridge (keeps center deck wide open!)
  for(const pz of [z0+2.5,z1-2.5]){
    ashlar.box(mid,0,pz,span,11,5,40,[1,.96,.94],0.84)
    cap.box(mid,11,pz,span+2,3,7,32,[1,.96,.92])
    for(const px of [a+4,mid,zEnd-4]){
      ashlar.box(px,0,pz,11,15,9,24,[1,.95,.92])
      cap.box(px,15,pz,13,3.5,11,20)
    }
  }
  // Four glowing wrought-iron bridge lamps + royal purple banners hanging over the gorge!
  for(const px of [a+8,zEnd-8]){
    addLamp(px,18,z0+2.5,timber,cap,emissive,38)
    addLamp(px,18,z1-2.5,timber,cap,emissive,38)
  }
  for(const d of [-1,1]){
    addBanner(mid+d*34,6,z1+2.2,0,14,32,timber,get(idx%2?'bannerRose':'bannerPurple'))
    addBanner(mid+d*34,6,z0-2.2,Math.PI,14,32,timber,get(idx%2?'bannerRose':'bannerPurple'))
  }
}

export function buildWorldMesh(m:World,rich=false):WorldMesh{
  const buffers=new Map<TexKey,Buf>()
  const get=(k:TexKey)=>{
    let b=buffers.get(k)
    if(!b){b=new Buf();buffers.set(k,b)}
    return b
  }
  const emissive=new Buf(),waterBuf=new Buf(),waterfallBuf=new Buf(),terrainBuf=new Buf()
  const roadMask=buildRoadMask(m)
  const aven=m.region==='aven'
  const CHUNK=512
  interface ChunkBuild {
    cx:number; cz:number; minX:number; minZ:number; maxX:number; maxZ:number
    buffers:Map<TexKey,Buf>; emissive:Buf; water:Buf; waterfall:Buf; terrain:Buf
    foliage:Map<TexKey,Buf>
    get:(k:TexKey)=>Buf
  }
  const chunkMap=new Map<number,ChunkBuild>()
  const cols=Math.ceil(m.w/CHUNK)+1
  const chunkAt=(x:number,z:number):ChunkBuild=>{
    const cx=Math.max(0,Math.floor(x/CHUNK)),cz=Math.max(0,Math.floor(z/CHUNK)),id=cx+cz*cols
    let cb=chunkMap.get(id)
    if(!cb){
      const bm=new Map<TexKey,Buf>()
      const g=(k:TexKey)=>{let b=bm.get(k);if(!b){b=new Buf();bm.set(k,b)}return b}
      cb={
        cx,cz,minX:cx*CHUNK-140,minZ:cz*CHUNK-140,maxX:(cx+1)*CHUNK+140,maxZ:(cz+1)*CHUNK+140,
        buffers:bm,emissive:new Buf(),water:new Buf(),waterfall:new Buf(),terrain:new Buf(),
        foliage:new Map<TexKey,Buf>([
          ['foliageBlossom',g('foliageBlossom')],['foliageWisteria',g('foliageWisteria')],
          ['foliageGreen',g('foliageGreen')],['foliageCypress',g('foliageCypress')]
        ]),
        get:g
      }
      chunkMap.set(id,cb)
    }
    return cb
  }

  if(m.room){
    const ops=m.room==='Command'||m.room==='Observatory'||m.room==='Watchtower'
    const floor=get(ops?'floorOps':'floorParquet')
    const walls=get('wallRoom'),rug=get('rug'),cap=get('stoneCap'),win=get('windowLit')
    const layout=rich&&rooms[m.room]
    if(layout)furnish(m,get,emissive,layout)
    // Solid floor plane at Y = 0
    if(!layout)floor.quad(0,0,m.h, m.w,0,m.h, m.w,0,0, 0,0,0, 0,0,m.w/48,m.h/48,[1,.98,.96])
    // Ornate central woven rug matching 2D/2.5D room layout
    if(!layout)rug.quad(152,0.25,243, 424,0.25,243, 424,0.25,96, 152,0.25,96, 0,0,1,1)
    // Back (north), left (west), right (east) tall cutaway walls
    walls.box(m.w/2,0,18,m.w,96,24,48,[.96,.92,.98],0.72)
    walls.box(16,0,m.h/2,28,96,m.h,48,[.92,.88,.95],0.72)
    walls.box(m.w-16,0,m.h/2,28,96,m.h,48,[.92,.88,.95],0.72)
    cap.box(m.w/2,96,18,m.w+4,5,28,36)
    // Two tall arched windows on north wall
    for(const wx of [168,395]){
      win.quad(wx-24,24,31, wx+24,24,31, wx+24,78,31, wx-24,78,31, 0,1,1,0)
      cap.box(wx,22,33,54,4,6,20)
    }
    entrance(m,get,emissive,rich)
    drawStairs(m,get,emissive)
    if(!layout)for(const o of m.props){
      if(o.kind==='shelf')get('bookshelf').box(o.x,0,o.y-o.h/2,o.w,56,o.h,44)
      else if(o.kind==='table'){
        get('timber').box(o.x,0,o.y-o.h/2,o.w,22,o.h,32,[1.02,.96,.90])
        cap.box(o.x-10,22,o.y-o.h/2,16,3,12,18,[.96,.92,.86])
      }else if(o.kind==='screen'){
        cap.box(o.x,0,o.y-o.h/2,o.w,36,o.h,32,[.38,.44,.58])
        emissive.quad(o.x-o.w/2+5,14,o.y+.6, o.x+o.w/2-5,14,o.y+.6, o.x+o.w/2-5,34,o.y+.6, o.x-o.w/2+5,34,o.y+.6, 0,0,1,1,[.36,.95,.96])
      }else if(o.kind==='pylon'){
        cap.box(o.x,0,o.y-o.h/2,o.w,40,o.h,24,[.36,.38,.52])
        emissive.box(o.x,14,o.y-o.h/2,o.w*.45,22,o.h*.45,16,[.40,.98,.98])
      }else if(o.kind==='flower'){
        cap.box(o.x,0,o.y-o.h/2,o.w,14,o.h,20,[.86,.58,.46])
        get('flowerBed').card(o.x,14,o.y-o.h/2,o.w+6,18,0)
        get('flowerBed').card(o.x,14,o.y-o.h/2,o.w+6,18,Math.PI*.5)
      }
    }
  }else{
    // --- EXTERIOR GROUND TERRAIN (split cleanly across World.waters rivers!) ---
    const sortedWaters=[...m.waters].sort((a,b)=>a.left-b.left)
    let curX=0
    const tileGround=(x0:number,x1:number,z0:number,z1:number)=>{
      const step=96
      for(let z=z0;z<z1;z+=step){
        const nz=Math.min(z1,z+step)
        for(let x=x0;x<x1;x+=step){
          const nx=Math.min(x1,x+step)
          const tb=chunkAt((x+nx)*.5,(z+nz)*.5).terrain
          tb.quad(x,0,nz, nx,0,nz, nx,0,z, x,0,z, x/m.w,z/m.h,nx/m.w,nz/m.h)
        }
      }
    }
    for(const w of sortedWaters){
      if(w.left>curX)tileGround(curX,w.left,0,m.h)
      curX=w.right
    }
    if(curX<m.w)tileGround(curX,m.w,0,m.h)

    // --- RIVER GORGE, CLIFF WALLS, WATER, WATERFALLS & ARCHED BRIDGES ---
    const cliff=get('cliff'),r=rand(4411+m.region.length*31)
    for(const b of sortedWaters){
      const rw=b.right-b.left,mid=(b.left+b.right)/2
      // Gorge floor water plane (animated scrolling shader!)
      waterBuf.quad(b.left-12,-52,m.h+240, b.right+12,-52,m.h+240, b.right+12,-52,-320, b.left-12,-52,-320, 0,0,rw/52,(m.h+560)/52)
      // Sheer fractured rock cliff walls along BOTH banks down to river!
      for(let z=0;z<m.h;z+=72){
        const nz=Math.min(m.h,z+72)
        // West bank facing East (+X)
        cliff.quad(b.left,-54,z, b.left,-54,nz, b.left,0,nz, b.left,0,z, 0,1,(nz-z)/64,0,[.96,.92,.96],[.54,.54,.68])
        // East bank facing West (-X)
        cliff.quad(b.right,-54,nz, b.right,-54,z, b.right,0,z, b.right,0,nz, 0,1,(nz-z)/64,0,[.96,.92,.96],[.54,.54,.68])
        // Mossy grass overhang + rock boulders jutting along river bank & inside water!
        if(b.crossings.every(cy=>Math.abs(cy-z)>halfBridge+24)){
          if(r()<.7){
            const bx=mid+(r()-.5)*(rw-28)
            cliff.box(bx,-53,z+20,16+r(16),10+r(8),14+r(14),32,[.78,.78,.86],0.75)
          }
          if(aven&&r()<.6){
            get('mossPatch').card(b.left+3,0,z+36,28,12,Math.PI*.5,WHITE,0.22)
            get('mossPatch').card(b.right-3,0,z+36,28,12,-Math.PI*.5,WHITE,0.22)
          }
        }
      }
      // Eroded shelves sit below the exact bank edges. Narrow foam ribbons
      // share the falls' current, breaking around the wet lower rocks.
      for(const side of [-1,1])for(let z=0;z<m.h;z+=24){
        const x=side<0?b.right:b.left
        const dx=5+r(9),dz=23+r(12),rise=22+r(29)
        cliff.box(x,-53,z,dx*2,rise,dz,51,[.9,.94,.99])
        cliff.box(x+side*dx,-54,z-5,9,5+r(12),15,42,[.82,.83,.92])
        if(rise>41)get('mossPatch').card(x+side*dx,-54+rise,z,22,9,Math.PI*.5)
        const fx=x+side*(dx+3)
        waterfallBuf.quad(fx,-51,z+4,fx+side*4,-51,z+6,fx+side*3,-51,z+16,fx,-51,z+21,0,0,1,1)
      }
      // Six real stone arched viaduct bridges matching EXACT World.waters crossings!
      b.crossings.forEach((cy,i)=>{
        const ch=chunkAt(mid,cy)
        addBridge(b,cy,i,ch.get,ch.emissive)
      })
      // Actual World.waters falls + monumental Image-3 distant canyon waterfall!
      for(const [lip,end] of b.falls){
        waterfallBuf.quad(mid-36,-52,end, mid+36,-52,end, mid+36,0,lip, mid-36,0,lip, 0,1,1.6,0,[1,1,1],[.92,.98,1])
      }
      // Towering background waterfall plunging down stepped distant north canyon cliffs (Image 3 vista!)
      if(aven){
        const crags:[number,number,number,number,number,number,number][]=[
          [mid-220,-55,-340,210,165,95,.76],[mid-140,-55,-390,150,225,85,.70],
          [mid-290,-55,-360,120,205,80,.72],[mid+205,-55,-335,205,175,90,.74],
          [mid+135,-55,-395,145,240,95,.68],[mid+285,-55,-370,130,210,80,.71],
          [mid,-55,-380,190,155,70,.78]
        ]
        for(const [rx,ry,rz,rw,rh,rd,tone] of crags){
          cliff.box(rx,ry,rz,rw,rh,rd,96,[tone*.96,tone*.98,tone*1.12],0.64)
        }
        for(const sign of [-1,1])for(let i=0;i<13;i++){
          const x=mid+sign*(61+26*i),h=89+r(64)+Math.cos(i*.7)*34,z=-274-r(91)
          cliff.box(x,-54,z,26+r(28),h+54,74,98,[.89,.92,.99])
          get('grass').box(x,h,z,46,5,76,138,[.89,.95,.85])
          if(i%2)get('foliageCypress').card(x,h,z+19,32,58,0)
        }
        waterfallBuf.quad(mid-42,-52,-332, mid+42,-52,-332, mid+42,104,-336, mid-42,104,-336, 0,2.2,1.6,0,[.92,.96,.98])
        // Distant aqueduct silhouette crossing the high canyon behind Vale Estate!
        for(let ax=b.left-320;ax<b.right+360;ax+=90){
          cliff.box(ax,20,-490,22,120,24,64,[.66,.68,.84],0.75)
        }
        cliff.box(mid,124,-490,820,18,28,64,[.70,.72,.86],0.85)
      }
    }

    // --- OUTER PLATEAU CLIFFS & DISTANT SCENIC TERRACES (strictly decorative outside bounds!) ---
    cliff.quad(m.w,-110,0, 0,-110,0, 0,0,0, m.w,0,0, 0,2,m.w/84,0,[.94,.90,.96],[.45,.48,.62])
    cliff.quad(0,-110,m.h, m.w,-110,m.h, m.w,0,m.h, 0,0,m.h, 0,2,m.w/84,0,[.94,.90,.96],[.45,.48,.62])
    cliff.quad(0,-110,0, 0,-110,m.h, 0,0,m.h, 0,0,0, 0,2,m.h/84,0,[.94,.90,.96],[.45,.48,.62])
    cliff.quad(m.w,-110,m.h, m.w,-110,0, m.w,0,0, m.w,0,m.h, 0,2,m.h/84,0,[.94,.90,.96],[.45,.48,.62])
    // Dramatic distant terraced cliff ridges framing the horizon on all sides (outside 3680x2420!)
    if(aven){
      const ridges:[number,number,number,number,number,number][]=[
        [-420,-460,640,190,280,.72],[1680,-490,780,220,300,.70],
        [3240,-480,920,210,300,.70],[400,-680,720,260,260,.62],
        [3980,1180,460,175,2680,.76],[-310,1200,380,165,2620,.76],
        [1840,2780,3900,130,380,.64]
      ]
      for(const [rx,rz,rw,rh,rd,tone] of ridges){
        cliff.box(rx,-110,rz,rw,rh,rd,110,[tone*.92,tone*.95,tone*1.08],0.68)
      }
      for(let x=0;x<m.w;x+=69){
        if(sortedWaters.some(b=>x>b.left-100&&x<b.right+100))continue
        const z=-362-r(90),h=53+r(94)+Math.sin(x*.021)*27
        cliff.box(x,-87,z,94,h+87,105,112,[.83,.82,.91])
        get('grass').box(x,h,z,94,5,108,152)
      }
      // Low scenic cliff-rim stone safety walls along outer north overlook
      get('ashlar').box(600,0,16,120,11,6,32)
      get('stoneCap').box(600,11,16,124,3,8,24)
    }

    if(m.region==='neris'){
      // Quayside gantries beyond the playable perimeter.
      for(const x of [118,395,918,1220]){
        const z=-68-r(46)
        const steel=get('steelPlate')
        for(const s of [-1,1])steel.box(x+s*22,0,z,12,127,22,52)
        steel.box(x,112,z,69,17,35,44)
        get('caution').box(x+39,129,z,161,9,17,47)
        steel.box(x+26,139,z,28,14,21,36)
        for(const dx of [-8,8])steel.box(x+92+dx,66,z,1.7,64,2,24)
        get('caution').box(x+92,60,z,21,7,10,28)
        emissive.box(x+26,153,z,5,5,5,12,[1,.41,.25])
      }
    }
    if(m.region==='thalos'||m.region==='veyra'){
      for(let x=0;x<m.w;x+=68){
        const h=60+r(109),tint:RGB=m.region==='thalos'?[.84,1.09,1.3]:[1.33,.77,.6]
        cliff.box(x,-40,-190,92,h,112,121,tint)
        if(m.region==='thalos')get('stoneCap').box(x,h-39,-190,94,7,115,68,[1,1.1,1.19])
      }
    }
    // --- ALL SOLID WORLD PROPS (partitioned into 512x512 chunks for flat ~60 FPS!) ---
    for(const o of m.props){
      const cx=o.x,cz=o.y-o.h*.5
      const ch=chunkAt(cx,cz)
      const cget=ch.get,timber=cget('timber'),cap=cget('stoneCap'),ashlar=cget('ashlar'),ccliff=cget('cliff')
      if(o.kind==='house')addHouse(o,cget,m.region,ch.emissive)
      else if(o.kind==='stall')addStall(o,cget)
      else if(o.kind==='tree'||o.kind==='pine')addTree(o,timber,ch.foliage,aven)
      else if(o.kind==='lamp')addLamp(cx,0,cz,timber,cap,ch.emissive,aven?46:34)
      else if(o.kind==='wall'){
        if(o.label==='rail'){
          timber.box(cx,6,cz,o.w,3,3,24)
          timber.box(cx,14,cz,o.w,3,3,24)
          const n=Math.max(2,Math.ceil(o.w/26))
          for(let i=0;i<=n;i++){
            const px=cx-o.w/2+(o.w*i/n)
            timber.box(px,0,cz,4.5,20,4.5,24)
            cap.box(px,18,cz,5.2,2.4,5.2,22,[.52,.42,.37])
            for(const y of [7,15])cap.box(px,y,cz+2.4,1.2,1.2,1.2,12,[.74,.65,.52])
          }
        }else{
          ashlar.box(cx,0,cz,o.w,16,o.h+4,32,[1,.96,.94],0.84)
          cap.box(cx,16,cz,o.w+3,3.5,o.h+7,24,[1,.97,.94])
          if(o.w>55){
            for(const sx of [-1,1])cap.box(cx+sx*(o.w/2),0,cz,10,20,o.h+8,20)
          }
        }
      }else if(o.kind==='flower'){
        ashlar.box(cx,0,cz,o.w,12,o.h,28,[.98,.94,.92],0.82)
        cap.box(cx,12,cz,o.w+3,3,o.h+3,24)
        const count=Math.max(2,Math.floor(o.w/16))
        for(let i=0;i<count;i++){
          const fx=cx-o.w/2+10+i*((o.w-20)/Math.max(1,count-1))
          cget('flowerBed').card(fx,13,cz,24,18,i*.7,WHITE,0.12)
          cget('flowerBed').card(fx,13,cz,24,18,i*.7+Math.PI*.5,WHITE,-0.12)
        }
      }else if(o.kind==='fountain'){
        const rad=o.w*.56
        cap.cylinder(cx,0,cz,rad,rad,12,10,32,[.96,.92,.92])
        ch.water.cylinder(cx,10,cz,rad-4,rad-4,2.5,10,24,[1,1,1],true)
        cap.cylinder(cx,10,cz,9,6,34,8,24,[.98,.95,.92])
        cap.cylinder(cx,40,cz,11,11,4,8,20)
        ch.emissive.box(cx,44,cz,5,5,5,12,[.62,.96,.98])
      }else if(o.kind==='bench'){
        timber.box(cx,5,cz,o.w,3,o.h,24)
        timber.box(cx,8,cz-o.h*.4,o.w,8,2.5,24)
        for(const sx of [-1,1])cap.box(cx+sx*(o.w*.38),0,cz,3,8,o.h,16,[.28,.26,.34])
      }else if(o.kind==='rock'){
        ccliff.box(cx,0,cz,o.w+6,13+(o.seed%9),o.h+5,28,[.90,.88,.94],0.75)
        ccliff.box(cx+3,8,cz-2,o.w*.65,8+(o.seed%6),o.h*.65,24,[1,.96,.98],0.85)
      }else if(o.kind==='pylon'||o.kind==='crystal'){
        if(m.region==='neris'||m.region==='thalos'){
          const thalos=m.region==='thalos',height=thalos?56:36
          const steel=cget('steelPlate')
          steel.cylinder(cx,0,cz,12,9,12,8,38)
          steel.cylinder(cx,11,cz,7,5,height-10,8,35)
          for(const y of [14,height-6,height])cap.cylinder(cx,y,cz,9,9,4,8,28,[.75,.83,.92])
          ch.emissive.cylinder(cx,height-2,cz,7,7,2,8,19,thalos?[.43,.84,1]:[1,.57,.26])
          if(thalos){
            for(const dx of [-6,6])steel.box(cx+dx,height,cz,2,18,2,23)
            cap.cylinder(cx,height+9,cz,4,1,14,5,18,[.56,1,1.14])
          }else{
            cget('caution').box(cx,height+4,cz,22,6,8,21)
            steel.box(cx,height+10,cz,4,9,4,19)
          }
          continue
        }
        cap.box(cx,0,cz,o.w,46,o.h,28,m.region==='port'?[.34,.32,.40]:[.44,.48,.62])
        ch.emissive.box(cx,14,cz,o.w*.45,26,o.h*.45,16,m.region==='veyra'?[1,.62,.36]:m.region==='port'?[1,.84,.48]:[.42,.96,.98])
        cap.box(cx,46,cz,o.w+4,5,o.h+4,20,[.86,.74,.48])
      }else if(o.kind==='cargo'){
        const k:TexKey=m.region==='neris'?'steelPlate':m.region==='port'?'caution':m.region==='thalos'?'stoneCap':'timber'
        cget(k).box(cx,0,cz,o.w,28,o.h,32,m.region==='neris'?[.76,.88,.92]:WHITE,0.80)
        for(const s of [-1,1]){
          cget('steelPlate').box(cx+s*o.w*.4,0,cz,3,30,o.h+3,30)
          cap.box(cx+s*o.w*.4,26,cz,4,4,o.h+4,28,[1,.79,.48])
        }
        cget('caution').box(cx,14,o.y,12,5,1,19)
      }else if(o.kind==='screen'){
        if(m.region==='thalos'){
          const steel=cget('steelPlate')
          steel.box(cx,0,cz,o.w,38,o.h,39,[.8,.92,1])
          cap.box(cx,38,cz,o.w+4,4,o.h+3,48,[.9,1,1.15])
          steel.box(cx,12,o.y,o.w*.72,22,3,26,[.27,.4,.58])
          for(let j=-9;j<=9;j++){
            const amp=4+Math.round(10*Math.abs(Math.sin(j*.7+o.seed)))
            ch.emissive.box(cx+j*o.w/30,22-amp/2,o.y+2,1.8,amp,1,16,j%4?[.43,.8,.94]:[.91,.88,.64])
          }
          for(const side of [-1,1]){
            const x=cx+side*o.w*.43
            cap.box(x,0,cz,9,47,o.h+6,36,[.88,1,1.08])
            steel.box(x,45,cz,3,21,3,22)
            for(let i=0;i<4;i++)cap.box(x,51+i*4,cz,12-i*2,2,3,24)
            ch.emissive.box(x,66,cz,3,4,3,10,[.67,.89,1])
          }
          continue
        }
        cap.box(cx,0,cz,o.w,42,o.h,32,[.36,.44,.58])
        ch.emissive.box(cx,18,cz+o.h*.3,o.w*.76,18,4,20,[.38,.95,.98])
      }else if(o.kind==='shuttle'){
        cget('steelPlate').box(cx,2,cz,o.w*.72,34,o.h*.85,42,[.84,.82,.94],0.80)
        cap.box(cx,36,cz,o.w*.42,16,o.h*.58,32,[.62,.66,.78])
        ch.emissive.box(cx,36,cz+o.h*.28,o.w*.30,10,4,16,[.38,.92,.98])
        for(const sx of [-1,1]){
          cap.box(cx+sx*o.w*.44,4,cz,24,26,28,28,[.36,.34,.48])
          ch.emissive.box(cx+sx*o.w*.44,2,cz+14,16,6,4,16,[.42,.96,.98])
        }
      }
    }
  }

  const batches=new Map<TexKey,Float32Array>()
  for(const [k,b] of buffers.entries()){
    if(b.data.length)batches.set(k,b.toArray())
  }
  const chunks:ChunkMesh[]=[]
  for(const cb of chunkMap.values()){
    const cbatches=new Map<TexKey,Float32Array>()
    for(const [k,b] of cb.buffers.entries())if(b.data.length)cbatches.set(k,b.toArray())
    chunks.push({
      cx:cb.cx,cz:cb.cz,minX:cb.minX,minZ:cb.minZ,maxX:cb.maxX,maxZ:cb.maxZ,
      batches:cbatches,emissive:cb.emissive.toArray(),water:cb.water.toArray(),
      waterfall:cb.waterfall.toArray(),terrain:cb.terrain.toArray()
    })
  }
  return {
    batches,
    emissive:emissive.toArray(),
    water:waterBuf.toArray(),
    waterfall:waterfallBuf.toArray(),
    terrain:terrainBuf.toArray(),
    chunks,
    roadMask,
    isRoom:Boolean(m.room),
    w:m.w,h:m.h
  }
}
