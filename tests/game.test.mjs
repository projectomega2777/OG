import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game.ts'
import {fresh} from '../src/save.ts'
import {chapter} from '../src/data.ts'
import {G,land,platforms} from '../src/physics.ts'
import {readFileSync} from 'node:fs'
const game=(index=0)=>new Game(chapter[index],fresh(),()=>{})
const tick=(g,frames,held=[],press=[])=>{
  for(let i=0;i<frames;i++)g.step(1/120,{held:new Set(held),press:new Set(i?[]:press)})
}
test('movement, variable jump, dash, platforms and return to floor',()=>{
  const g=game()
  tick(g,40,['jump'],['jump'])
  assert.ok(g.p.y<G-70)
  tick(g,22,['right'],['dash'])
  assert.ok(g.p.x>137&&g.p.cool>0)
  tick(g,100)
  assert.equal(g.p.y,G)
  const s=chapter[1]
  assert.equal(land(s,platforms(s),333,203,220),216)
  assert.equal(land(s,platforms(s),641,245,265),undefined)
})
test('a missed jump loses the stage, a new checkpoint is safe',()=>{
  const g=game(1);tick(g,600,['right']);assert.equal(g.status,'lost')
  assert.equal(game(1).p.hp,100)
})
test('training targets can be hit and require clearing',()=>{
  const g=game(2);tick(g,170,['fire'])
  assert.equal(g.kills,1);assert.ok(g.enemyGoal)
})
test('parry converts hostile shots, damage has a grace period',()=>{
  const g=game()
  g.fire(39,239,0,80,false,12)
  tick(g,3,[],['strike']);assert.ok(g.bolts[0].good)
  g.hurt(10,1);g.hurt(10,1);assert.equal(g.p.hp,90)
})
test('stage IDs and safe checkpoints are consistent',()=>{
  assert.equal(chapter.length,new Set(chapter.map(s=>s.id)).size)
  for(const [i,s] of chapter.entries()){
    assert.ok(s.width>=576)
    assert.equal(land(s,platforms(s),64,G,G+1),G)
    for(const [x,w] of s.pits||[])assert.ok(x>=130&&x+w<s.width-55)
    for(const [x] of s.tasks||[])assert.ok(x<s.width)
    const g=game(i);tick(g,30);assert.equal(g.status,'active')
  }
})
const byId=(name,hard=false)=>new Game(chapter.find(s=>s.id===name),fresh(hard),()=>{})
test('ordered story ranges cover every numbered line once and C01 through C12 in order',()=>{
  const beats=chapter.flatMap(s=>[s.intro,s.outro]).filter(Boolean)
  const clips=beats.map(b=>b[1]).filter(Boolean)
  assert.deepEqual(clips,Array.from({length:12},(_,i)=>'C'+String(i+1).padStart(2,'0')))
  const raw=readFileSync('docs/04-Demo-Dialogue-Script.md','utf8')
  const scenes=raw.split(/^S\d\d /m).slice(1).map(s=>s.split(/\r?\n/).filter(l=>l.includes(': "')))
  const selected=beats.flatMap(([key])=>{
    const [id,first,last]=key.split('.')
    return scenes[Number(id)-1].slice(Number(first||1)-1,Number(last||first)||undefined)
  })
  assert.deepEqual(selected,scenes.flat())
  assert.equal(selected.length,114)
})
test('escort cannot exit without collecting the group',()=>{
  const g=byId('north')
  g.p.x=g.stage.width-25;tick(g,10)
  assert.equal(g.status,'active');assert.equal(g.rescued,0)
  for(const [x] of g.stage.tasks){g.p.x=x;tick(g,1,[],['act'])}
  assert.equal(g.rescued,3)
  g.p.x=g.stage.width-25;tick(g,10);assert.equal(g.status,'active')
  tick(g,340);assert.equal(g.status,'won')
})
test('relic requires activation, rescues have a cooldown and cannot be spammed',()=>{
  const g=byId('awakening')
  tick(g,120,['right','fire'])
  assert.equal(g.status,'active')
  tick(g,70,[],['burst']);assert.equal(g.status,'won')
  const next=byId('jump');next.run.relic=true
  tick(next,20,[],['burst']);const e=next.energy;assert.ok(e<1)
  tick(next,10,[],['burst']);assert.ok(next.energy>e)
})
test('port defenses require all approaches and can fail independently of player health',()=>{
  const g=byId('gate')
  g.foes=[];tick(g,1);assert.equal(g.wave,1);assert.equal(g.status,'active')
  g.foes=[];tick(g,1);assert.equal(g.wave,2);assert.equal(g.status,'active')
  g.foes=[];tick(g,1);assert.equal(g.status,'won')
  const failure=byId('gate')
  for(const f of failure.foes)f.x=101
  failure.p.inv=10;tick(failure,600)
  assert.equal(failure.status,'lost')
  assert.equal(failure.reason,'Evacuation gate lost')
})
test('fragile rail crumbles and regenerates, pressure wall and escape clock are active',()=>{
  const g=byId('invasion')
  assert.equal(land(g.stage,g.rails,410,203,221),216)
  tick(g,100)
  assert.equal(land(g.stage,g.rails,410,203,221),undefined)
  tick(g,291)
  assert.equal(land(g.stage,g.rails,410,203,221),216)
  tick(g,310);assert.equal(g.reason,'Caught in the collapse')
  const sprint=byId('intercept');sprint.t=sprint.stage.seconds;tick(sprint,1)
  assert.equal(sprint.reason,'Missed extraction')
  const hard=byId('intercept',true);assert.ok(hard.timeLeft<sprint.stage.seconds)
})
test('healing supplies, mouse aim and intact cover',()=>{
  const g=byId('range')
  g.hurt(38,1);g.foes=[];g.p.x=630;g.p.vx=0
  g.step(1/120,{press:new Set(),held:new Set(),mouse:{x:690,y:239}})
  assert.ok(g.bolts[0].good)
  tick(g,100,['fire']);assert.equal(g.boxes[0].hp,0)
  tick(g,60,['right']);assert.ok(g.p.hp>62)
})
