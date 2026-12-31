import type {Pt,XY} from './data.ts'
import type {World} from './world.ts'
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
// Cached walkability per district + pooled stamped A* (zero per-call allocations).
// Used for the map trail, escorts and pursuit.
const grids=new WeakMap<World,Uint8Array>()
let poolSize=0,stamp=0
let prevPool=new Int32Array(0),seenPool=new Int32Array(0),closedPool=new Int32Array(0)
let gPool=new Float32Array(0),heapIdx=new Int32Array(0),heapF=new Float32Array(0)
function ensurePools(n:number){
  if(n>poolSize){
    poolSize=n
    prevPool=new Int32Array(n);seenPool=new Int32Array(n);closedPool=new Int32Array(n)
    gPool=new Float32Array(n);heapIdx=new Int32Array(n);heapF=new Float32Array(n)
  }
  if(++stamp>=0x7fffffff){stamp=1;seenPool.fill(0);closedPool.fill(0)}
}
export function route(m:World,from:Pt,to:Pt):XY[]{
  if(visible(m,from,to,9))return [[to.x,to.y]]
  const size=12,w=Math.ceil(m.w/size),h=Math.ceil(m.h/size),len=w*h
  const pack=(x:number,y:number)=>Math.max(0,Math.min(w-1,Math.round(x/size)))+Math.max(0,Math.min(h-1,Math.round(y/size)))*w
  const gx=(i:number)=>(i%w)*size,gy=(i:number)=>Math.floor(i/w)*size
  let grid=grids.get(m)
  if(!grid){
    grid=new Uint8Array(len)
    for(let i=0;i<len;i++)grid[i]=m.solid(gx(i),gy(i),10)?0:1
    grids.set(m,grid)
  }
  ensurePools(len)
  const st=stamp
  const seed=pack(from.x,from.y),target=pack(to.x,to.y)
  const tx=target%w,ty=Math.floor(target/w)
  let hLen=0
  const push=(idx:number,f:number)=>{
    let i=hLen++
    while(i>0){
      const p=(i-1)>>1
      if(heapF[p]<=f)break
      heapIdx[i]=heapIdx[p];heapF[i]=heapF[p];i=p
    }
    heapIdx[i]=idx;heapF[i]=f
  }
  const pop=()=>{
    const out=heapIdx[0],last=heapIdx[--hLen],lf=heapF[hLen]
    let i=0
    while(true){
      let c=i*2+1;if(c>=hLen)break
      if(c+1<hLen&&heapF[c+1]<heapF[c])c++
      if(heapF[c]>=lf)break
      heapIdx[i]=heapIdx[c];heapF[i]=heapF[c];i=c
    }
    if(hLen>0){heapIdx[i]=last;heapF[i]=lf}
    return out
  }
  let best=seed,dBest=Infinity
  for(let row=-2;row<=2;row++)for(let col=-2;col<=2;col++){
    const a=seed+row*w+col
    if(a>=0&&a<len&&grid[a]&&seenPool[a]!==st&&visible(m,from,{x:gx(a),y:gy(a)},6)){
      seenPool[a]=st;prevPool[a]=-2;gPool[a]=0
      push(a,(Math.abs(tx-a%w)+Math.abs(ty-Math.floor(a/w)))*1.15)
    }
  }
  if(!hLen&&seed>=0&&seed<len){seenPool[seed]=st;prevPool[seed]=-2;gPool[seed]=0;push(seed,0)}
  while(hLen>0){
    const a=pop()
    if(closedPool[a]===st)continue
    closedPool[a]=st
    const ax=a%w,ay=Math.floor(a/w)
    const d=(tx-ax)*(tx-ax)+(ty-ay)*(ty-ay)
    if(d<dBest){best=a;dBest=d}
    if(a===target)break
    const ng=gPool[a]+1
    for(const b of [a-1,a+1,a-w,a+w]){
      if(b<0||b>=len||!grid[b]||closedPool[b]===st)continue
      if(seenPool[b]!==st||ng<gPool[b]){
        seenPool[b]=st;prevPool[b]=a;gPool[b]=ng
        push(b,ng+(Math.abs(tx-b%w)+Math.abs(ty-Math.floor(b/w)))*1.15)
      }
    }
  }
  const path:XY[]=[]
  for(let i=best;i>=0;i=prevPool[i])path.push([gx(i),gy(i)])
  path.reverse()
  if(!m.solid(to.x,to.y,7))path.push([to.x,to.y])
  let end=0
  for(let i=1;i<path.length;i++){
    if(!visible(m,from,{x:path[i][0],y:path[i][1]},8))break
    end=i
  }
  return path.slice(end)
}
