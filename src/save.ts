import {chapter,allStages,medals,type XY} from './data.ts'
import {standard,type Loadout} from './equipment.ts'
import type {View} from './camera.ts'
export const defaultKeys={left:'KeyA',right:'KeyD',up:'KeyW',down:'KeyS',dash:'Space',fire:'KeyJ',strike:'KeyK',act:'KeyE',burst:'KeyF',map:'KeyM',camera:'KeyC'}
export type Action=keyof typeof defaultKeys
export const labels:Record<Action,string>={left:'West',right:'East',up:'North',down:'South',dash:'Dodge',fire:'Fire',strike:'Blade / parry',act:'Interact',burst:'Null Relic',map:'Map',camera:'Switch camera'}
export const actions=Object.keys(defaultKeys) as Action[]
export const defaults={volume:40,muted:false,quality:2,motion:true,type:true,large:false,assist:false,camera:'cinematic' as View,keys:{...defaultKeys}}
export type Settings=typeof defaults
export function preferences(saved:Partial<Settings>):Settings{
  const opts={...structuredClone(defaults),...saved}
  if(opts.camera!=='exploration'&&opts.camera!=='cinematic')opts.camera=defaults.camera
  // A previous player may already have assigned C to an attack or interaction.
  if(opts.keys&&!opts.keys.camera){
    const free=[...'CVBZRTYUIOPLNHG'].map(k=>'Key'+k).find(k=>!Object.values(opts.keys).includes(k))
    opts.keys={...opts.keys,camera:free||'KeyC'}
  }
  if(!opts.keys||actions.some(a=>!/^(Key[A-Z]|Digit\d|ShiftLeft|Space)$/.test(opts.keys[a])))opts.keys={...defaults.keys}
  return opts
}
export function fresh(hard=false){
  return {version:2,stage:chapter[0].id,hard,elapsed:0,deaths:0,score:0,saved:0,kills:0,medals:[] as string[],
    packets:0,upgrade:'',relic:false,done:false,spawn:[394,287] as XY,room:'',finds:[] as string[],
    loadout:{...standard} as Loadout,board:false,orders:[] as string[]}
}
export type Run=ReturnType<typeof fresh>

export let persistent=true
export function read<T>(key:string,fallback:T):T {
  try {return JSON.parse(localStorage.getItem('og.district.2.'+key)||'null')??fallback}
  catch{return fallback}
}
export function write(key:string,value:unknown){
  try{localStorage.setItem('og.district.2.'+key,JSON.stringify(value))}
  catch{persistent=false}
}
export function checkpoint():Run|null{
  const r=read<Run|null>('run',null)
  return r?.version===2&&Array.isArray(r.finds)&&Array.isArray(r.spawn)&&allStages.some(s=>s.id===r.stage)&&Array.isArray(r.medals)
    &&r.medals.every(m=>medals.includes(m))
    &&[r.score,r.packets,r.elapsed,r.kills,r.saved,r.deaths].every(Number.isFinite)?r:null
}
export function clock(time:number){
  return [Math.floor(time/60),Math.floor(time%60)].map(i=>String(i).padStart(2,'0')).join(':')
}
