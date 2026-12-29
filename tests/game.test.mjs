import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game.ts'
import {defaultKeys,fresh,preferences} from '../src/save.ts'
import {Camera} from '../src/camera.ts'
import {chapter,allStages} from '../src/data.ts'
import {outside,interior,xy,exterior,inside} from '../src/world.ts'
import {distance,route,slide,visible} from '../src/physics.ts'
import {readFileSync} from 'node:fs'

const play=(id='promise')=>new Game(allStages.find(s=>s.id===id),fresh(),()=>{})
function tick(g,n,held=[],press=[]){
  for(let i=0;i<n;i++)g.step(1/120,{held:new Set(held),press:new Set(i?[]:press)})
}
test('normalized movement, two-axis camera and direction-locked dodge',()=>{
  const a=play(),b=play()
  const start={...a.p},cam={...a.cam}
  tick(a,44,['right']);tick(b,44,['right','down'])
  assert.ok(Math.abs(distance(start,a.p)-distance(start,b.p))<.01)
  assert.ok(b.cam.x>cam.x&&b.cam.y>cam.y)
  tick(b,1,['down'],['dash']);assert.ok(b.p.inv>0&&b.p.cool>0)
})
test('all Aven doorways and both sides of every bridge connect to the estate',()=>{
  const m=outside('aven')
  for(const o of m.props.filter(p=>p.kind==='house')){
    const door=xy(exterior(o)),p={...door}
    assert.ok(!m.solid(p.x,p.y))
    slide(m,p,0,-66)
    assert.ok(p.y>=o.y+7)
    assert.ok(!interior('aven',o.label).solid(...inside))
  }
  for(const y of [305,735,1050]){
    const p={x:903,y}
    slide(m,p,140,0);assert.ok(p.x>1025)
  }
  const p={x:881,y:456}
  slide(m,p,400,0);assert.ok(p.x<=915)
  for(const o of m.props.filter(p=>['tree','pine','wall','rock','house'].includes(p.kind))){
    assert.equal(m.solid(o.x,o.y-o.h/2),true)
  }
})
test('all stages have unique IDs and unobstructed objectives',()=>{
  assert.equal(new Set(allStages.map(s=>s.id)).size,allStages.length)
  for(const s of allStages){
    const m=s.room?interior(s.region,s.room):outside(s.region)
    for(const [x,y] of [s.at,...s.pins||[],...s.escort?[s.escort]:[]])assert.ok(!m.solid(x,y,8),s.id)
    if(s.spawn&&!s.arrival)assert.ok(!outside(s.region).solid(...s.spawn),s.id)
  }
})
test('survey credit requires all ten unique Aven sites and a return to Command',()=>{
  const g=play('walk')
  Object.assign(g.p,g.center)
  tick(g,1,[],['act'])
  assert.equal(g.status,'active')
  assert.equal(g.m.room,'Command')
  assert.equal(g.remaining.length,10)
  tick(g,1,[],['act'])
  assert.equal(g.m.room,'')
  g.run.finds.push(...g.survey.map(v=>v.label).slice(0,9),'Dry dock')
  assert.equal(g.remaining.length,1)
  const resumed=new Game(g.stage,g.run,()=>{})
  assert.equal(resumed.remaining.length,1)
  g.run.finds.push(g.remaining[0].label)
  Object.assign(resumed.p,resumed.center)
  tick(resumed,1,[],['act'])
  assert.equal(resumed.status,'won')
})
test('camera stays inside every district and room at both extremes',()=>{
  for(const m of [outside('aven'),outside('neris'),outside('thalos'),outside('veyra'),outside('port'),interior('aven','Command')]){
    for(const view of ['cinematic','exploration']){
      const cam=new Camera(view)
      cam.snap({x:33,y:33},m)
      assert.equal(cam.x,0);assert.equal(cam.top,0)
      const far={x:m.w-33,y:m.h-33}
      cam.snap(far,m)
      cam.mode=view==='cinematic'?'exploration':'cinematic'
      for(let i=0;i<60;i++){
        cam.follow(far,m,1/120,true)
        assert.equal(cam.x+cam.width,m.w)
        assert.equal(cam.top+cam.height,cam.row(m.h))
        assert.ok(cam.x>=0&&cam.top>=0)
      }
    }
  }
})
test('pointer aim inverts the projected bolt center through zoom, shake and reversal',()=>{
  const cam=new Camera('exploration'),m=outside('aven')
  const p={x:741,y:598},dest={x:659.25,y:658.5}
  cam.snap(p,m)
  cam.mode='cinematic'
  const widths=new Set()
  for(let i=0;i<160;i++){
    if(i===22)cam.mode='exploration'
    if(i===33)cam.mode='cinematic'
    cam.follow(p,m,1/120,i>45,Math.sin(i)*4)
    widths.add(cam.width)
    const pointer={x:(dest.x-cam.x)/cam.width,y:(cam.row(dest.y)-13-cam.top)/cam.height}
    assert.ok(distance(dest,cam.aim(pointer))<.6)
  }
  assert.ok(widths.size>30);assert.equal(cam.width,512)
  cam.motion=false;cam.mode='exploration';cam.follow(p,m,1/120,true)
  assert.equal(cam.width,768)
})
test('camera changes leave player, collisions, enemies and attacks identical',()=>{
  const a=play('trial'),b=play('trial')
  for(const g of [a,b]){Object.assign(g.p,g.center);g.cam.snap(g.p,g.m)}
  for(let frame=0;frame<550;frame++){
    if(frame%56===0)b.cam.mode=b.cam.mode==='cinematic'?'exploration':'cinematic'
    const input={held:new Set([frame<240?'up':'left','fire']),press:new Set(frame===36?['dash']:[])}
    for(const g of [a,b])g.step(1/120,input)
    assert.deepEqual(a.p,b.p);assert.deepEqual(a.foes,b.foes);assert.deepEqual(a.bolts,b.bolts)
  }
  assert.deepEqual(a.run,b.run);assert.equal(a.status,b.status)
})
test('old key maps retain their custom controls even if C was already bound',()=>{
  const {camera,...legacy}=defaultKeys
  assert.equal(preferences({keys:legacy}).keys.camera,camera)
  const opts=preferences({keys:{...legacy,act:'KeyC'},muted:true})
  assert.equal(opts.keys.act,'KeyC');assert.notEqual(opts.keys.camera,'KeyC')
  assert.equal(opts.muted,true)
})
test('supply crates break once, drop repairs and cap healing',()=>{
  const g=play()
  const b=g.boxes[0]
  for(let i=0;i<3;i++){g.fire(b,0,0,true,1);tick(g,1)}
  assert.equal(b.hp,0)
  assert.equal(g.orbs.length,1)
  g.p.hp-=12
  Object.assign(g.p,{x:b.x,y:b.y});tick(g,1)
  assert.equal(g.p.hp,g.p.max)
  assert.equal(g.orbs.length,0)
})
test('optional discoveries can be reached by walking and give a permanent reward once',()=>{
  const g=play(),m=g.m
  for(const found of m.finds){
    assert.ok(!m.solid(found.x,found.y))
    const path=route(m,g.p,found)
    assert.ok(distance(xy(path.at(-1)),found)<16)
    Object.assign(g.p,{x:found.x,y:found.y})
    const health=g.p.max;tick(g,1,[],['act']);tick(g,1,[],['act'])
    assert.equal(g.p.max,health+3)
  }
})
test('buildings stop fire and a timed blade parry reflects incoming bolts',()=>{
  const g=play()
  assert.equal(visible(g.m,g.p,{x:394,y:132}),false)
  g.fire({x:364,y:287},0,80,false,12);tick(g,3,[],['strike'])
  assert.equal(g.bolts[0].good,true)
  g.hurt(11);g.hurt(11);assert.equal(g.p.hp,89)
})
test('missing an extraction has a clean restart',()=>{
  const g=play('departure')
  g.t=g.stage.seconds;tick(g,1)
  assert.equal(g.status,'lost')
  assert.equal(play('departure').status,'active')
})
test('relic must be activated in reach and entry never discloses its meaning',()=>{
  const g=play('awakening');tick(g,1,[],['burst']);assert.equal(g.awakening,0)
  Object.assign(g.p,g.center);tick(g,1,[],['act']);assert.equal(g.status,'active')
  tick(g,70,[],['burst']);assert.equal(g.status,'won')
})
test('an escort does not complete if left behind',()=>{
  const g=play('escort')
  Object.assign(g.p,g.center);tick(g,1,[],['act'])
  assert.ok(g.escort);g.foes=[];g.wave=9
  Object.assign(g.p,xy(g.stage.escort));tick(g,10)
  assert.equal(g.status,'active')
  g.gate=0;tick(g,1);assert.equal(g.status,'lost')
})
test('ordered story ranges cover every numbered line once and C01 through C12 in order',()=>{
  const beats=chapter.flatMap(s=>[s.intro,s.outro]).filter(Boolean)
  const clips=beats.map(b=>b[1]).filter(Boolean)
  assert.deepEqual(clips,Array.from({length:12},(_,i)=>'C'+String(i+1).padStart(2,'0')))
  const raw=readFileSync('docs/04-Demo-Dialogue-Script.md','utf8')
  const scenes=raw.split(/^S\d\d /m).slice(1).map(s=>s.split(/\r?\n/).filter(l=>l.includes(': "')))
  const selected=beats.flatMap(([key])=>{
    const [id,first,last]=key.split('.')
    return scenes[Number(id)-1].slice(Number(first||1)-1,Number(last||first)||undefined)
  })
  assert.deepEqual(selected,scenes.flat())
  assert.equal(selected.length,114)
})
