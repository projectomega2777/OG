export const clips:Record<string,string>={
  C01:'aven_garden',C02:'commander_briefing',C03:'transit',C04:'neris_rescue',
  C05:'thalos_recording',C06:'veyra_invasion',C07:'relic',C08:'debrief',
  C09:'home',C10:'emergency',C11:'sentinel',C12:'boundary01',
  NB_MARKET:'tala',NB_BAKERY:'bram',NB_COURIER:'nera',NB_WATCH:'vey'
}
const media=import.meta.glob('../assets/cutscenes/*.{mp4,webm}',{eager:true,query:'?url',import:'default'}) as Record<string,string>
export function clipUrl(id:string){
  const base='../assets/cutscenes/'+id+'_'+clips[id]
  return media[base+'.mp4']||media[base+'.webm']
}
const musicFiles=import.meta.glob('../assets/audio/music/*.{mp3,ogg,wav}',{eager:true,query:'?url',import:'default'}) as Record<string,string>
export const musicCues=['aven_peace','transit_mystery','combat_tension','boss_encounter','cliffhanger_end'] as const
export type MusicCue=typeof musicCues[number]
export function musicUrl(cue:MusicCue){
  const base='../assets/audio/music/'+cue
  return musicFiles[base+'.ogg']||musicFiles[base+'.mp3']||musicFiles[base+'.wav']
}
const voiceFiles=import.meta.glob('../assets/audio/voice/**/*.{mp3,ogg,wav}',{eager:true,query:'?url',import:'default'}) as Record<string,string>
export function voiceUrl(lang:'en'|'hi',lineId:string){
  const base='../assets/audio/voice/'+lang+'/'+lineId
  return voiceFiles[base+'.ogg']||voiceFiles[base+'.mp3']||voiceFiles[base+'.wav']
}
export const art=import.meta.glob('../assets/**/*.{png,webp}',{eager:true,query:'?url',import:'default'}) as Record<string,string>
const cache=new Map<string,HTMLImageElement>()
export function asset(key:string){
  const path='../assets/'+key,url=art[path+'.png']||art[path+'.webp']
  if(!url)return
  let image=cache.get(url)
  if(!image){image=new Image();image.src=url;cache.set(url,image)}
  return image.complete&&image.naturalWidth?image:undefined
}
