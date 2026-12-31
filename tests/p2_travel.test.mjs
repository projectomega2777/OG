import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh} from '../src/save.ts'
import {canTravelTo,planetStatus,activePlanet,isRoaming} from '../src/starmap.ts'
import {chapter} from '../src/data.ts'
import {Game} from '../src/game.ts'

test('Planet travel allows revisiting unlocked/visited worlds without reversing run.stage or duplicating rewards',()=>{
  const r=fresh()
  // Locked before briefing
  assert.equal(canTravelTo('neris',r).allowed,false)
  assert.equal(canTravelTo('neris',r).reason,'locked_transit')

  // Advance to Thalos (relay) with packet 1 earned on Neris
  r.stage='relay';r.packets=1;r.visited=['aven','neris','thalos']
  r.reality.fppLocked=true
  assert.equal(activePlanet(r),'thalos')
  // Can revisit Aven AND Neris freely; Veyra still locked (needs packet 3)!
  const toAven=canTravelTo('aven',r,false,false)
  assert.equal(toAven.allowed,true);assert.equal(toAven.mode,'revisit');assert.equal(toAven.targetStage,null)
  const toNeris=canTravelTo('neris',r,false,false)
  assert.equal(toNeris.allowed,true);assert.equal(toNeris.mode,'revisit')
  assert.equal(canTravelTo('veyra',r,false,false).allowed,false)
  // Blocked during combat or escort
  assert.equal(canTravelTo('aven',r,true,false).reason,'combat')
  assert.equal(canTravelTo('aven',r,false,true).reason,'escort')

  // Free roam back to Aven preserves run.stage='relay', packets=1, and fppLocked=true!
  r.location='aven';r.spawn=[...toAven.spawn]
  assert.equal(isRoaming(r),true)
  assert.equal(planetStatus('aven',r),'current')
  assert.equal(planetStatus('thalos',r),'visited')
  const g=new Game(chapter.find(s=>s.id==='relay'),r,()=>{})
  assert.equal(g.roaming,true)
  assert.equal(g.m.region,'aven')
  assert.equal(g.foes.length,0,'No duplicated enemies/bosses when revisiting')
  assert.equal(g.run.stage,'relay')
  assert.equal(g.run.packets,1)
  assert.equal(g.run.reality.fppLocked,true)
  // Returning to Thalos cleanly resumes canonical mission!
  const back=canTravelTo('thalos',r,false,false)
  assert.equal(back.allowed,true);assert.equal(back.mode,'resume');assert.equal(back.targetStage,'relay')
})

test('Boundary 01 cliffhanger still blocks Veyra travel (NO RECORD)',()=>{
  const r=fresh();r.stage='chart';r.packets=3;r.relic=true;r.visited=['aven','neris','thalos','veyra']
  const chk=canTravelTo('veyra',r,false,false)
  assert.equal(chk.allowed,false)
  assert.equal(chk.reason,'no_record')
})
