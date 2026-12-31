import {drawMesh,random} from './shipMesh.ts'
import type {ShipSession} from './spaceship.ts'
import type {Lang} from './save.ts'

type C=CanvasRenderingContext2D
const mint='#82fff0',amber='#ffb367',white='#e9f5ff'
const rng=random(139)
const stars=Array.from({length:880},()=>[rng()*960,rng()*540,rng()*990,rng()])
let sky:HTMLCanvasElement
const planets=new Map<string,HTMLCanvasElement>()
const sat=(x:number)=>Math.min(1,Math.max(0,x))
function haze(c:C,x:number,y:number,r:number,color:string){
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00')
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
}
function noise(x:number,y:number){
  const ix=Math.floor(x),iy=Math.floor(y),u=x-ix,v=y-iy
  const h=(a:number,b:number)=>{
    const i=Math.imul(a,0x68e31da4)^Math.imul(b,0x1b56c4e9)
    return (Math.imul(i^(i>>>15),0x45d9f3b)>>>0)/4294967296
  }
  return (h(ix,iy)*(1-u)+h(ix+1,iy)*u)*(1-v)+(h(ix,iy+1)*(1-u)+h(ix+1,iy+1)*u)*v
}
function landscape(key:string){
  const neb=key==='sky',size=neb?540:448
  const canvas=document.createElement('canvas')
  canvas.width=size;canvas.height=neb?304:size
  const c=canvas.getContext('2d')!,im=c.createImageData(size,canvas.height),d=im.data
  const tint=key==='aven'?[64,160,144]:key==='veyra'?[218,97,62]:key==='thalos'?[118,181,224]:key==='moon'?[167,136,112]:[55,127,212]
  for(let j=0,i=0;j<canvas.height;j++)for(let k=0;k<size;k++,i+=4){
    const x=k*2/size-1,y=j*2/size-1
    if(neb){
      const f=noise(x*4,y*6)*.55+noise(x*12,y*14)*.24+noise(x*38,y*32)*.14+noise(x*120,y*162)*.07
      const b=sat(1-Math.abs(y+.56-x*.38+Math.sin(x*5)*.095+(f-.5)*.48)*3.9)
      const n=155*b*b*f*f
      d[i]=7+n*.88;d[i+1]=9+n*(.42+.47*x);d[i+2]=26+n*1.32+7*f;d[i+3]=255
      continue
    }
    const a=1-x*x-y*y
    if(a<0)continue
    const z=Math.sqrt(a),u=x*5+z*1.9,v=y*7+z*.5
    const n=noise(u,v)*.64+noise(u*4,v*4)*.22+noise(u*17,v*13)*.14
    const bands=noise(u*2,v*9+n*4)*.29+noise(u*.9,v*2+x*.56+n)*.71
    const light=sat((-.62*x-.72*y+.14*z)*1.35)
    const cloud=sat((bands-.56)*4)*.79
    const land=key!=='moon'&&n>.51
    for(let m=0;m<3;m++){
      const color=tint[m]*(.64+.41*n)+(land?[42,36,4][m]:0)
      d[i+m]=[12,13,36][m]+light*(color*(1-cloud)+cloud*238)+Math.pow(1-z,3)*[56,122,160][m]*(.4+light)
    }
    d[i+3]=255
  }
  c.putImageData(im,0,0);return canvas
}
function space(c:C,s:ShipSession,motion:boolean,q:number){
  sky??=landscape('sky')
  c.drawImage(sky,-45-s.sx*.19,-30-s.sy*.14,1050,600)
  for(let i=0;i<(q?880:430);i++){
    const [u,v,z,b]=stars[i],f=(z+s.z*.02)%990/990
    const x=(u-s.sx*f*.35+960)%960,y=(v-s.sy*f*.32+540)%540
    c.fillStyle=b>.9?'#fef4ce':b>.48?'#d6dcffad':'#add7ff67'
    c.fillRect(x,y,b>.94?2:1,b>.93?1.7:1)
    if(i<17)haze(c,x,y,6,'#8db7ff9a')
  }
  const globe=(name:string,x:number,y:number,r:number)=>{
    if(!planets.has(name))planets.set(name,landscape(name))
    haze(c,x,y,r*1.24,'#61baffb6')
    c.drawImage(planets.get(name)!,x-r,y-r,r*2,r*2)
  }
  const f=1/(1.15-s.progress)
  globe('moon',201-s.sx*.18,153-s.sy*.18,30)
  globe(s.to,690-s.sx*.4+9*f,141-s.sy*.34+18*f,105*f)
  if(s.phase!=='bay'&&motion)for(let i=0;i<116;i++){
    const [u,v,z]=stars[i],k=520/(525-(z+s.z)%510)
    const x=(u-480-s.sx)*k,y=(v-270-s.sy)*k
    const d=s.speed*.00016
    c.beginPath();c.moveTo(x+480,y+270);c.lineTo(x*(1+d)+481,y*(1+d)+270)
    c.strokeStyle=s.boost?'#90f3ffb5':'#d8edff87';c.stroke()
  }
}
function label(c:C,text:string,x:number,y:number,size=13,color=mint){
  c.fillStyle=color;c.font='bold '+size+'px "Space Grotesk",sans-serif'
  c.textAlign='center';c.fillText(text,x,y)
}
function polygon(c:C,color:string,...p:number[]){
  c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
  c.closePath();c.fillStyle=color;c.fill()
}
function monitor(c:C,x:number,y:number,w:number,h:number){
  const metal=c.createLinearGradient(x,y,x+w*.25,y+h)
  metal.addColorStop(0,'#718ca3');metal.addColorStop(.16,'#2e4058');metal.addColorStop(.6,'#141b31');metal.addColorStop(1,'#060b1b')
  c.fillStyle=metal;c.fillRect(x-10,y-10,w+20,h+22)
  for(const dx of [-6,w+6])for(const dy of [-6,h+6]){
    c.fillStyle='#070e18';c.fillRect(x+dx-2,y+dy-2,5,5)
    c.fillStyle='#94b7cc';c.fillRect(x+dx-1,y+dy,3,1)
  }
  c.fillStyle='#4c6478';c.fillRect(x-3,y-3,w+6,h+6)
  c.fillStyle='#081522';c.fillRect(x,y,w,h)
  for(let i=0;i<h;i+=4){c.fillStyle='#26345447';c.fillRect(x,y+i,w,1)}
  // Subtle diagonal glass reflection highlight across upper monitor bezel
  const gl=c.createLinearGradient(x,y,x+w*.55,y+h*.7)
  gl.addColorStop(0,'#c6eaff1e');gl.addColorStop(.5,'#82d8ff08');gl.addColorStop(1,'#00000000')
  c.fillStyle=gl;c.beginPath();c.moveTo(x,y);c.lineTo(x+w*.46,y);c.lineTo(x,y+h*.68);c.closePath();c.fill()
}
function cockpit(c:C,s:ShipSession,motion:boolean){
  const shake=motion?Math.sin(s.t*66)*s.speed*.004+s.shake*4:0
  c.save();c.translate(motion?-s.vx*.063:0,shake+(motion?s.vy*.038:0))
  for(const side of [-1,1]){
    c.save();c.translate(side<0?0:960,0);c.scale(-side,1)
    const glass=c.createLinearGradient(0,275,295,155)
    glass.addColorStop(0,'#7ad1ff37');glass.addColorStop(1,'#112b4e00')
    c.fillStyle=glass;c.fillRect(0,0,295,359)
    c.beginPath();c.moveTo(100,324);c.lineTo(308,0);c.lineTo(321,0);c.lineTo(131,325);c.closePath();c.fill()
    polygon(c,'#12192a',0,302,72,350,310,398,389,565,0,565)
    polygon(c,'#75879c',0,330,303,388,330,407,0,349)
    polygon(c,'#36445a',0,349,310,400,328,503,0,490)
    // Lower side armor lip & riveted seam
    polygon(c,'#202a3c',0,490,328,503,345,546,0,546)
    polygon(c,'#5e7189',0,488,327,501,329,506,0,493)
    polygon(c,amber,0,350,113,369,118,375,0,356)
    for(let i=0;i<8;i++){
      c.fillStyle=i%4===0?amber:'#8d9eb4'
      c.fillRect(i*12+22,383+i*1.7,7,8)
    }
    for(let i=0;i<7;i++){
      c.fillStyle='#050a17';c.fillRect(13+i*12,415,9,62)
      c.fillStyle=i<4?mint:'#406577';c.fillRect(14+i*12,470-i*6,7,4+i*6)
    }
    c.restore()
  }
  polygon(c,'#080e1a',161,-3,794,-3,755,23,605,24,572,45,387,45,355,24,191,24)
  for(let i=-9;i<=9;i++){c.fillStyle=i===0?amber:'#85b2bf';c.fillRect(478+i*14,6,3,i%3?5:10)}
  label(c,'HDG  '+heading(s)+'°',480,35,14,white)
  // Physical beveled center console cowl + recessed lower instrument deck
  polygon(c,'#101628',243,555,290,405,359,362,601,362,670,405,717,555)
  polygon(c,'#1b2539',266,544,296,498,664,498,694,544)
  polygon(c,'#4b5f79',284,418,359,362,601,362,676,418,598,370,362,370)
  // Beveled steel cowling rim + corner fastener bolts
  polygon(c,'#6d839e',286,506,674,506,677,510,283,510)
  for(const bx of [296,356,422,538,604,664]){
    c.fillStyle='#0a101d';c.fillRect(bx-2,512,5,5)
    c.fillStyle='#9eb6ca';c.fillRect(bx-1,513,2,2)
  }
  monitor(c,336,393,288,111)
  label(c,s.to.toUpperCase()+'   /   '+s.distanceLeft+' KM',480,420,19,white)
  for(let i=0;i<29;i++){
    c.fillStyle=i/29<s.progress?mint:'#29485f';c.fillRect(358+i*8.5,432,6,5)
  }
  label(c,s.leg.toUpperCase(),480,462,16,amber)
  label(c,s.braceT?'SHIELD ACTIVE':s.cooldown?'RECHARGING':'SHIELD READY',480,487,13)
  // Central sliding physical throttle bar synced to real speed & boost state
  const thr=sat(s.speed/285)
  c.fillStyle='#070c16';c.fillRect(426,516,108,18)
  c.strokeStyle='#5a708a';c.lineWidth=1;c.strokeRect(426.5,516.5,107,17)
  c.fillStyle=s.boost?mint:'#314f66';c.fillRect(430,523,100,4)
  const knobX=430+Math.round(thr*86)
  c.fillStyle=s.boost?'#9efff4':'#b5c8d9';c.fillRect(knobX,518,14,14)
  c.fillStyle='#243146';c.fillRect(knobX+3,522,8,6)
  c.fillStyle=s.boost?mint:amber;c.fillRect(knobX+5,524,4,2)
  for(const i of [-1,1]){
    c.save();c.translate(480+i*260,458);c.rotate(-i*.087)
    monitor(c,-90,-43,180,89)
    label(c,i<0?'SHIELDS':'VELOCITY',0,-19,13)
    label(c,i<0?Math.round(s.shields)+'%':Math.round(s.speed*.8)+' km/s',0,11,25,white)
    for(let j=0;j<19;j++){
      c.fillStyle=j/19<(i<0?s.shields/100:s.speed/285)?(i<0?mint:amber):'#394759'
      c.fillRect(-75+8*j,24,5,9)
    }
    c.restore()
    // Recessed beveled rocker switches with subtle specular top edge & backlit indicator LEDs
    for(let j=0;j<4;j++){
      const sx=480+i*(74+j*36)-(i>0?0:24)
      c.fillStyle='#080e1a';c.fillRect(sx-2,516,28,16)
      c.fillStyle=j===2?'#3f4b5e':'#2b3547';c.fillRect(sx,518,24,12)
      c.fillStyle='#89a1b866';c.fillRect(sx,518,24,2)
      const lit=(j===2&&s.boost)||(j===0&&s.braceT>0)||(j===1&&!s.cooldown)
      c.fillStyle=lit?(j===2?amber:mint):j===3?amber:'#4c6078'
      c.fillRect(sx+6,522,12,4)
    }
  }
  c.restore()
}
const heading=(s:ShipSession)=>String((360+Math.round(Math.atan2(s.vx,Math.max(1,s.speed))*180/Math.PI))%360).padStart(3,'0')
function pilot(c:C,s:ShipSession,motion:boolean){
  const rear=s.view==='rear'
  if(!rear)cockpit(c,s,motion)
  else{
    if(s.phase==='flight')for(const side of [-1,1]){
      const a=motion?-s.vx*.006:0,pitch=-.31+s.vy*.0016
      const x=side*3.07*Math.cos(a)-.17*Math.sin(a)
      const y=side*3.07*Math.sin(a)+.17*Math.cos(a)
      const yaw=motion?s.vx*.003:0,z=y*Math.sin(pitch)-4.6*Math.cos(pitch)
      const k=457/(19+x*Math.sin(yaw)+z*Math.cos(yaw))
      const X=480+(x*Math.cos(yaw)-z*Math.sin(yaw))*k,Y=270+(3.3-y*Math.cos(pitch)-4.6*Math.sin(pitch))*k
      const r=39+s.speed*.11+(motion?Math.sin(s.t*43)*3:0)
      c.save();c.globalCompositeOperation='lighter'
      haze(c,X,Y,r,s.boost?'#64d6ffef':'#349affab')
      haze(c,X,Y,r*.41,'#b6fffff0');c.restore()
    }
    monitor(c,26,456,225,55)
    label(c,'SHIELD   '+Math.round(s.shields)+'%     /     '+Math.round(s.speed*.8)+' km/s',138,480,14,white)
    label(c,s.braceT?'SHIELD ACTIVE':s.cooldown?'CHARGING':'HDG '+heading(s)+'°',138,500,13)
    monitor(c,708,456,226,55)
    label(c,s.to.toUpperCase()+'   '+s.distanceLeft+' KM',821,479,15,white)
    label(c,s.leg.toUpperCase(),821,500,13,amber)
  }
  if(s.phase==='arrived')return
  if(s.braceT>0||s.hurtT>0){
    c.strokeStyle=s.braceT?mint:'#f57a53';c.lineWidth=5;c.strokeRect(4,4,952,532);c.lineWidth=1
  }
  const dx=s.portX-s.sx,dy=s.portY-s.sy
  const dock=s.z>1390
  const hazard=s.meteors.find(m=>!m.hit&&m.z>s.z&&m.z-s.z<340&&Math.hypot(m.x-s.sx,m.y-s.sy)<m.r+19)
  const msg=dock?(s.aligned?'ALIGNED   /   HOLD THRUST TO DOCK':'STEER TO ALIGN   '+(Math.abs(dx)>11?(dx>0?'RIGHT ':'LEFT '):'')+(Math.abs(dy)>11?(dy>0?'DOWN':'UP'):'')):
    !s.speed?'HOLD THRUST OR BOOST TO FLY':hazard?'ROCK AHEAD   /   EVADE OR BRACE':s.boost?'BOOST   '+Math.round(s.energy)+'%':''
  if(msg){
    c.fillStyle='#10182ae5';c.fillRect(303,63,354,31)
    label(c,msg,480,84,15,hazard?amber:mint)
  }
  if(!rear){
    c.save();c.translate(480,237);c.rotate(motion?s.vx*.004:0)
    c.strokeStyle='#a4ffeb96';c.lineWidth=1
    for(let j=-2;j<=2;j++)for(const d of [-1,1]){
      const y=j*31-s.vy*.24
      c.beginPath();c.moveTo(d*61,y);c.lineTo(d*(j===0?123:90),y);c.lineTo(d*(j===0?123:90),y+5);c.stroke()
    }
    c.restore()
  }
  const cx=480,cy=237
  c.strokeStyle='#b2fff4';c.lineWidth=1.5
  c.beginPath();c.moveTo(cx-20,cy);c.lineTo(cx-6,cy);c.lineTo(cx,cy+5);c.lineTo(cx+6,cy);c.lineTo(cx+20,cy);c.stroke()
  if(dock){
    c.strokeStyle=s.aligned?mint:amber;c.lineWidth=2.6
    c.beginPath();c.arc(cx+dx*1.37,cy+dy*1.37,31,0,Math.PI*2);c.stroke()
  }
}
export function drawFlightDeck(canvas:HTMLCanvasElement,s:ShipSession,lang:Lang,motion:boolean,q:number){
  if(canvas.width!==960){canvas.width=960;canvas.height=540}
  const c=canvas.getContext('2d')!
  c.save()
  space(c,s,motion,q)
  if(!drawMesh(c,s,q,motion)){c.restore();return false}
  if(s.phase==='bay'){
    const focus=s.bayFocus
    const text=lang==='hi'?(focus==='pilot'?'पायलट सीट':focus==='shield'?'कवच':focus==='cargo'?'सामान':focus==='airlock'?'निकास':'पायलट सीट की ओर चलें'):
      focus==='pilot'?'PILOT STATION':focus==='shield'?'SHIELD CONTROL':focus==='cargo'?'CARGO MANIFEST':focus==='airlock'?'AIRLOCK':'WALK FORWARD TO THE PILOT STATION'
    monitor(c,285,465,390,41);label(c,text,480,491,16)
  }else pilot(c,s,motion)
  c.restore()
  return true
}
