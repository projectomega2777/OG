import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Game} from '../src/game.ts'
import {fresh,preferences,defaultKeys,checkpoint} from '../src/save.ts'
import {allStages,chapter,medals,records} from '../src/data.ts'
import {outside} from '../src/world.ts'
import {slide,distance} from '../src/physics.ts'
import {blades,bladeKeys} from '../src/equipment.ts'
import {enemy} from '../src/enemies.ts'
import {planetIds,planets,transitUnlocked,revealedPlanets,planetStatus,targetStageForPlanet} from '../src/starmap.ts'
import {neighborScenes,cinematicReplayList} from '../src/cinematics.ts'
import {dialogueHi} from '../src/i18n_hi_dialogue.ts'
import {uiStrings,stageHi,medalHi,recordHi,speakerHi,regionHi,actionHi,viewHi,bladeNames,planetNames,creativeOptions} from '../src/i18n.ts'

function tick(g,n,held=[],press=[]){
  for(let i=0;i<n;i++)g.step(1/120,{held:new Set(held),press:new Set(i?[]:press)})
}

test('cliff-top Aven boundaries prevent leaving the plateau on all four edges',()=>{
  const m=outside('aven')
  // West, East, North, South push attempts
  const cases=[
    {p:{x:45,y:500},dx:-120,dy:0,check:p=>p.x>=30},
    {p:{x:m.w-45,y:500},dx:120,dy:0,check:p=>p.x<=m.w-30},
    {p:{x:600,y:55},dx:0,dy:-120,check:p=>p.y>=30},
    {p:{x:1600,y:m.h-55},dx:0,dy:120,check:p=>p.y<=m.h-30}
  ]
  for(const c of cases){
    slide(m,c.p,c.dx,c.dy)
    assert.ok(c.check(c.p),'Escaped boundary: '+JSON.stringify(c.p))
  }
  // Overlooks remain reachable and unobstructed
  for(const [x,y] of [[600,93],[134,976],[1615,1020]])assert.equal(m.solid(x,y),false)
})

test('distinct fictional melee weapons have unique stats, 3-hit combos and wider parry on tonfas',()=>{
  assert.deepEqual(bladeKeys,['pulse','sabre','tonfa','pike'])
  assert.ok(blades.pike.reach>blades.sabre.reach&&blades.sabre.reach>blades.pulse.reach&&blades.pulse.reach>blades.tonfa.reach)
  assert.ok(blades.sabre.cooldown<blades.pulse.cooldown&&blades.pike.cooldown>blades.pulse.cooldown)
  assert.ok(blades.tonfa.reflect>blades.pulse.reflect)

  // Verify 3-step combo progression & finisher damage bonus
  const run=fresh();run.loadout.blade='pulse';run.unlockedBlades=[...bladeKeys];run.activeWeapon='pulse'
  const g=new Game(allStages.find(s=>s.id==='trial'),run,()=>{})
  const dummy=enemy('g',g.p.x+24,g.p.y,0);dummy.hp=dummy.max=100;dummy.open=5
  g.foes=[dummy]
  tick(g,1,[],['strike'])
  assert.equal(g.p.combo,1)
  assert.equal(100-dummy.hp,4)
  assert.ok(dummy.x>g.p.x+24,'strike applies knockback')
  dummy.x=g.p.x+24;dummy.y=g.p.y;dummy.open=5
  tick(g,72)
  tick(g,1,[],['strike'])
  assert.equal(g.p.combo,2)
  assert.equal(96-dummy.hp,5)
  dummy.x=g.p.x+24;dummy.y=g.p.y;dummy.open=5
  tick(g,72)
  tick(g,1,[],['strike'])
  assert.equal(g.p.combo,3)
  assert.equal(91-dummy.hp,6,'3rd combo finisher deals bonus damage')

  // Verify Rift Tonfas reflect enemy bolt from farther away than Pulse Blade
  const rt=fresh();rt.loadout.blade='tonfa';rt.unlockedBlades=[...bladeKeys];rt.activeWeapon='tonfa'
  const gt=new Game(allStages.find(s=>s.id==='trial'),rt,()=>{})
  gt.fire({x:gt.p.x-53,y:gt.p.y},0,20,false,10)
  tick(gt,2,[],['strike'])
  assert.equal(gt.bolts[0].good,true)
  assert.equal(gt.bolts[0].damage,7)
})

