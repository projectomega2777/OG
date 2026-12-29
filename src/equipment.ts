// Original fictional equipment slots for OG. Zero spoiler items in demo.
export interface BladeSpec {
  reach:number; damage:number; cooldown:number; reflect:number
  arc:number; knock:number; color:string; trail:string; unlockStage:string
}
export const blades={
  pulse:{reach:52,damage:4,cooldown:.55,reflect:.21,arc:2.35,knock:18,color:'#7efaf1',trail:'#8e66fe',unlockStage:''},
  sabre:{reach:64,damage:3,cooldown:.36,reflect:.17,arc:3.05,knock:14,color:'#c394ff',trail:'#7efaf1',unlockStage:'trial'},
  tonfa:{reach:46,damage:3,cooldown:.42,reflect:.30,arc:4.20,knock:28,color:'#7efaf1',trail:'#ffc572',unlockStage:'arena'},
  pike:{reach:80,damage:5,cooldown:.62,reflect:.18,arc:1.05,knock:22,color:'#ffc572',trail:'#7efaf1',unlockStage:'extraction'}
} as const satisfies Record<string,BladeSpec>
export type BladeKey=keyof typeof blades
export const bladeKeys=Object.keys(blades) as BladeKey[]
// Hotbar slots include the ranged sidearm plus all four fictional melee blades.
export type WeaponSlot='sidearm'|BladeKey
export const weaponSlots:WeaponSlot[]=['sidearm','pulse','sabre','tonfa','pike']
export const relics={null:{radius:165,charge:4,damage:12}}
export const coats={envoy:{cloth:'#34354f',trim:'#9864f7',hair:'#251e39'}}
export const standard={blade:'pulse',power:'null',look:'envoy'} as const
export type Loadout={blade:BladeKey;power:keyof typeof relics;look:keyof typeof coats}
