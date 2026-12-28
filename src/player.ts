import {G,clamp,land} from './physics.ts'
import type {Game} from './game.ts'
import type {Action} from './save.ts'
export type Input={held:Set<Action>,press:Set<Action>,mouse?:{x:number,y:number}}
export function player(max:number){
  return {x:64,y:G,vx:0,vy:0,dir:1,on:true,coyote:.11,buffer:0,dash:0,cool:0,air:true,
    inv:0,shot:0,swing:0,hp:max,max,aim:0,run:0,hit:0}
}
export function move(g:Game,i:Input,dt:number){
  const p=g.p
  for(const k of ['dash','cool','inv','shot','swing','hit','buffer','coyote'] as const)p[k]=Math.max(0,p[k]-dt)
  const dir=Number(i.held.has('right'))-Number(i.held.has('left'))
  if(p.on){p.coyote=.1;p.air=true}
  if(i.press.has('jump'))p.buffer=.135
  if(!p.dash){
    if(dir)p.dir=dir
    const speed=dir*148
    p.vx+=clamp(speed-p.vx,-dt*1600,dt*1600)
    if(p.buffer&&p.coyote){
      p.vy=-396;p.coyote=p.buffer=0;p.on=false;g.fx(p.x,p.y,'#c1b4ed',6);g.sound('jump')
    }
    if(!i.held.has('jump')&&p.vy< -145)p.vy+=dt*1310
    p.vy=Math.min(492,p.vy+dt*(g.stage.place==='lab'?680:910))
    if(i.press.has('dash')&&p.air&&!p.cool){
      p.dash=.155;p.cool=g.run.upgrade==='flux'?.48:.86;p.inv=Math.max(p.inv,.24)
      p.air=false;g.sound('dash')
    }
  }
  if(p.dash){p.vy=0;p.vx=p.dir*506;g.fx(p.x,p.y-15,'#6efafa',2)}
  p.x=clamp(p.x+p.vx*dt,12,g.stage.width-12)
  const next=p.y+p.vy*dt
  const floor=land(g.stage,g.rails,p.x,p.y,next)
  if(floor!==undefined&&!p.on&&p.vy>200)g.fx(p.x,floor,'#a79cc7',5)
  p.on=floor!==undefined
  p.y=floor??next
  if(p.on){p.vy=0;p.run+=Math.abs(p.vx)*dt*.09}
  if(p.y>339)g.fail('Fell from the route')
}
