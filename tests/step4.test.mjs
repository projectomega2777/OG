import test from 'node:test'
import assert from 'node:assert/strict'
import {audioCueList,audioSurfaceFor,expectedMusicCues} from '../src/audioCues.ts'
import {Game} from '../src/game.ts'
import {chapter} from '../src/data.ts'
import {fresh} from '../src/save.ts'
import {enemy} from '../src/enemies.ts'

test('Audio engine exposes complete non-musical SFX cues, music cue slots & material footstep mapping',()=>{
  for(const cue of ['stepStone','stepGrass','stepWood','stepMetal','sprintStep','punchHit','punchHeavy','punchMiss','swordMiss','land','fall','defeat','bossPhase','parry','dash','blade','bladeHeavy']){
    assert.ok(audioCueList.includes(cue),`Missing audio cue: ${cue}`)
  }
  assert.deepEqual([...expectedMusicCues],['aven_peace','transit_mystery','combat_tension','boss_encounter','cliffhanger_end'])
  assert.equal(audioSurfaceFor('aven',''),'grass')
  assert.equal(audioSurfaceFor('aven','Vale Estate'),'wood')
  assert.equal(audioSurfaceFor('aven','Command HQ F2'),'metal')
  assert.equal(audioSurfaceFor('neris',''),'metal')
  assert.equal(audioSurfaceFor('thalos',''),'stone')
})

test('Unarmed hits/misses, sword hits/misses, boss phase shift and defeat emit distinct sound IDs',()=>{
  const sounds=[]
  const r=fresh();r.spawn=[714,528]
  const g=new Game(chapter.find(s=>s.id==='trial'),r,id=>sounds.push(id))
  g.step(1/60,{held:new Set(),press:new Set(['strike'])})
  assert.ok(sounds.includes('punchMiss'),'Unarmed miss emits punchMiss')
  g.p.swing=0;g.p.combo=0;g.p.comboTimer=0;g.impact.active=null
  g.foes=[enemy('r',g.p.x+24,g.p.y,0)]
  g.step(1/60,{held:new Set(),press:new Set(['strike'])})
  assert.ok(sounds.includes('punchHit'),'Unarmed hit emits punchHit')
  // Sword miss
  r.unlockedBlades=['pulse'];r.activeWeapon='pulse';r.loadout.blade='pulse'
  g.p.swing=0;g.p.combo=0;g.p.comboTimer=0;g.impact.active=null;g.foes=[]
  g.step(1/60,{held:new Set(),press:new Set(['strike'])})
  assert.ok(sounds.includes('swordMiss'),'Blade miss emits swordMiss')
  // Boss phase shift emits bossPhase
  const gb=new Game(chapter.find(s=>s.id==='arena'),{...fresh(),spawn:[1470,612],unlockedBlades:['pulse'],activeWeapon:'pulse'},id=>sounds.push(id))
  const w=enemy('W',gb.p.x+24,gb.p.y,0);w.hp=Math.ceil(w.max*2/3)+1;gb.foes=[w]
  gb.step(1/60,{held:new Set(),press:new Set(['strike'])})
  assert.ok(sounds.includes('bossPhase'),'Boss phase crossing emits bossPhase')
  // Defeat emits defeat cue
  g.fail('Envoy down')
  assert.ok(sounds.includes('defeat'),'Defeat emits defeat cue')
})
