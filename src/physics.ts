import type {Pt,XY} from './data.ts'
import type {World} from './world.ts'
export const W=576,H=324
export const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n))
export const distance=(p:Pt,q:Pt)=>Math.hypot(q.x-p.x,q.y-p.y)
export const angle=(p:Pt,q:Pt)=>Math.atan2(q.y-p.y,q.x-p.x)
export function slide(m:World,p:Pt,dx:number,dy:number,r=7){
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/4))
  for(let i=0;i<n;i++){
    if(!m.solid(p.x+dx/n,p.y,r))p.x+=dx/n
    if(!m.solid(p.x,p.y+dy/n,r))p.y+=dy/n
  }
}
export function visible(m:World,p:Pt,q:Pt,r=2){
  const steps=Math.ceil(distance(p,q)/5)
  for(let i=1;i<steps;i++){
    if(m.solid(p.x+(q.x-p.x)*i/steps,p.y+(q.y-p.y)*i/steps,r))return false
  }
  return true
}
// Cached walkability per district. Used for the map trail, escorts and pursuit.
const grids=new WeakMap<World,Uint8Array>()
export function route(m:World,from:Pt,to:Pt):XY[]{
  if(visible(m,from,to,9))return [[to.x,to.y]]
  const size=12,w=Math.ceil(m.w/size),h=Math.ceil(m.h/size)
  const pack=(x:number,y:number)=>Math.round(x/size)+Math.round(y/size)*w
  const x=(i:number)=>i%w*size,y=(i:number)=>Math.floor(i/w)*size
  let grid=grids.get(m)
  if(!grid){
    grid=new Uint8Array(w*h)
    for(let i=0;i<grid.length;i++)grid[i]=m.solid(x(i),y(i),10)?0:1
    grids.set(m,grid)
  }
  const seed=pack(from.x,from.y),target=pack(to.x,to.y)
  const prev=new Int32Array(grid.length).fill(-1),queue=new Int32Array(grid.length)
  let best=seed,dBest=Infinity,n=0
  for(let row=-2;row<=2;row++)for(let col=-2;col<=2;col++){
    const a=seed+row*w+col
    if(grid[a]&&visible(m,from,{x:x(a),y:y(a)},6)){queue[n++]=a;prev[a]=-2}
  }
  for(let k=0;k<n;k++){
    const a=queue[k],d=(to.x-x(a))**2+(to.y-y(a))**2
    if(d<dBest){best=a;dBest=d}
    if(a===target)break
    for(const b of [a-1,a+1,a-w,a+w])if(grid[b]&&prev[b]===-1){
      prev[b]=a;queue[n++]=b
    }
  }
  const path:XY[]=[]
  for(let i=best;i>=0;i=prev[i])path.push([x(i),y(i)])
  path.reverse()
  if(!m.solid(to.x,to.y,7))path.push([to.x,to.y])
  let end=0
  for(let i=1;i<path.length;i++){
    if(!visible(m,from,{x:path[i][0],y:path[i][1]},8))break
    end=i
  }
  return path.slice(end)
}
