// Original fictional equipment slots for OG. Zero spoiler items in demo.
export interface BladeSpec {
  reach:number; damage:number; cooldown:number; reflect:number
  arc:number; knock:number; color:string; trail:string; unlockStage:string
  heavyMult:number; heavyCost:number; specialCost:number; tipBonus?:number
}
// Rebalanced Lumen Pike ("Vine Spear"): longest reach + precision tip sweet-spot (+1 at >=46),
// offset by slower committed recovery (.68s), narrow arc (.92), and smallest parry window (.14).
export const blades={
  pulse:{reach:52,damage:4,cooldown:.50,reflect:.21,arc:2.35,knock:18,color:'#7efaf1',trail:'#8e66fe',unlockStage:'',heavyMult:1.8,heavyCost:24,specialCost:42},
  sabre:{reach:60,damage:3,cooldown:.34,reflect:.17,arc:3.15,knock:13,color:'#c394ff',trail:'#7efaf1',unlockStage:'trial',heavyMult:1.65,heavyCost:20,specialCost:38},
  tonfa:{reach:46,damage:3,cooldown:.40,reflect:.32,arc:4.20,knock:28,color:'#7efaf1',trail:'#ffc572',unlockStage:'arena',heavyMult:1.55,heavyCost:22,specialCost:40},
  pike:{reach:74,damage:4,cooldown:.68,reflect:.14,arc:0.92,knock:20,color:'#ffc572',trail:'#7efaf1',unlockStage:'extraction',heavyMult:1.9,heavyCost:26,specialCost:44,tipBonus:1}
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
