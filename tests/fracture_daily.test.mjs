import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game.ts'
import {fresh,preferences,checkpoint} from '../src/save.ts'
import {allStages} from '../src/data.ts'
import {outside,interior} from '../src/world.ts'
import {timeOfDay,lightGrades,lerpGrade} from '../src/lighting.ts'
import {gardenPlots,parcelSpot,observatoryConsole,watchtowerConsole,skyReadings,liveNpcPos,dailySummary,contextualNpcReply} from '../src/daily.ts'
import {
  FRACTURE_BEAT,FRACTURE_WINDOW,FRACTURE_ENTER_DUR,FRACTURE_EXIT_DUR,FRACTURE_EXPECTED_SHEETS,
  inResonanceWindow,skipFractureTransition,triggerFractureBreak,endFracture
} from '../src/fracture.ts'
import {enemy} from '../src/enemies.ts'

function tick(g,n,held=[],press=[],mouse=undefined){
  for(let i=0;i<n;i++)g.step(1/120,{held:new Set(held),press:new Set(i?[]:press),mouse})
}

test('Aven lighting progresses naturally from morning to day to evening to night with story beats',()=>{
  assert.equal(timeOfDay('aven','promise'),'morning')
  assert.equal(timeOfDay('aven','rook'),'morning')
  assert.equal(timeOfDay('aven','range'),'day')
  assert.equal(timeOfDay('aven','hold'),'day')
  assert.equal(timeOfDay('aven','scout'),'evening')
  assert.equal(timeOfDay('aven','arena'),'evening')
  assert.equal(timeOfDay('aven','brief'),'night')
  assert.equal(timeOfDay('aven','promise',true),'night')
  assert.equal(timeOfDay('veyra','festival'),'evening')
  assert.equal(timeOfDay('neris','quay'),'night')

  const mid=lerpGrade(lightGrades.morning,lightGrades.evening,.5)
  assert.ok(mid.lampAlpha>lightGrades.morning.lampAlpha&&mid.lampAlpha<lightGrades.evening.lampAlpha)
  assert.equal(mid.starAlpha,lightGrades.evening.starAlpha*.5)
})

