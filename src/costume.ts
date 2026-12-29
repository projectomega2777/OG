import {type Pen,pen,rect,line,disk,gold,cyan} from './paint.ts'
import {polygon,type Point} from './illustration.ts'
import {blades,type BladeKey} from './equipment.ts'
import type {Expression} from './actors.ts'

export type Pose='idle'|'walk'|'sprint'|'dodge'|'water'|'pickup'|'interact'|'strike'|'recoil'|'parry'|'hit'
export interface Motion {pose:Pose;phase:number;blade:BladeKey}
const outline='#282431',boot='#4c414b',leather='#745653',silver='#bbb7be',ivory='#f0d9b8'
export function likeness(c:Pen,name:string,expr:Expression,colors:string[]){
  const [coat,trim,hair,skin]=colors,hero=name==='NICRIS',lina=name==='Lina'
  const P=(color:string,pts:Point[])=>polygon(c,color,pts)
  // Shoulder-length three-quarter study lit by a high window on the left.
  P('#292338',[[0,64],[1,57],[12,51],[23,47],[25,40],[17,35],[14,22],[17,11],[27,5],[40,5],[49,10],[52,23],[46,38],[40,44],[41,48],[57,53],[64,60],[64,64]])
  P(coat,[[0,64],[3,56],[22,48],[38,47],[55,53],[63,61],[63,64]])
  P('#ffffff28',[[3,57],[18,51],[25,51],[19,54],[8,57],[3,62]])
  P('#232337',[[38,46],[52,52],[49,56],[45,55],[48,64],[31,64]])
  P(hero?'#6d548d':trim,[[2,60],[7,55],[20,50],[24,47],[39,47],[34,54],[18,58],[7,64],[1,64]])
  P(hero?'#8f73ac':'#e5c294',[[7,55],[23,48],[28,47],[22,51]])
  P(skin,[[28,39],[39,36],[38,46],[34,50],[28,51],[25,47]])
  P('#88565a',[[28,40],[39,35],[37,43],[30,47],[25,47]])
  // A continuous jawline, cheek planes, ear, temples and nose bridge.
  P(hair,[[15,27],[14,16],[20,10],[32,6],[42,8],[48,13],[50,22],[46,31],[42,40],[29,43],[22,38],[17,36]])
  P(skin,[[23,19],[32,13],[43,15],[47,20],[46,27],[49,31],[46,32],[44,38],[37,43],[32,44],[26,40],[22,33],[19,29]])
  P('#f0af86',[[27,19],[34,16],[40,17],[39,22],[33,23],[30,27],[25,27],[23,25]])
  P('#e5a17d',[[26,31],[32,29],[38,29],[37,34],[32,37],[28,35]])
  P('#92555a',[[41,19],[44,19],[46,24],[44,26],[46,30],[43,32],[41,31],[42,29],[41,25]])
  line(c,42,26,45,30,'#f3b590');rect(c,43,32,3,1,'#91545a')
  P('#a46960',[[25,35],[31,39],[37,40],[42,38],[38,42],[32,43],[27,40]])
  P(skin,[[18,25],[23,26],[24,32],[22,34],[19,32],[17,28]])
  line(c,19,27,22,29,'#96545b');rect(c,20,32,2,2,gold)
  const quiet=expr==='quiet',brow=expr==='worried'?-1:expr==='determined'?1:0
  P('#513842',[[26,23+brow],[31,21],[36,22-brow],[36,23],[31,23],[27,25]])
  line(c,42,22,46,22+brow,'#573b42')
  line(c,28,26,35,25,outline);line(c,42,25,46,25,outline)
  if(!quiet){rect(c,29,26,6,2,ivory);rect(c,32,25,2,3,'#535048');rect(c,32,25,1,1,'#ffefd2');rect(c,43,25,2,2,'#35303e')}
  line(c,35,36,41,35+(expr==='worried'?1:0),'#8f5358')
  if(expr==='warm')rect(c,34,35,1,1,'#8f5358')
  rect(c,37,37,3,1,'#e9a486')
  // Hair masses are interlocking curved locks; value changes describe their direction.
  P(hair,[[12,27],[14,18],[12,19],[17,11],[15,11],[23,6],[34,3],[45,6],[50,11],[52,17],[47,21],[42,17],[39,16],[34,22],[34,18],[28,23],[29,18],[24,22],[23,28],[20,25],[18,26],[19,35],[14,32],[16,28]])
  P(lina?'#c17559':'#ffffff25',[[15,18],[19,11],[28,7],[36,6],[27,10],[24,14],[26,10],[20,14]])
  P(lina?'#db966e':'#ffffff20',[[33,6],[40,6],[47,10],[49,15],[45,12],[39,10],[36,13]])
  if(hero){
    P('#b5b1c3',[[31,5],[37,5],[42,8],[43,12],[40,17],[39,19],[40,12],[38,9],[39,13],[36,16],[37,11],[35,8]])
    line(c,35,6,40,9,'#e5dedb')
    P('#474056',[[18,34],[22,37],[25,41],[25,45],[18,40],[18,43],[15,37]])
    P(trim,[[16,49],[22,43],[27,47],[36,47],[39,45],[38,50],[23,53]])
    line(c,7,59,18,54,'#b7a1c4');disk(c,22,52,2,gold);rect(c,22,51,1,2,ivory)
    line(c,34,55,27,64,leather,3)
  }else if(lina||name==='Ivara'){
    for(let i=0;i<6;i++){const x=15+Math.sin(i)*2,y=29+i*3;disk(c,x,y,4-i*.32,hair);line(c,x-2,y-1,x,y-2,lina?'#d58a66':silver)}
    rect(c,13,43,5,2,trim)
    if(lina){P('#d6bea2',[[24,52],[28,55],[41,51],[42,64],[20,64]]);line(c,25,51,27,56,ivory)}
  }else if(name==='Rook'||name==='Sol'){
    for(const x of [27,41]){rect(c,x,23,9,5,outline);rect(c,x+1,24,6,3,'#78969b');rect(c,x+2,24,3,1,'#cde5d4')}
    line(c,35,24,41,24,outline)
  }else if(['Bram','Sera','Dock operator','Tala','Nera','Vey'].includes(name)){
    const hat=name==='Bram'?'#e2d7c2':trim
    P(hat,[[15,17],[16,9],[21,5],[31,3],[42,5],[46,10],[49,15],[47,17],[35,13],[23,14]])
    line(c,16,17,34,13,'#745764',2);line(c,35,13,50,16,'#b69a86',2)
  }else if(name==='Jan'){
    P('#cec2b2',[[32,34],[38,33],[42,34],[43,35],[37,35],[33,36]])
    line(c,30,54,35,58,gold);rect(c,36,58,2,2,gold)
  }
}

