// Region-distinct low-frequency soil colour, surface textures and irregular dressed paving.
// All expensive material work runs once on each district's cached ground.
import {type Pen,pen,rand,rect,line,disk,grade} from './paint.ts'
import {polygon,type Point} from './illustration.ts'
import type {World} from './world.ts'

const soils={
  aven:[[80,101,57],[197,189,91]],
  neris:[[44,48,62],[92,98,110]],
  thalos:[[54,84,104],[132,168,184]],
  veyra:[[88,48,54],[168,104,82]],
  port:[[38,34,46],[76,68,78]]
}
export function groundCover(c:Pen,m:World){
  const r=rand(4389+m.region.charCodeAt(0)*31),[low,high]=soils[m.region],green=m.region==='aven'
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

  if(m.region==='neris'){
    // Riveted industrial dockplate grid & harbor wear streaks
    for(let y=32;y<m.h-32;y+=48)line(c,24,y,m.w-24,y,'#24293844')
    for(let x=32;x<m.w-32;x+=64)line(c,x,24,x,m.h-24,'#24293844')
    for(let i=0;i<m.w*m.h/2200;i++){
      const x=r(m.w),y=r(m.h)
      rect(c,x,y,14+r(22),2,'#20243344')
      rect(c,x+2,y+6,2,2,'#9ba6b538')
    }
  }else if(m.region==='thalos'){
    // Wind-swept snow drifts & pale frozen fissure veins
    for(let i=0;i<42;i++){
      const sx=r(m.w),sy=r(m.h),sw=36+r(84),sh=10+r(24)
      disk(c,sx,sy,sw,'#dff2fc2e',sh/sw)
    }
    for(let i=0;i<m.w*m.h/450;i++){
      const x=r(m.w),y=r(m.h)
      rect(c,x,y,2+r(4),1,'#e6f8ff68')
      if(i%9===0)line(c,x,y,x+12+r(10),y+4+r(6),'#2e546e48')
    }
  }else if(m.region==='veyra'){
    // Warm sandstone terrace strata & scattered festival petals!
    for(let i=0;i<m.w*m.h/260;i++){
      const x=r(m.w),y=r(m.h)
      rect(c,x,y,2+r(4),1,i%4===0?'#f59ea678':i%3===0?'#ffd28562':'#e3b58c44')
    }
  }else if(m.region==='port'){
    // Dark reinforced spaceport tarmac apron with faded deck lines & blast scuffs
    for(let y=60;y<m.h-60;y+=72){
      for(let x=40;x<m.w-40;x+=56)rect(c,x,y,22,2,'#c99c5a2c')
    }
    for(let i=0;i<m.w*m.h/1800;i++){
      disk(c,r(m.w),r(m.h),12+r(18),'#15101c42',.45)
    }
  }

  // Natural grass tufts / pebble grit
  for(let j=0;j<m.w*m.h/145;j++){
    const x=r(m.w),y=r(m.h),v=green?'#f6e7a273':'#dfc0b034'
    rect(c,x,y,1+r(3),1,v)
    if(!green||j%3){rect(c,x+3,y+1,2,1,'#292a3e28');continue}
    for(let k=0;k<4;k++){
      const u=x+r(10),vv=y+r(5)
      line(c,u,vv,u-1,vv-2-r(2),'#6f803c');line(c,u,vv,u+2,vv-3,'#c9cb67')
    }
    if(j%13===0){rect(c,x+2,y-3,2,2,'#c2ae7a');rect(c,x+5,y-5,2,1,'#ddd2b2')}
  }
}

