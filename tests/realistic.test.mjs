import {test} from 'node:test'
import assert from 'node:assert/strict'
import {cinematicLevel,contact,bossMarks} from '../src/impact3d.ts'
import {rooms,doorway,entrance} from '../src/rooms3d.ts'
import {inside,interior,outside} from '../src/world.ts'
import {Game} from '../src/game.ts'
import {fresh,preferences} from '../src/save.ts'
import {combat} from '../src/combat.ts'
import {allStages} from '../src/data.ts'
import {enemy,enemies} from '../src/enemies.ts'
import {Camera} from '../src/camera.ts'
import {sunMatrix} from '../src/sun3d.ts'

const trial=()=>new Game(allStages.find(x=>x.id==='trial'),fresh(),()=>{})
test('Realistic FX require active 3D, impact frames, motion and at least Medium',()=>{
  for(const pack of ['classic','realistic'])for(const active of [false,true])
    for(const motion of [false,true])for(const enabled of [false,true])for(const quality of [0,1,2]){
      const q=cinematicLevel(pack,active,enabled,motion,quality)
      assert.equal(q,pack==='realistic'&&motion&&enabled&&active?quality:0)
    }
})
test('Real contact emits spatial geometry, miss and disabled levels emit none',()=>{
  const vertices=[]
  const add=(...p)=>vertices.push(p)
  const buf={push:add,diamond:add}
  for(const range of [145,25]){
    const g=trial()
    g.foes=[enemy('g',g.p.x+range,g.p.y,0)]
    combat(g,{held:new Set(),press:new Set(['heavy'])},1/120)
    const ev=g.impact.active
    contact(buf,ev,0,()=>[1,1,1])
    assert.equal(vertices.length,0)
    contact(buf,ev,2,()=>[1,1,1])
    assert.equal(vertices.length>0,range===25)
    if(ev){
      const snapshot=JSON.stringify(ev)
      const n=vertices.length
      contact(buf,ev,2,()=>[1,1,1])
      assert.equal(vertices.length,n*2)
      assert.equal(JSON.stringify(ev),snapshot)
      assert.equal(g.impact.seq,1)
    }
  }
})
test('Warden and Sentinel warning marks agree with the live strike footprint at every phase',()=>{
  for(const role of ['W','B'])for(const phase of [1,2,3]){
    const g=trial(),e=enemy(role,g.p.x+44,g.p.y,0)
    Object.assign(e,{phase,step:2,warning:.001,aim:{x:g.p.x,y:g.p.y}})
    g.foes=[e]
    const marks=bossMarks(e)
    enemies(g,1/120)
    assert.deepEqual(marks,g.strikes.map(({x,y})=>({x,y})))
  }
})
test('All 45 exterior house rooms have a unique furniture arrangement and a clear threshold (37 prior + 8 research and colony rooms)',()=>{
  const seen=new Set()
  for(const region of ['aven','neris','thalos','veyra','port']){
    for(const o of outside(region).props.filter(o=>o.kind==='house')){
      const m=interior(region,o.label),layout=rooms[o.label]
      assert.equal(layout.stations.length,m.props.length,o.label)
      const key=layout.stations.join(',')
      assert(!seen.has(key),o.label)
      seen.add(key)
      assert.equal(doorway.x,inside[0])
      assert.equal(doorway.z,m.h-30)
      for(let y=195;y<=286;y++)for(const x of [268,288,308])assert(!m.solid(x,y,7),o.label)
    }
  }
  assert.equal(seen.size,45)
})
test('Both packs build a south-facing portal and orbit stays inside the frame',()=>{
  const m=interior('aven','Vale Estate')
  for(const rich of [true,false]){
    const calls=[]
    const get=k=>({box(){},quad(...v){calls.push([k,...v])},card(){},boxExactUV(){}})
    entrance(m,get,get('light'),rich)
    const [,x,,z,r]=calls.find(([k])=>k==='doorWood')
    assert.equal((x+r)/2,inside[0])
    assert.equal(x-r,doorway.width)
    assert.equal(z,doorway.z+1)
  }
  const cam=new Camera()
  for(let i=0;i<64;i++){
    cam.targetYaw=i*Math.PI/32
    cam.snap({x:288,y:260},m)
    assert(cam.view3d.eye[2]<doorway.z-6)
  }
})
test('Realistic settings persist across serialization, invalid texture pack falls back',()=>{
  for(const quality of [0,1,2]){
    const opts=preferences(JSON.parse(JSON.stringify({texPack3d:'realistic',quality})))
    assert.equal(opts.texPack3d,'realistic');assert.equal(opts.quality,quality)
  }
  assert.equal(preferences({texPack3d:'unknown'}).texPack3d,'classic')
})
test('Sun projection stays finite and aligned to whole shadow pixels',()=>{
  for(const size of [768,1536]){
    const matrix=sunMatrix(2570,1050,[-.5,.6,.62],size)
    assert(matrix.every(Number.isFinite))
    for(const i of [12,13])assert(Math.abs(matrix[i]*size/2-Math.round(matrix[i]*size/2))<.001)
  }
})
