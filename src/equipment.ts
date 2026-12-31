// Original fictional equipment slots for OG. Zero spoiler items in demo.
export interface BladeSpec {
  reach:number; damage:number; cooldown:number; reflect:number
  arc:number; knock:number; color:string; trail:string; unlockStage:string
  heavyMult:number; heavyCost:number; specialCost:number; tipBonus?:number
}
// Unarmed fists: fast starting hand-to-hand combat (Jab -> Cross -> Finisher, heavy haymaker,
// palm shockwave special & timed parry/guard). Available from the very beginning!
export const fists={
  reach:38,damage:3,cooldown:.34,reflect:.24,arc:2.05,knock:20,
  color:'#fff3d6',trail:'#7efaf1',unlockStage:'',heavyMult:1.9,heavyCost:22,specialCost:38
} as const satisfies BladeSpec
// Earned quest-milestone weapons: Aven starts unarmed -> field kit (dispatch) unlocks Pulse Blade,
// Warden sparring unlocks Vane Sabre, Neris arrival/defense unlocks Rift Tonfas,
// completing Neris witness rescue unlocks the Envoy Sidearm, Thalos recording unlocks Lumen Pike.
export const blades={
  pulse:{reach:52,damage:4,cooldown:.50,reflect:.21,arc:2.35,knock:18,color:'#7efaf1',trail:'#8e66fe',unlockStage:'dispatch',heavyMult:1.8,heavyCost:24,specialCost:42},
  sabre:{reach:60,damage:3,cooldown:.34,reflect:.17,arc:3.15,knock:13,color:'#c394ff',trail:'#7efaf1',unlockStage:'arena',heavyMult:1.65,heavyCost:20,specialCost:38},
  tonfa:{reach:46,damage:3,cooldown:.40,reflect:.32,arc:4.20,knock:28,color:'#7efaf1',trail:'#ffc572',unlockStage:'quay',heavyMult:1.55,heavyCost:22,specialCost:40},
  pike:{reach:74,damage:4,cooldown:.68,reflect:.14,arc:0.92,knock:20,color:'#ffc572',trail:'#7efaf1',unlockStage:'recording',heavyMult:1.9,heavyCost:26,specialCost:44,tipBonus:1}
} as const satisfies Record<string,BladeSpec>
export const sidearmUnlockStage='extraction'
export type BladeKey=keyof typeof blades
export type MeleeKey='fists'|BladeKey
export const bladeKeys=Object.keys(blades) as BladeKey[]
// Hotbar slots: 1=Fists (starting), 2..5=Melees, 6=Envoy Sidearm (unlocked after Neris rescue).
export type WeaponSlot='fists'|BladeKey|'sidearm'
export const weaponSlots:WeaponSlot[]=['fists','pulse','sabre','tonfa','pike','sidearm']
export const relics={null:{radius:165,charge:4,damage:12}}
export const coats={envoy:{cloth:'#34354f',trim:'#9864f7',hair:'#251e39'}}
export const standard={blade:'pulse',power:'null',look:'envoy'} as const
export type Loadout={blade:BladeKey;power:keyof typeof relics;look:keyof typeof coats}

export interface WeaponOwner {
  unlockedBlades:BladeKey[]; sidearmUnlocked?:boolean; activeWeapon?:WeaponSlot; loadout:Loadout
}
export function weaponUnlocked(r:WeaponOwner,slot:WeaponSlot):boolean{
  if(slot==='fists')return true
  if(slot==='sidearm')return Boolean(r.sidearmUnlocked)
  return Array.isArray(r.unlockedBlades)&&r.unlockedBlades.includes(slot)
}
export function activeMeleeKey(r:WeaponOwner):MeleeKey{
  const w=r.activeWeapon
  if(w&&w!=='fists'&&w!=='sidearm'&&r.unlockedBlades.includes(w))return w
  if(w==='fists')return 'fists'
  if(r.unlockedBlades.includes(r.loadout.blade))return r.loadout.blade
  return 'fists'
}
export function activeMeleeSpec(r:WeaponOwner):BladeSpec{
  const k=activeMeleeKey(r)
  return k==='fists'?fists:blades[k]
}
