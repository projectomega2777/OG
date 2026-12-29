import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Camera,views,otherView,projections} from '../src/camera.ts'
import {buildCamera3D,project3d,unprojectToPlane} from '../src/math3d.ts'
import {outside,interior} from '../src/world.ts'
import {fresh,preferences} from '../src/save.ts'
import {Game} from '../src/game.ts'
import {chapter} from '../src/data.ts'
import {locView} from '../src/i18n.ts'

test('3D view cycle, localization, and v2 preference validation',()=>{
  assert.deepEqual(Object.keys(views),['exploration','cinematic','retro3d'])
  assert.equal(otherView('exploration'),'cinematic')
  assert.equal(otherView('cinematic'),'retro3d')
  assert.equal(otherView('retro3d'),'exploration')
  assert.equal(preferences({}).camera,'exploration')
  assert.equal(preferences({camera:'retro3d'}).camera,'retro3d')
  assert.equal(preferences({camera:'bogus'}).camera,'exploration')
  assert.match(locView('hi','retro3d',views.retro3d),/3D/)
})

test('3D perspective projection and ray-to-ground aim inverse match across headings and combat zoom',()=>{
  const m=outside('aven'),cam=new Camera('retro3d')
  for(const yaw of [-Math.PI/2,-Math.PI/4,0,Math.PI/3,Math.PI]){
    cam.targetYaw=yaw
    cam.snap({x:714,y:528},m)
    for(const fighting of [false,true]){
      for(let i=0;i<60;i++)cam.follow({x:714,y:528},m,1/60,fighting,Math.sin(i)*3)
      for(const dest of [{x:714,y:528},{x:780,y:490},{x:640,y:540}]){
        const ptr=projections.retro3d.project(cam,dest,13)
        if(ptr.x>0.02&&ptr.x<0.98&&ptr.y>0.02&&ptr.y<0.98){
          const hit=cam.aim(ptr)
          assert.ok(Math.hypot(hit.x-dest.x,hit.y-dest.y)<0.05,`yaw=${yaw} fighting=${fighting}`)
        }
      }
    }
  }
  // Ray above horizon returns finite coordinates ahead of target without NaN
  const c3=buildCamera3D([394,64,395],[394,36,287],-Math.PI/2,0.22,112)
  const skyHit=unprojectToPlane(c3,{x:0.5,y:0.05},13)
  assert.ok(Number.isFinite(skyHit.x)&&Number.isFinite(skyHit.y))
  assert.ok(skyHit.y<287)
  // Sanity check center ground target maps near horizontal center
  const center=project3d(c3,{x:394,y:287},0)
  assert.ok(Math.abs(center.x-0.5)<1e-4)
})

test('3D rear camera stays safely inside room cutaway bounds and pulls back in front of houses',()=>{
  const room=interior('aven','Vale Estate')
  const cam=new Camera('retro3d')
  cam.snap({x:288,y:260},room)
  for(let i=0;i<40;i++)cam.follow({x:288,y:260},room,1/60,false)
  assert.ok(cam.view3d.eye[2]<=room.h,'eye Z stays inside room')
  assert.ok(cam.view3d.eye[0]>=0&&cam.view3d.eye[0]<=room.w,'eye X stays inside room')
  // Outside behind house wall: camera pulls forward instead of clipping inside Vale Estate
  const aven=outside('aven')
  cam.targetYaw=Math.PI/2 // looking south so camera eye sits north toward Vale Estate!
  cam.snap({x:394,y:260},aven)
  for(let i=0;i<40;i++)cam.follow({x:394,y:260},aven,1/60,false)
  assert.ok(cam.view3d.eye[2]>=234,'camera pulled south of Vale Estate facade')
})

test('Single simulation parity across 2D, 2.5D, 3D and camera-relative moveVec steering',()=>{
  const a=new Game(chapter[3],fresh(),()=>{})
  const b=new Game(chapter[3],fresh(),()=>{})
  for(const g of [a,b]){Object.assign(g.p,g.center);g.cam.snap(g.p,g.m)}
  for(let f=0;f<360;f++){
    if(f%40===0)b.cam.mode=otherView(b.cam.mode)
    const inp={held:new Set([f<120?'up':'right','fire']),press:new Set(f===20?['dash']:[])}
    a.step(1/120,inp);b.step(1/120,inp)
    assert.deepEqual(a.p,b.p);assert.deepEqual(a.foes,b.foes);assert.deepEqual(a.bolts,b.bolts)
  }
  assert.deepEqual(a.run,b.run)
  // Camera-relative moveVec at East yaw moves strictly East (+X)
  const g=new Game(chapter[0],fresh(),()=>{})
  const sx=g.p.x,sy=g.p.y
  for(let i=0;i<30;i++)g.step(1/120,{held:new Set(),press:new Set(),moveVec:{x:1,y:0}})
  assert.ok(g.p.x>sx+10&&Math.abs(g.p.y-sy)<0.5)
})
