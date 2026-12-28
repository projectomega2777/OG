import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game.ts'
import {fresh} from '../src/save.ts'
import {chapter} from '../src/data.ts'
import {G,land,platforms} from '../src/physics.ts'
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
