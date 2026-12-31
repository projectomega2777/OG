import test from 'node:test'
import assert from 'node:assert/strict'
import {freshReality,migrateReality,syncRealityUnlocks,hasTier,isFppLocked,unlockedViews,nextUnlockedView,shouldLockFpp} from '../src/reality.ts'
import {buildRealityShiftEvent,styleSlotForRegion,realityShiftSpecs,REALITY_SHIFT_COOLDOWN} from '../src/realityShift.ts'

test('FPP locks deliberately at Thalos (relay), blocks camera cycling/TPP, persists on migration, and clears when chapter ends',()=>{
  const r=freshReality()
  assert.equal(isFppLocked(r),false)
  assert.equal(shouldLockFpp('quay'),false)
  assert.equal(shouldLockFpp('extraction'),false)
  assert.equal(shouldLockFpp('relay'),true)
  assert.equal(shouldLockFpp('festival'),true)
  assert.equal(shouldLockFpp('signal'),true)
  assert.equal(shouldLockFpp('signal',true),false,'Chapter complete unlocks camera freedom')

  // Unlocking up to extraction leaves cameras unlocked
  syncRealityUnlocks(r,'extraction',false)
  assert.equal(isFppLocked(r),false)
  assert.deepEqual(unlockedViews(r),['exploration','cinematic','retro3d'])

  // Entering Thalos (relay) enforces FPP lock
  syncRealityUnlocks(r,'relay',false)
  assert.equal(isFppLocked(r),true)
  assert.deepEqual(unlockedViews(r),['retro3d'])
  assert.equal(nextUnlockedView('retro3d',r),'retro3d')

  // Old save migration at Veyra/Observatory keeps FPP locked until done
  const mig=migrateReality(undefined,'festival',false)
  assert.equal(isFppLocked(mig),true)
  const doneMig=migrateReality(mig,'signal',true)
  assert.equal(isFppLocked(doneMig),false)
})

test('Cosmic (Thalos) & Neon (Veyra) FPP-only style slots remain honestly dev-locked pending creator approval',()=>{
  const r=migrateReality({version:1,unlocked:['classic2d','cinematic25d','voxel3d','realistic3d','cosmic3d','neon3d','ultra3d']},'festival',false)
  assert.equal(hasTier(r,'cosmic3d'),false)
  assert.equal(hasTier(r,'neon3d'),false)
  assert.equal(hasTier(r,'ultra3d'),false)
  assert.equal(realityShiftSpecs.cosmic.fppOnly,true)
  assert.equal(realityShiftSpecs.neon.fppOnly,true)
  assert.equal(realityShiftSpecs.cosmic.approved,false)
  assert.equal(realityShiftSpecs.neon.approved,false)
  assert.equal(styleSlotForRegion('thalos'),'classic','Falls back safely until Cosmic is approved')
  assert.equal(styleSlotForRegion('veyra'),'classic','Falls back safely until Neon is approved')
})

test('Reality-shift hit hooks respect 0.30-0.60s duration, finisher emphasis & anti-strobe cooldown',()=>{
  const ev=buildRealityShiftEvent('cosmic','fists',1.0,-10)
  assert.ok(ev)
  assert.equal(ev.slot,'classic','Unapproved cosmic falls back cleanly')
  assert.ok(ev.durationSec>=0.30&&ev.durationSec<=0.60)
  const fin=buildRealityShiftEvent('classic','finisher',2.0,1.0)
  assert.ok(fin&&fin.durationSec>ev.durationSec&&fin.durationSec<=0.60)
  // Rapid hit within anti-strobe cooldown is suppressed
  assert.equal(buildRealityShiftEvent('classic','blade',1.0+REALITY_SHIFT_COOLDOWN*0.5,1.0),null)
})
