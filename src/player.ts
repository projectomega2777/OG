import type {Game} from './game.ts'
import type {Action} from './save.ts'
import {slide,distance} from './physics.ts'
import {inResonanceWindow,triggerFractureBreak} from './fracture.ts'
export type Input={held:Set<Action>,press:Set<Action>,mouse?:{x:number,y:number},mouseClick?:boolean}
export function player(x:number,y:number,max:number){
  return {x,y,max,hp:max,dir:Math.PI/2,dodge:0,cool:0,inv:0,swing:0,shot:0,run:0,hit:0,roll:0,combo:0,comboTimer:0}
}
export function move(g:Game,i:Input,dt:number){
  const p=g.p
  for(const key of ['dodge','cool','inv','swing','shot','hit','comboTimer'] as const)p[key]=Math.max(0,p[key]-dt)
  if(p.comboTimer<=0)p.combo=0
  const u=Number(i.held.has('right'))-Number(i.held.has('left'))
  const v=Number(i.held.has('down'))-Number(i.held.has('up'))
  const moving=u||v
  const a=moving?Math.atan2(v,u):p.dir
  if(moving&&!p.dodge&&p.shot<.06&&!p.swing)p.dir=a
  if(i.press.has('dash')&&!p.cool){
    p.roll=a;p.dodge=.17;p.inv=Math.max(p.inv,.29)
    p.cool=g.run.upgrade==='flux'?.47:.88;g.sound('dash')
    if(inResonanceWindow(g.fracture)&&g.foes.some(e=>e.role==='warden'&&distance(p,e)<195)){
      triggerFractureBreak(g,'EVADE')
    }
  }
  if(moving||p.dodge){
    const heading=p.dodge?p.roll:a,speed=p.dodge?350:104
    slide(g.m,p,Math.cos(heading)*speed*dt,Math.sin(heading)*speed*dt)
    p.run+=dt*12
    if(p.dodge)g.fx(p.x,p.y-8,'#86fff5',1)
  }else p.run=0
}
