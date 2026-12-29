// Stable slots for subsequent content. No new named story equipment is introduced.
export const blades={pulse:{reach:52,damage:4,cooldown:.55,reflect:.21}}
export const relics={null:{radius:165,charge:4,damage:12}}
export const coats={envoy:{cloth:'#34354f',trim:'#9864f7',hair:'#251e39'}}
export const standard={blade:'pulse',power:'null',look:'envoy'} as const
export type Loadout={blade:keyof typeof blades;power:keyof typeof relics;look:keyof typeof coats}
