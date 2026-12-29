// Pure zero-dependency 4x4 column-major matrix math shared by Camera and WebGL renderer.
// Coordinate system: Right-handed, +X = East (World.x), +Y = Up (elevation), +Z = South (World.y).
import type {Pt} from './data.ts'

export type Vec3=[number,number,number]
export type Mat4=number[]

export interface Camera3DState {
  eye:Vec3
  target:Vec3
  yaw:number
  pitch:number
  fov:number
  aspect:number
  near:number
  far:number
  dist:number
  view:Mat4
  proj:Mat4
  viewProj:Mat4
  invViewProj:Mat4
}

export function sub3(a:Vec3,b:Vec3):Vec3{return [a[0]-b[0],a[1]-b[1],a[2]-b[2]]}
export function dot3(a:Vec3,b:Vec3):number{return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]}
export function cross3(a:Vec3,b:Vec3):Vec3{
  return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
}
export function norm3(a:Vec3):Vec3{
  const l=Math.hypot(a[0],a[1],a[2])||1
  return [a[0]/l,a[1]/l,a[2]/l]
}

export function mulMat4(a:Mat4,b:Mat4):Mat4{
  const r=new Array<number>(16).fill(0)
  for(let col=0;col<4;col++){
    const c4=col*4
    for(let row=0;row<4;row++){
      r[c4+row]=a[row]*b[c4]+a[4+row]*b[c4+1]+a[8+row]*b[c4+2]+a[12+row]*b[c4+3]
    }
  }
  return r
}

export function perspectiveMat4(fovY:number,aspect:number,near:number,far:number):Mat4{
  const f=1/Math.tan(fovY*.5),nf=1/(near-far)
  return [
    f/aspect,0,0,0,
    0,f,0,0,
    0,0,(far+near)*nf,-1,
    0,0,2*far*near*nf,0
  ]
}

export function lookAtMat4(eye:Vec3,target:Vec3,up:Vec3=[0,1,0]):Mat4{
  const f=norm3(sub3(target,eye))
  const s=norm3(cross3(f,up))
  const u=cross3(s,f)
  return [
    s[0],u[0],-f[0],0,
    s[1],u[1],-f[1],0,
    s[2],u[2],-f[2],0,
    -dot3(s,eye),-dot3(u,eye),dot3(f,eye),1
  ]
}

export function invertMat4(m:Mat4):Mat4{
  const inv=new Array<number>(16)
  inv[0]=m[5]*m[10]*m[15]-m[5]*m[11]*m[14]-m[9]*m[6]*m[15]+m[9]*m[7]*m[14]+m[13]*m[6]*m[11]-m[13]*m[7]*m[10]
  inv[4]=-m[4]*m[10]*m[15]+m[4]*m[11]*m[14]+m[8]*m[6]*m[15]-m[8]*m[7]*m[14]-m[12]*m[6]*m[11]+m[12]*m[7]*m[10]
  inv[8]=m[4]*m[9]*m[15]-m[4]*m[11]*m[13]-m[8]*m[5]*m[15]+m[8]*m[7]*m[13]+m[12]*m[5]*m[11]-m[12]*m[7]*m[9]
  inv[12]=-m[4]*m[9]*m[14]+m[4]*m[10]*m[13]+m[8]*m[5]*m[14]-m[8]*m[6]*m[13]-m[12]*m[5]*m[10]+m[12]*m[6]*m[9]
  inv[1]=-m[1]*m[10]*m[15]+m[1]*m[11]*m[14]+m[9]*m[2]*m[15]-m[9]*m[3]*m[14]-m[13]*m[2]*m[11]+m[13]*m[3]*m[10]
  inv[5]=m[0]*m[10]*m[15]-m[0]*m[11]*m[14]-m[8]*m[2]*m[15]+m[8]*m[3]*m[14]+m[12]*m[2]*m[11]-m[12]*m[3]*m[10]
  inv[9]=-m[0]*m[9]*m[15]+m[0]*m[11]*m[13]+m[8]*m[1]*m[15]-m[8]*m[3]*m[13]-m[12]*m[1]*m[11]+m[12]*m[3]*m[9]
  inv[13]=m[0]*m[9]*m[14]-m[0]*m[10]*m[13]-m[8]*m[1]*m[14]+m[8]*m[2]*m[13]+m[12]*m[1]*m[10]-m[12]*m[2]*m[9]
  inv[2]=m[1]*m[6]*m[15]-m[1]*m[7]*m[14]-m[5]*m[2]*m[15]+m[5]*m[3]*m[14]+m[13]*m[2]*m[7]-m[13]*m[3]*m[6]
  inv[6]=-m[0]*m[6]*m[15]+m[0]*m[7]*m[14]+m[4]*m[2]*m[15]-m[4]*m[3]*m[14]-m[12]*m[2]*m[7]+m[12]*m[3]*m[6]
  inv[10]=m[0]*m[5]*m[15]-m[0]*m[7]*m[13]-m[4]*m[1]*m[15]+m[4]*m[3]*m[13]+m[12]*m[1]*m[7]-m[12]*m[3]*m[5]
  inv[14]=-m[0]*m[5]*m[14]+m[0]*m[6]*m[13]+m[4]*m[1]*m[14]-m[4]*m[2]*m[13]-m[12]*m[1]*m[6]+m[12]*m[2]*m[5]
  inv[3]=-m[1]*m[6]*m[11]+m[1]*m[7]*m[10]+m[5]*m[2]*m[11]-m[5]*m[3]*m[10]-m[9]*m[2]*m[7]+m[9]*m[3]*m[6]
  inv[7]=m[0]*m[6]*m[11]-m[0]*m[7]*m[10]-m[4]*m[2]*m[11]+m[4]*m[3]*m[10]+m[8]*m[2]*m[7]-m[8]*m[3]*m[6]
  inv[11]=-m[0]*m[5]*m[11]+m[0]*m[7]*m[9]+m[4]*m[1]*m[11]-m[4]*m[3]*m[9]-m[8]*m[1]*m[7]+m[8]*m[3]*m[5]
  inv[15]=m[0]*m[5]*m[10]-m[0]*m[6]*m[9]-m[4]*m[1]*m[10]+m[4]*m[2]*m[9]+m[8]*m[1]*m[6]-m[8]*m[2]*m[5]
  const det=m[0]*inv[0]+m[1]*inv[4]+m[2]*inv[8]+m[3]*inv[12]
  if(Math.abs(det)<1e-12)return [1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]
  const d=1/det
  for(let i=0;i<16;i++)inv[i]*=d
  return inv
}