test('star map stays strictly 4 planets, unlocks by story not wall clock, reveals progressively and hides Veyra in Boundary 01',()=>{
  assert.deepEqual(planetIds,['aven','neris','thalos','veyra'])
  assert.equal(planets.length,4)

  // Even after 20 minutes wall-clock elapsed, travel stays locked during opening intro!
  const early=fresh();early.elapsed=1200;early.stage='range'
  assert.equal(transitUnlocked(early),false)
  assert.equal(planetStatus('aven',early),'current')
  assert.equal(planetStatus('neris',early),'locked')
  assert.equal(planetStatus('thalos',early),'locked')
  assert.equal(planetStatus('veyra',early),'locked')
  assert.equal(targetStageForPlanet('neris',early),null)

  // Progressive scroll/zoom-out reveal order
  assert.deepEqual(revealedPlanets(1.0),['aven'])
  assert.deepEqual(revealedPlanets(0.65),['aven','neris'])
  assert.deepEqual(revealedPlanets(0.45),['aven','neris','thalos'])
  assert.deepEqual(revealedPlanets(0.28),['aven','neris','thalos','veyra'])

  // Unlocks at story milestone (brief completed -> board)
  const boardRun=fresh();boardRun.stage='brief';boardRun.board=true
  assert.equal(transitUnlocked(boardRun),true)
  assert.equal(planetStatus('neris',boardRun),'available')
  assert.equal(targetStageForPlanet('neris',boardRun),'quay')
  assert.equal(planetStatus('thalos',boardRun),'locked')

  // Thalos unlocks after Neris packet 1, Veyra after Thalos packet 3
  const afterNeris=fresh();afterNeris.stage='extraction';afterNeris.packets=1
  assert.equal(planetStatus('thalos',afterNeris),'available')
  assert.equal(targetStageForPlanet('thalos',afterNeris),'relay')
  assert.equal(planetStatus('veyra',afterNeris),'locked')

  const afterThalos=fresh();afterThalos.stage='recording';afterThalos.packets=3
  assert.equal(planetStatus('veyra',afterThalos),'available')
  assert.equal(targetStageForPlanet('veyra',afterThalos),'festival')

  // Boundary 01 cliffhanger hides Veyra
  const cliff=fresh();cliff.stage='chart';cliff.packets=3;cliff.relic=true
  assert.equal(planetStatus('veyra',cliff),'no_record')
  assert.equal(targetStageForPlanet('veyra',cliff),null)
})

test('full bilingual English/Hindi coverage for all 114 lines, 49 stages, UI strings, weapons and planets',()=>{
  const raw=readFileSync('docs/04-Demo-Dialogue-Script.md','utf8')
  const scenes=raw.split(/^S\d\d /m).slice(1).map(s=>s.split(/\r?\n/).filter(l=>l.includes(': "')))
  const ids=[]
  scenes.forEach((lines,si)=>{
    const sc=String(si+1).padStart(2,'0')
    lines.forEach((_,li)=>ids.push(sc+'.'+(li+1)))
  })
  assert.equal(ids.length,114)
  for(const id of ids){
    assert.ok(dialogueHi[id],'Missing Hindi translation for '+id)
    assert.match(dialogueHi[id],/[\u0900-\u097F]/,'Not Devanagari for '+id)
  }
  for(const s of allStages){
    assert.ok(stageHi[s.id]?.title,'Missing Hindi stage title '+s.id)
    assert.ok(stageHi[s.id]?.goal,'Missing Hindi stage goal '+s.id)
  }
  assert.deepEqual(Object.keys(uiStrings.en).sort(),Object.keys(uiStrings.hi).sort())
  for(const m of medals)assert.ok(medalHi[m])
  for(const r of records)assert.ok(recordHi[r])
  for(const reg of ['aven','neris','thalos','veyra','port'])assert.ok(regionHi[reg])
  for(const a of Object.keys(defaultKeys))assert.ok(actionHi[a])
  for(const v of ['exploration','cinematic'])assert.ok(viewHi[v])
  for(const b of bladeKeys)assert.ok(bladeNames.hi[b]&&bladeNames.en[b])
  for(const p of planetIds)assert.ok(planetNames.hi[p]&&planetNames.en[p])
  for(const sp of ['NICRIS','Lina','Jan','Rook','Ivara','Iris','Sol','Sera','Sentinel'])assert.ok(speakerHi[sp])
  assert.equal(creativeOptions.length,5)
  const favored=creativeOptions.filter(o=>o.favored).map(o=>o.id).sort()
  assert.deepEqual(favored,['borrowed','cost'])
})

