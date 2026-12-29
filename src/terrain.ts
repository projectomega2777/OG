// Low-frequency soil colour, hand-placed planting and irregular dressed paving.
// All expensive material work runs once on each district's cached ground.
import {type Pen,pen,rand,rect,line,disk,grade} from './paint.ts'
import {polygon,type Point} from './illustration.ts'
import type {World} from './world.ts'

const soils={
  aven:[[45,70,65],[117,134,90]],neris:[[48,49,66],[107,102,105]],
  thalos:[[44,67,81],[105,141,144]],veyra:[[69,43,64],[154,95,86]],
  port:[[49,41,58],[106,76,84]]
}
export function groundCover(c:Pen,m:World){
  const r=rand(4389),[low,high]=soils[m.region],green=m.region==='aven'
  // Oversample a non-repeating colour field at one texel per four world pixels.
  const small=pen(Math.ceil(m.w/4),Math.ceil(m.h/4)),im=small.createImageData(small.canvas.width,small.canvas.height)
  const noise=(scale:number)=>{
    const cols=Math.ceil(small.canvas.width/scale)+2,rows=Math.ceil(small.canvas.height/scale)+2
    const grid=Float32Array.from({length:cols*rows},()=>r())
    return (x:number,y:number)=>{
      const u=x/scale,v=y/scale,i=Math.floor(u)+Math.floor(v)*cols
      const dx=u%1,dy=v%1
      return (grid[i]*(1-dx)+grid[i+1]*dx)*(1-dy)+(grid[i+cols]*(1-dx)+grid[i+cols+1]*dx)*dy
    }
  }
  const broad=noise(21),fine=noise(4)
  for(let y=0;y<im.height;y++)for(let x=0;x<im.width;x++){
    const f=broad(x,y)*.72+fine(x,y)*.24+r(.06),i=(x+y*im.width)*4
    for(let k=0;k<3;k++)im.data[i+k]=low[k]+(high[k]-low[k])*f
    im.data[i+3]=255
  }
  small.putImageData(im,0,0);c.drawImage(small.canvas,0,0,m.w,m.h)
  for(let j=0;j<m.w*m.h/145;j++){
    const x=r(m.w),y=r(m.h),v=green?'#c9c58c5c':'#dfc0b044'
    rect(c,x,y,1+r(3),1,v)
    if(!green||j%3){rect(c,x+3,y+1,2,1,'#292a3e28');continue}
    for(let k=0;k<4;k++){
      const u=x+r(10),v=y+r(5)
      line(c,u,v,u-1,v-2-r(2),'#486a55');line(c,u,v,u+2,v-3,'#91a173')
    }
    if(j%13===0){rect(c,x+2,y-3,2,2,'#c2ae7a');rect(c,x+5,y-5,2,1,'#ddd2b2')}
  }
}
export function flagstones(c:Pen,mask:Pen,m:World){
  const r=rand(m.region.charCodeAt(0)*671),w=288,h=168,tile=pen(w,h)
  const tones=m.region==='veyra'?['#a38284','#96767b','#92717a','#a58786']:m.region==='thalos'?['#8595a1','#91a2ac','#83939f','#98a4ae']:['#9d9399','#a99d9b','#928a94','#a59b9d','#b0a4a0','#948e97']
  rect(tile,0,0,w,h,'#736e78')
  // Staggered, jittered corners join exactly across texture boundaries.
  const nx=16,ny=14,vertices=Array.from({length:ny},()=>Array.from({length:nx},()=>[r(7)-3,r(5)-2]))
  const corner=(i:number,j:number):Point=>{
    const [dx,dy]=vertices[(j+ny)%ny][(i+nx)%nx]
    return [Math.round(i*w/nx+(j%2===0?0:8)+dx),Math.round(j*h/ny+dy)]
  }
  for(let j=-1;j<=ny;j++)for(let i=-2;i<=nx;i++){
    const [a,b,d,e]=[corner(i,j),corner(i+1,j),corner(i+1,j+1),corner(i,j+1)]
    polygon(tile,tones[Math.floor(r(tones.length))],[[a[0]+1,a[1]+1],b,[d[0]-1,d[1]-1],e])
    line(tile,a[0]+2,a[1]+1,b[0]-2,b[1]+1,'#d3c6b77a')
    if(r()<.23){
      const x=(a[0]+d[0])*.5,y=(a[1]+d[1])*.5
      line(tile,e[0]+2,e[1]-1,x-1,y+1,'#68657180');line(tile,x-1,y+1,x+3,y,'#79747b77')
    }
    for(let k=0;k<3;k++)rect(tile,a[0]+r(11)+3,a[1]+2+r(5),1+r(2),1,'#e1d8c532')
  }
  mask.globalCompositeOperation='source-in'
  mask.fillStyle=mask.createPattern(tile.canvas,'repeat')!;mask.fillRect(0,0,m.w,m.h)
  c.save();c.shadowOffsetY=2;c.shadowColor='#34373c';c.drawImage(mask.canvas,0,0);c.restore()
}
export function riverGorge(c:Pen,m:World){
  for(const {left,right} of m.waters){
    const r=rand(744),bottom=m.h,w=right-left,lip=bottom-142
    c.save();c.beginPath();c.rect(left,lip,w,142);c.clip()
    rect(c,left,lip,w,142,grade(c,lip,bottom,'#73919b','#737997','#afa0ae','#686787'))
    // Mist softens the furthest ridges; the nearest ravine resolves into slate strata.
    for(let tier=0;tier<4;tier++)for(let x=0;x<w;x++){
      const ridge=lip+14+tier*22+Math.sin(x*.043+tier)*8+Math.sin(x*.12+tier*7)*3
      rect(c,left+x,ridge,1,bottom-ridge,['#9197a8','#788399','#5a687f','#39475d'][tier])
    }
    const start=left+w*.28,fallW=w*.43
    for(let j=0;j<4;j++){
      const side=j%2===0?left:right,sign=j%2===0?1:-1,edge=w*(j<2?.36:.15)
      for(let i=0;i<edge;i++){
        const dx=side+sign*i,h=43+Math.sin(i*.17+j)*7+(1-i/edge)*39
        for(let y=0;y<h;y+=3){
          const col=['#49475a','#686376','#837b84','#5e596d','#8a7a80'][Math.floor((y*.11+Math.sin(i*.11)+7)*2)%5]
          rect(c,dx,lip+y+(j>1?68:0),1,3,col)
        }
      }
    }
    for(let i=0;i<fallW;i++){
      const len=101+r(18),x=start+i
      rect(c,x,lip,1,len,i<fallW*.23?'#67a7af':r()<.24?'#d1e2d8':'#9ac5c6')
      rect(c,x,lip+7+r(45),1,10+r(27),'#e8f1da77')
    }
    for(let i=0;i<90;i++){
      const x=start+fallW*.5+(r()+r()-1)*(fallW*.93),y=lip+107+r(18)
      disk(c,x,y,2+r(6),i%3?'#b5d3d184':'#d6e1dca0',.57)
    }
    c.restore()
  }
}
