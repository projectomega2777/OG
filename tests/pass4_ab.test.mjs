import test from 'node:test'
import assert from 'node:assert/strict'
import {blades,bladeKeys} from '../src/equipment.ts'
import {fresh,defaultKeys,preferences} from '../src/save.ts'
import {Game} from '../src/game.ts'
import {allStages} from '../src/data.ts'
import {enemy,enemies} from '../src/enemies.ts'
import {combat} from '../src/combat.ts'
import {move} from '../src/player.ts'
import {stagePrereqs,gardenPlots,parcelSpot,localInspects} from '../src/daily.ts'

const inp=(held=[],press=[])=>({held:new Set(held),press:new Set(press)})

test('Lumen Pike rebalanced with clear tradeoffs across all 4 blades',()=>{
  // Still longest reach, but no longer highest raw damage + best safe DPS simultaneously
  assert.ok(blades.pike.reach>blades.sabre.reach&&blades.sabre.reach>blades.pulse.reach&&blades.pulse.reach>blades.tonfa.reach)
  assert.ok(blades.pike.damage<=blades.pulse.damage,'pike base damage must not eclipse pulse')
  assert.ok(blades.pike.cooldown>blades.pulse.cooldown,'pike must commit longer recovery')
  assert.ok(blades.pike.arc<blades.pulse.arc,'pike narrow arc misses flankers')
  assert.ok(blades.pike.reflect<blades.tonfa.reflect,'pike weakest parry window')
  assert.equal(blades.pike.tipBonus,1,'pike rewards sweet-spot tip spacing')
  for(const k of bladeKeys){
    assert.ok(blades[k].heavyCost>0&&blades[k].specialCost>blades[k].heavyCost)
  }
})

test('Heavy strike, Dodge-Counter, Close Parry Riposte and Weapon Specials execute cleanly with stamina',()=>{
  // 1. Heavy strike spends stamina and cracks Guard shield open
  const g=new Game(allStages.find(s=>s.id==='trial'),fresh(),()=>{})
  const guard=enemy('g',g.p.x+28,g.p.y,0)
  g.foes=[guard];g.begun=true
  const preStam=g.p.stamina
  combat(g,inp([],['heavy']),1/120)
  assert.ok(g.p.stamina<preStam,'heavy strike consumes stamina')
  assert.ok(guard.open>0,'heavy strike opens Guard shield')
  assert.ok(guard.hp<guard.max,'heavy strike damages Guard')

  // 2. Dodge-counter grants bonus lunge & crit impact event
  const g2=new Game(allStages.find(s=>s.id==='trial'),fresh(),()=>{})
  g2.foes=[enemy('r',g2.p.x+32,g2.p.y,0)];g2.begun=true
  move(g2,inp(['right'],['dash']),1/120)
  assert.ok(g2.p.dodgeCounterT>0)
  g2.p.dodge=0;g2.p.swing=0
  combat(g2,inp([],['strike']),1/120)
  assert.equal(g2.p.dodgeCounterT,0,'dodge counter consumed cleanly')
  assert.ok(g2.kills===1||g2.foes[0].hp<g2.foes[0].max,'dodge counter dealt damage or KO')

  // 3. Close-range parry riposte stops charging rusher and refills stamina
  const g3=new Game(allStages.find(s=>s.id==='trial'),fresh(),()=>{})
  const rush=enemy('r',g3.p.x+26,g3.p.y,0);rush.charge=0.3;g3.p.stamina=40
  g3.foes=[rush];g3.begun=true
  combat(g3,inp([],['strike']),1/120)
  assert.equal(rush.charge,0,'close parry halts charging rusher')
  assert.ok(g3.p.stamina>=70,'parry riposte restores stamina')
  assert.ok(g3.impact.counts.parry>=1)

  // 4. All 4 weapon specials spend stamina & execute distinct behavior
  for(const k of bladeKeys){
    const rk=fresh();rk.unlockedBlades=[...bladeKeys];rk.loadout.blade=k;rk.activeWeapon=k
    const gs=new Game(allStages.find(s=>s.id==='trial'),rk,()=>{})
    gs.foes=[enemy('r',gs.p.x+32,gs.p.y,0)];gs.begun=true
    combat(gs,inp([],['special']),1/120)
    assert.ok(gs.p.stamina<100,`${k} special spent stamina`)
    if(k==='pulse')assert.ok(gs.bolts.length>0,'pulse Arc Wave fires projectile')
    else assert.ok(gs.kills===1||gs.foes[0].hp<gs.foes[0].max,`${k} special hits or KOs nearby target`)
  }
})

test('Boss Phase 3 chains escalate attack count without inflating HP',()=>{
  const g=new Game(allStages.find(s=>s.id==='arena'),fresh(),()=>{})
  const w=enemy('W',g.center.x+90,g.center.y,0)
  assert.equal(w.max,66,'Warden HP not inflated')
  w.phase=3;w.step=2;w.warning=0.01;w.aim={x:g.p.x,y:g.p.y}
  g.foes=[w];g.begun=true
  enemies(g,0.02)
  assert.ok(g.strikes.length>=5,'Warden Phase 3 deploys escalated cross-grid strikes')

  const gs=new Game(allStages.find(s=>s.id==='sentinel'),fresh(),()=>{})
  const s=enemy('B',gs.center.x+90,gs.center.y,0)
  assert.equal(s.max,93,'Sentinel HP not inflated')
  s.phase=3;s.step=1;s.warning=0.01;s.dir=0
  gs.foes=[s];gs.begun=true
  enemies(gs,0.02)
  assert.ok(gs.bolts.length>=9,'Sentinel Phase 3 unleashes escalated barrage fan')
})

test('Promise story stage enforces all 3 morning prerequisites without blocking exploration or old saves',()=>{
  const run=fresh()
  const g=new Game(allStages.find(s=>s.id==='promise'),run,()=>{})
  const pre0=stagePrereqs('promise',run,'en')
  assert.equal(pre0.complete,false)
  assert.equal(pre0.done,0)

  // Trying to finish Lina before completing tasks refuses cleanly with helpful hint
  Object.assign(g.p,{x:660,y:320})
  g.interact({x:660,y:313,label:'Talk to Lina',action:'use',id:'promise'})
  assert.equal(g.status,'active','cannot skip morning prerequisites')
  assert.ok(g.message.includes('seal'),'hint explains missing tasks')

  // Completing prerequisites sequentially updates guidance and prevents duplicate rewards
  const seal=localInspects.find(x=>x.id==='estate-seal')
  run.inspected.push(seal.id)
  assert.equal(stagePrereqs('promise',run,'en').done,1)
  run.parcel='tala'
  assert.equal(stagePrereqs('promise',run,'en').done,2)
  for(const plot of gardenPlots)run.watered.push(plot.id)
  assert.equal(stagePrereqs('promise',run,'en').complete,true)

  // Now talking to Lina completes promise!
  g.interact({x:660,y:313,label:'Talk to Lina',action:'use',id:'promise'})
  assert.equal(g.status,'won')

  // Old v2 saves past promise are never blocked retroactively
  const later=fresh();later.stage='rook'
  assert.equal(stagePrereqs('rook',later,'en'),null)

  // Old keymaps without heavy/special auto-migrate cleanly
  const {heavy,special,...legacy}=defaultKeys
  const mig=preferences({keys:legacy})
  assert.equal(mig.keys.heavy,'KeyL')
  assert.equal(mig.keys.special,'KeyU')
})
