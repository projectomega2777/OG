import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,defaults,preferences} from '../src/save.ts'
import {freshReality,earnedTiersForStage,migrateReality,syncRealityUnlocks,hasTier,unlockedViews,nextUnlockedView,allPlayableReality} from '../src/reality.ts'
import {Camera} from '../src/camera.ts'
import {outside} from '../src/world.ts'

test('Progressive Reality ladder starts strictly at 2D Classic and unlocks by canonical stages',()=>{
  const r=fresh()
  assert.deepEqual(r.reality.unlocked,['classic2d'])
  assert.equal(hasTier(r.reality,'classic2d'),true)
  assert.equal(hasTier(r.reality,'cinematic25d'),false)
  assert.equal(hasTier(r.reality,'voxel3d'),false)
  assert.equal(hasTier(r.reality,'realistic3d'),false)
  assert.equal(hasTier(r.reality,'ultra3d'),false)
  assert.deepEqual(unlockedViews(r.reality),['exploration'])
  assert.equal(nextUnlockedView('exploration',r.reality),'exploration')

  // Morning complete -> rook unlocks 2.5D Cinematic
  const g1=syncRealityUnlocks(r.reality,'rook',false)
  assert.deepEqual(g1,['cinematic25d'])
  assert.deepEqual(unlockedViews(r.reality),['exploration','cinematic'])
  assert.equal(nextUnlockedView('exploration',r.reality),'cinematic')
  assert.equal(nextUnlockedView('cinematic',r.reality),'exploration')

  // Field training complete -> dispatch unlocks 3D Classic Voxel + FPP
  const g2=syncRealityUnlocks(r.reality,'dispatch',false)
  assert.deepEqual(g2,['voxel3d'])
  assert.deepEqual(unlockedViews(r.reality),['exploration','cinematic','retro3d'])
  assert.equal(nextUnlockedView('cinematic',r.reality),'retro3d')

  // Aven briefing complete -> quay unlocks 3D Realistic Voxel (ultra3d stays dev-locked)
  const g3=syncRealityUnlocks(r.reality,'quay',false)
  assert.deepEqual(g3,['realistic3d'])
  assert.equal(hasTier(r.reality,'realistic3d'),true)
  assert.equal(hasTier(r.reality,'ultra3d'),false)
  assert.deepEqual(syncRealityUnlocks(r.reality,'signal',true),[])
})

test('Old saves migrate reality unlocks safely without losing progress or exposing ultra3d',()=>{
  const early=migrateReality(undefined,'promise',false)
  assert.deepEqual(early.unlocked,['classic2d'])
  const mid=migrateReality(undefined,'arena',false)
  assert.deepEqual(mid.unlocked,['classic2d','cinematic25d','voxel3d'])
  const late=migrateReality(undefined,'relay',false)
  assert.deepEqual(late.unlocked,['classic2d','cinematic25d','voxel3d','realistic3d'])
  const bad=migrateReality({version:1,unlocked:['ultra3d','bogus']},'promise',false)
  assert.deepEqual(bad.unlocked,['classic2d'])
  assert.deepEqual(earnedTiersForStage('signal',true),['classic2d','cinematic25d','voxel3d','realistic3d'])
  assert.equal(allPlayableReality().unlocked.includes('ultra3d'),false)
})

test('FPP camera settings validate, preserve near-plane clearance, pitch clamp, FOV kick and comfort',()=>{
  assert.equal(defaults.persp3d,'third')
  assert.equal(defaults.fov3d,78)
  assert.equal(defaults.sens3d,1)
  assert.equal(defaults.comfort3d,false)
  const clamped=preferences({persp3d:'bogus',fov3d:180,sens3d:9,comfort3d:true})
  assert.equal(clamped.persp3d,'third')
  assert.equal(clamped.fov3d,98)
  assert.equal(clamped.sens3d,2)
  assert.equal(clamped.comfort3d,true)

  const cam=new Camera('retro3d')
  cam.persp3d='first';cam.motion=true;cam.fov3d=78;cam.comfort3d=false
  const m=outside('aven')
  cam.snap({x:394,y:338},m)
  const idleY=cam.view3d.eye[1]
  cam.lookFpp(0.5,5.0)
  assert.ok(cam.pitchFpp<=0.52&&cam.pitchFpp>=-0.52,'pitchFpp must clamp safely')
  cam.follow({x:394,y:338,vx:150,vy:0,sprinting:true,run:1.57},m,0.016,false)
  assert.notEqual(cam.view3d.eye[1],idleY,'FPP bob active when comfort3d is false')
  assert.ok(Number.isFinite(cam.aim({x:0.5,y:0.5}).x),'FPP center aim finite')
  cam.comfort3d=true
  cam.follow({x:394,y:338,vx:150,vy:0,sprinting:true,run:1.57},m,0.016,false)
  assert.equal(cam.view3d.eye[1],31,'comfort3d suppresses FPP head-bob')
  cam.resetYaw()
  assert.equal(cam.pitchFpp,0)
  cam.togglePersp3d()
  assert.equal(cam.persp3d,'third')
  // Confirm freshReality() never exposes locked tiers
  assert.deepEqual(freshReality(),{version:1,unlocked:['classic2d'],fppLocked:false})
})
