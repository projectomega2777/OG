import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh} from '../src/save.ts'
import {Game} from '../src/game.ts'
import {allStages} from '../src/data.ts'
import {outside,exterior,interior,inside} from '../src/world.ts'
import {fieldwork} from '../src/districts.ts'
import {ShipSession} from '../src/spaceship.ts'
import {canTravelTo,dockSpawn,planetIds} from '../src/starmap.ts'
import {move} from '../src/player.ts'

const stage=id=>allStages.find(s=>s.id===id)
const input=(...keys)=>({held:new Set(keys),press:new Set()})
test('release at any simulation boundary stops locomotion, without cancelling a roll',()=>{
  const g=new Game(stage('lift'),{...fresh(),stage:'lift',spawn:[341,464]},()=>{})
  for(const k of ['up','left','down','right']){
    const i=input(k,'sprint')
    for(let j=0;j<24;j++)move(g,i,1/120)
    assert.ok(g.p.sprinting)
    const {x,y}=g.p
    for(let j=0;j<90;j++)move(g,input(),1/120)
    assert.deepEqual([g.p.x,g.p.y,g.p.vx,g.p.vy,g.p.sprinting],[x,y,0,0,false])
  }
  const i=input('down');i.press.add('dash')
  move(g,i,1/120)
  const y=g.p.y
  for(let j=0;j<12;j++)move(g,input(),1/120)
  assert.ok(g.p.y>y+20)
  for(let j=0;j<90;j++)move(g,input(),1/120)
  assert.equal(g.p.vy,0)
})
test('every earned route supports a manual approach, shield and touchdown',()=>{
  for(const from of planetIds)for(const to of planetIds){
    if(from===to)continue
    const run={...fresh(),stage:'festival',location:from==='veyra'?'':from,visited:[...planetIds],packets:3}
    assert.ok(canTravelTo(to,run).allowed,from+' '+to)
    const s=new ShipSession();s.reset(from,to);s.launch()
    for(let j=0;j<900;j++)s.step(1/60,new Set(['boost']))
    assert.equal(s.phase,'flight')
    assert.equal(s.z,1670)
    for(let j=0;j<600&&s.phase==='flight';j++){
      const held=new Set(['thrust'])
      if(Math.abs(s.sx-s.portX)>9)held.add(s.sx<s.portX?'right':'left')
      if(Math.abs(s.sy-s.portY)>9)held.add(s.sy<s.portY?'down':'up')
      s.step(1/60,held)
    }
    assert.equal(s.phase,'arrived')
    assert.equal(s.speed,0)
  }
  const impact=armed=>{
    const s=new ShipSession();s.reset('aven','neris');s.launch()
    if(armed)s.triggerBrace()
    s.meteors[0].z=2;s.meteors[0].x=s.meteors[0].y=0
    assert.ok(s.step(1/60,new Set(['thrust'])))
    return s.shields
  }
  assert.ok(impact(true)>impact(false))
})
for(const region of ['thalos','veyra'])test(region+' expanded routes, work orders, unique rewards and intact main objectives',()=>{
  const m=outside(region),[sx,sy]=dockSpawn[region],w=Math.ceil(m.w/8),seen=new Set()
  const code=(x,y)=>Math.floor(y/8)*w+Math.floor(x/8)
  const queue=[code(sx,sy)]
  for(const j of queue)for(const k of [j+1,j-1,j+w,j-w]){
    if(!seen.has(k)&&!m.solid((k%w)*8+4,Math.floor(k/w)*8+4,7)){seen.add(k);queue.push(k)}
  }
  assert.ok(seen.size*64>4400000)
  for(const f of m.finds)assert.ok(seen.has(code(f.x,f.y)),f.label)
  for(const j of fieldwork.filter(f=>f.region===region)){
    const door=exterior(m.door(j.room))
    assert.ok(seen.has(code(...door)),j.room)
    const id=region==='thalos'?'relay':'festival'
    const run={...fresh(),stage:id,spawn:door}
    const g=new Game(stage(id),run,()=>{})
    const interact=()=>g.interact(g.focus)
    assert.equal(g.focus.id,j.room);interact();assert.equal(g.m.room,j.room)
    Object.assign(g.p,{x:232,y:166})
    assert.equal(g.focus.id,'work-'+j.name)
    interact();assert.equal(run.score,0)
    g.m=m;Object.assign(g.p,{x:j.sx,y:j.sy})
    assert.equal(g.focus.id,j.site);interact()
    g.m=interior(region,j.room);Object.assign(g.p,{x:232,y:166})
    interact();interact()
    assert.equal(run.score,325);assert.equal(run.stage,id)
    assert.equal(run.packets,0);assert.deepEqual(run.supplies,['work-'+j.name])
    Object.assign(g.p,{x:inside[0],y:inside[1]});interact()
    assert.equal(g.m,m)
  }
})