test('interactive morning routine: water plants, deliver parcel, observe sky and NPC reactions',()=>{
  const run=fresh()
  const g=new Game(allStages.find(s=>s.id==='promise'),run,()=>{})
  const m=outside('aven')
  const startMax=g.p.max

  // All garden plots and parcel spot are reachable and unobstructed
  for(const plot of gardenPlots){
    assert.equal(m.solid(plot.x,plot.y,1),false,'Garden plot blocked: '+plot.id)
    Object.assign(g.p,{x:plot.x,y:plot.y})
    assert.equal(g.focus?.action,'water')
    tick(g,1,[],['act'])
  }
  assert.equal(run.watered.length,gardenPlots.length)
  assert.equal(g.p.max,startMax+2)
  assert.equal(dailySummary(run).gardenDone,true)
  assert.ok(contextualNpcReply('Lina',run,'en')?.includes('bright'))
  assert.ok(contextualNpcReply('Lina',run,'hi')?.match(/[\u0900-\u097F]/))

  // Parcel pickup and delivery to Bram (optional choice: Bram or Tala)
  assert.equal(m.solid(parcelSpot.x,parcelSpot.y,1),false)
  Object.assign(g.p,{x:parcelSpot.x,y:parcelSpot.y})
  assert.equal(g.focus?.action,'parcel-pick')
  tick(g,1,[],['act'])
  assert.equal(run.parcel,'carried')
  assert.ok(contextualNpcReply('Jan',run,'en')?.includes('parcel'))

  const bram=m.npcs.find(n=>n.label==='Bram')
  Object.assign(g.p,{x:bram.x,y:bram.y+6})
  assert.equal(g.focus?.action,'parcel-deliver')
  tick(g,1,[],['act'])
  assert.equal(run.parcel,'bram')
  assert.equal(g.p.max,startMax+2,'Bram gives Warm Flatbread supply instead of generic max HP')
  assert.ok(run.supplies.includes('bakery-flatbread'))
  assert.ok(contextualNpcReply('Bram',run,'hi')?.match(/[\u0900-\u097F]/))
  assert.ok(contextualNpcReply('Jan',run,'en')?.includes('Thank you'))

  // Alternate parcel choice: delivering to Tala gives distinct Dock Ledger supply & higher energy
  const runTala=fresh()
  const gTala=new Game(allStages.find(s=>s.id==='promise'),runTala,()=>{})
  runTala.parcel='carried'
  const tala=m.npcs.find(n=>n.label==='Tala')
  Object.assign(gTala.p,{x:tala.x,y:tala.y+6})
  assert.equal(gTala.focus?.action,'parcel-deliver')
  tick(gTala,1,[],['act'])
  assert.equal(runTala.parcel,'tala')
  assert.ok(runTala.supplies.includes('market-ledger'))
  assert.ok(gTala.energy>=50)

  // Observatory sky observation inside Observatory room
  const obs=interior('aven','Observatory')
  g.m=obs
  Object.assign(g.p,{x:observatoryConsole.x,y:observatoryConsole.y+8})
  assert.equal(g.focus?.action,'observe')
  tick(g,1,[],['act'])
  assert.equal(g.observePending,true)
  assert.equal(skyReadings.length,4)
  for(const r of skyReadings)assert.match(r.hi,/[\u0900-\u097F]/)
  run.observed=true
  assert.ok(contextualNpcReply('Ivara',run,'en')?.includes('Neris'))

  // Watchtower beacon inspection inside Watchtower room
  const watch=interior('aven','Watchtower')
  g.m=watch
  Object.assign(g.p,{x:watchtowerConsole.x,y:watchtowerConsole.y+8})
  assert.equal(g.focus?.action,'watchtower')
  tick(g,1,[],['act'])
  assert.equal(run.watchtowerChecked,true)
  assert.ok(run.supplies.includes('beacon-sync'))
  assert.equal(dailySummary(run).completed,4)
  assert.ok(contextualNpcReply('Vey',run,'en')?.includes('echo'))
  assert.ok(contextualNpcReply('Nera',run,'hi')?.match(/[\u0900-\u097F]/))
  assert.ok(FRACTURE_EXPECTED_SHEETS.includes('sprites/characters/nicris-fracture-idle'))

  // NPC patrol moves gently when player is far, stops when player approaches
  const farPos1=liveNpcPos(bram,0,{x:300,y:300},false)
  const farPos2=liveNpcPos(bram,3.5,{x:300,y:300},false)
  assert.notEqual(farPos1.x,farPos2.x)
  const nearPos=liveNpcPos(bram,3.5,{x:bram.x+10,y:bram.y},false)
  assert.deepEqual(nearPos,{x:bram.x,y:bram.y})
})

test('Reality Fracture activates on Warden phase 3, preserves controls/weapon/HP, supports skip and retry reset',()=>{
  const run=fresh()
  run.activeWeapon='pulse'
  run.loadout.blade='pulse'
  const g=new Game(allStages.find(s=>s.id==='arena'),run,()=>{})
  g.fractureFx=true
  const w=enemy('W',g.center.x+32,g.center.y,0)
  w.phase=3;w.hp=18;w.max=66;w.open=5
  g.foes=[w];g.begun=true
  Object.assign(g.p,{x:g.center.x,y:g.center.y})
  g.cam.snap(g.p,g.m)

  // Triggers entering transition on first step
  tick(g,1)
  assert.equal(g.fracture.phase,'entering')
  assert.ok(g.fracture.shards.length>0)

  // Skip transition restores active state immediately
  skipFractureTransition(g.fracture)
  assert.equal(g.fracture.phase,'active')
  assert.equal(g.p.hp,g.p.max)
  assert.equal(run.activeWeapon,'pulse')

  // Advance beat into resonance window & verify bonus break damage on strike
  g.fracture.beat=FRACTURE_WINDOW+.05
  assert.equal(inResonanceWindow(g.fracture),true)
  const hpBefore=w.hp
  tick(g,1,[],['strike'],{x:.7,y:.5})
  assert.ok(g.p.swing>0,'Player maintains full melee control during Fracture')
  assert.ok(w.hp<hpBefore,'Resonance strike deals damage')
  assert.ok(g.fracture.chain>=1,'Resonance break increments chain')
  assert.ok(g.fracture.hitstop>0,'Impact applies brief hitstop')

  // Wait out hitstop and confirm combat resumes smoothly
  tick(g,10)
  assert.equal(g.fracture.hitstop,0)

  // Defeating Warden ends fracture cleanly
  w.hp=0;g.foes=[]
  tick(g,1)
  assert.equal(g.fracture.phase,'exiting')
  skipFractureTransition(g.fracture)
  assert.equal(g.fracture.phase,'off')

  // Fallback toggle disables Reality Fracture completely
  const gOff=new Game(allStages.find(s=>s.id==='arena'),fresh(),()=>{})
  gOff.fractureFx=false
  const w2=enemy('W',gOff.center.x+32,gOff.center.y,0);w2.phase=3;w2.hp=18
  gOff.foes=[w2];gOff.begun=true
  tick(gOff,10)
  assert.equal(gOff.fracture.phase,'off')

  // Preferences default experimental Reality Fracture to false (opt-in) so selected view stays consistent
  assert.equal(preferences({}).fractureFx,false)
  assert.equal(preferences({fractureFx:true}).fractureFx,true)

  // Save migration preserves daily routine fields safely
  const mockOld={version:2,stage:'promise',hard:false,elapsed:5,deaths:0,score:10,saved:0,kills:0,medals:[],packets:0,upgrade:'',relic:false,done:false,spawn:[394,287],room:'',finds:[]}
  globalThis.localStorage={getItem:()=>JSON.stringify(mockOld),setItem:()=>{}}
  const migrated=checkpoint()
  assert.deepEqual(migrated?.watered,[])
  assert.equal(migrated?.parcel,'none')
  assert.equal(migrated?.observed,false)
  delete globalThis.localStorage

  // Sanity constants
  assert.ok(FRACTURE_BEAT>1&&FRACTURE_ENTER_DUR<1&&FRACTURE_EXIT_DUR<1)
  triggerFractureBreak(g,'TEST')
  endFracture(g.fracture)
})

