// Real low-poly pixel-textured 3D geometry builder driven directly by OG's World data.
// Zero separate collision or map data: every building, road, bridge, river, cliff, stall,
// lamp, wall, tree and room comes straight from World.
import {type World,type Prop,halfBridge} from './world.ts'
import type {TexKey} from './textures3d.ts'
import {rand,pen} from './paint.ts'
import {crownSize} from './avenArt.ts'

// Interleaved vertex format: [x, y, z, nx, ny, nz, u, v, r, g, b] = 11 floats
export const VSTRIDE=11

export interface WorldMesh {
  batches:Map<TexKey,Float32Array>
  emissive:Float32Array
  water:Float32Array
  waterfall:Float32Array
  roadMask:HTMLCanvasElement
  terrain:Float32Array
  isRoom:boolean
  w:number;h:number
}

type RGB=[number,number,number]
const WHITE:RGB=[1,1,1]

class Buf {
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
    // Back (opposite winding so normals face correctly both sides!)
    this.quad(
      cx+dx,y0,cz+dz, cx-dx,y0,cz-dz,
      cx-dx+tx,y0+ty,cz-dz+tz, cx+dx+tx,y0+ty,cz+dz+tz,
      1,1,0,0,c,cb
    )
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
  const scale=4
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
  // Blue channel = soft AO darkening directly under solid buildings/walls/trees
  c.globalCompositeOperation='lighter'
  for(const o of m.props){
    if(o.kind==='house'){
      c.fillStyle='#000077'
      c.fillRect(o.x-o.w*.54,o.y-o.h-4,o.w*1.08,o.h+10)
    }else if(o.kind==='tree'||o.kind==='pine'){
      c.fillStyle='#000044'
      c.beginPath();c.ellipse(o.x,o.y-o.h*.5,o.w*1.2,o.h*1.1,0,0,Math.PI*2);c.fill()
    }else if(o.kind==='wall'||o.kind==='stall'){
      c.fillStyle='#000048'
      c.fillRect(o.x-o.w*.54,o.y-o.h-2,o.w*1.08,o.h+5)
    }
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
  timber.box(x,y+h-15,z+8,1,8,1,12,[.3,.25,.28])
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
    // Tall slender Image-3 cypress / alpine pine
    const h=84+Math.floor(r(38))
    timber.cylinder(cx,0,cz,4.2,2.1,h*.42,6,28,[.55,.39,.32])
    const fBuf=foliage.get('foliageCypress')!
    const tiers=7
    for(let i=0;i<tiers;i++){
      const frac=i/(tiers-1)
      const yy=14+frac*(h-22)
      const rad=(1-frac*.72)*(aven?24:22)+r(4)
      for(let k=0;k<3;k++){
        const a=r(Math.PI*2)+(k*Math.PI)/3
        const shade=0.78+frac*0.26
        fBuf.card(cx,yy,cz,rad*2.1,rad*1.7,a,[shade,shade*1.02,shade],0.16,[shade*.78,shade*.80,shade*.82])
      }
    }
    return
  }
  const size=aven?crownSize(o):30+(o.seed%16)
  const isBlossom=aven&&(o.w===21||o.x===818||o.x===179||o.x===2150||o.seed%7===0)
  const key:TexKey=isBlossom?(o.x%3?'foliageWisteria':'foliageBlossom'):'foliageGreen'
  const fBuf=foliage.get(key)!
  const trunkH=Math.round(size*.76)
  // Tapered organic bark trunk rising neatly inside the blossom canopy (no floating box stubs!)
  timber.cylinder(cx,0,cz,Math.max(4.8,size*.14),Math.max(2.6,size*.075),trunkH+8,7,28,[.58,.41,.34])
  // Lush layered intersecting alpha-tested blossom/leaf cards (volumetric from ALL 360°!)
  const clusters=12
  for(let i=0;i<clusters;i++){
    const a=(i/clusters)*Math.PI*2+r(.5)
    const dist=(i<2?0:size*(.20+r(.26)))
    const ox=cx+Math.cos(a)*dist,oz=cz+Math.sin(a)*dist
    const oy=trunkH-14+(i<3?size*.28:r(size*.26))
    const cardW=size*(i<2?1.45:0.98+r(.38))
    const cardH=cardW*0.86
    const lit=0.80+((oy-trunkH)/(size*.8))*0.22
    const col:RGB=[lit,lit,lit]
    fBuf.card(ox,oy,oz,cardW,cardH,a,col,0.08,[lit*.66,lit*.62,lit*.72])
    fBuf.card(ox,oy,oz,cardW,cardH,a+Math.PI*.5,col,-0.08,[lit*.66,lit*.62,lit*.72])
  }
}

