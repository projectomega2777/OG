import test from 'node:test'
import assert from 'node:assert/strict'
import {outside,interior,exterior,inside,exitDoorName} from '../src/world.ts'
import {rooms} from '../src/rooms3d.ts'
import {chapter} from '../src/data.ts'
import {fresh} from '../src/save.ts'
import {Game} from '../src/game.ts'

test('Command HQ footprint is at least 5x ordinary house with clear roads, door and zero overlap',()=>{
  const m=outside('aven')
  const hq=m.door('Command HQ')
  assert.ok(hq,'Command HQ exists on Aven')
  const ordinary=m.props.filter(o=>o.kind==='house'&&o.label!=='Command HQ')
  const avgArea=ordinary.reduce((s,o)=>s+o.w*o.h,0)/ordinary.length
  const hqArea=hq.w*hq.h
  assert.ok(hqArea/avgArea>=5,`Expected >=5x avg house area, got ${(hqArea/avgArea).toFixed(2)}x`)
  // No overlapping house footprints
  for(const other of ordinary){
    const overlapX=Math.abs(hq.x-other.x)<(hq.w+other.w)/2+16
    const overlapY=hq.y>other.y-other.h-16&&hq.y-hq.h<other.y+16
    assert.ok(!(overlapX&&overlapY),`Command HQ overlaps ${other.label}`)
  }
  // No water under HQ footprint or front plaza
  assert.equal(m.water(hq.x,hq.y,40),false)
  const [dx,dy]=exterior(hq)
  assert.equal(m.solid(dx,dy,9),false,'HQ entrance approach clear')
  for(let y=dy;y<=dy+85;y+=10)assert.equal(m.solid(dx,y,7),false,`Plaza blocked at y=${y}`)
  // No non-lamp prop sits inside the HQ entrance apron
  const blockers=m.props.filter(o=>o!==hq&&o.kind!=='lamp'&&Math.abs(o.x-dx)<40&&o.y>dy-6&&o.y-o.h<dy+50)
  assert.deepEqual(blockers,[],'No prop blocks Command HQ apron')
})

test('Command HQ has 3 connected floors with unique layouts, clear stairs, NPCs and safe exit',()=>{
  const hqFloors=['Command HQ','Command HQ F2','Command HQ F3']
  const seenLayouts=new Set()
  for(const name of hqFloors){
    const m=interior('aven',name)
    const plan=rooms[name]
    assert.ok(plan,`Plan missing for ${name}`)
    assert.equal(plan.stations.length,m.props.length,`Station mismatch on ${name}`)
    const sig=plan.stations.join(',')
    assert.ok(!seenLayouts.has(sig),`Duplicate layout on ${name}`)
    seenLayouts.add(sig)
    assert.ok(m.npcs.length>=2,`Expected >=2 NPCs on ${name}`)
    // Exit mat clear
    for(let y=195;y<=286;y++)for(const x of [268,288,308])assert.equal(m.solid(x,y,7),false,`Threshold blocked on ${name}`)
    // Every stair trigger & destination arrival spawn is walkable and non-overlapping
    for(const st of m.stairs){
      assert.equal(m.solid(st.x,st.y,7),false,`Stair blocked: ${name} -> ${st.to}`)
      assert.equal(m.solid(st.spawn[0],st.spawn[1],7),false,`Arrival spawn blocked: ${st.to}`)
      const dist=Math.hypot(st.x-st.spawn[0],st.y-st.spawn[1])
      assert.ok(dist>32,`Return bounce risk if stair spawn too close: ${dist}`)
      assert.equal(exitDoorName(st.to),'Command HQ')
    }
  }
  assert.equal(seenLayouts.size,3)
  assert.equal(Object.keys(rooms).length,39,'28 prior + 3 Command HQ floors + 8 Neris = 39')
  // Round-trip climb F1 -> F2 -> F3 -> F2 -> F1 -> exit outside
  const s=chapter.find(x=>x.id==='promise')
  assert.ok(s,'promise stage exists')
  const run=fresh();run.spawn=exterior(outside('aven').door('Command HQ'))
  const g=new Game(s,run,()=>{})
  g.interact({x:g.p.x,y:g.p.y,label:'Enter Command HQ',action:'door',id:'Command HQ'})
  assert.equal(g.m.room,'Command HQ')
  g.interact({x:494,y:202,label:'Up to Floor 2',action:'stair',id:'Command HQ F2'})
  assert.equal(g.m.room,'Command HQ F2')
  g.interact({x:494,y:202,label:'Up to Floor 3',action:'stair',id:'Command HQ F3'})
  assert.equal(g.m.room,'Command HQ F3')
  // Exit directly from Floor 3 lands safely on Command HQ plaza
  g.interact({x:inside[0],y:inside[1],label:'Go outside',action:'exit',id:'Command HQ F3'})
  assert.equal(g.m.room,'')
  assert.deepEqual([g.p.x,g.p.y],exterior(outside('aven').door('Command HQ')))
})
