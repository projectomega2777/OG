export type XY=[number,number]
export type Pt={x:number,y:number}
export type Region='aven'|'neris'|'thalos'|'veyra'|'port'
export type Role='rusher'|'scout'|'guard'|'turret'|'target'|'warden'|'sentinel'
export type Beat=[string,string?]
export interface Stage{
  id:string; region:Region; title:string; goal:string
  at:XY; actor?:string; room?:string; verb?:string; intro?:Beat; outro?:Beat; tip?:string
  fight?:string[]; rescue?:number; seconds?:number; escort?:XY; guard?:boolean
  packet?:number; reward?:string; upgrade?:boolean; relic?:boolean; finish?:boolean
  hazards?:XY[]; pins?:XY[]; spawn?:XY; arrival?:string
}
export const medals=['First Flight','Safe Passage','Signal Recovered','Aven Defended']
export const records=['Neris   /   Witness statement','Thalos   /   Manufacturer’s mark','Thalos   /   Signal  −9 seconds']
export const names:Record<Region,string>={aven:'Aven',neris:'Neris',thalos:'Thalos',veyra:'Veyra',port:'Aven · Outer port'}
export const chapter:Stage[]=[
 {id:'promise',region:'aven',title:'One more day',goal:'Meet Lina in the garden',at:[660,313],actor:'Lina',intro:['01.1.2'],outro:['01.3.9','C01'],
  tip:'[up] [left] [down] [right] Move   [act] Talk or enter   [dash] Dodge   [map] District map'},
 {id:'rook',region:'aven',title:'Two reports',goal:'Find Rook at the square',at:[448,736],actor:'Rook',outro:['02.1.6'],
  tip:'Follow the gold marker. Blue doors and violet signals are optional.'},
 {id:'range',region:'aven',title:'Field training',goal:'Clear the practice range',at:[714,528],fight:['ttttt'],
  tip:'Hold [fire] to track a target, or aim and fire with the mouse. [dash] Evade'},
 {id:'trial',region:'aven',title:'Close defense',goal:'Stop the training drones',at:[714,528],fight:['rrs','sgs'],
  tip:'[strike] Pulse blade · Deflect shots and open shields. Orange marks show incoming attacks.'},
 {id:'scout',region:'aven',title:'Riverside survey',goal:'Scan both woodland posts',at:[1144,295],pins:[[1144,295],[1315,997]],
  tip:'Scan in either order with [act]. Use [map] to see all the routes across the river.'},
 {id:'escort',region:'aven',title:'Field exercise',goal:'Escort the training unit',at:[1100,750],escort:[1470,612],
  fight:['rrs','gsr'],tip:'Press [act] near the unit. Protect it from drones and guide it to the ring.'},
 {id:'arena',region:'aven',title:'Proving ground',goal:'Defeat the training warden',at:[1470,612],fight:['W'],
  tip:'Dodge out of marked lanes. Circle the warden and fire between attacks.',outro:['02.7'],upgrade:true},
 {id:'brief',region:'aven',title:'Four worlds',goal:'Report inside Command',room:'Command',at:[290,120],actor:'Ivara',outro:['03','C02'],reward:medals[0],finish:true,
  tip:'Return west. Enter Command at its lit doorway with [act].'}
]
