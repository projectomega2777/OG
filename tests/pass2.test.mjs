import test from 'node:test'
import assert from 'node:assert/strict'
import {charIdentities,getIdentity} from '../src/characterStyle.ts'
import {heroAnim,npcAnim,bossAnim} from '../src/anim.ts'
import {Camera} from '../src/camera.ts'
import {preferences,defaults,fresh} from '../src/save.ts'
import {minimapSecretsCheck} from '../src/minimap.ts'
import {outside} from '../src/world.ts'
import {Game} from '../src/game.ts'
import {allStages} from '../src/data.ts'
import {enemy} from '../src/enemies.ts'
import {bladeKeys} from '../src/equipment.ts'

test('all 20 Aven roster characters have distinct silhouettes, faces and proportions',()=>{
  const roster=['NICRIS','Lina','Jan','Rook','Ivara','Tala','Bram','Nera','Vey','Resident',
    'Miller','Gardener','Innkeeper','Carpenter','Guard','Artisan','Florist','Porter','Scholar','Ranger']
  const sigs=new Set()
  for(const name of roster){
    const id=charIdentities[name]
    assert.ok(id,`missing identity for ${name}`)
    sigs.add([id.face,id.eyes,id.brows,id.hair,id.build,id.idleAction,id.accessory].join('|'))
  }
  assert.equal(sigs.size,roster.length,'every roster character must have a distinct identity signature')
  assert.ok(charIdentities.Guard.height>charIdentities.Lina.height,'Guard taller than Lina')
  assert.ok(charIdentities.Bram.belly>charIdentities.Nera.belly,'Bram stockier than Nera')
  assert.ok(charIdentities.Jan.stoop>0.1&&charIdentities.Jan.mustache,'Jan elder stooped with mustache')
  assert.equal(charIdentities.Ivara.scar,true,'Ivara canon cheek scar preserved')
  assert.equal(charIdentities.NICRIS.cape,'hero','NICRIS violet cape preserved')
  assert.equal(charIdentities.NICRIS.accessory,'prism','NICRIS Iris prism preserved')
  // Resident variants differ deterministically
  assert.notEqual(getIdentity('Resident',0).colors[0],getIdentity('Resident',1).colors[0])
})

test('heroAnim covers all states and all 4 melee blades cleanly across view switches',()=>{
  const stage=allStages.find(s=>s.id==='range')
  const g=new Game(stage,fresh(),()=>{})
  const idle=heroAnim(g)
  assert.equal(idle.pose,'idle')
  assert.ok(Number.isFinite(idle.breath)&&Number.isFinite(idle.lookYaw))

  // Verify every unlocked blade produces distinct feel parameters while keeping pose 'strike'
  const twists=new Set()
  for(const b of bladeKeys){
    g.run.unlockedBlades=[...bladeKeys]
    g.run.loadout.blade=b
    g.run.activeWeapon=b
    g.p.swing=0.2;g.p.swingSpan=0.35
    const a=heroAnim(g)
    assert.equal(a.pose,'strike')
    assert.equal(a.drawBias,1)
    assert.ok(Number.isFinite(a.bodyTwist)&&Number.isFinite(a.armLead)&&Number.isFinite(a.bladeLift))
    twists.add(`${a.armLead}|${a.bladeLift.toFixed(3)}`)
    // Live camera mode switch must NOT alter animation state
    g.cam.mode='cinematic'
    const c=heroAnim(g)
    g.cam.mode='retro3d'
    const d=heroAnim(g)
    assert.deepEqual(c,a)
    assert.deepEqual(d,a)
    g.cam.mode='exploration'
  }
  assert.equal(twists.size,4,'all 4 blades should have distinct motion feel')

  // Victory, dodge, recoil, hit, fall, rise
  g.p.swing=0;g.status='won'
  assert.equal(heroAnim(g).victory,1)
  g.status='active';g.p.dodge=0.1
  assert.equal(heroAnim(g).pose,'dodge')
  g.p.dodge=0;g.p.shot=0.15
  assert.equal(heroAnim(g).pose,'recoil')
  g.p.shot=0;g.p.hit=0.15
  assert.equal(heroAnim(g).pose,'hit')
  g.p.hit=0;g.p.hp=0;g.downAge=0.2
  assert.equal(heroAnim(g).pose,'fall')
  g.p.hp=100;g.rising=0.2
  assert.equal(heroAnim(g).pose,'rise')
})