const frames=new Map<string,HTMLCanvasElement>()
export function figure(c:Pen,name:string,colors:string[],x:number,y:number,a:number,m:Motion){
  const direction=(Math.round(a/(Math.PI/4))+8)%8
  const key=[name,colors[0],direction,m.pose,m.phase,m.blade].join('/')
  let img=frames.get(key)
  if(!img){
    const v=pen(80,75);v.translate(40,61)
    const rad=direction*Math.PI/4,hand=Math.cos(rad)<-.2?-1:1
    v.scale(hand,1);paintBody(v,name,colors,Math.abs(Math.cos(rad)),Math.round(Math.sin(rad)*10)/10,m)
    img=v.canvas;if(frames.size>=1600)frames.clear();frames.set(key,img)
  }
  c.drawImage(img,Math.round(x)-40,Math.round(y)-61)
}
function paintBody(c:Pen,name:string,colors:string[],side:number,dy:number,m:Motion){
  const [cloth,trim,hair,skin]=colors,{phase,pose}=m,hero=name==='NICRIS',lina=name==='Lina'
  const north=dy<-.3,walk=pose==='walk'||pose==='sprint',low=pose==='dodge'||pose==='pickup'||pose==='water'
  const cycle=[0,.65,1,.6,0,-.65,-1,-.6][phase],breathe=phase>=4?1:0
  const bend=low?4+Math.round(2*Math.sin(phase*Math.PI/7)):pose==='hit'?2:0
  const lean=low?3:pose==='recoil'&&phase<3?-2:0,wide=1-side*.48
  const P=(col:string,pts:Point[])=>polygon(c,col,pts)
  const limb=(a:Point,b:Point,d:Point,col:string)=>{
    line(c,...a,...b,outline,4);line(c,...b,...d,outline,4)
    line(c,a[0],a[1],b[0],b[1],col,3);line(c,b[0],b[1],d[0],d[1],col,2)
  }
  disk(c,0,-1,9,'#21203070',.32)
  for(const d of [-1,1]){
    const stride=walk?cycle*d*(pose==='sprint'?5:3):0,x=d*3*wide
    const knee:Point=[x+side*stride*.5+(low?2:0),-9+bend*.4+stride*dy*.45]
    const sole:Point=[x+side*stride,-3+dy*stride*.65-Math.max(0,stride)*.55]
    limb([x,-16+bend],knee,sole,d<0?'#494452':'#605765')
    line(c,knee[0],knee[1]+1,sole[0],sole[1],boot,3)
    line(c,sole[0]-1,sole[1]+2,sole[0]+2+side*2,sole[1]+2,outline,2)
    rect(c,sole[0],sole[1]+1,3,1,'#9c8580')
  }
  c.save();c.translate(lean,bend-(walk?Math.round(Math.abs(cycle)):breathe))
  const tail=walk?cycle*2:breathe
  if(hero||name==='Ivara'){
    P('#443751',[[-6,-29],[3,-27],[1,-18],[-3-tail,-8],[-8-tail,-11],[-12-tail,-9],[-9,-17]])
    P('#765991',[[-6,-28],[-3,-26],[-5,-19],[-10-tail,-11],[-8,-19]])
    line(c,-11-tail,-11,-6-tail,-13,'#a78eb0')
  }
  P(outline,[[-6,-30],[3,-31],[7,-28],[5,-19],[7,-11],[3,-9],[0,-12],[-5,-10],[-7,-13],[-5,-20],[-8,-26]])
  P(cloth,[[-6,-28],[3,-29],[6,-27],[3,-19],[6,-12],[2,-11],[-1,-14],[-5,-12],[-3,-20]])
  P('#ffffff24',[[-5,-28],[-1,-29],[0,-21],[-2,-17],[-5,-14],[-4,-20]])
  line(c,-4,-19,5,-20,leather,2);rect(c,1,-20,2,2,gold)
  if(!north){line(c,-4,-28,4,-20,lina?'#ded0b5':leather,2);rect(c,1,-24,2,1,gold)}
  if(lina||name==='Bram')P('#d9c4a6',[[-3,-23],[3,-23],[4,-13],[-4,-12]])
  if(north&&hero){P('#6f558b',[[-6,-29],[5,-28],[2,-17],[-4,-11],[-7,-13],[-4,-20]]);line(c,-4,-27,2,-26,'#b89dbe')}
  const metal=name==='Ivara'||name==='Vey'?gold:hero?silver:trim
  // Arms carry a discrete shoulder, elbow, cuff and hand on the same foot anchor.
  for(const d of [-1,1]){
    const shoulder:Point=[d*5*wide,-28],elbow:Point=[d*7*wide,-23],palm:Point=[d*6*wide,-18]
    if(walk){elbow[0]-=side*d*cycle*2;palm[0]-=side*d*cycle*4;palm[1]+=dy*d*cycle*2}
    const swing=m.blade==='pike'?0:(phase/7-.38)*(m.blade==='tonfa'?2.7:2)
    if((pose==='strike'||pose==='parry'||pose==='recoil')&&(d===1||m.blade==='tonfa'||pose==='parry')){
      const angle=Math.atan2(dy,side)+(pose==='strike'?swing:pose==='parry'?-.65:0)
      const length=pose==='recoil'?11-(phase<2?3:0):pose==='parry'?7:7+Math.sin(phase/7*Math.PI)*4
      palm[0]=Math.cos(angle)*length+d*2;palm[1]=-24+Math.sin(angle)*length
      elbow[0]=(palm[0]+d*6)/2-2;elbow[1]=palm[1]+2
      const len=pose==='recoil'?7:m.blade==='pike'?22:m.blade==='tonfa'?8:15
      const tip:Point=[palm[0]+Math.cos(angle)*len,palm[1]+Math.sin(angle)*len]
      line(c,...palm,...tip,outline,4);line(c,...palm,...tip,pose==='recoil'?silver:blades[m.blade].color,2)
      if(pose==='recoil'&&phase===0){disk(c,...tip,4,'#f4cca1',.7);disk(c,...tip,2,'#edfff5')}
    }else if(d===1&&(pose==='water'||pose==='interact'||pose==='pickup')){
      palm[0]=11;palm[1]=pose==='pickup'?-12:-20+breathe;elbow[0]=8
      if(pose==='water'){
        P('#75a7a1',[[9,-20],[15,-20],[18,-17],[20,-18],[21,-17],[17,-14],[9,-15]])
        for(let k=0;k<3;k++)rect(c,20+k, -15+k*3+(phase%3),1,2,'#abe0d9')
      }
    }else if(low){palm[0]+=3;palm[1]-=2}
    limb(shoulder,elbow,palm,cloth);line(c,shoulder[0]-1,shoulder[1],shoulder[0]+2,shoulder[1]+1,metal,2)
    rect(c,palm[0],palm[1],3,3,skin)
    if(d<0&&hero){rect(c,palm[0],palm[1]-2,3,2,'#42999f');rect(c,palm[0]+1,palm[1]-2,2,1,cyan)}
  }
  c.translate(side*1.2,0)
  P(hair,[[-6,-35],[-5,-40],[-1,-43],[4,-42],[7,-39],[7,-33],[5,-29],[0,-28],[-5,-30]])
  if(!north){
    P(skin,[[-4,-36],[3,-39],[6,-36],[6,-33],[7,-32],[5,-31],[4,-29],[0,-28],[-3,-30]])
    P('#e4a27c',[[-3,-35],[1,-36],[3,-34],[2,-32],[-2,-32]])
    rect(c,2+side*2,-34,2,2,outline);rect(c,2+side*2,-34,1,1,ivory)
    if(side<.4)rect(c,-3,-34,2,1,outline)
    rect(c,3,-30,2,1,'#985c59')
  }
  P(hair,[[-7,-34],[-6,-39],[-8,-38],[-4,-42],[1,-44],[6,-42],[8,-39],[7,-36],[4,-38],[2,-35],[2,-38],[-2,-34],[-3,-32],[-4,-35],[-5,-30]])
  line(c,-5,-39,0,-42,'#ffffff37',2)
  if(hero){line(c,1,-42,4,-40,'#e3dcda',2);line(c,4,-40,3,-37,'#b9b7c9');line(c,-4,-29,1,-28,trim,2)}
  if(lina||name==='Ivara'){for(let j=0;j<4;j++)disk(c,-5+Math.sin(j+tail*.3),-35+j*3,2,hair);rect(c,-6,-26,3,2,gold)}
  if(['Rook','Sol'].includes(name)&&!north){rect(c,-3,-35,10,3,outline);rect(c,0,-35,5,1,'#a4c1c2')}
  if(['Bram','Tala','Vey','Sera','Nera','Dock operator'].includes(name)){
    const col=name==='Bram'?ivory:trim
    P(col,[[-6,-38],[-5,-42],[-2,-44],[4,-43],[6,-40],[8,-38],[4,-38],[0,-39]])
    line(c,-5,-39,7,-38,leather)
  }
  c.restore()
}