export function flagstones(c:Pen,mask:Pen,m:World){
  const r=rand(m.region.charCodeAt(0)*671),w=288,h=168,tile=pen(w,h)
  const tones=m.region==='veyra'?['#c48e76','#b87f6d','#b37868','#cc9b80','#c98c72']
    :m.region==='thalos'?['#7b98ad','#8caab8','#7491a6','#9eb9c4']
    :m.region==='neris'?['#697282','#727c8c','#5f6878','#788291']
    :m.region==='port'?['#544f5c','#4c4654','#5d5663','#47424f']
    :['#cbb6a5','#d2bcac','#c6b1a3','#c9b3a7','#d7c2ae','#c4b1a9']
  const mortar=m.region==='veyra'?'#7d4f4a':m.region==='thalos'?'#4a687c':m.region==='neris'?'#3e4656':m.region==='port'?'#2e2a36':'#a79592'
  rect(tile,0,0,w,h,mortar)

  if(m.region==='neris'||m.region==='port'){
    // Clean bolted industrial/tarmac deck plates rather than medieval flagstones
    const pw=48,ph=28
    for(let y=0;y<h;y+=ph)for(let x=0;x<w;x+=pw){
      const ox=(y/ph)%2?24:0
      rect(tile,(x+ox)%w+1,y+1,pw-2,ph-2,tones[Math.floor(r(tones.length))])
      rect(tile,(x+ox)%w+2,y+2,pw-4,1,'#d4dbe632')
      rect(tile,(x+ox)%w+3,y+3,2,2,'#22263455')
      rect(tile,(x+ox+pw-5)%w,y+ph-5,2,2,'#22263455')
      if(m.region==='port'&&((x+y)&63)===0)rect(tile,(x+ox)%w+14,y+13,18,2,'#d9a55748')
    }
  }else{
    const nx=16,ny=14,vertices=Array.from({length:ny},()=>Array.from({length:nx},()=>[r(7)-3,r(5)-2]))
    const corner=(i:number,j:number):Point=>{
      const [dx,dy]=vertices[(j+ny)%ny][(i+nx)%nx]
      return [Math.round(i*w/nx+(j%2===0?0:8)+dx),Math.round(j*h/ny+dy)]
    }
    for(let j=-1;j<=ny;j++)for(let i=-2;i<=nx;i++){
      const [a,b,d,e]=[corner(i,j),corner(i+1,j),corner(i+1,j+1),corner(i,j+1)]
      polygon(tile,tones[Math.floor(r(tones.length))],[[a[0]+1,a[1]+1],b,[d[0]-1,d[1]-1],e])
      line(tile,a[0]+2,a[1]+1,b[0]-2,b[1]+1,m.region==='thalos'?'#dff6ff7a':'#d3c6b77a')
      if(r()<.23){
        const x=(a[0]+d[0])*.5,y=(a[1]+d[1])*.5
        line(tile,e[0]+2,e[1]-1,x-1,y+1,'#5e586466');line(tile,x-1,y+1,x+3,y,'#706b7366')
      }
      for(let k=0;k<3;k++)rect(tile,a[0]+r(11)+3,a[1]+2+r(5),1+r(2),1,'#e1d8c532')
    }
  }
  mask.globalCompositeOperation='source-in'
  mask.fillStyle=mask.createPattern(tile.canvas,'repeat')!;mask.fillRect(0,0,m.w,m.h)
  c.save();c.shadowOffsetY=2;c.shadowColor='#26283455';c.drawImage(mask.canvas,0,0);c.restore()
}

export function riverGorge(c:Pen,m:World){
  for(const {left,right} of m.waters){
    const r=rand(744),bottom=m.h,w=right-left,lip=bottom-142
    c.save();c.beginPath();c.rect(left,lip,w,142);c.clip()
    const sky=m.region==='veyra'?grade(c,lip,bottom,'#8c5a5c','#6e4250','#b87a68','#4c2938')
      :m.region==='neris'?grade(c,lip,bottom,'#4a6275','#384d63','#637c8c','#223042')
      :grade(c,lip,bottom,'#73919b','#737997','#afa0ae','#686787')
    rect(c,left,lip,w,142,sky)
    for(let tier=0;tier<4;tier++)for(let x=0;x<w;x++){
      const ridge=lip+14+tier*22+Math.sin(x*.043+tier)*8+Math.sin(x*.12+tier*7)*3
      rect(c,left+x,ridge,1,bottom-ridge,['#9197a8','#788399','#5a687f','#39475d'][tier])
    }
    const start=left+w*.24,fallW=w*.52
    // Soft feathered crest foam connecting river to cascade lip
    for(let x=left+2;x<right-2;x+=3){
      rect(c,x,lip-2,3,7,'#bceee8')
    }
    for(let j=0;j<4;j++){
      const side=j%2===0?left:right,sign=j%2===0?1:-1,edge=w*(j<2?.30:.15)
      for(let i=0;i<edge;i++){
        const dx=side+sign*i,h=43+Math.sin(i*.17+j)*7+(1-i/edge)*39
        for(let y=0;y<h;y+=3){
          const col=['#49475a','#686376','#837b84','#5e596d','#8a7a80'][Math.floor((y*.11+Math.sin(i*.11)+7)*2)%5]
          rect(c,dx,lip+y+(j>1?68:0),1,3,col)
        }
      }
    }
    for(let i=0;i<fallW;i++){
      const len=108+r(22),x=start+i
      rect(c,x,lip,1,len,i<fallW*.2?'#67a7af':r()<.24?'#d9ede4':'#9ac5c6')
      rect(c,x,lip+7+r(45),1,10+r(27),'#f2faf077')
    }
    for(let i=0;i<90;i++){
      const x=start+fallW*.5+(r()+r()-1)*(fallW*.93),y=lip+112+r(18)
      disk(c,x,y,2+r(6),i%3?'#c2dfdc84':'#e3eeeaa0',.57)
    }
    c.restore()
  }
}