test('expanded Aven neighborhood connects new districts, 6 bridges, neighbors and keeps 10-stop survey',()=>{
  const m=outside('aven')
  assert.equal(m.w,3680);assert.equal(m.h,2420)
  assert.deepEqual(m.waters[0].crossings,[305,735,1050,1320,1720,2120])
  for(const label of ['Market Hall','Cliff Bakery','Courier House','Watchtower','Windmill','Greenhouse','Granary','East Tavern','Carpenter Shop','Lantern Guild','Bookbindery','Orchard Villa','Cliffside Chapel','South Gatehouse','Tea House','River Cottage','Botanist Lodge','Guard Post']){
    assert.ok(m.props.some(p=>p.kind==='house'&&p.label===label),'Missing house '+label)
  }
  for(const npc of ['Tala','Bram','Nera','Vey']){
    const found=m.npcs.find(n=>n.label===npc)
    assert.ok(found,'Missing neighbor '+npc)
    assert.equal(m.solid(found.x,found.y),false,'Blocked neighbor '+npc)
  }
  assert.equal(m.finds.length,14)
  const gs=new Game(allStages.find(s=>s.id==='walk'),fresh(),()=>{})
  assert.equal(gs.survey.length,10)
})

test('left-click attacks with selected hotbar weapon (ranged sidearm vs directional melee blade)',()=>{
  const r=fresh();r.activeWeapon='pulse';r.loadout.blade='pulse';r.unlockedBlades=['pulse']
  const g=new Game(allStages.find(s=>s.id==='trial'),r,()=>{})
  const foe=enemy('r',g.p.x+28,g.p.y,0);foe.hp=foe.max=20
  g.foes=[foe]
  g.step(1/120,{held:new Set(),press:new Set(),mouse:{x:.7,y:.5}})
  assert.ok(g.p.swing>0,'Clicking with melee blade triggers swing')
  assert.ok(foe.hp<20,'Melee click damages foe')
  assert.equal(g.p.shot,0,'Melee click does not fire sidearm')

  const r2=fresh();r2.sidearmUnlocked=true;r2.activeWeapon='sidearm'
  const g2=new Game(allStages.find(s=>s.id==='trial'),r2,()=>{})
  g2.step(1/120,{held:new Set(),press:new Set(),mouse:{x:.7,y:.5}})
  assert.ok(g2.p.shot>0,'Clicking with unlocked sidearm fires ranged bolt')
  assert.equal(g2.p.swing,0,'Sidearm click does not trigger melee')
})

test('settings migration preserves custom keybinds, language choice and independent volume clamps',()=>{
  const {starmap,camera,...legacy}=defaultKeys
  const migrated=preferences({keys:{...legacy,act:'KeyG'},lang:'hi',volume:150,musicVol:-10,voiceVol:77})
  assert.equal(migrated.lang,'hi')
  assert.equal(migrated.volume,100)
  assert.equal(migrated.musicVol,0)
  assert.equal(migrated.voiceVol,77)
  assert.equal(migrated.keys.act,'KeyG')
  assert.notEqual(migrated.keys.starmap,'KeyG')
  assert.equal(preferences({lang:'fr'}).lang,'en')
  assert.ok(chapter.length>=43)
})

test('neighbor fallback cinematics have bilingual EN/HI beats, replay list and 10-20s durations',()=>{
  assert.equal(cinematicReplayList.length,4)
  for(const item of cinematicReplayList){
    const sc=neighborScenes[item.key]
    assert.ok(sc,'Missing scene '+item.key)
    const dur=sc.beats.reduce((sum,b)=>sum+b.dur,0)
    assert.ok(dur>=10&&dur<=20,`Scene ${item.key} duration ${dur}s should be 10-20s`)
    for(const b of sc.beats){
      assert.ok(b.en.length>3)
      assert.match(b.hi,/[\u0900-\u097F]/,'Missing Devanagari in '+b.id)
    }
  }
})
