import test from 'node:test'
import assert from 'node:assert/strict'
import {createImpact,emitImpact,stepImpact,MAJOR_COOLDOWN,motifPalette} from '../src/impact.ts'
import {preferences,defaults,fresh} from '../src/save.ts'
import {Game} from '../src/game.ts'
import {allStages} from '../src/data.ts'
import {enemy} from '../src/enemies.ts'
import {combat} from '../src/combat.ts'
import {bladeKeys} from '../src/equipment.ts'

const emptyInput=()=>({held:new Set(),press:new Set()})

test('fractureFx defaults to false (opt-in legacy) and impactFrames defaults to true',()=>{
  assert.equal(defaults.fractureFx,false)
  assert.equal(defaults.impactFrames,true)
  assert.equal(preferences({}).fractureFx,false)
  assert.equal(preferences({}).impactFrames,true)
  assert.equal(preferences({fractureFx:true,impactFrames:false}).fractureFx,true)
  assert.equal(preferences({fractureFx:true,impactFrames:false}).impactFrames,false)
})

test('impact events fire once per real hit, never on miss, and enforce anti-strobe <= 3/sec',()=>{
  const g=new Game(allStages.find(s=>s.id==='trial'),fresh(),()=>{})
  g.foes=[enemy('s',g.p.x+140,g.p.y,0)] // far out of melee reach -> miss!
  const inp=emptyInput();inp.press.add('strike')
  combat(g,inp,1/120)
  assert.equal(g.impact.seq,0,'whiff/miss must NEVER trigger an impact event')
  assert.equal(g.impact.active,null)

  // Verify strict anti-strobe cooldown gate (MAJOR_COOLDOWN >= 0.34s => < 3 flashes/sec!)
  assert.ok(MAJOR_COOLDOWN>=0.34,'MAJOR_COOLDOWN must keep major frames under 3/sec')
  const first=emitImpact(g,'finisher','sabre',g.p.x,g.p.y,0)
  assert.equal(first.major,true)
  g.t+=0.12 // too soon!
  const second=emitImpact(g,'finisher','sabre',g.p.x,g.p.y,0)
  assert.equal(second.major,false,'rapid second major hit suppressed by anti-strobe gate')
  g.t+=MAJOR_COOLDOWN+0.02
  const third=emitImpact(g,'parry','parry',g.p.x,g.p.y,0)
  assert.equal(third.major,true,'major accent re-enables cleanly after cooldown')

  // Verify reduced motion suppresses major full-screen framing and hit-stop
  g.cam.motion=false
  g.t+=1
  const rm=emitImpact(g,'finisher','pulse',g.p.x,g.p.y,0)
  assert.equal(rm.major,false,'reduced motion disables major border framing')
  assert.equal(rm.hitstop,0,'reduced motion disables hit-stop freeze')

  // Verify impactFrames OFF suppresses major framing and hit-stop
  g.cam.motion=true;g.impactFrames=false;g.t+=1
  const off=emitImpact(g,'knockdown','tonfa',g.p.x,g.p.y,0)
  assert.equal(off.major,false)
  assert.equal(off.hitstop,0)

  // Distinct original motifs exist for every weapon + parry + relic + both bosses
  for(const k of [...bladeKeys,'sidearm','parry','relic','warden','sentinel']){
    assert.ok(motifPalette[k]?.color&&motifPalette[k]?.accent,`missing motif palette for ${k}`)
  }
})

test('identical combat/impact outcomes across 2D, 2.5D and 3D (single event, zero double-hit)',()=>{
  const results=[]
  for(const view of ['exploration','cinematic','retro3d']){
    const g=new Game(allStages.find(s=>s.id==='trial'),fresh(),()=>{})
    g.cam.mode=view
    g.foes=[enemy('r',g.p.x+24,g.p.y,0)]
    g.impact=createImpact()
    const inp=emptyInput();inp.press.add('strike')
    combat(g,inp,1/120)
    // Simulate live view switch mid-swing
    g.cam.mode='retro3d'
    stepImpact(g,1/120)
    results.push({hp:g.foes[0]?.hp??0,seq:g.impact.seq,score:g.points,kind:g.impact.active?.kind})
  }
  assert.deepEqual(results[1],results[0])
  assert.deepEqual(results[2],results[0])
  assert.equal(results[0].seq,1,'one hit produces exactly one impact event')
})

test('boss phase 3 transformation stays in selected renderer, pauses damage, and skips cleanly with Q',()=>{
  const g=new Game(allStages.find(s=>s.id==='arena'),fresh(),()=>{})
  g.cam.mode='retro3d'
  const w=enemy('W',g.p.x+28,g.p.y,0)
  w.phase=2;w.hp=24;w.max=66;w.open=5
  g.foes=[w];g.begun=true

  const inp=emptyInput();inp.press.add('strike')
  combat(g,inp,1/120)
  assert.equal(w.phase,3)
  assert.equal(g.fracture.phase,'off','default Warden Phase 3 must NOT hijack into legacy Fracture!')
  assert.ok(g.bossShift&&g.bossShift.role==='warden'&&g.bossShift.phase===3,'in-engine bossShift started')
  assert.equal(g.impact.active?.kind,'bossShift')
  assert.equal(g.cam.mode,'retro3d','camera mode is never forced away from 3D')

  // Player cannot take damage during intentional transformation
  const hpBefore=g.p.hp
  g.hurt(25)
  assert.equal(g.p.hp,hpBefore,'hurt blocked during bossShift')

  // Skip finishes transformation cleanly
  g.skipBossShift()
  assert.equal(g.bossShift,null)
  g.hurt(10)
  assert.ok(g.p.hp<hpBefore,'hurt resumes normally after transformation ends')
})
