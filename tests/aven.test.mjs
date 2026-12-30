import {test} from 'node:test'
import assert from 'node:assert/strict'
import {outside,exterior,halfBridge,lane} from '../src/world.ts'
import {views,projections,Camera} from '../src/camera.ts'
import {liveNpcPos,npcGreetings} from '../src/daily.ts'
import {fresh,preferences} from '../src/save.ts'
import {Game} from '../src/game.ts'
import {chapter,commissions} from '../src/data.ts'
import {locFocus,locNotice,locRoom,locSpeaker} from '../src/i18n.ts'

const world=outside('aven')
test('Planted trees leave room to walk around the estate facade',()=>{
  for(const x of [276,514])assert.ok(!world.solid(x,185,10))
})
test('Survey detours keep their destination and other stops remain discoverable',()=>{
  const g=new Game(commissions.find(s=>s.id==='walk'),{...fresh(),stage:'walk',spawn:[782,953]},()=>{})
  const input={held:new Set(),press:new Set()}
  g.step(1/120,input)
  const goal=g.target
  Object.assign(g.p,{x:139,y:351})
  g.step(1/120,input)
  assert.equal(g.target,goal)
  assert.equal(g.focus.action,'find')
  g.interact(g.focus)
  assert.deepEqual(g.run.finds,['West orchard'])
  assert.equal(g.target,goal)
})
test('All stall counters offer bilingual directions without changing progress',()=>{
  const g=new Game(chapter[0],fresh(),()=>{})
  const saved=structuredClone(g.run)
  for(const o of world.props.filter(o=>o.kind==='stall')){
    Object.assign(g.p,{x:o.x,y:o.y+11})
    assert.ok(!world.solid(g.p.x,g.p.y))
    const f=g.focus
    assert.equal(f?.action,'browse')
    g.interact(f)
    assert.match(locFocus('hi',f.action,f.label),/[\u0900-\u097F]/)
    assert.match(locNotice('hi',g.message),/[\u0900-\u097F]/)
    assert.ok(locNotice('en',g.message).includes('·'))
    assert.deepEqual(g.run,saved)
  }
})
test('Aven errands stay on walkable ground and pause at both ends',()=>{
  const walkers=world.npcs.filter(n=>n.errand)
  assert.ok(walkers.length>=11)
  for(const n of walkers){
    const endpoints=new Set()
    for(let i=0;i<600;i++){
      const {x,y}=liveNpcPos(n,i/24,{x:0,y:0},false)
      assert.ok(!world.solid(x,y),(n.outfit||n.label)+' at '+[x,y])
      if(x===n.x&&y===n.y)endpoints.add('shop')
      if(x===n.errand[0]&&y===n.errand[1])endpoints.add('street')
    }
    assert.equal(endpoints.size,2)
  }
})
test('Expanded Aven keeps all doors, stalls, bridges, finds and new roles unobstructed and localized',()=>{
  const houses=world.props.filter(p=>p.kind==='house')
  assert.ok(houses.length>=24,'24 usable Aven homes/landmarks')
  for(const o of houses){
    const [dx,dy]=exterior(o)
    assert.ok(!world.solid(dx,dy,9),'door clear: '+o.label)
    assert.match(locRoom('hi',o.label),/[\u0900-\u097F]/,'Hindi room name: '+o.label)
  }
  assert.equal(world.waters[0].crossings.length,6,'6 river viaduct bridges')
  for(const f of world.finds)assert.ok(!world.solid(f.x,f.y,7),'find clear: '+f.label)
  for(const n of world.npcs)assert.ok(!world.solid(n.x,n.y,7),'npc clear: '+n.label+' '+n.x+','+n.y)
  for(const o of world.props.filter(p=>p.kind!=='house'&&p.kind!=='lamp'&&(p.x>2320||p.y>1520))){
    assert.ok(!world.roads.some(r=>lane(o.x,o.y-o.h/2,r)<-8),'new district prop off road: '+o.kind+' '+o.x+','+o.y)
  }
  for(const role of ['Miller','Gardener','Innkeeper','Carpenter','Guard','Artisan']){
    assert.ok(npcGreetings[role]?.en?.length>10,role+' EN greeting')
    assert.match(npcGreetings[role]?.hi||'',/[\u0900-\u097F]/,role+' HI greeting')
    assert.match(locSpeaker('hi',role),/[\u0900-\u097F]/,role+' HI speaker')
  }
})
test('Gorge falls and crossing depths agree with physics',()=>{
  const b=world.waters[0],x=(b.left+b.right)/2
  for(const [start,end] of b.falls)for(let y=start;y<=end;y++)assert.ok(world.water(x,y))
  for(const y of b.crossings){
    for(let i=b.left-6;i<=b.right+6;i+=2)assert.ok(!world.solid(i,y))
    for(const side of [-1,1]){
      assert.ok(world.water(x,y+side*halfBridge))
      assert.ok(!world.water(x,y+side*(halfBridge-1)))
    }
  }
})
test('A v2 save covered by a new stall resumes nearby with progress intact',()=>{
  const run={...fresh(),spawn:[209,300],score:480,watered:['plot-west']}
  const saved=structuredClone(run)
  const g=new Game(chapter[0],run,()=>{})
  assert.ok(!world.solid(g.p.x,g.p.y))
  assert.ok(Math.hypot(g.p.x-209,g.p.y-300)<30)
  assert.deepEqual(run,saved)
})
test('View registry preserves legacy preferences, inverts every transition frame and keeps 2D square',()=>{
  assert.equal(preferences({}).camera,'exploration')
  for(const mode of Object.keys(views)){
    assert.equal(preferences({camera:mode}).camera,mode)
    const c=new Camera(mode),p={x:955,y:735}
    c.snap(p,world)
    const projection=projections[mode]
    if(mode==='retro3d'){
      for(const yaw of [-Math.PI/2,0,0.6,Math.PI]){
        c.targetYaw=yaw;c.snap(p,world)
        const s=projection.project(c,p,13)
        const u=projection.unproject(c,s,13)
        assert.ok(Math.hypot(u.x-p.x,u.y-p.y)<1e-3,'3d roundtrip yaw='+yaw)
      }
      continue
    }
    const anchor=projection.project(c,p)
    const delta=projection.project(c,{x:p.x+24,y:p.y+24})
    const ratio=(delta.y-anchor.y)*c.height/((delta.x-anchor.x)*c.width)
    assert.ok(Math.abs(ratio-(mode==='exploration'?1:.9))<.001)
    c.mode=mode==='exploration'?'cinematic':'exploration'
    for(let i=0;i<90;i++){
      c.follow(p,world,1/120,false)
      const v=projections[c.mode],u=v.unproject(c,v.project(c,p,13),13)
      assert.ok(Math.hypot(u.x-p.x,u.y-p.y)<1e-6)
    }
  }
})
