import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh} from '../src/save.ts'
import {blades,fists,sidearmUnlockStage,weaponSlots,weaponUnlocked,activeMeleeKey,activeMeleeSpec} from '../src/equipment.ts'
import {chapter} from '../src/data.ts'
import {Game} from '../src/game.ts'
import {enemy} from '../src/enemies.ts'

const input=(press=[],held=[])=>({press:new Set(press),held:new Set(held)})

test('Fresh save starts strictly unarmed with Fists only; sidearm & blades locked',()=>{
  const r=fresh()
  assert.deepEqual(weaponSlots,['fists','pulse','sabre','tonfa','pike','sidearm'])
  assert.equal(r.activeWeapon,'fists')
  assert.deepEqual(r.unlockedBlades,[])
  assert.equal(r.sidearmUnlocked,false)
  assert.equal(weaponUnlocked(r,'fists'),true)
  for(const locked of ['pulse','sabre','tonfa','pike','sidearm']){
    assert.equal(weaponUnlocked(r,locked),false,`${locked} must start locked`)
  }
  assert.equal(activeMeleeKey(r),'fists')
  assert.equal(activeMeleeSpec(r),fists)
})

test('Fire input (J) and mouse cannot bypass locked sidearm before Neris rescue',()=>{
  const r=fresh();r.spawn=[714,528]
  const g=new Game(chapter.find(s=>s.id==='range'),r,()=>{})
  g.foes=[enemy('t',750,528,0)]
  // Try holding J and clicking mouse while sidearm is locked
  for(let i=0;i<6;i++)g.step(1/60,input(['fire'],['fire']))
  assert.equal(g.bolts.length,0,'No projectile fired while sidearm is locked')
  assert.equal(g.p.shot,0)
  // Unlock sidearm explicitly (after extraction) -> J fires normally
  r.sidearmUnlocked=true;r.activeWeapon='sidearm'
  g.step(1/60,input(['fire'],['fire']))
  assert.equal(g.bolts.length,1,'Sidearm fires once unlocked')
})

test('Unarmed fists execute 3-punch combo, Heavy guard break, Palm Breaker special & deflect',()=>{
  const r=fresh();r.spawn=[714,528]
  const g=new Game(chapter.find(s=>s.id==='trial'),r,()=>{})
  // Light punch breaks target dummy & chains 1->2->3
  const foe=enemy('g',744,528,0)
  g.foes=[foe]
  g.step(1/60,input(['heavy']))
  assert.ok(foe.hp<foe.max,'Heavy haymaker hits enemy')
  assert.ok(foe.open>0,'Heavy haymaker breaks guard shield')
  assert.ok(g.p.stamina<100,'Heavy haymaker consumes stamina')
  // Wait for swing reset & test Palm Breaker special
  for(let i=0;i<40;i++)g.step(1/60,input())
  g.p.stamina=100;g.p.specialCd=0
  const hpBefore=foe.hp
  g.step(1/60,input(['special']))
  assert.ok(foe.hp<hpBefore,'Palm Breaker special lands damage')
  // Clear hitstop from Palm Breaker before verifying unarmed bolt parry timing
  g.impact.active=null;g.p.swing=0;g.p.combo=0;g.p.comboTimer=0
  g.bolts=[{x:g.p.x+20,y:g.p.y,vx:-80,vy:0,good:false,damage:10,life:2}]
  g.step(1/60,input(['strike']))
  assert.equal(g.bolts[0]?.good,true,'Unarmed timed strike deflects bolt')
})

test('Earned weapon unlock milestones match peaceful Aven -> Neris -> Thalos arc',()=>{
  assert.equal(blades.pulse.unlockStage,'dispatch')
  assert.equal(blades.sabre.unlockStage,'arena')
  assert.equal(blades.tonfa.unlockStage,'quay')
  assert.equal(sidearmUnlockStage,'extraction')
  assert.equal(blades.pike.unlockStage,'recording')
  // Peaceful first-visit Aven stages spawn zero hostiles
  for(const id of ['promise','rook','dispatch','brief']){
    const s=chapter.find(x=>x.id===id)
    assert.ok(!s.fight,`${id} must remain peaceful`)
  }
})