function addHouse(
  o:Prop,get:(k:TexKey)=>Buf,region:World['region']
){
  const ashlar=get('ashlar'),timber=get('timber'),win=get('windowLit'),door=get('doorWood')
  const cap=get('stoneCap'),emissive=get('ashlar') // emissive handled via separate param below
  void emissive
  const {label,w,h:d}=o
  const cx=o.x,cz=o.y-d*.5,frontZ=o.y,backZ=o.y-d
  const estate=label==='Vale Estate',market=label==='Market Hall',command=label==='Command'
  const bakery=label==='Cliff Bakery',tower=label==='Watchtower',obs=label==='Observatory'
  const big=estate||command||market||obs
  const roofKey:TexKey=obs||label==='Courier House'?'tealRoof':bakery||label==='South Lodge'||region==='veyra'?'clayRoof':'slate'
  const roofBuf=get(roofKey)
  const wallH=estate?78:big?66:label==='Iris Row'?72:56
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
  const doorFaceZ=estate?frontZ+12.0:frontZ
  for(let i=0;i<steps;i++){
    const sw=(big?44:30)+i*8
    cap.box(cx,0,doorFaceZ+4+i*4.5,sw,Math.max(1.2,(steps-i)*2.0),6,28,[.94,.90,.88])
  }
  // Carved arched wooden front door (placed cleanly ON Vale Estate's protruding wing!)
  const dw=big?28:22,dh=big?34:28
  door.quad(cx-dw/2,2,doorFaceZ+.6, cx+dw/2,2,doorFaceZ+.6, cx+dw/2,2+dh,doorFaceZ+.6, cx-dw/2,2+dh,doorFaceZ+.6, 0,1,1,0,WHITE,[.84,.80,.86])
  // Stone door frame surround
  cap.box(cx-dw/2-2.5,2,doorFaceZ+1.2,4,dh+2,3,18)
  cap.box(cx+dw/2+2.5,2,doorFaceZ+1.2,4,dh+2,3,18)
  cap.box(cx,2+dh+2,doorFaceZ+1.5,dw+10,4.5,4,20)

  // Arched leaded windows on ALL FOUR walls (so 360° camera orbit looks handcrafted everywhere!)
  const addWin=(wx:number,wy:number,wz:number,ww:number,wh:number,normalAxis:'S'|'N'|'E'|'W')=>{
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
      addBanner(cx+side*34,wallH-4,frontZ+12.8,0,14,34,timber,get('bannerPurple'))
    }else if(market||command){
      addBanner(cx+side*(w*.43),wallH-6,frontZ+2.2,0,14,34,timber,get(market?'bannerRose':'bannerPurple'))
    }
  }

  // Distinct Roof silhouettes
  if(obs||tower){
    const drumH=tower?114:98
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
    // Central protruding noble wing + steep pedimented gable (door sits cleanly at frontZ+12!)
    ashlar.box(cx,6,frontZ+4,66,wallH+4,16,44,stoneTint)
    addWin(cx,48,frontZ+12,18,24,'S')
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

  // Striped cloth awnings over Market Hall / Bakery / Lantern House entrances
  if(market||bakery||label==='Lantern House'){
    const awKey:TexKey=bakery?'awningAmber':market?'awningRose':'awningPlum'
    const aw=get(awKey)
    const awW=w*.72
    aw.quad(cx-awW/2,36,frontZ+19, cx+awW/2,36,frontZ+19, cx+awW/2,46,frontZ+.6, cx-awW/2,46,frontZ+.6, 0,1,2,0)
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
  aw.quad(cx-w/2-4,44,frontZ+9, cx+w/2+4,44,frontZ+9, cx+w/2+4,60,backZ-5, cx-w/2-4,60,backZ-5, 0,0.9,2.2,0)
  aw.card(cx,36,frontZ+9,w+8,9,0,WHITE,0)
  // Solid wooden market counter
  timber.box(cx,0,frontZ-8,w-6,19,17,28,[1.02,.96,.92])
  // Crates bursting with apples / bread / cloth on top of counter!
  const goods:TexKey=o.label==='amber'?'crateBread':o.label==='violet'?'crateCloth':'crateApple'
  for(let i=-1;i<=1;i++){
    const gx=cx+i*(w*.26)
    get(goods).boxExactUV(gx,19,frontZ-8,18,8,13,WHITE,0.88)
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

export function buildWorldMesh(m:World):WorldMesh{
  const buffers=new Map<TexKey,Buf>()
  const get=(k:TexKey)=>{
    let b=buffers.get(k)
    if(!b){b=new Buf();buffers.set(k,b)}
    return b
  }
  const emissive=new Buf(),waterBuf=new Buf(),waterfallBuf=new Buf(),terrainBuf=new Buf()
  const foliageMap=new Map<TexKey,Buf>([
    ['foliageBlossom',get('foliageBlossom')],
    ['foliageWisteria',get('foliageWisteria')],
    ['foliageGreen',get('foliageGreen')],
    ['foliageCypress',get('foliageCypress')]
  ])
  const roadMask=buildRoadMask(m)
  const aven=m.region==='aven'

  if(m.room){
    const ops=m.room==='Command'||m.room==='Observatory'||m.room==='Watchtower'
    const floor=get(ops?'floorOps':'floorParquet')
    const walls=get('wallRoom'),rug=get('rug'),cap=get('stoneCap'),win=get('windowLit')
    // Solid floor plane at Y = 0
    floor.quad(0,0,m.h, m.w,0,m.h, m.w,0,0, 0,0,0, 0,0,m.w/48,m.h/48,[1,.98,.96])
    // Ornate central woven rug matching 2D/2.5D room layout
    rug.quad(152,0.25,243, 424,0.25,243, 424,0.25,96, 152,0.25,96, 0,0,1,1)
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
    // Exit mat threshold on south edge
    emissive.quad(260,0.4,284, 316,0.4,284, 316,0.4,248, 260,0.4,248, 0,0,1,1,[.35,.92,.92])
    // Interior props (tables, shelves, screens, flowers, pylons)
    for(const o of m.props){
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
          terrainBuf.quad(x,0,nz, nx,0,nz, nx,0,z, x,0,z, x/m.w,z/m.h,nx/m.w,nz/m.h)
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
      // Four real stone arched viaduct bridges matching EXACT World.waters crossings!
      b.crossings.forEach((cy,i)=>addBridge(b,cy,i,get,emissive))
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
    // Dramatic distant terraced cliff ridges framing the horizon on all sides
    if(aven){
      const ridges:[number,number,number,number,number,number][]=[
        [-420,-460,640,190,280,.72],[1680,-490,780,220,300,.70],
        [400,-680,720,260,260,.62],[2520,540,420,165,1200,.76],
        [-310,680,380,155,1150,.76],[1160,1850,1800,120,360,.64]
      ]
      for(const [rx,rz,rw,rh,rd,tone] of ridges){
        cliff.box(rx,-110,rz,rw,rh,rd,110,[tone*.92,tone*.95,tone*1.08],0.68)
      }
      // Low scenic cliff-rim stone safety walls along outer north overlook
      get('ashlar').box(600,0,16,120,11,6,32)
      get('stoneCap').box(600,11,16,124,3,8,24)
    }

    // --- ALL SOLID WORLD PROPS (1:1 from World.props!) ---
    const timber=get('timber'),cap=get('stoneCap'),ashlar=get('ashlar')
    for(const o of m.props){
      const cx=o.x,cz=o.y-o.h*.5
      if(o.kind==='house')addHouse(o,get,m.region)
      else if(o.kind==='stall')addStall(o,get)
      else if(o.kind==='tree'||o.kind==='pine')addTree(o,timber,foliageMap,aven)
      else if(o.kind==='lamp')addLamp(cx,0,cz,timber,cap,emissive,aven?46:34)
      else if(o.kind==='wall'){
        if(o.label==='rail'){
          timber.box(cx,6,cz,o.w,3,3,24)
          timber.box(cx,14,cz,o.w,3,3,24)
          const n=Math.max(2,Math.ceil(o.w/26))
          for(let i=0;i<=n;i++){
            const px=cx-o.w/2+(o.w*i/n)
            timber.box(px,0,cz,4.5,20,4.5,18)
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
          get('flowerBed').card(fx,13,cz,24,18,i*.7,WHITE,0.12)
          get('flowerBed').card(fx,13,cz,24,18,i*.7+Math.PI*.5,WHITE,-0.12)
        }
      }else if(o.kind==='fountain'){
        const rad=o.w*.56
        cap.cylinder(cx,0,cz,rad,rad,12,10,32,[.96,.92,.92])
        waterBuf.cylinder(cx,10,cz,rad-4,rad-4,2.5,10,24,[1,1,1],true)
        cap.cylinder(cx,10,cz,9,6,34,8,24,[.98,.95,.92])
        cap.cylinder(cx,40,cz,11,11,4,8,20)
        emissive.box(cx,44,cz,5,5,5,12,[.62,.96,.98])
      }else if(o.kind==='bench'){
        timber.box(cx,5,cz,o.w,3,o.h,24)
        timber.box(cx,8,cz-o.h*.4,o.w,8,2.5,24)
        for(const sx of [-1,1])cap.box(cx+sx*(o.w*.38),0,cz,3,8,o.h,16,[.28,.26,.34])
      }else if(o.kind==='rock'){
        cliff.box(cx,0,cz,o.w+6,13+(o.seed%9),o.h+5,28,[.90,.88,.94],0.75)
        cliff.box(cx+3,8,cz-2,o.w*.65,8+(o.seed%6),o.h*.65,24,[1,.96,.98],0.85)
      }else if(o.kind==='pylon'||o.kind==='crystal'){
        cap.box(cx,0,cz,o.w,46,o.h,28,m.region==='port'?[.34,.32,.40]:[.44,.48,.62])
        emissive.box(cx,14,cz,o.w*.45,26,o.h*.45,16,m.region==='veyra'?[1,.62,.36]:m.region==='port'?[1,.84,.48]:[.42,.96,.98])
        cap.box(cx,46,cz,o.w+4,5,o.h+4,20,[.86,.74,.48])
      }else if(o.kind==='cargo'){
        const k:TexKey=m.region==='neris'?'steelPlate':m.region==='port'?'caution':m.region==='thalos'?'stoneCap':'timber'
        get(k).box(cx,0,cz,o.w,28,o.h,32,m.region==='neris'?[.76,.88,.92]:WHITE,0.80)
      }else if(o.kind==='screen'){
        cap.box(cx,0,cz,o.w,42,o.h,32,[.36,.44,.58])
        emissive.box(cx,18,cz+o.h*.3,o.w*.76,18,4,20,[.38,.95,.98])
      }else if(o.kind==='shuttle'){
        get('steelPlate').box(cx,2,cz,o.w*.72,34,o.h*.85,42,[.84,.82,.94],0.80)
        cap.box(cx,36,cz,o.w*.42,16,o.h*.58,32,[.62,.66,.78])
        emissive.box(cx,36,cz+o.h*.28,o.w*.30,10,4,16,[.38,.92,.98])
        for(const sx of [-1,1]){
          cap.box(cx+sx*o.w*.44,4,cz,24,26,28,28,[.36,.34,.48])
          emissive.box(cx+sx*o.w*.44,2,cz+14,16,6,4,16,[.42,.96,.98])
        }
      }
    }
  }

  const batches=new Map<TexKey,Float32Array>()
  for(const [k,b] of buffers.entries()){
    if(b.data.length)batches.set(k,b.toArray())
  }
  return {
    batches,
    emissive:emissive.toArray(),
    water:waterBuf.toArray(),
    waterfall:waterfallBuf.toArray(),
    terrain:terrainBuf.toArray(),
    roadMask,
    isRoom:Boolean(m.room),
    w:m.w,h:m.h
  }
}
