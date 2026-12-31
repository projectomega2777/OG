import {chapter,allStages,medals,type Region,type XY} from './data.ts'
import {bladeKeys,weaponSlots,weaponUnlocked,standard,type BladeKey,type Loadout,type WeaponSlot} from './equipment.ts'
import type {View} from './camera.ts'
import {freshReality,migrateReality,type RealityState} from './reality.ts'
export type Lang='en'|'hi'
export const defaultKeys={left:'KeyA',right:'KeyD',up:'KeyW',down:'KeyS',sprint:'ShiftLeft',dash:'Space',fire:'KeyJ',strike:'KeyK',heavy:'KeyL',special:'KeyU',act:'KeyE',burst:'KeyF',map:'KeyM',camera:'KeyC',starmap:'KeyG'}
export type Action=keyof typeof defaultKeys
export const labels:Record<Action,string>={left:'West',right:'East',up:'North',down:'South',sprint:'Sprint',dash:'Dodge',fire:'Fire',strike:'Light / parry',heavy:'Heavy strike',special:'Weapon special',act:'Interact',burst:'Null Relic',map:'Map',camera:'Switch camera',starmap:'Star map'}
export const actions=Object.keys(defaultKeys) as Action[]
export const defaults={
  volume:40,musicVol:55,voiceVol:85,muted:false,quality:2,motion:true,type:true,large:false,assist:false,
  guideTrail:true,minimap:true,minimapSize:'sm' as 'sm'|'md',minimapZoom:'near' as 'near'|'wide',
  autoFollow3d:false,followSmooth:1,
  impactFrames:true,
  cinematics:true,fractureFx:false,fracture3d:false,
  texPack3d:'classic' as 'classic'|'realistic',
  persp3d:'third' as 'third'|'first',
  fov3d:78,sens3d:1,comfort3d:false,
  camera:'exploration' as View,lang:'en' as Lang,keys:{...defaultKeys}
}
export type Settings=typeof defaults
export function preferences(saved:Partial<Settings>):Settings{
  const opts={...structuredClone(defaults),...saved}
  if(opts.camera!=='exploration'&&opts.camera!=='cinematic'&&opts.camera!=='retro3d')opts.camera=defaults.camera
  if(opts.lang!=='en'&&opts.lang!=='hi')opts.lang='en'
  if(typeof opts.guideTrail!=='boolean')opts.guideTrail=true
  if(typeof opts.minimap!=='boolean')opts.minimap=true
  if(opts.minimapSize!=='sm'&&opts.minimapSize!=='md')opts.minimapSize='sm'
  if(opts.minimapZoom!=='near'&&opts.minimapZoom!=='wide')opts.minimapZoom='near'
  if(typeof opts.autoFollow3d!=='boolean')opts.autoFollow3d=false
  if(!Number.isFinite(opts.followSmooth))opts.followSmooth=1
  opts.followSmooth=Math.max(0,Math.min(2,Math.round(opts.followSmooth)))
  if(typeof opts.impactFrames!=='boolean')opts.impactFrames=true
  if(typeof opts.cinematics!=='boolean')opts.cinematics=true
  if(typeof opts.fractureFx!=='boolean')opts.fractureFx=false
  if(typeof opts.fracture3d!=='boolean')opts.fracture3d=false
  if(opts.texPack3d!=='classic'&&opts.texPack3d!=='realistic')opts.texPack3d='classic'
  if(opts.persp3d!=='third'&&opts.persp3d!=='first')opts.persp3d='third'
  if(!Number.isFinite(opts.fov3d))opts.fov3d=78
  opts.fov3d=Math.max(62,Math.min(98,Math.round(opts.fov3d)))
  if(!Number.isFinite(opts.sens3d))opts.sens3d=1
  opts.sens3d=Math.max(0.4,Math.min(2,Math.round(opts.sens3d*10)/10))
  if(typeof opts.comfort3d!=='boolean')opts.comfort3d=false
  if(!Number.isFinite(opts.volume))opts.volume=defaults.volume
  if(!Number.isFinite(opts.musicVol))opts.musicVol=defaults.musicVol
  if(!Number.isFinite(opts.voiceVol))opts.voiceVol=defaults.voiceVol
  opts.volume=Math.max(0,Math.min(100,opts.volume))
  opts.musicVol=Math.max(0,Math.min(100,opts.musicVol))
  opts.voiceVol=Math.max(0,Math.min(100,opts.voiceVol))
  const used=(k:Partial<Record<Action,string>>)=>Object.values(k).filter(Boolean)
  if(opts.keys&&!opts.keys.camera){
    const free=[...'CVBZRTYUIOPLNHG'].map(k=>'Key'+k).find(k=>!used(opts.keys).includes(k))
    opts.keys={...opts.keys,camera:free||'KeyC'}
  }
  if(opts.keys&&!opts.keys.starmap){
    const free=[...'GNHBVRZTUIOPL'].map(k=>'Key'+k).find(k=>!used(opts.keys).includes(k))
    opts.keys={...opts.keys,starmap:free||'KeyG'}
  }
  if(opts.keys&&!opts.keys.heavy){
    const free=[...'LIUOHNBVRZTP'].map(k=>'Key'+k).find(k=>!used(opts.keys).includes(k))
    opts.keys={...opts.keys,heavy:free||'KeyL'}
  }
  if(opts.keys&&!opts.keys.special){
    const free=[...'UIOHNBVRZTP'].map(k=>'Key'+k).find(k=>!used(opts.keys).includes(k))
    opts.keys={...opts.keys,special:free||'KeyU'}
  }
  if(opts.keys&&!opts.keys.sprint){
    const free=['ShiftLeft','ShiftRight',...[...'VZBTRQNOPL'].map(k=>'Key'+k)].find(k=>!used(opts.keys).includes(k))
    opts.keys={...opts.keys,sprint:free||'ShiftLeft'}
  }
  if(!opts.keys||actions.some(a=>!/^(Key[A-Z]|Digit\d|ShiftLeft|ShiftRight|Space)$/.test(opts.keys[a])))opts.keys={...defaults.keys}
  return opts
}
export function fresh(hard=false){
  return {version:2,stage:chapter[0].id,hard,elapsed:0,deaths:0,score:0,saved:0,kills:0,medals:[] as string[],
    packets:0,upgrade:'',relic:false,done:false,spawn:[394,287] as XY,room:'',finds:[] as string[],
    loadout:{...standard} as Loadout,board:false,orders:[] as string[],
    unlockedBlades:[] as BladeKey[],sidearmUnlocked:false,visited:['aven'] as Region[],
    location:'' as ''|'aven'|'neris'|'thalos'|'veyra',
    activeWeapon:'fists' as WeaponSlot,seenScenes:[] as string[],tasks:[] as string[],
    tutSteps:[] as string[],watered:[] as string[],parcel:'none' as 'none'|'carried'|'bram'|'tala',
    observed:false,watchtowerChecked:false,supplies:[] as string[],inspected:[] as string[],
    reality:freshReality() as RealityState}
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
  if(!(r?.version===2&&Array.isArray(r.finds)&&Array.isArray(r.spawn)&&allStages.some(s=>s.id===r.stage)&&Array.isArray(r.medals)
    &&r.medals.every(m=>medals.includes(m))
    &&[r.score,r.packets,r.elapsed,r.kills,r.saved,r.deaths].every(Number.isFinite)))return null
  // Safe backward-compatible migration for older version-2 saves.
  r.orders=Array.isArray(r.orders)?r.orders:[]
  r.unlockedBlades=Array.isArray(r.unlockedBlades)?r.unlockedBlades.filter(b=>bladeKeys.includes(b)):[]
  const stageIdx=chapter.findIndex(s=>s.id===r.stage)
  // Legacy saves past the Neris rescue (or finished demo) keep sidearm access safely.
  if(typeof r.sidearmUnlocked!=='boolean'){
    const extIdx=chapter.findIndex(s=>s.id==='extraction')
    r.sidearmUnlocked=Boolean(r.done||r.packets>=1||(extIdx>=0&&stageIdx>extIdx))
  }
  if(!r.loadout||!bladeKeys.includes(r.loadout.blade))r.loadout={...standard}
  r.visited=Array.isArray(r.visited)&&r.visited.length?r.visited:['aven']
  r.location=r.location&&['aven','neris','thalos','veyra'].includes(r.location)?r.location:''
  r.activeWeapon=weaponSlots.includes(r.activeWeapon)&&weaponUnlocked(r,r.activeWeapon)?r.activeWeapon:(r.unlockedBlades.includes(r.loadout.blade)?r.loadout.blade:'fists')
  r.seenScenes=Array.isArray(r.seenScenes)?r.seenScenes:[]
  r.tasks=Array.isArray(r.tasks)?r.tasks:[]
  r.tutSteps=Array.isArray(r.tutSteps)?r.tutSteps:[]
  r.watered=Array.isArray(r.watered)?r.watered:[]
  r.parcel=['none','carried','bram','tala'].includes(r.parcel)?r.parcel:'none'
  r.observed=Boolean(r.observed)
  r.watchtowerChecked=Boolean(r.watchtowerChecked)
  r.supplies=Array.isArray(r.supplies)?r.supplies:[]
  r.inspected=Array.isArray(r.inspected)?r.inspected:[]
  r.reality=migrateReality(r.reality,r.stage,Boolean(r.done))
  return r
}
export function clock(time:number){
  return [Math.floor(time/60),Math.floor(time%60)].map(i=>String(i).padStart(2,'0')).join(':')
}
