import {chapter,medals} from './data.ts'
export const defaultKeys={left:'KeyA',right:'KeyD',jump:'Space',dash:'ShiftLeft',fire:'KeyJ',strike:'KeyK',act:'KeyE',burst:'KeyF'}
export type Action=keyof typeof defaultKeys
export const labels:Record<Action,string>={left:'Move left',right:'Move right',jump:'Jump',dash:'Dash',fire:'Fire',strike:'Blade / parry',act:'Interact',burst:'Null Relic'}
export const actions=Object.keys(defaultKeys) as Action[]
export const defaults={volume:40,muted:false,quality:2,motion:true,type:true,large:false,assist:false,keys:{...defaultKeys}}
export type Settings=typeof defaults
export function fresh(hard=false){
  return {version:1,stage:chapter[0].id,hard,elapsed:0,deaths:0,score:0,saved:0,kills:0,medals:[] as string[],
    packets:0,upgrade:'',relic:false,done:false}
}
export type Run=ReturnType<typeof fresh>
export let persistent=true
export function read<T>(key:string,fallback:T):T {
  try {return JSON.parse(localStorage.getItem('og.1.'+key)||'null')??fallback}
  catch{return fallback}
}
export function write(key:string,value:unknown){
  try{localStorage.setItem('og.1.'+key,JSON.stringify(value))}
  catch{persistent=false}
}
export function checkpoint():Run|null{
  const r=read<Run|null>('run',null)
  return r?.version===1&&chapter.some(s=>s.id===r.stage)&&Array.isArray(r.medals)
    &&r.medals.every(m=>medals.includes(m))
    &&[r.score,r.packets,r.elapsed,r.kills,r.saved,r.deaths].every(Number.isFinite)?r:null
}
export function clock(time:number){
  return [Math.floor(time/60),Math.floor(time%60)].map(i=>String(i).padStart(2,'0')).join(':')
}