test('npcAnim desynchronizes actors and drives occupation actions + greeting',()=>{
  const a=npcAnim('Miller',2700,600,2700,600,1.2,false,250)
  const b=npcAnim('Miller',2900,620,2900,620,1.2,false,250)
  assert.equal(a.action,'mill')
  assert.notEqual(a.seed,b.seed)
  assert.notEqual(a.actionPhase,b.actionPhase,'same role instances must not move in lockstep')
  const near=npcAnim('Gardener',100,100,100,100,1.2,false,40)
  assert.equal(near.action,'water')
  assert.ok(near.actionActive<0.5,'occupation blends down while greeting player')
  const far=npcAnim('Carpenter',100,100,100,100,1.2,false,240)
  assert.equal(far.action,'hammer')
  assert.equal(npcAnim('Innkeeper',100,100,100,100,1.2,false,240).action,'sweep')
  assert.equal(npcAnim('Porter',100,100,100,100,1.2,false,240).action,'carry')
  assert.equal(npcAnim('Guard',100,100,100,100,1.2,false,240).action,'patrol')
  assert.equal(npcAnim('Scholar',100,100,100,100,1.2,false,240).action,'read')
})

test('bossAnim scales posture and urgency across phases 1, 2 and 3',()=>{
  for(const code of ['W','B']){
    const e=enemy(code,100,100,0)
    e.phase=1;const p1=bossAnim(e,1.0)
    e.phase=2;const p2=bossAnim(e,1.0)
    e.phase=3;const p3=bossAnim(e,1.0)
    assert.equal(p1.phaseFlare,0)
    assert.ok(p2.phaseFlare>p1.phaseFlare&&p3.phaseFlare>p2.phaseFlare)
    assert.ok(p3.phaseUrgency>p2.phaseUrgency&&p2.phaseUrgency>p1.phaseUrgency)
  }
})

test('3D auto-follow camera respects dead zone, aim, reverse, override and 2D/2.5D isolation',()=>{
  const cam=new Camera('retro3d')
  cam.autoFollow3d=false
  const start=cam.targetYaw
  cam.alignRear(104,0,0.5,false,false)
  assert.equal(cam.targetYaw,start,'OFF must never auto-rotate')

  cam.autoFollow3d=true
  // Stationary aiming must never rotate
  cam.alignRear(0,0,0.5,true,false)
  assert.equal(cam.targetYaw,start,'stationary aim must not rotate')
  // Moving while aiming must not rotate
  cam.alignRear(104,0,0.5,true,false)
  assert.equal(cam.targetYaw,start,'aiming overrides auto-follow')
  // Pure reverse walking must not whip camera 180 deg
  cam.alignRear(0,104,0.5,false,true)
  assert.equal(cam.targetYaw,start,'straight reverse must not whip camera')
  // Dead zone suppresses tiny wobble
  cam.alignRear(Math.cos(start+0.08)*100,Math.sin(start+0.08)*100,0.5,false,false)
  assert.equal(cam.targetYaw,start,'dead zone suppresses small angle jitter')
  // Forward-east movement rotates smoothly toward east
  cam.alignRear(104,0,0.4,false,false)
  assert.ok(cam.targetYaw>start+0.2&&cam.targetYaw<0,'smoothly eases toward east without instant snap')
  // Manual orbit sets override timer and suppresses follow temporarily
  const afterAlign=cam.targetYaw
  cam.orbit(-0.5)
  const manualYaw=cam.targetYaw
  assert.ok(cam.manualOverride>2)
  cam.alignRear(104,0,0.4,false,false)
  assert.equal(cam.targetYaw,manualYaw,'manual override blocks auto-follow')
  // Wait past override timeout and confirm resume
  cam.alignRear(0,0,2.5,false,false)
  cam.alignRear(104,0,0.4,false,false)
  assert.notEqual(cam.targetYaw,manualYaw,'auto-follow resumes after override expires')
  // Reset clears override
  cam.orbit(0.4)
  cam.resetYaw()
  assert.equal(cam.manualOverride,0)
  // 2D and 2.5D are untouched
  for(const mode of ['exploration','cinematic']){
    const c2=new Camera(mode)
    c2.autoFollow3d=true
    c2.alignRear(104,0,0.8,false,false)
    assert.equal(c2.targetYaw,afterAlign-(afterAlign-start),'2D/2.5D never auto-rotates')
  }
})

test('settings migrate minimap and autoFollow3d cleanly and minimap hides undiscovered secrets',()=>{
  const migrated=preferences({})
  assert.equal(migrated.minimap,defaults.minimap)
  assert.equal(migrated.minimapSize,'sm')
  assert.equal(migrated.minimapZoom,'near')
  assert.equal(migrated.autoFollow3d,false)
  assert.equal(migrated.followSmooth,1)
  const custom=preferences({minimap:false,minimapSize:'md',minimapZoom:'wide',autoFollow3d:true,followSmooth:9})
  assert.equal(custom.minimap,false)
  assert.equal(custom.minimapSize,'md')
  assert.equal(custom.minimapZoom,'wide')
  assert.equal(custom.autoFollow3d,true)
  assert.equal(custom.followSmooth,2)
  const aven=outside('aven')
  const hidden=minimapSecretsCheck(aven,[])
  assert.equal(hidden.visibleFinds.length,0)
  assert.equal(hidden.showsUndiscovered,false)
  const revealed=minimapSecretsCheck(aven,[aven.finds[0].label])
  assert.equal(revealed.visibleFinds.length,1)
})
