import {type Pen,pen,rect,line,disk,grade,glow,rand,gold,cyan,night} from './paint.ts'
import type {Place} from './data.ts'
import {asset} from './assets.ts'
const colors={
  garden:['#100f32','#463784','#c677aa','#ffc384','#64467d','#332550'],
  academy:['#121032','#37316c','#966bb5','#f39781','#594175','#292242'],
  command:['#080f2a','#182451','#373378','#807aca','#413863','#241d42'],
  docks:['#0c1329','#214359','#568290','#f6a875','#455369','#222939'],
  lab:['#0b132a','#1a3969','#4e91b0','#a0f2dc','#326484','#1d2c48'],
  colony:['#211641','#944d84','#ff977b','#f9d28d','#925372','#493052'],
  ruins:['#210e27','#67203e','#db5148','#ff9c54','#712d4d','#401b31'],
  vault:['#090f23','#162753','#404c88','#8677ff','#373a65','#231c41'],
  port:['#130f2b','#512452','#b44463','#ff9969','#6f3554','#342340']
}
function sky(place:Place){
  const c=pen(),r=rand(97),[a,b,d,e]=colors[place]
  rect(c,0,0,576,324,grade(c,0,216,a,b,d,e))
  rect(c,0,216,576,108,e)
  for(let i=0;i<348;i++){
    const x=r(576),y=r(155)
    rect(c,x,y,1,1,i%3?'#ffedd289':'#ffffff')
    if(!(i%19)){rect(c,x-2,y,5,1,'#fff6df68');rect(c,x,y-2,1,5,'#fff6df68');glow(c,x,y,8,'#b690ff99')}
  }
  const icy=place==='lab'||place==='vault',outer=place==='ruins'||place==='colony'
  const px=icy?185:outer?427:place==='garden'?377:366,py=outer?119:91,R=place==='garden'?62:outer?71:icy?49:39
  glow(c,px,py,129,'#e592ffaa')
  const ring=(front:boolean)=>{
    for(let i=-155;i<156;i++)for(const j of [-2,0,1,2,5,6,7,8,9,10,14]){
      const q=Math.sqrt(Math.max(0,1-i*i/24200))*(15+j)*(front?1:-1)
      rect(c,px+i,py-i*.34+q,2,1,j===0||j===9?'#ffdfbfa6':j===14?'#ffe1b477':'#ffb1bf4a')
    }
  }
  const rings=place==='garden'||place==='academy'||place==='command'
  if(rings)ring(false)
  const grad=icy?grade(c,py-R,py+R,'#dbfff7','#67e5fe','#527ac6'):outer?grade(c,py-R,py+R,'#fff4c9','#ffe074','#fe7055'):grade(c,py-R,py+R,'#ffe6bf','#fdb39f','#e884a6','#ac69a3')
  for(let j=-R;j<=R;j++){
    const l=Math.round(Math.sqrt(R*R-j*j))
    rect(c,px-l,py+j,l*2+1,1,grad)
    if(r()<.32)rect(c,px-l,py+j,2*l+1,1,r()<.5?'#fff7c537':'#ab558428')
    const w= Math.round(Math.sqrt(Math.max(0,(R+2)**2-(j-14)**2)))
    const from=Math.max(-l,Math.min(l+1,-w-20)),to=Math.min(l,w-20)
    if(to>from&&!outer)rect(c,px+from,py+j,to-from,1,icy?'#1329839a':'#733d9360')
    if(j<10)rect(c,px+l,py+j,1,1,'#ffebc4')
  }
  if(rings)ring(true)
  for(let i=0;i<68;i++){
    const x=r(600)-40,y=97+r(108),w=15+r(88)
    for(let j=0;j<8;j++){
      const h=Math.floor(r(9))
      rect(c,x+r(w*.5),y+h,w*r(.8),1+r(2),h>6?'#ffe3af47':'#ffbada30')
    }
  }
  glow(c,270,200,110,'#ffe0909d')
  if(outer){
    for(let j=0;j<2;j++)for(let i=0;i<576;i++){
      const peak=166+j*26+Math.sin(i*.021)*21+Math.sin(i*.052)*7+r(4)
      rect(c,i,peak,1,146,j?'#61284b':'#a4425b')
      rect(c,i,peak,1,3,'#ffc18390')
    }
    if(place==='ruins')for(let i=0;i<7;i++){
      const x=102+i*84,y=50+r(54)
      for(let k=0;k<10;k++)rect(c,x+k*5,y+k*3,6,2,'#ffcf906c')
      glow(c,x+48,y+28,11,'#ff8a50aa')
    }
  }
  return c.canvas
}
function tower(c:Pen,x:number,y:number,w:number,place:Place,far:boolean){
  const r=rand(51+x*82),p=colors[place],wall=far?p[4]:p[5],shadow=far?p[4]:'#201b38',rim=far?'#ffccb133':'#d38ba479'
  const spire=['garden','academy','command'].includes(place)
  rect(c,x,y,w,324-y,wall);rect(c,x+w*.56,y,w*.44,324-y,shadow)
  rect(c,x,y,2,324-y,rim);rect(c,x+4,y,1,324-y,rim)
  if(place==='colony'||place==='ruins'){
    for(let j=0;j<18;j++){
      rect(c,x-6+j,y-j,w+13-j*1.6,1,wall)
      rect(c,x-6+j,y-j,3,1,'#ee8d69')
    }
    rect(c,x+10,y-35,2,26,shadow)
    if(place==='colony')rect(c,x+11,y-35,13,7,gold)
    else if(!far){
      for(let n=0;n<9;n++)disk(c,x+12+n*4,y-17-n*6,n+4,'#43223883')
      glow(c,x+15,y-15,38,'#ff5535c9')
    }
  }else if(spire){
    const cx=Math.round(x+w/2),rad=Math.floor(w*.46)
    for(let j=0;j<=rad;j++){
      const l=Math.round(Math.sqrt(rad*rad-j*j))
      rect(c,cx-l,y-j,l*2+1,1,wall)
      rect(c,cx-l,y-j,2,1,far?rim:'#ffc892')
      for(const f of [-.65,-.27,.58])rect(c,cx+f*l,y-j,1,1,rim)
    }
    rect(c,cx-1,y-rad-13,3,14,wall);rect(c,cx,y-rad-28,1,25,wall)
    rect(c,cx-1,y-rad-20,3,3,gold)
    if(!far){glow(c,cx,y-rad-19,12,'#ff9d72ab');rect(c,cx-4,y-rad-5,9,3,wall)}
  }else{
    rect(c,x+5,y-11,w*.6,12,wall)
    for(let i=0;i<4;i++)rect(c,x+r(w),y,1,-r(37),wall)
    if(place==='docks'||place==='port'){
      rect(c,x+5,y-41,6,51,wall);rect(c,x-14,y-34,69,4,wall)
      line(c,x+7,y-50,x+51,y-34,wall);rect(c,x+46,y-32,1,33,wall);rect(c,x+39,y,15,9,wall)
      rect(c,x+7,y-51,2,2,gold)
      if(!far){
        line(c,x+51,y-34,x+82,y-18,'#eaa26444',2)
        rect(c,x+6,y-40,1,38,'#ffc498');rect(c,x+40,y,13,2,'#e89462')
      }
    }
    if(place==='lab'||place==='vault'){
      for(let j=0;j<4;j++)rect(c,x-j*2,y-26+j*6,w+j*4,4,wall)
      rect(c,x+6,y,2,70,cyan)
    }
  }
  for(let k=y;k<270;k+=29){
    rect(c,x-4,k,w+8,5,shadow);rect(c,x-4,k,w+8,1,rim)
    for(let a=5;a<w-3;a+=6){
      rect(c,x+a,k+9,3,14,shadow)
      if(r()>.36)rect(c,x+a,k+10,2,r(10)+2,far?'#ffc9848c':r()>.2?gold:cyan)
    }
  }
}
function city(place:Place,layer:number){
  const c=pen(1152),r=rand(187+layer)
  if(layer===1){
    for(let i=0;i<88;i++){
      const x=r(1152),y=141+r(74),w=7+r(36)
      rect(c,x,y,w,180,'#61407f65')
      rect(c,x+2,y-6,5,8,'#61407f65')
      for(let j=0;j<12;j++)rect(c,x+r(w),y+r(55),2,1,'#ffcf9b92')
    }
    for(let i=0;i<16;i++)tower(c,30+i*70,166+r(58),16+r(17),place,true)
  }else{
    const dark=colors[place][5]
    for(let x=-40;x<1152;x+=80){
      rect(c,x,216,80,8,dark)
      for(let a=0;a<40;a++){
        const h=43-Math.sqrt(1600-a*a)
        rect(c,x+40+a,222,1,h,dark);rect(c,x+40-a,222,1,h,dark)
      }
      rect(c,x-5,220,10,88,dark);rect(c,x,216,80,1,'#f6c69e')
      for(let j=0;j<80;j+=10)rect(c,x+j,210,1,6,dark)
      rect(c,x,210,80,1,dark)
    }
    for(const [x,y,w] of [[22,134,46],[74,181,26],[165,174,30],[267,200,21],[444,190,19],[481,147,47],[540,113,26],[630,195,54],[766,159,41],[833,129,37],[956,162,36],[1058,142,62]])tower(c,x,y,w,place,false)
  }
  rect(c,0,145,1152,161,grade(c,145,302,'#b895ea00',colors[place][3]+(layer===1?'9c':'39')))
  return c.canvas
}
export function bush(c:Pen,x:number,y:number,w:number,h:number,seed:number){
  const r=rand(seed)
  for(let j=0;j<w*1.2;j++){
    const xx=x+r(w),yy=y-r(h)
    rect(c,xx,yy,2,y-yy+3,'#19142f')
    rect(c,xx-2,yy,4,4,j%3?'#362451':'#522d67')
    rect(c,xx,yy,4,2,j%5?'#87467e':'#ffaa85')
    if(j%8===0){rect(c,xx-1,yy-3,3,3,'#ff8ba3');rect(c,xx,yy-2,2,2,'#ffe0a2')}
  }
}
export function lamp(c:Pen,x:number,y:number,h:number){
  rect(c,x-2,y-h,4,h,night);rect(c,x-1,y-h,1,h,'#8c5971')
  rect(c,x-5,y-5,10,6,night);rect(c,x-6,y-h-16,12,18,night)
  rect(c,x-8,y-h-16,16,3,'#4f3455');rect(c,x-3,y-h-19,6,3,night);rect(c,x,y-h-25,1,7,night)
  rect(c,x-4,y-h-13,8,12,gold);rect(c,x-2,y-h-12,4,10,'#fffbc2')
  glow(c,x,y-h-7,36,'#ff862284')
}
function architecture(place:Place){
  const c=pen(1152)
  for(let x=2;x<1152;x+=288){
    const wall='#211832',trim='#523965'
    if(['docks','port'].includes(place)){
      for(let k=0;k<2;k++){
        const y=34+k*31
        for(let i=0;i<288;i++)rect(c,x+i,y+Math.sin(i/288*Math.PI)*35,1,2,wall)
      }
      rect(c,x,0,11,256,wall);rect(c,x+3,0,2,251,trim)
      for(let j=10;j<=250;j+=28){
        line(c,x+7,j,x+27,j+24,wall,3);line(c,x+7,j+24,x+27,j,wall,3)
        rect(c,x+26,j,4,28,wall)
      }
      rect(c,x,0,288,17,wall);rect(c,x+5,64,4,12,gold);glow(c,x+7,68,21,'#ffad5d75')
      rect(c,x+177,0,2,103,wall);rect(c,x+205,0,2,103,wall)
      rect(c,x+159,95,62,29,wall);rect(c,x+161,95,58,2,trim)
      for(let j=166;j<220;j+=7)rect(c,x+j,101,3,19,trim)
    }else if(!['ruins','colony','garden'].includes(place)){
      rect(c,x-14,0,32,256,wall);rect(c,x+14,0,3,256,trim)
      for(let i=0;i<72;i++){
        const h=8+Math.floor(i*i/84)
        rect(c,x+88-i,0,1,h,wall);rect(c,x+200+i,0,1,h,wall)
        rect(c,x+88-i,h,1,2,trim);rect(c,x+200+i,h,1,2,trim)
      }
      for(let i=0;i<251;i+=46)rect(c,x-16,i,36,6,trim)
      rect(c,x-4,50,3,95,cyan);rect(c,x+1,50,2,95,'#5396b0')
      rect(c,x,0,288,10,wall)
      if(place==='command'||place==='vault'||place==='lab')rect(c,x+22,10,244,192,'#19154161')
    }
    if(place==='garden'||place==='command'||place==='colony'){
      for(let j=0;j<288;j+=18)rect(c,x+j,223,3,33,wall)
      rect(c,x,222,288,5,wall);rect(c,x,222,288,1,'#ffc491')
      lamp(c,x+188,256,51);bush(c,x+96,251,64,21,x*3)
    }else{
      for(let i=0;i<3;i++){
        rect(c,x+25+i*46,225,42,32,wall);rect(c,x+25+i*46,226,42,2,trim)
        rect(c,x+28+i*46,232,5,2,gold)
      }
    }
  }
  return c.canvas
}
export class Scenery {
  place?:Place
  layers:HTMLCanvasElement[]=[]
  show(c:Pen,place:Place,cam:number,t:number,title:boolean,quality:number){
    if(place!==this.place){
      this.place=place;this.layers=[sky(place),city(place,1),city(place,2),architecture(place)]
    }
    for(let i=0;i<(title?3:4);i++){
      const img=asset('backgrounds/'+place+'-'+i)??this.layers[i]
      const dx=Math.round(cam*[0,.13,.33,.68][i])%img.width
      c.drawImage(img,-dx,0)
      if(dx+576>img.width)c.drawImage(img,img.width-dx,0)
      if(!i&&quality){
        for(let n=0;n<4;n++){
          const x=(t*(6+n*2)+n*173)%656-42,y=51+n*26
          rect(c,x,y,13,2,'#49305a');rect(c,x+5,y-2,4,2,'#49305a');rect(c,x-6,y,6,1,cyan)
          rect(c,x-28,y,22,1,'#fcdaff57')
        }
      }
    }
    if(!title){
      rect(c,0,0,576,324,'#160f343b')
      if(quality===2){
        if(place==='docks')for(let n=0;n<74;n++){
          const x=(n*53+5760-t*45%576-cam*.38)%576,y=(n*79+t*148)%255
          line(c,x,y,x-2,y+7,'#abe4ff55')
        }
        if(place==='lab'||place==='command'||place==='vault')for(let n=0;n<3;n++){
          const x=112+n*288-Math.round(cam*.68)%288
          for(let y=0;y<227;y+=2)rect(c,x-y*.35,y,65+y*.32,2,'#a2ebff0d')
          rect(c,x,11,65,2,'#abe7ff98')
        }
        if(place==='ruins'||place==='port')for(let n=0;n<5;n++)glow(c,70+n*119,229+Math.sin(n+t*4)*7,50,'#ff723f6e')
      }
    }
    if(quality>0)for(let n=0;n<quality*28;n++){
      const x=(n*53+Math.sin(t+n)*11+t*7+5760-cam*.91)%576,y=289-(n*97+t*(6+n%11))%255
      rect(c,x,y,n%3?1:2,1,n%4?'#ffde94c4':'#b7fff7db')
      if(!(n%10))glow(c,x,y,6,'#ffcb8470')
    }
  }
}