test('matte daylight lighting, interior clearances and once-only local inspections prevent reward farming',async()=>{
  const {localInspects}=await import('../src/daily.ts')
  // Morning and daytime must stay matte and clear (no daylight lamp halos or sun shafts)
  assert.equal(lightGrades.morning.lampAlpha,0)
  assert.equal(lightGrades.morning.rayAlpha,0)
  assert.equal(lightGrades.day.lampAlpha,0)
  assert.equal(lightGrades.day.rayAlpha,0)
  assert.ok(lightGrades.evening.rayAlpha===0&&lightGrades.evening.lampAlpha<=0.25)
  assert.ok(lightGrades.night.lampAlpha<=0.45)

  // Every interior keeps furniture cleanly clear of outer wall edges and archives unobstructed
  for(const room of ['Vale Estate','Observatory','Command','Market Hall','Cliff Bakery','Courier House','Watchtower']){
    const m=interior('aven',room)
    for(const o of m.props){
      assert.ok(o.x-o.w/2>=64,`Left furniture too close in ${room}: ${o.kind} at ${o.x}`)
      assert.ok(o.x+o.w/2<=512,`Right furniture too close in ${room}: ${o.kind} at ${o.x}`)
    }
    for(const f of m.finds){
      assert.equal(m.solid(f.x,f.y,2),false,`Archive blocked in ${room}: ${f.label}`)
    }
  }

  // Once-only inspections grant reward once, cannot farm on repeat presses, and migrate cleanly from older saves
  const run=fresh()
  const g=new Game(allStages.find(s=>s.id==='promise'),run,()=>{})
  g.m=interior('aven','Vale Estate')
  const seal=localInspects.find(x=>x.id==='estate-seal')
  Object.assign(g.p,{x:seal.x,y:seal.y+12})
  assert.equal(g.focus?.action,'inspect')
  tick(g,1,[],['act'])
  assert.deepEqual(run.inspected,['estate-seal'])
  assert.equal(run.score,seal.score)
  assert.equal(g.focus?.action==='inspect',false,'Already inspected object must not re-offer reward')
  // Direct replay of interact() must also refuse duplicate reward
  g.interact({x:seal.x,y:seal.y,label:seal.labelEn,action:'inspect',id:seal.id})
  assert.equal(run.score,seal.score,'Repeating inspect cannot farm score')
  assert.ok(contextualNpcReply('Jan',run,'en')?.includes('seal'))
  assert.ok(contextualNpcReply('Jan',run,'hi')?.match(/[\u0900-\u097F]/))
  assert.equal(dailySummary(run).inspectedCount,1)

  // Save migration safely adds inspected:[] to older v2 checkpoints
  const oldRun=fresh();delete oldRun.inspected
  globalThis.localStorage={getItem:k=>k==='og.district.2.run'?JSON.stringify(oldRun):null,setItem(){}}
  const migrated=checkpoint()
  assert.deepEqual(migrated?.inspected,[])
})
