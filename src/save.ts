import {chapter,allStages,medals,type XY} from './data.ts'
import {standard,type Loadout} from './equipment.ts'
export const defaultKeys={left:'KeyA',right:'KeyD',up:'KeyW',down:'KeyS',dash:'Space',fire:'KeyJ',strike:'KeyK',act:'KeyE',burst:'KeyF',map:'KeyM'}
export type Action=keyof typeof defaultKeys
export const labels:Record<Action,string>={left:'West',right:'East',up:'North',down:'South',dash:'Dodge',fire:'Fire',strike:'Blade / parry',act:'Interact',burst:'Null Relic',map:'Map'}
export const actions=Object.keys(defaultKeys) as Action[]
export const defaults={volume:40,muted:false,quality:2,motion:true,type:true,large:false,assist:false,keys:{...defaultKeys}}
export type Settings=typeof defaults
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
