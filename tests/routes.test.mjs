import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game.ts'
import {fresh} from '../src/save.ts'
import {chapter,commissions} from '../src/data.ts'
import {distance} from '../src/physics.ts'
import {pos,xy} from '../src/world.ts'

// Use the public simulation contract and movement keys. No timing claims from this test.
function traverse(s,run){
  const g=new Game(s,run,()=>{}),phases=new Set()
  let held=new Set(),press=new Set()
  for(let frame=0;frame<120*(s.id==='promise'?160:90)&&g.status==='active';frame++){
    if(frame%5===0){
      held.clear()
      const {p,foes,target,focus}=g
      const d=distance(p,target)
      if(focus&&(['door','exit','use','inspect','parcel-pick','parcel-deliver','water'].includes(focus.action)||s.survey&&focus.action==='find')&&distance(focus,target)<45)press.add('act')
      if(s.relic&&d<73||run.relic&&g.energy>=100&&foes.length&&d<135)press.add('burst')
      if(foes.length){
        held.add('fire')
        for(const e of foes)if(e.boss)phases.add(e.phase)
        if(!p.swing&&(s.counter?g.bolts.some(b=>!b.good&&distance(p,b)<47):d<47))press.add('strike')
        if(!s.counter&&!p.cool&&foes.some(f=>f.warning>0&&f.warning<.14))press.add('dash')
      }
      if(!foes.length||d>42){
        const [x,y]=g.path.find(q=>distance(p,xy(q))>13)||pos(target)
        if(Math.abs(x-p.x)>3)held.add(x>p.x?'right':'left')
        if(Math.abs(y-p.y)>3)held.add(y>p.y?'down':'up')
      }
    }
    g.step(1/120,{held,press});press.clear()
  }
  assert.equal(g.status,'won',s.id+' '+g.reason+' at '+JSON.stringify(pos(g.p))+' goal '+JSON.stringify(pos(g.target))+' '+g.m.room)
  if(['arena','sentinel'].includes(s.id))assert.equal(phases.size,3)
  if(s.relic)run.relic=true
  if(s.packet)run.packets=s.packet
  if(s.reward)run.medals.push(s.reward)
  run.saved+=s.rescue||0
  return g
}
for(const s of commissions){
  test('Optional Aven assignment · '+s.title,()=>{
    const run=fresh()
    run.spawn=[782,953];run.upgrade='shell';run.stage=s.id
    traverse(s,run)
    if(s.survey)assert.equal(run.finds.length,10)
  })
}
for(const [hard,module] of [[false,'flux'],[true,'shell']]){
  test((hard?'Challenge':'Standard')+' reaches every district and the cliffhanger with '+module,()=>{
    const run=fresh(hard)
    for(const s of chapter){
      run.stage=s.id
      if(s.spawn){run.room=s.arrival||'';run.spawn=s.spawn}
      const g=traverse(s,run)
      run.room=g.m.room;run.spawn=pos(g.p)
      if(s.upgrade)run.upgrade=module
    }
    assert.equal(run.saved,10);assert.equal(run.packets,3);assert.equal(run.medals.length,4);assert.ok(run.relic)
  })
}
