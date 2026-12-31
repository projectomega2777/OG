import test from 'node:test'
import assert from 'node:assert/strict'
import {defaults,defaultKeys,preferences,fresh,labels} from '../src/save.ts'
import {actionHi} from '../src/i18n.ts'
import {Game} from '../src/game.ts'
import {chapter} from '../src/data.ts'
import {Camera} from '../src/camera.ts'
import {heroAnim} from '../src/anim.ts'

test('Sprint is separate from Dodge, remappable, localized, and migrates old saves safely',()=>{
  assert.equal(defaultKeys.sprint,'ShiftLeft')
  assert.equal(defaultKeys.dash,'Space')
  assert.equal(labels.sprint,'Sprint')
  assert.equal(actionHi.sprint,'दौड़ें')
  assert.equal(defaults.keys.sprint,'ShiftLeft')
  // Old saved keys without sprint migrate cleanly without clobbering custom dash/camera bindings
  const oldKeys={...defaultKeys}
  delete oldKeys.sprint
  oldKeys.dash='KeyB'
  oldKeys.camera='KeyV'
  const mig=preferences({keys:oldKeys})
  assert.equal(mig.keys.dash,'KeyB')
  assert.equal(mig.keys.camera,'KeyV')
  assert.equal(mig.keys.sprint,'ShiftLeft')
  // ShiftRight is now accepted as a valid rebind
  const sr=preferences({keys:{...defaultKeys,sprint:'ShiftRight'}})
  assert.equal(sr.keys.sprint,'ShiftRight')
})

test('Sprint ramps faster than walk, drains stamina, respects walls, and stays separate from Dodge',()=>{
  const runWalk=fresh(),gW=new Game(chapter[0],runWalk,()=>{},new Camera('exploration'))
  const runSpr=fresh(),gS=new Game(chapter[0],runSpr,()=>{},new Camera('exploration'))
  const x0=gW.p.x
  for(let i=0;i<60;i++){
    gW.step(1/120,{held:new Set(['right']),press:new Set()})
    gS.step(1/120,{held:new Set(['right','sprint']),press:new Set()})
  }
  const walkDist=gW.p.x-x0,sprintDist=gS.p.x-x0
  assert.ok(sprintDist>walkDist*1.32,`expected sprint (${sprintDist.toFixed(1)}) > 1.32× walk (${walkDist.toFixed(1)})`)
  assert.equal(gS.p.sprinting,true)
  assert.equal(gW.p.sprinting,false)
  assert.ok(gS.p.stamina<96&&gS.p.stamina>75,`expected gentle stamina drain, got ${gS.p.stamina}`)
  assert.equal(heroAnim(gS,true).sprinting,true)
  assert.equal(heroAnim(gW,true).sprinting,false)
  // Releasing sprint recovers stamina smoothly and drops speed back to walk
  for(let i=0;i<180;i++)gS.step(1/120,{held:new Set(),press:new Set()})
  assert.equal(gS.p.sprinting,false)
  assert.ok(gS.p.stamina>95,`expected stamina recovery, got ${gS.p.stamina}`)
  // Sprinting into a solid wall (north Vale Estate facade) never passes through collision
  const gWall=new Game(chapter[0],fresh(),()=>{},new Camera('exploration'))
  for(let i=0;i<180;i++)gWall.step(1/120,{held:new Set(['up','sprint']),press:new Set()})
  assert.ok(gWall.p.y>=240&&gWall.p.y<246,`sprint bypassed north facade wall: y=${gWall.p.y}`)
  // Dodge (Space) remains completely independent from Sprint (Shift)
  const gDash=new Game(chapter[0],fresh(),()=>{},new Camera('exploration'))
  gDash.step(1/120,{held:new Set(['right']),press:new Set(['dash'])})
  assert.ok(gDash.p.dodge>0)
  assert.equal(gDash.p.sprinting,false)
})

test('Sprint works identically in 2D, 2.5D, and 3D',()=>{
  const dists=[]
  for(const view of ['exploration','cinematic','retro3d']){
    const g=new Game(chapter[0],fresh(),()=>{},new Camera(view))
    const x0=g.p.x
    for(let i=0;i<60;i++)g.step(1/120,{held:new Set(['right','sprint']),press:new Set()})
    dists.push(+(g.p.x-x0).toFixed(4))
  }
  assert.equal(dists[0],dists[1])
  assert.equal(dists[1],dists[2])
})
