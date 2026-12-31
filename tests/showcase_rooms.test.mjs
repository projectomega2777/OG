import test from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game.ts'
import {allStages} from '../src/data.ts'
import {fresh} from '../src/save.ts'
import {outside,exterior,inside,interior} from '../src/world.ts'
import {rooms} from '../src/rooms3d.ts'

test('interact at every exterior threshold, return to the correct street, and use each HQ stair',()=>{
  const reached=new Set()
  for(const region of ['aven','port','neris','thalos','veyra']){
    const m=outside(region)
    for(const house of m.props.filter(p=>p.kind==='house')){
      const spawn=exterior(house)
      // Roam away from the main objective. Sera owns the Festival Hall prompt until her scene ends.
      const stage=region==='veyra'?'brief':'festival'
      const g=new Game(allStages.find(s=>s.id===stage),{...fresh(),stage,location:region,spawn},()=>{})
      assert.equal(g.m,m)
      assert.equal(g.focus?.action,'door',house.label)
      assert.equal(g.focus.id,house.label)
      g.interact(g.focus)
      assert.equal(g.m.room,house.label)
      reached.add(g.m.room)
      assert.deepEqual([g.p.x,g.p.y],inside)
      assert.equal(g.focus.action,'exit')
      g.interact(g.focus)
      assert.equal(g.m,m)
      assert.deepEqual([g.p.x,g.p.y],spawn)
      assert.ok(!m.solid(g.p.x,g.p.y,7))
    }
  }
  for(const room of ['Command HQ','Command HQ F2','Command HQ F3']){
    const m=interior('aven',room)
    for(const stair of m.stairs){
      const g=new Game(allStages.find(s=>s.id==='brief'),{...fresh(),stage:'brief',room,spawn:[stair.x,stair.y]},()=>{})
      assert.equal(g.focus?.action,'stair')
      g.interact(g.focus)
      assert.equal(g.m.room,stair.to)
      assert.deepEqual([g.p.x,g.p.y],stair.spawn)
      reached.add(stair.to)
    }
  }
  assert.deepEqual([...reached].sort(),Object.keys(rooms).sort())
})
