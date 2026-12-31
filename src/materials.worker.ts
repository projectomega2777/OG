import {buildRealisticBank} from './textures3dRealistic.ts'
import type {Region} from './data.ts'

// Transfer exact RGBA values. Keep the source canvas intact for the next region.
self.onmessage=({data}:{data:{region:Region,quality:number,groundOnly:boolean}})=>{
  const bank=buildRealisticBank(data.region,data.quality)
  const images:Record<string,ImageData>={}
  for(const [key,c] of Object.entries(bank)){
    if(data.groundOnly&&key!=='grass'&&key!=='cobble')continue
    images[key]=c.getContext('2d')!.getImageData(0,0,c.width,c.height)
  }
  ;(self as unknown as Worker).postMessage(images,Object.values(images).map(i=>i.data.buffer))
}