export function transformVec4(m:Mat4,x:number,y:number,z:number,w=1):[number,number,number,number]{
  return [
    m[0]*x+m[4]*y+m[8]*z+m[12]*w,
    m[1]*x+m[5]*y+m[9]*z+m[13]*w,
    m[2]*x+m[6]*y+m[10]*z+m[14]*w,
    m[3]*x+m[7]*y+m[11]*z+m[15]*w
  ]
}

export function buildCamera3D(eye:Vec3,target:Vec3,yaw:number,pitch:number,dist:number,fov=0.90,aspect=16/9,near=6,far=2400):Camera3DState{
  const view=lookAtMat4(eye,target,[0,1,0])
  const proj=perspectiveMat4(fov,aspect,near,far)
  const viewProj=mulMat4(proj,view)
  const invViewProj=invertMat4(viewProj)
  return {eye,target,yaw,pitch,fov,aspect,near,far,dist,view,proj,viewProj,invViewProj}
}

// Projects world point (p.x, lift, p.y) into normalized viewport [0,1]x[0,1] coordinates.
export function project3d(cam:Camera3DState,p:Pt,lift=0):Pt{
  const [cx,cy,,cw]=transformVec4(cam.viewProj,p.x,lift,p.y,1)
  const w=Math.abs(cw)<1e-5?(cw<0?-1e-5:1e-5):cw
  return {x:(cx/w+1)*.5,y:(1-cy/w)*.5}
}

// Casts a perspective ray from normalized viewport pointer [0,1]x[0,1] onto horizontal plane Y=lift.
export function unprojectToPlane(cam:Camera3DState,pointer:Pt,lift=0):Pt{
  const nx=pointer.x*2-1,ny=1-pointer.y*2
  const [ax,ay,az,aw]=transformVec4(cam.invViewProj,nx,ny,-1,1)
  const [bx,by,bz,bw]=transformVec4(cam.invViewProj,nx,ny,1,1)
  const p0:Vec3=[ax/aw,ay/aw,az/aw]
  const p1:Vec3=[bx/bw,by/bw,bz/bw]
  const dx=p1[0]-p0[0],dy=p1[1]-p0[1],dz=p1[2]-p0[2]
  if(Math.abs(dy)<1e-4||(lift-p0[1])/dy<0){
    // Ray points above or parallel to ground plane: project far forward in XZ direction.
    const hl=Math.hypot(dx,dz)||1
    return {x:cam.target[0]+(dx/hl)*420,y:cam.target[2]+(dz/hl)*420}
  }
  const t=(lift-p0[1])/dy
  return {x:p0[0]+dx*t,y:p0[2]+dz*t}
}
