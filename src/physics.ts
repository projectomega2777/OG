import type {Stage} from './data.ts'
export const W=576,H=324,G=256
export const clamp=(x:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,x))
export const pit=(stage:Stage,x:number)=>stage.pits?.find(([l,w])=>x>=l&&x<l+w)
export function platforms(stage:Stage) {
  return (stage.rails||[]).map(([x,h,w,fragile])=>({x,y:G-h,w,fragile,timer:0}))
}
export type Platforms=ReturnType<typeof platforms>
// Feet anchor. One-way ledges allow jumping through the underside.
export function land(s:Stage,rails:Platforms,x:number,prev:number,next:number){
  if(next<prev)return
  let top=(!pit(s,x)&&prev<=G&&next>=G)?G:Infinity
  for(const l of rails){
    if(l.timer<=0.75&&x>=l.x-4&&x<=l.x+l.w+4&&prev<=l.y&&next>=l.y){
      top=Math.min(top,l.y)
      if(l.fragile&&!l.timer)l.timer=.001
    }
  }
  if(top<Infinity)return top
}
export function hazard(type:string,time:number,x:number){
  const phase=(time+x*.014)%(type==='arc'?2.55:3.35)
  return phase<.76?'warn':phase<1.33?'hot':'safe'
}
