import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game.ts'
import {chapter} from '../src/data.ts'
import {fresh} from '../src/save.ts'
import {enemy} from '../src/enemies.ts'
import {heroPose,impacts,topple,fallDuration,riseDuration} from '../src/combatMotion.ts'
import {otherView,projections} from '../src/camera.ts'

const input=(...actions)=>({held:new Set(),press:new Set(actions)})
const dt=1/120
function arena(sound=()=>{}){
  const g=new Game(chapter[0],fresh(),sound)
  Object.assign(g.p,{x:714,y:528})
  g.cam.snap(g.p,g.m)
  return g
}
test('a strike hits immediately and switching mid-swing neither cancels nor repeats it',()=>{
  const g=arena()
  const foe=enemy('r',739,528,0)
  g.foes.push(foe)
  g.step(dt,input('strike'))
  // Unarmed starting strike deals 3 dmg (rusher hp 6 -> 3)
  assert.equal(foe.hp,3)
  assert.equal(foe.reaction,.24)
  assert.ok(foe.x>739)
  let prev=heroPose(g)
  for(let i=0;i<4;i++){
    g.cam.mode=otherView(g.cam.mode)
    assert.deepEqual(heroPose(g),prev)
    g.step(dt,input('strike'))
    const next=heroPose(g)
    assert.equal(next.pose,'strike')
    assert.ok(next.progress>prev.progress)
    prev=next
  }
  assert.equal(foe.hp,3)
  assert.equal(g.slashFx.length,1)
})
test('defeated actors have no agency and stand only after a live retry',()=>{
  const g=arena()
  const foe=enemy('t',734,528,0)
  g.foes.push(foe)
  g.step(dt,input('strike'))
  assert.equal(g.foes.length,0)
  assert.equal(g.fallen.length,1)
  assert.notEqual(g.fallen[0].actor,foe)
  assert.equal(g.kills,1)
  for(let i=0;i<90;i++)g.step(dt,input())
  assert.equal(g.fallen.length,0)
  assert.equal(g.kills,1)
  g.hurt(999)
  assert.equal(g.status,'lost')
  const snap=structuredClone(g.p)
  for(let i=0;i<90;i++)g.step(dt,input('fire','strike','dash'))
  assert.deepEqual(g.p,snap)
  assert.equal(g.bolts.length,0)
  g.downAge=fallDuration
  assert.equal(heroPose(g).down,1)
  assert.equal(topple(0),0)
  const restored=arena()
  restored.rising=riseDuration
  assert.equal(heroPose(restored).pose,'rise')
  restored.step(dt,input('dash'))
  assert.equal(heroPose(restored).pose,'dodge')
})
test('parry, recoil and post-hit recovery sample the real timers',()=>{
  const g=arena()
  g.fire({x:g.p.x+35,y:g.p.y},Math.PI,130,false,11)
  g.step(dt,input('strike'))
  assert.equal(heroPose(g).pose,'parry')
  assert.ok(g.bolts[0].good)
  for(let i=0;i<72;i++)g.step(dt,input())
  g.run.sidearmUnlocked=true;g.run.activeWeapon='sidearm'
  g.step(dt,input('fire'))
  assert.equal(heroPose(g).pose,'recoil')
  g.hurt(11)
  assert.equal(heroPose(g).pose,'hit')
  for(let i=0;i<28;i++)g.step(dt,input())
  assert.equal(heroPose(g).pose,'idle')
  assert.ok(g.p.inv>0)
})
test('strike descent, warning, impact audio and actual damage cross zero once',()=>{
  const sounds=[]
  const g=arena(id=>sounds.push(id))
  g.strikes.push({x:g.p.x,y:g.p.y,t:.56})
  let altitude=Infinity
  for(let i=0;i<67;i++){
    g.cam.mode=otherView(g.cam.mode)
    g.step(dt,input())
    const h=impacts(g)[0].height
    assert.ok(h<altitude&&h>0)
    altitude=h
    assert.equal(g.p.hp,g.p.max)
  }
  g.step(dt,input())
  assert.equal(impacts(g)[0].height,0)
  assert.equal(g.p.hp,g.p.max-21)
  for(let i=0;i<30;i++)g.step(dt,input())
  assert.equal(g.p.hp,g.p.max-21)
  assert.deepEqual(sounds.filter(id=>id!=='hurt'),['incoming','impact'])
  assert.equal(g.strikes.length,0)
})
test('camera keeps a usable boom at a wall and the fallback aims on the actual Canvas',()=>{
  const g=arena(),cam=g.cam
  Object.assign(g.p,{x:394,y:259})
  cam.mode='retro3d'
  cam.snap(g.p,g.m)
  cam.orbit(Math.PI)
  cam.zoomRear(-.24)
  for(let i=0;i<125;i++){
    cam.follow(g.p,g.m,dt,false)
    const c=cam.view3d
    assert.ok(c.dist>=100)
    assert.ok(c.eye[2]>230||Math.abs(c.eye[0]-394)>90)
  }
  cam.canvasFallback=true
  const aim={x:.8,y:.6}
  assert.deepEqual(cam.aim(aim),projections.exploration.unproject(cam,aim,13))
})
