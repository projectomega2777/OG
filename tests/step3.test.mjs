import test from 'node:test'
import assert from 'node:assert/strict'
import {outside,interior,exterior} from '../src/world.ts'
import {rooms} from '../src/rooms3d.ts'
import {chapter} from '../src/data.ts'

test('Neris expands ~5x (~4.52M reachable) while preserving original NW harbor missions & 6 bridges',()=>{
  const m=outside('neris')
  assert.equal(m.w,2880);assert.equal(m.h,1920)
  assert.deepEqual(m.waters[0].crossings,[221,536,816,1180,1520,1760])
  // Flood-fill check (8-unit grid, radius 7, identical to tests/area.mjs)
  const size=8,w=Math.ceil(m.w/size),h=Math.ceil(m.h/size)
  const start=Math.floor(166/size)+Math.floor(714/size)*w
  const vis=new Uint8Array(w*h),q=[start];vis[start]=1
  for(let i=0;i<q.length;i++){
    const j=q[i]
    for(const k of [j-1,j+1,j-w,j+w]){
      if(k<0||k>=w*h||vis[k])continue
      vis[k]=1
      if(!m.solid((k%w+.5)*size,(Math.floor(k/w)+.5)*size,7))q.push(k)
    }
  }
  const area=q.length*size*size
  assert.ok(area>=4200000&&area<=5000000,`Expected Neris ~4.52M reachable, got ${area}`)
  // Every new harbor house doorway approach is walkable & room layout unique
  const newHouses=['Cargo Warehouse','Fuel Depot','Rail Dispatch','Shipwright Hall','Harbor Canteen','Freight Exchange','Customs House','Sea Watch']
  for(const name of newHouses){
    const o=m.door(name)
    assert.ok(o,`Missing Neris building: ${name}`)
    const [dx,dy]=exterior(o)
    assert.equal(m.solid(dx,dy,9),false,`Door blocked: ${name} at ${dx},${dy}`)
    assert.ok(rooms[name],`Room plan missing: ${name}`)
    assert.equal(rooms[name].stations.length,interior('neris',name).props.length,`Station mismatch: ${name}`)
  }
  // All 8 discoveries & all original Neris chapter mission anchors remain unobstructed
  assert.equal(m.finds.length,8)
  for(const f of m.finds)assert.equal(m.solid(f.x,f.y,7),false,`Discovery blocked: ${f.label}`)
  for(const st of chapter.filter(s=>s.region==='neris')){
    assert.equal(m.solid(st.at[0],st.at[1],7),false,`Mission blocked: ${st.id}`)
  }
  assert.equal(Object.keys(rooms).length,39,'28 prior + 3 HQ + 8 Neris = 39 total rooms')
})
