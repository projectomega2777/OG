import {journey} from './missions.ts'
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
  hazards?:XY[]; pins?:XY[]; spawn?:XY; arrival?:string; collapse?:boolean
  counter?:boolean; ambush?:boolean; survey?:boolean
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
  tip:'Unarmed hand-to-hand practice: [strike] 3-punch combo   [heavy] Guard break   [dash] Evade'},
 {id:'trial',region:'aven',title:'Close defense',goal:'Stop the training drones',at:[714,528],fight:['rrs','sgs'],
  tip:'Non-lethal training drones · [strike] Parry charges & shots · [heavy] Break shields. Orange marks telegraph attacks.'},
 {id:'dispatch',region:'aven',title:'Field kit',goal:'Collect the kit inside Iris Row',room:'Iris Row',at:[236,135],actor:'Resident',verb:'Collect training kit',
  tip:'Go west through the square. Enter at the blue door. Speak to the resident inside.'},
 {id:'circuit',region:'aven',title:'Rescue drill',goal:'Reach the three distress markers',at:[259,963],pins:[[259,963],[531,1031],[815,733]],seconds:64,
   tip:'Use [act] to tag each signal. Choose your route on the map. Dash between hazards.',hazards:[[195,684],[403,832],[595,741],[484,978],[720,1006]]},
 {id:'hold',region:'aven',title:'Bridge watch',goal:'Guard the crossing',at:[805,736],guard:true,fight:['rrrs','ussg','ggss'],
   tip:'Defend the cyan ring. Knock back attackers with the pulse blade before they reach the center.'},
 {id:'scout',region:'aven',title:'Riverside survey',goal:'Scan both woodland posts',at:[1144,295],pins:[[1144,295],[1315,997]],fight:['rsu','ssg'],
  tip:'Scan in either order with [act]. Use [map] to see all the routes across the river.'},
 {id:'ridge',region:'aven',title:'High ground',goal:'Clear the cliff sentries',at:[1490,219],fight:['ugus','rgss'],hazards:[[1471,261],[1550,194]],
   tip:'Practice deflection. Hit [strike] just before impact to send orange fire back.'},
 {id:'trail',region:'aven',title:'River run',goal:'Track the exercise beacon',at:[1100,750],pins:[[1163,469],[1100,750],[1635,520]],
   hazards:[[1251,204],[1428,610],[1155,412],[1594,404]],collapse:true,seconds:58,
   tip:'The gold rings mark tracking stations. Stay clear of the red impact zones.'},
 {id:'escort',region:'aven',title:'Field exercise',goal:'Escort the training unit',at:[1100,750],escort:[1470,612],
  fight:['rrs','gsr'],tip:'Press [act] near the unit. Protect it from drones and guide it to the ring.'},
 {id:'arena',region:'aven',title:'Proving ground',goal:'Spar the training warden',at:[1470,612],fight:['W'],
  tip:'Non-lethal sparring encounter. Dodge marked lanes, strike between attacks, and watch for phase shifts.',outro:['02.7'],upgrade:true},
 {id:'brief',region:'aven',title:'Four worlds',goal:'Report inside Command',room:'Command',at:[290,120],actor:'Ivara',outro:['03','C02'],reward:medals[0],finish:true,
  tip:'Return west. Enter Command at its lit doorway with [act].'},
 ...journey(medals)
]
// Optional commissions keep the same Aven geometry, character and save slot.
export const commissions:Stage[]=[
 {id:'walk',region:'aven',title:'Open patrol',goal:'Survey six landmarks and four home archives',at:[782,953],verb:'End patrol',survey:true,
  tip:'Visit six outdoor landmarks and four home archives in any order. Each discovery grants +3 max health.'},
 {id:'express',region:'aven',title:'Express route',goal:'Tag the courier stops',at:[131,780],seconds:96,
  pins:[[251,941],[139,351],[600,91],[845,303],[1493,222],[1615,1020],[1200,1084],[530,1031]],
  tip:'Choose your route on the map. Tag all eight courier stops before time runs out.',
  hazards:[[921,305],[1397,212],[1630,500],[354,971],[921,1050],[855,302]]},
 {id:'mirror',region:'aven',title:'Counterfire',goal:'Deflect turret fire',at:[714,528],fight:['uu','usu'],
  counter:true,tip:'Turrets resist direct attacks. Stand in the firing line. Use [strike] just before impact to reflect.'},
 {id:'lifeline',region:'aven',title:'Lifeline',goal:'Lead the unit to the south bank',at:[139,351],escort:[1315,997],ambush:true,
  fight:['rs','rgu','ssgr','ggrs'],hazards:[[309,353],[535,669],[808,756],[992,733],[1199,922]],
  tip:'Protect the training unit across the river. Expect ambushes as you approach the destination.'},
 {id:'recon',region:'aven',title:'Woodland sweep',goal:'Secure the forest outposts',at:[1163,469],pins:[[1163,469],[1493,222],[1615,1020],[1100,750]],
  fight:['uurg','ggss','rsrsu','ggrru'],collapse:true,
  tip:'Clear the woodland outposts in any order. Dodge the strikes, then collect the green repairs.'},
 {id:'overdrive',region:'aven',title:'Overdrive',goal:'Outmaneuver the warden',at:[1470,612],fight:['Wus'],collapse:true,
  hazards:[[1385,650],[1544,567],[1441,509]],tip:'Take down the flanking units. Move between shots to avoid the incoming barrage.'}
]
export const allStages=[...chapter,...commissions]
