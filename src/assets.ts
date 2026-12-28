export const clips:Record<string,string>={
  C01:'aven_garden',C02:'commander_briefing',C03:'transit',C04:'neris_rescue',
  C05:'thalos_recording',C06:'veyra_invasion',C07:'relic',C08:'debrief',
  C09:'home',C10:'emergency',C11:'sentinel',C12:'boundary01'
}
const media=import.meta.glob('../assets/cutscenes/*.{mp4,webm}',{eager:true,query:'?url',import:'default'}) as Record<string,string>
export function clipUrl(id:string){
  const base='../assets/cutscenes/'+id+'_'+clips[id]
  return media[base+'.mp4']||media[base+'.webm']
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
