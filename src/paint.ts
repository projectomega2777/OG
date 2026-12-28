// Geometry primitives are drawn at the same pixel density across the world.
export type Pen=CanvasRenderingContext2D
export function pen(w=576,h=324){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  const p=c.getContext('2d')!
  p.imageSmoothingEnabled=false
  return p
}
export function rect(c:Pen,x:number,y:number,w:number,h:number,col:string|CanvasGradient){
  c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))
}
export function disk(c:Pen,x:number,y:number,r:number,col:string,aspect=1){
  for(let i=-Math.floor(r*aspect);i<=r*aspect;i++){
    const d=Math.round(Math.sqrt(Math.max(0,r*r-i*i/aspect/aspect)))
    rect(c,x-d,y+i,d*2+1,1,col)
  }
}
export function line(c:Pen,x:number,y:number,xx:number,yy:number,col:string,w=1){
  const n=Math.max(1,Math.abs(xx-x),Math.abs(yy-y))
  for(let i=0;i<=n;i++)rect(c,x+(xx-x)*i/n,y+(yy-y)*i/n,w,w,col)
}
export function glow(c:Pen,x:number,y:number,r:number,col:string){
  const a=c.createRadialGradient(x,y,0,x,y,r)
  a.addColorStop(0,col);a.addColorStop(1,col.slice(0,7)+'00')
  rect(c,x-r,y-r,2*r,2*r,a)
}
export function grade(c:Pen,y:number,end:number,...colors:string[]){
  const a=c.createLinearGradient(0,y,0,end)
  colors.forEach((k,i)=>a.addColorStop(i/(colors.length-1),k))
  return a
}
export function rand(seed:number){
  return (n=1)=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296*n}
}
export const cyan='#7efaf1',gold='#ffc572',night='#100e23',ice='#f2f6ff'
