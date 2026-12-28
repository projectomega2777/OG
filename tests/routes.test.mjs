import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game.ts'
import {fresh} from '../src/save.ts'
import {chapter} from '../src/data.ts'

// Fixed simulation inputs. This is a reachability check, never a runtime measurement.
function traverse(stage,run){
  const g=new Game(stage,run,()=>{})
  const phases=new Set()
  let jumping=-1
  for(let frame=0;frame<120*80&&g.status==='active';frame++){
    const {p,foes,target}=g
    const held=new Set(),press=new Set()
    const dx=target-p.x,dir=dx< -18?-1:1
    if(stage.id==='sentinel')phases.add(foes[0].phase)
    if(g.ready)press.add('act')
    if(stage.relic||run.relic&&g.energy>=100&&foes.some(f=>Math.abs(f.x-p.x)<220))press.add('burst')
    if(foes.length)held.add('fire')
    if(foes.some(f=>Math.abs(f.x-p.x)<62)&&!p.swing)press.add('strike')
    const gap=stage.pits?.find(([x,w])=>dir>0?x-p.x<31&&x-p.x>0:p.x-(x+w)<31&&p.x>x+w)
    if(p.on||p.coyote>0){
      jumping=-1
      if(gap||g.next?.[3]&&Math.abs(dx)<116){
        jumping=frame;press.add('jump')
      }
    }
    if(jumping>=0){
      held.add('jump')
      if(frame-jumping===43&&!g.next?.[3])press.add('dash')
    }
    const boss=foes.find(f=>f.role==='sentinel')
    if(boss){
      const attack=boss.step%3
      if(attack===0&&boss.warning>0&&boss.warning<.2&&p.on){
        press.add('jump');jumping=frame
      }
      if(attack===2&&boss.warning>0&&boss.warning<.1&&!p.cool)press.add('dash')
    }
    if(!(foes.length&&Math.abs(dx)<34&&p.on)&&!(g.next?.[3]&&Math.abs(dx)<18))held.add(dir>0?'right':'left')
    g.step(1/120,{held,press})
  }
  assert.equal(g.status,'won',stage.id+' '+g.reason+' at '+g.p.x+' goal '+g.target)
  if(stage.id==='sentinel')assert.deepEqual([...phases],[1,2,3])
  if(stage.relic)run.relic=true
  if(stage.packet)run.packets=stage.packet
  if(stage.reward)run.medals.push(stage.reward)
  run.saved+=g.rescued
}
for(const [hard,module] of [[false,'flux'],[true,'shell']]){
  test((hard?'Challenge':'Standard')+' reaches every exit, using '+module,()=>{
    const run=fresh(hard)
    for(const stage of chapter){
      traverse(stage,run)
      if(stage.upgrade)run.upgrade=module
    }
    assert.equal(run.saved,10)
    assert.equal(run.packets,3)
    assert.equal(run.medals.length,4)
    assert.ok(run.relic)
  })
}
