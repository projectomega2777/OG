import {missions} from './missions.ts'
export type Place = 'garden'|'academy'|'command'|'docks'|'lab'|'colony'|'ruins'|'vault'|'port'
export type Role='rusher'|'scout'|'guard'|'sentinel'|'target'|'turret'
export type Spawn=[number, Role, number?]
export type Point=[number,number]
export type Task=[number,string,string?,number?]
export type Beat=[string?,string?]
export interface Stage {
  id:string; place:Place; title:string; goal:string; width:number;
  intro?:Beat; outro?:Beat; tip?:string; cast?:[string,number][];
  foes?:Spawn[]; boxes?:number[]; rails?:[number,number,number,boolean?][];
  pits?:Point[]; hazards?:[number,'beam'|'vent'|'arc'][]; shards?:Point[];
  tasks?:Task[]; escort?:boolean; seconds?:number; clear?:boolean; defense?:number;
  reward?:string; packet?:number; upgrade?:boolean; relic?:boolean; collapse?:boolean
  reinforce?:string[]; rescue?:number
}
export const places:Record<Place,string>={
  garden:'Aven   /   Estate garden', academy:'Aven   /   Training ring', command:'Aven   /   Observatory',
  docks:'Neris   /   Outer docks',lab:'Thalos   /   Research station',colony:'Veyra   /   Boundary 01',
  ruins:'Veyra   /   North gate',vault:'Veyra   /   Research vault',port:'Aven   /   Outer port'
}
export const medals=['First Flight','Safe Passage','Signal Recovered','Aven Defended']
export const records=['Neris   /   Witness statement','Thalos   /   Manufacturer’s mark','Thalos   /   Signal  −9 seconds']
export const chapter:Stage[]=[
  {id:'promise',place:'garden',title:'One more day',goal:'Meet Lina by the seedling',width:1040,
    cast:[['Jan',126],['Lina',876]],intro:['01.1.2'],outro:['01.3.9','C01'],tasks:[[876,'Talk','Lina']],
    tip:'[left] [right]  Move     [jump]  Jump     [act]  Interact',rails:[[278,46,124],[448,82,96],[613,49,126]],shards:[[328,68],[482,105],[644,71]]},
  {id:'flight',place:'academy',title:'Flight check',goal:'Cross the training course',width:1890,cast:[['Rook',155]],intro:['02.1.6'],
    tip:'Tap [jump] to hop. Hold for height. Use [dash] in the air to cross gaps.',
    rails:[[298,40,152],[496,78,144],[740,82,200],[1012,45,152],[1360,44,100],[1515,87,144]],
    pits:[[513,174],[829,107],[1170,112],[1495,126]],shards:[[350,64],[541,104],[832,108],[1097,68],[1399,68],[1601,109]]},
  {id:'range',place:'academy',title:'Target practice',goal:'Destroy the training beacons',width:1620,
    tip:'Hold [fire] to fire forward with aim assist, or aim and hold the mouse. Break crates for health.',
    foes:[[325,'target'],[549,'target',68],[830,'target'],[987,'target',116],[1295,'target'],[1460,'target',46]],clear:true,
    boxes:[696,1188],rails:[[457,60,184],[879,100,144],[1280,38,200]],shards:[[568,82],[927,130]]},
  {id:'trial',place:'academy',title:'Live drill',goal:'Clear the drone course',width:2050,
    tip:'[strike]  Pulse blade • Reflect orange fire. Dash through a charge when the warning flashes.',
    foes:[[389,'rusher'],[615,'scout'],[899,'rusher'],[1171,'scout'],[1310,'rusher'],[1600,'guard'],[1785,'scout']],
    clear:true,rails:[[278,52,100],[716,64,134],[985,42,116],[1460,66,152]],boxes:[792,1391],
    hazards:[[1063,'vent']],shards:[[314,85],[813,86],[1496,90]],outro:['02.7'],upgrade:true},
  {id:'brief',place:'command',title:'Four worlds',goal:'Report to Commander Ivara',width:836,
    tasks:[[646,'Briefing','Ivara']],outro:['03','C02'],reward:medals[0],cast:[['Rook',465],['Ivara',646]]},
  ...missions(medals)
]
