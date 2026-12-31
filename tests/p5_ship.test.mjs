import test from 'node:test'
import assert from 'node:assert/strict'
import {ShipSession} from '../src/spaceship.ts'

test('ShipSession walks interior bay, inspects consoles, launches, steers bounded corridor, braces shields & arrives',()=>{
  const ship=new ShipSession()
  ship.reset('aven','neris')
  assert.equal(ship.phase,'bay')

  // Walk left to shield console and inspect
  ship.step(0.75,new Set(['left']))
  ship.step(0.3,new Set(['up']))
  assert.equal(ship.bayFocus,'shield')
  assert.equal(ship.interact('en'),'note')
  assert.match(ship.bayNote,/Shields 100%/)

  // Walk straight north-east to pilot seat & launch via E
  ship.bx=200;ship.by=80
  assert.equal(ship.bayFocus,'pilot')
  assert.equal(ship.interact('en'),'launch')
  assert.equal(ship.phase,'flight')
  assert.equal(ship.view,'rear')

  ship.step(.5,new Set())
  assert.equal(ship.z,0,'no autopilot on launch')
  // Toggle cockpit view & steer within corridor bounds
  ship.toggleView()
  assert.equal(ship.view,'cockpit')
  for(let i=0;i<60;i++)ship.step(1/60,new Set(['right','up']))
  assert.ok(ship.sx>0&&ship.sx<=148,'Must steer right within bounds')
  assert.ok(ship.sy<0&&ship.sy>=-84,'Must steer up within bounds')

  // Boost & trigger brace through full corridor until orbit arrival
  ship.triggerBrace()
  assert.ok(ship.braceT>0)
  let steps=0
  for(let i=0;i<800;i++)ship.step(1/60,new Set(['boost']))
  assert.equal(ship.phase,'flight','missed dock cannot auto-land')
  assert.equal(ship.z,1670)
  while(ship.phase==='flight'&&steps<900){
    const k=new Set(['thrust'])
    if(Math.abs(ship.portX-ship.sx)>.8)k.add(ship.portX>ship.sx?'right':'left')
    if(Math.abs(ship.portY-ship.sy)>.8)k.add(ship.portY>ship.sy?'down':'up')
    ship.step(1/60,k);steps++
  }
  assert.equal(ship.phase,'arrived','Must reach Neris orbit cleanly')
  assert.equal(ship.distanceLeft,0)
  assert.ok(ship.shields>0&&ship.shields<=100,'Shields must stay bounded with auto-stabilizer')
})
