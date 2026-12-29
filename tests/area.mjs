// Outdoor area reachable by NICRIS. Fixed 8-unit sampling grid, radius 7,
// conservative 4-connected flood fill. Use the same probe for expanded maps.
import {outside} from '../src/world.ts'
import assert from 'node:assert/strict'
const size=8
let total=0
for(const [key,sx,sy] of [['aven',394,287],['port',175,804],['neris',166,714],['thalos',193,774],['veyra',186,750]]){
  const m=outside(key),w=Math.ceil(m.w/size),h=Math.ceil(m.h/size)
  const start=Math.floor(sx/size)+Math.floor(sy/size)*w
  const visited=new Uint8Array(w*h),queue=[start]
  visited[start]=1
  for(let i=0;i<queue.length;i++){
    const j=queue[i]
    for(const k of [j-1,j+1,j-w,j+w]){
      if(visited[k])continue
      visited[k]=1
      if(!m.solid((k%w+.5)*size,(Math.floor(k/w)+.5)*size,7))queue.push(k)
    }
  }
  assert.ok(queue.length>1)
  const area=queue.length*size*size
  total+=area
  console.log(key,area)
}
console.log('Total',total,'5x',total*5,'6x',total*6)
