import {stroke} from './combatMotion.ts'
import {type Pen,pen,rect,line,disk,glow,gold,cyan,ice} from './paint.ts'
import {polygon,type Point} from './illustration.ts'
import {blades,type MeleeKey} from './equipment.ts'
import {getIdentity,type FaceShape,type IdleAction} from './characterStyle.ts'
import type {Expression} from './actors.ts'

export type Pose='idle'|'walk'|'sprint'|'dodge'|'water'|'pickup'|'interact'|'strike'|'recoil'|'parry'|'hit'|'stop'|'fall'|'rise'
export interface Motion {
  pose:Pose; phase:number; blade:MeleeKey; sidearm?:boolean
  reverse?:boolean; blink?:boolean; sway?:number; squash?:number; lean?:number
  occ?:IdleAction; occStep?:number; greet?:number; variant?:number
  victory?:number; breath?:number; look?:number; twist?:number
}

// Cohesive deep plum-charcoal ink outline inspired by handcrafted indie action-RPG sprites
// (original OG palette and silhouettes, zero borrowed designs).
const ink='#1c172b',boot='#3a3144',leather='#6e4e4a',silver='#d0cad6',ivory='#f6e6cf'
const shadeSkin=(skin:string)=>skin==='#d68b62'?'#b56947':skin==='#8b4d39'?'#633428':skin==='#9e624d'?'#784536':skin==='#a26047'?'#7c4331':'#945443'

// Clean, appealing, expressive 64x64 three-quarter pixel portraits.
// Balanced round-jaw proportions, crisp large eyes, subtle nose, readable expression, clean hair masses.
export function likeness(c:Pen,name:string,expr:Expression,colors:string[],variant=0){
  const id=getIdentity(name,variant)
  const [coat,trim,hair,skin]=colors
  const hero=name==='NICRIS',lina=name==='Lina',ivara=name==='Ivara'
  const jan=name==='Jan',rook=name==='Rook',sol=name==='Sol',sera=name==='Sera'
  const bram=name==='Bram',tala=name==='Tala',nera=name==='Nera',vey=name==='Vey'
  const miller=name==='Miller',gardener=name==='Gardener',innkeeper=name==='Innkeeper'
  const carpenter=name==='Carpenter',guard=name==='Guard',artisan=name==='Artisan'
  const shadow=shadeSkin(skin),hiSkin=hero||lina||bram?'#e6a686':'#d49574'
  const P=(col:string,pts:Point[])=>polygon(c,col,pts)
  const quiet=expr==='quiet',alert=expr==='alert',worried=expr==='worried',det=expr==='determined',warm=expr==='warm'
  const sw=id.shoulder,bl=id.belly
  const shL=Math.round(Math.max(1,13-(sw-1)*18)),shR=Math.round(Math.min(62,52+(sw-1)*18))
  const waistL=Math.round(Math.max(0,4-(sw-1)*10-bl*14)),waistR=Math.round(Math.min(64,60+(sw-1)*10+bl*14))

  // Distinct outer silhouette per build/shoulder width
  P(ink,[[Math.max(0,waistL-2),64],[waistL,56],[shL-1,49],[22,45],[22,39],[14,32],[13,20],[18,9],[32,4],[46,9],[51,21],[49,33],[42,41],[42,45],[shR+1,50],[waistR+2,57],[Math.min(64,waistR+2),64]])
  // Coat / torso silhouette
  P(coat,[[waistL+1,64],[waistL+2,57],[shL,50],[25,46],[41,46],[shR,51],[waistR,58],[waistR,64]])
  P('#ffffff1e',[[waistL+2,57],[shL+1,50],[24,48],[20,53],[10,58],[waistL+3,64]])
  P('#18132648',[[40,46],[shR,51],[waistR,58],[waistR,64],[38,64]])
  // Distinctive collar / scarf / cape wrap
  if(hero){
    P('#5e4386',[[3,64],[6,55],[19,47],[29,47],[41,47],[38,54],[22,59],[9,64]])
    P('#9472c9',[[6,55],[19,47],[26,47],[19,53],[10,58]])
    P('#b9a0e6',[[8,54],[18,48],[22,49],[14,54]])
    // Silver envoy clasp + strap
    line(c,35,51,29,64,leather,3)
    rect(c,34,50,3,3,silver);rect(c,35,50,1,1,ivory)
    disk(c,21,51,3,gold);rect(c,20,50,2,2,'#fff2c2')
    // Subtle cyan Iris collar pin glint
    rect(c,14,57,3,3,'#2f8394');rect(c,15,58,2,2,cyan)
  }else if(lina){
    P('#d4bdd6',[[8,54],[20,47],[42,47],[49,54],[46,64],[14,64]])
    P('#8d65b8',[[14,50],[23,46],[39,46],[44,51],[33,57],[20,54]])
    rect(c,26,51,3,3,gold)
  }else if(ivara){
    P('#2b2740',[[4,64],[7,53],[21,46],[43,46],[54,53],[58,64]])
    P(trim,[[8,54],[20,47],[42,47],[50,53],[46,56],[33,51],[14,56]])
    for(const x of [16,44]){rect(c,x,52,4,2,gold);rect(c,x+1,52,2,1,ivory)}
  }else if(bram){
    P('#eee4d2',[[14,52],[46,52],[52,64],[10,64]])
    line(c,18,52,22,64,'#c9b8a0',2);line(c,42,52,38,64,'#c9b8a0',2)
  }else if(tala){
    P(trim,[[6,56],[19,47],[43,47],[53,55],[49,64],[12,64]])
    for(let x=14;x<48;x+=6)rect(c,x,56,3,2,'#fff0cc88')
  }else if(nera){
    P(trim,[[6,56],[20,47],[43,47],[52,55],[47,64],[12,64]])
    line(c,38,49,26,64,leather,3);rect(c,32,54,3,3,cyan)
  }else if(vey){
    P('#282e44',[[4,64],[7,52],[22,46],[42,46],[55,53],[58,64]])
    line(c,14,51,48,51,trim,2);disk(c,32,53,2,gold)
  }else if(miller){
    P('#d8ccb8',[[10,54],[22,47],[42,47],[52,54],[48,64],[14,64]])
    P(trim,[[18,48],[32,55],[44,48],[38,59],[25,59]])
  }else if(gardener){
    P('#3d5e42',[[8,56],[20,47],[44,47],[54,56],[52,64],[10,64]])
    P('#d8c49e',[[20,52],[44,52],[48,64],[16,64]]);rect(c,28,56,4,4,cyan)
  }else if(innkeeper){
    P('#f0e5d4',[[8,55],[20,47],[42,47],[52,55],[50,64],[12,64]])
    P(coat,[[12,50],[24,49],[28,64],[10,64]]);P(coat,[[38,49],[50,50],[52,64],[36,64]])
    rect(c,30,57,4,4,gold)
  }else if(carpenter){
    P('#7f563a',[[12,54],[22,47],[42,47],[52,54],[48,64],[14,64]])
    line(c,18,50,42,64,trim,3);rect(c,22,58,5,4,'#cfd2de')
  }else if(guard){
    P('#2c334a',[[4,64],[7,52],[20,46],[44,46],[55,53],[58,64]])
    P(trim,[[10,52],[22,47],[42,47],[52,52],[44,56],[20,56]])
    for(const x of [14,44])rect(c,x,51,6,3,silver)
  }else if(artisan){
    P(trim,[[12,56],[22,47],[42,47],[50,56],[40,59],[24,59]])
    line(c,24,49,38,63,gold,2)
  }else if(sol){
    P('#e4e6f2',[[6,56],[20,47],[43,47],[54,55],[52,64],[10,64]])
    P(trim,[[18,48],[26,47],[38,48],[34,55],[21,54]])
  }else{
    P(trim,[[8,55],[20,47],[41,47],[48,54],[43,57],[22,57]])
    if(jan){line(c,29,51,36,56,gold);rect(c,36,56,2,2,gold)}
  }

  // Neck with soft cast chin shadow
  P(skin,[[26,39],[39,39],[39,49],[32,52],[25,49]])
  P(shadow,[[26,39],[39,39],[39,44],[31,46],[25,43]])

  // Back hair layer (behind head & shoulders)
  if(lina||ivara){
    P(hair,[[14,22],[13,39],[18,48],[23,46],[21,30]])
    P(hair,[[45,22],[49,38],[44,47],[40,44],[42,29]])
  }else if(hero){
    P(hair,[[14,24],[14,36],[19,40],[24,38],[22,25]])
  }else{
    P(hair,[[15,24],[15,34],[22,36],[22,24]])
  }

  // Distinct sculpted face polygon per FaceShape (no more cloned heads!)
  const faceOuter:Record<FaceShape,Point[]>={
    oval:[[19,21],[21,13],[32,9],[44,12],[49,21],[49,31],[44,39],[36,43],[28,42],[22,37],[19,30]],
    angular:[[19,20],[22,12],[32,9],[44,12],[48,20],[47,30],[42,38],[35,44],[29,43],[22,36],[19,29]],
    heart:[[18,20],[21,12],[32,9],[44,12],[49,20],[47,29],[42,36],[35,42],[29,41],[22,35],[18,28]],
    round:[[17,22],[20,13],[32,9],[45,13],[50,22],[50,33],[44,40],[36,43],[27,42],[20,37],[17,31]],
    square:[[18,20],[20,12],[32,9],[45,12],[49,20],[49,33],[46,41],[38,43],[26,43],[20,38],[18,31]],
    long:[[20,20],[22,11],[32,8],[43,11],[47,20],[47,32],[43,41],[36,45],[29,44],[23,38],[20,30]],
    elder:[[17,22],[20,13],[32,9],[45,13],[50,23],[50,34],[45,41],[36,44],[27,43],[20,38],[17,32]]
  }
  const fPts=faceOuter[id.face]
  P(ink,fPts)
  P(skin,fPts.map(([px,py])=>[Math.round(33+(px-33)*.93),Math.round(26+(py-26)*.93)]))
  // Warm cheek/brow light plane & subtle left ear
  P(hiSkin,[[23,18],[32,14],[41,16],[44,21],[41,24],[31,24],[24,22]])
  P(shadow,[[22,32],[28,39],[36,41],[43,38],[39,41],[30,42],[23,37]])
  P(skin,[[17,26],[21,25],[22,32],[19,33],[17,30]])
  line(c,18,27,20,30,shadow);if(hero||lina||tala)rect(c,19,32,2,2,gold)
  // Soft rosy cheek accents, freckles & age marks
  if(warm||lina||hero||tala||id.age==='young'){rect(c,26,31,4,2,'#e88b8744');rect(c,43,31,3,2,'#e88b8744')}
  if(id.freckles){rect(c,25,31,1,1,'#8c4a38aa');rect(c,28,32,1,1,'#8c4a38aa');rect(c,43,31,1,1,'#8c4a38aa')}
  if(id.wrinkles){line(c,24,33,26,35,'#75423888');line(c,45,32,46,35,'#75423888');line(c,28,17,39,17,'#75423855')}
  if(id.scar){line(c,25,28,29,37,'#ecc0aecc',2);line(c,26,28,29,37,'#8e3646cc',1.5)}
  if(id.stubble){for(let sx=24;sx<=44;sx+=3)for(let sy=36;sy<=40;sy+=2)rect(c,sx,sy,1,1,'#3a282c55')}

  // Distinct eye heights, widths, shapes & brow geometry per character!
  const eyeY=id.face==='long'?25:id.eyes==='wide'?26:id.face==='elder'?27:26
  const ehBase=id.eyes==='wide'?6:id.eyes==='narrow'||id.eyes==='squint'?3:id.eyes==='stern'||id.eyes==='tired'?4:5
  const browShift=worried?-1:det?1:alert?-1:0
  const eyeCol=id.iris
  const drawEye=(ex:number,ew:number,far:boolean)=>{
    if(quiet){line(c,ex,eyeY+1,ex+ew,eyeY+1,ink,2);return}
    const eh=alert?Math.min(6,ehBase+1):det?Math.max(3,ehBase-1):ehBase
    rect(c,ex,eyeY-1,ew,eh,ink)
    rect(c,ex+1,eyeY,ew-2,Math.max(2,eh-1),ivory)
    rect(c,ex+(far?1:2),eyeY,Math.max(2,ew-4),Math.max(2,eh-1),eyeCol)
    rect(c,ex+(far?2:3),eyeY+1,Math.max(1,ew-6),Math.max(1,eh-2),ink)
    rect(c,ex+1,eyeY,1,Math.min(2,eh-1),'#fffdf8')
    if(id.eyes==='tired'||id.eyes==='stern')rect(c,ex,eyeY-1,ew,2,ink)
    if(id.eyes==='sharp')rect(c,ex,eyeY-1,ew,1,ink)
  }
  drawEye(26,id.eyes==='wide'?8:7,false)
  drawEye(40,id.eyes==='wide'?7:6,true)
  // Distinct eyebrow shape
  const bc=jan?'#e8dfd2':ink
  const bw=id.brows==='bushy'||id.brows==='heavy'?3:id.brows==='soft'?1:2
  if(id.brows==='angled'){
    line(c,25,21+browShift,33,23-browShift,bc,bw);line(c,40,23-browShift,46,20+browShift,bc,bw)
  }else if(id.brows==='arched'){
    line(c,25,22,29,20,bc,bw);line(c,29,20,33,21,bc,bw);line(c,40,21,43,20,bc,bw);line(c,43,20,46,22,bc,bw)
  }else if(id.brows==='flat'){
    line(c,25,22+browShift,34,22+browShift,bc,bw);line(c,39,22+browShift,46,22+browShift,bc,bw)
  }else{
    line(c,26,22+browShift,33,21-browShift,bc,bw);line(c,40,21-browShift,46,22+browShift,bc,bw)
  }
  // Clean spectacles / goggles for Rook / Sol / Scholar
  if(rook||sol||name==='Scholar'){
    for(const [x,w] of [[25,10],[39,8]] as const){
      rect(c,x,eyeY-2,w,7,ink);rect(c,x+1,eyeY-1,w-2,5,'#78a7b444')
      line(c,x+1,eyeY-1,x+3,eyeY-1,'#e6fbff88')
    }
    line(c,35,eyeY,39,eyeY,ink,2)
  }
  // Nose proportioned by face type
  if(id.face==='square'||id.face==='elder')rect(c,37,30,3,2,shadow)
  else rect(c,38,31,2,1,shadow)
  rect(c,37,30,1,1,hiSkin)
  // Expressive mouth
  if(warm){
    line(c,32,35,38,35,'#7b4248',1);rect(c,31,34,1,1,'#7b4248');rect(c,39,34,1,1,'#7b4248')
  }else if(alert){
    rect(c,34,34,4,3,'#6b3540');rect(c,35,35,2,1,'#e8b8a8')
  }else if(worried){
    line(c,32,36,38,35,'#7b4248',1);rect(c,38,36,1,1,'#7b4248')
  }else if(det){
    line(c,32,35,39,35,'#7b4248',2)
  }else{
    line(c,33,35,38,35,'#7b4248',1)
  }
  if(jan)P('#e2d7c8',[[28,33],[35,31],[41,33],[43,36],[36,34],[27,36]])
  else if(bram)P('#6e5042',[[29,33],[35,32],[40,33],[41,35],[36,34],[28,35]])

  // Sculpted front hair bangs & signature headpieces
  P(ink,[[13,26],[13,15],[20,7],[32,3],[45,6],[51,14],[52,23],[47,20],[42,16],[36,18],[30,15],[23,19],[19,25],[15,30]])
  P(hair,[[14,25],[14,16],[21,8],[32,4],[44,7],[50,14],[50,21],[46,18],[41,15],[35,17],[30,14],[23,18],[19,24],[16,28]])
  // Glossy hair curve highlight
  P(lina?'#d68462':'#ffffff28',[[18,14],[24,9],[34,7],[41,9],[34,10],[25,13]])
  if(hero){
    // Iconic pale silver-cream streak sweeping cleanly across NICRIS's dark fringe!
    P('#dad4e4',[[31,5],[37,6],[41,11],[38,18],[35,16],[36,11],[32,9]])
    line(c,33,6,39,10,'#f7f3f0',2)
  }else if(lina){
    // Braided auburn side tail with violet hair tie
    for(let i=0;i<5;i++){disk(c,15+Math.sin(i)*1.5,31+i*4,4-i*.25,hair);line(c,13,30+i*4,16,29+i*4,'#e09a72')}
    rect(c,12,43,6,3,trim)
  }else if(ivara){
    // High braided bun + commander gold clip
    disk(c,32,5,6,ink);disk(c,32,5,4.5,hair);line(c,29,4,35,4,gold,2)
  }else if(bram){
    // Fluffy crisp baker toque
    P(ink,[[15,17],[14,9],[20,3],[32,2],[43,3],[48,9],[47,17]])
    P('#f4ead9',[[16,16],[16,10],[21,5],[32,3],[42,5],[46,10],[46,16]])
    rect(c,16,14,30,3,'#e0d1ba');line(c,22,7,22,13,'#d3c2ab');line(c,32,5,32,13,'#d3c2ab');line(c,41,7,41,13,'#d3c2ab')
  }else if(tala){
    // Warm patterned market headscarf
    P(ink,[[14,22],[14,12],[22,5],[34,4],[46,8],[50,16],[44,17],[32,11],[20,16]])
    P('#d47f5d',[[15,21],[15,13],[22,6],[34,5],[45,9],[49,15],[42,16],[32,10],[20,15]])
    line(c,18,13,44,12,gold,2)
  }else if(nera){
    // Courier peaked cap with cyan comms band
    P(ink,[[14,18],[15,9],[25,4],[40,5],[48,11],[52,16],[35,15],[18,17]])
    P('#2b5268',[[15,16],[16,10],[25,6],[40,6],[47,11],[49,14],[34,13],[18,15]])
    line(c,17,14,48,14,cyan,2)
  }else if(sera){
    // Mechanic bandana & forehead goggles
    P(ink,[[14,18],[16,10],[28,6],[44,8],[49,15],[34,13],[18,16]])
    P('#b85340',[[15,17],[17,11],[28,7],[43,9],[48,14],[34,12],[18,15]])
    for(const x of [22,36]){rect(c,x,9,10,6,ink);rect(c,x+1,10,8,4,'#8feae6');rect(c,x+2,10,3,2,'#ffffffcc')}
  }else if(vey){
    // Watchman slate cap with amber badge
    P(ink,[[13,18],[15,9],[26,4],[42,6],[50,13],[53,16],[32,14],[15,17]])
    P('#343c56',[[15,16],[17,10],[26,6],[41,7],[48,13],[32,12],[17,15]])
    disk(c,33,10,2.5,gold)
  }else if(miller||gardener){
    // Wide woven straw sunhat / mill cap with ribbon band
    P(ink,[[9,18],[16,12],[22,5],[42,5],[48,12],[55,18],[32,20]])
    P('#e0be7c',[[11,17],[18,12],[23,7],[41,7],[46,12],[53,17],[32,18]])
    line(c,18,13,46,13,miller?'#c85a4a':'#4d8e5f',3)
  }else if(guard){
    // Crested iron helm with brass brow band
    P(ink,[[14,20],[15,10],[24,4],[40,4],[49,10],[50,20],[44,17],[20,17]])
    P('#4c5773',[[16,18],[17,11],[25,6],[39,6],[47,11],[48,18],[44,15],[20,15]])
    line(c,17,15,47,15,gold,2);rect(c,30,1,4,6,trim)
  }else if(carpenter){
    // Rolled artisan headband & leather brow strap
    P('#b85d40',[[15,18],[18,13],[44,13],[49,18],[44,19],[18,19]])
    rect(c,36,14,6,3,gold)
  }else if(artisan){
    // Brass-rimmed workshop monocle/spectacles
    rect(c,39,eyeY-2,8,7,ink);rect(c,40,eyeY-1,6,5,'#8feae644');rect(c,41,eyeY-1,2,2,'#ffffffcc')
  }else if(name==='Porter'){
    // Olive-sage porter cap with brass buckle
    P(ink,[[14,18],[16,9],[26,4],[40,4],[48,10],[52,16],[34,15],[18,17]])
    P('#456557',[[16,16],[17,10],[26,6],[39,6],[47,11],[49,14],[34,13],[18,15]])
    line(c,17,14,47,14,'#83a466',2);rect(c,38,10,4,3,gold)
  }else if(name==='Ranger'){
    // Slate-indigo ranger cap with vertical plume trim
    P(ink,[[13,18],[15,8],[25,3],[41,3],[49,9],[53,16],[32,14],[15,17]])
    P('#495570',[[15,16],[16,10],[26,5],[40,5],[48,10],[50,14],[32,12],[17,15]])
    line(c,32,5,32,13,trim,2);rect(c,22,8,4,3,ivory)
  }else if(name==='Florist'){
    // Warm cream floral blossom hairpin
    disk(c,19,17,4.5,'#fdf0d1');disk(c,19,17,2,gold)
  }
}

// Crisp cached 8-directional character sprites (~42% head-to-body charming heroic ratio!).
// Anchor point stays locked at exact ground contact (40, 62) in an 80x76 frame.
const frames=new Map<string,HTMLCanvasElement>()
export function figure(c:Pen,name:string,colors:string[],x:number,y:number,a:number,m:Motion){
  const id=getIdentity(name,m.variant||0)
  const direction=(Math.round(a/(Math.PI/4))+8)%8
  const swayStep=Math.round((m.sway||0)*5)
  const sqStep=Math.round((m.squash||0)*10)
  const leanStep=Math.round((m.lean||0)*3)
  const oStep=m.occ&&m.occ!=='breath'?m.occ+(m.occStep||0):''
  const gFlag=m.greet?1:0
  const vFlag=m.victory?1:0
  const bStep=m.breath?Math.round(m.breath):0
  const lStep=m.look?Math.round(m.look*2):0
  const key=[name,colors[0],m.variant||0,direction,m.pose,m.phase,m.blade,m.sidearm?1:0,m.reverse?1:0,m.blink?1:0,swayStep,sqStep,leanStep,oStep,gFlag,vFlag,bStep,lStep].join('/')
  let img=frames.get(key)
  if(!img){
    const v=pen(80,82);v.translate(40,68)
    const rad=direction*Math.PI/4,cos=Math.cos(rad),sin=Math.sin(rad)
    const hand=cos<-.2?-1:1
    const sx=(1+(sqStep*.015))*((id.shoulder+id.belly*.35)*.45+.55)
    const sy=(1-(sqStep*.015))*id.height
    v.scale(hand*sx,sy)
    paintCompactCharacter(v,name,colors,Math.abs(cos),Math.round(sin*10)/10,m,swayStep/5,leanStep/3,id)
    img=v.canvas;if(frames.size>=3200)frames.clear();frames.set(key,img)
  }
  c.drawImage(img,Math.round(x)-40,Math.round(y)-68)
}

function paintCompactCharacter(
  c:Pen,name:string,colors:string[],side:number,dy:number,m:Motion,sway:number,lean:number,id=getIdentity(name,m.variant||0)
){
  const [cloth,trim,hair,skin]=colors
  const hero=name==='NICRIS',lina=name==='Lina',ivara=name==='Ivara',bram=name==='Bram'
  const tala=name==='Tala',nera=name==='Nera',vey=name==='Vey',sera=name==='Sera',sol=name==='Sol',rook=name==='Rook',jan=name==='Jan'
  const miller=name==='Miller',gardener=name==='Gardener',innkeeper=name==='Innkeeper'
  const carpenter=name==='Carpenter',guard=name==='Guard',artisan=name==='Artisan'
  const {phase,pose}=m
  const north=dy<-.35,walk=pose==='walk'||pose==='sprint',low=pose==='dodge'||pose==='pickup'||pose==='water',stopping=pose==='stop'
  const cycle=[0,.7,1,.65,0,-.7,-1,-.65][phase]
  const bounce=walk?Math.round(Math.abs(cycle)*1.8*id.bounce):phase>=4&&phase<=6?1:0
  const breathY=!walk&&m.breath?Math.round(m.breath*.6):0
  const prone=pose==='fall'||pose==='rise'
  const thrust=pose==='strike'?[-2,2,4,4,3,2,1,-1][phase]:0
  const kick=pose==='recoil'?[3,4,3,2,1,0,0,0][phase]:0
  const flinch=pose==='hit'?[2,4,5,4,3,2,1,0][phase]:0
  const bend=prone?4:pose==='dodge'?6:low?3.5:stopping?1.5:pose==='parry'?3:Math.max(0,thrust*.6,flinch*.45)
  const stoopX=Math.round(id.stoop*9)
  const tilt=low?4:stopping?-1.2:stoopX+lean*1.5+thrust-kick-flinch
  const wide=1-side*.42
  const capeDrag=(pose==='dodge'?7:Math.abs(thrust)+flinch)+Math.abs(sway)*4+(walk?cycle*2.1:Math.sin(phase*.78)*1.2)
  const oStep=m.occStep||0
  const oWave=Math.sin((oStep/8)*Math.PI*2)
  const P=(col:string,pts:Point[])=>polygon(c,col,pts)
  const shadowCol='#17122668'

  // Ground contact shadow anchors character firmly to terrain
  if(!prone){disk(c,1,-1,12,'#14102466',.34);disk(c,0,-1,6,'#100b2055',.28)}

  // Compact grounded boots & legs with believable alternating planting
  for(const d of [-1,1]){
    const stride=walk?cycle*d*(pose==='sprint'?4.8:3.4):prone?d*2:pose==='dodge'?d*7:stopping?d*1.6:d*(Math.abs(thrust)+flinch*.6+kick*.5)
    const lift=walk?Math.max(0,d*cycle)*2.1:pose==='dodge'&&d<0?4:0
    const hipX=d*2.7*wide,footX=hipX+side*stride
    const footY=-1.5-lift+dy*stride*.45
    const kneeY=-6.5+bend*.4-lift*.35
    line(c,hipX-2,-11+bend,footX-2,kneeY,ink,5)
    line(c,footX-2,kneeY,footX-2,footY-1,ink,5)
    line(c,hipX-1,-11+bend,footX-1,kneeY,d<0?'#383344':'#4f485e',3)
    line(c,footX-1,kneeY,footX-1,footY,boot,3)
    rect(c,footX-1,kneeY+2,3,1,'#90716a')
    // Cute rounded boot toe
    rect(c,footX-2,footY-1,4+Math.round(side*1.5),3,ink)
    rect(c,footX-1,footY,2+Math.round(side*1.2),1,'#8c767c')
  }

  c.save()
  c.translate(Math.round(tilt),Math.round(bend-bounce+breathY))

  // Billowing iconic cape tab (back layer for NICRIS, Ivara, Vey)
  if(hero||ivara||vey){
    const cBase=hero?'#5c3e8a':ivara?'#4a3560':'#2c334a'
    const cLight=hero?'#9b76d4':ivara?'#7e5d9e':'#4b5678'
    const cEdge=hero?'#c8aff2':ivara?gold:'#8a96bd'
    const hem=hero?-5:-4
    if(hero){
      const end=-16-capeDrag-side*3,wave=hem-2-(walk?3:0)-Math.sin(phase*.78)*2
      P(ink,[[-5,-22],[-12,-18],[end+2,wave-6],[end-1,wave+1],[end+4,wave-1],[-9,hem+2],[-1,-12]])
      P('#633281',[[-6,-21],[-11,-17],[end+3,wave-6],[end,wave-1],[end+4,wave-3],[-9,hem],[-2,-13]])
      P('#a55bc1',[[-6,-20],[-12,-15],[end+2,wave-4],[-10,-14]])
      line(c,end+4,wave-2,-10,hem,'#b68ad0')
    }
    P(ink,[[-7,-22],[5,-22],[4,-12],[-3-capeDrag,hem+1],[-11-capeDrag,hem-2],[-10,-14]])
    P(cBase,[[-6,-21],[4,-21],[3,-12],[-3-capeDrag,hem],[-10-capeDrag,hem-2.5],[-9,-14]])
    P(cLight,[[-6,-21],[-1,-21],[-3,-13],[-9-capeDrag,hem-3],[-8,-14]])
    line(c,-9-capeDrag,hem-2,-3-capeDrag,hem,cEdge)
  }

  // Tapered compact torso scaled distinctly by character build (shoulder/belly)!
  const tw=Math.round((5.8+id.shoulder*1.4+id.belly*3.4)*2)/2
  P(ink,[[-tw,-22],[tw-0.5,-22],[tw+1+id.belly*3,-10],[3.5,-8],[0,-9.5],[-4,-8],[-tw-1-id.belly*2,-11]])
  P(cloth,[[-tw+1,-21],[tw-1.5,-21],[tw+id.belly*2,-11],[3,-9],[0,-10.5],[-3.5,-9],[-tw-id.belly*1.5,-12]])
  P('#ffffff26',[[-tw+1,-21],[-1,-21],[-1,-14],[-tw+1,-13]])
  P(shadowCol,[[1,-21],[tw-1.5,-21],[tw+id.belly*2,-11],[3,-9],[1,-10]])

  // Distinctive costume accents (readable at tiny 32-44px gameplay scale!)
  if(hero){
    // High violet scarf collar, silver shoulder clasps, asymmetrical utility belt, gold buckle
    P('#7a54ba',[[-6,-22],[5,-22],[4,-18],[-5,-18]])
    line(c,-5,-21,4,-21,'#c7b0f5')
    if(!north){
      line(c,-4,-19,4,-12,leather,2)
      rect(c,-5,-13,10,2,leather);rect(c,0,-13,3,2,gold)
    }else{
      P('#6f50a6',[[-5,-20],[4,-20],[2,-12],[-5,-11]])
      line(c,-3,-19,2,-19,'#cfb9fa')
    }
    for(const d of [-1,1])rect(c,d*5-1,-21,3,2,silver)
  }else if(lina){
    P('#dcd1de',[[-4,-18],[4,-18],[5,-9],[-5,-9]])
    line(c,-4,-19,4,-19,trim,2);rect(c,-1,-19,2,2,gold);rect(c,2,-13,3,2,'#c7b0f5')
  }else if(bram){
    P('#f0e5d3',[[-4.5,-17],[4.5,-17],[5,-9],[-5,-9]])
    line(c,-5,-13,5,-13,'#cbb89e');rect(c,2,-15,2,2,'#a46b4c')
  }else if(tala){
    P(trim,[[-5,-21],[5,-21],[5,-16],[-4,-15]])
    line(c,-5,-13,5,-13,gold);rect(c,-4,-12,3,2,'#c97b58')
  }else if(nera){
    line(c,-4,-21,4,-11,leather,2);rect(c,-4,-18,4,2,cyan);rect(c,2,-13,3,3,'#e8dcc4')
  }else if(ivara){
    line(c,-5,-20,5,-20,gold,2);rect(c,1,-15,3,2,gold);rect(c,-6,-21,3,2,gold);rect(c,3,-21,3,2,gold)
  }else if(rook){
    line(c,-5,-20,5,-20,trim,2);rect(c,-4,-13,3,3,'#e6e8f0');rect(c,-3,-12,1,1,cyan)
  }else if(miller){
    P('#e8dcc6',[[-5,-19],[5,-19],[5,-9],[-5,-9]]);line(c,-5,-21,5,-21,trim,2)
  }else if(gardener){
    P('#d8c49e',[[-4,-17],[4,-17],[5,-9],[-5,-9]]);rect(c,2,-15,3,2,cyan)
  }else if(innkeeper){
    P('#f0e5d4',[[-4.5,-19],[4.5,-19],[5,-9],[-5,-9]]);line(c,-5,-14,5,-14,gold,2)
  }else if(carpenter){
    P('#8a5e3c',[[-5,-19],[5,-19],[5,-9],[-5,-9]]);line(c,-4,-20,4,-11,leather,2);rect(c,2,-13,2,2,silver)
  }else if(guard){
    rect(c,-7,-21,14,3,silver);line(c,-5,-14,5,-14,gold,2);rect(c,9,-30,2,30,'#604137');P(silver,[[8,-30],[10,-39],[12,-30]])
  }else if(artisan){
    line(c,-5,-19,5,-19,trim,2);line(c,-4,-19,4,-11,gold,1)
  }else if(sol){
    P('#e4e7f4',[[-4,-18],[4,-18],[4.5,-9],[-4.5,-9]])
    line(c,-5,-19,5,-19,trim,2)
  }else if(jan){
    P('#5d3656',[[-7,-20],[6,-20],[10,-6],[4,-4],[0,-12],[-5,-4],[-10,-6]])
    line(c,-6,-21,-8,-6,trim);line(c,5,-21,7,-6,trim)
    P(ivory,[[-3,-21],[4,-21],[1,-16]])
    line(c,-5,-14,5,-14,gold);rect(c,1,-18,2,2,gold)
  }else if(name==='Florist'||name==='Scholar'){
    P(ink,[[-6,-15],[5,-15],[10,-4],[5,-2],[-7,-2],[-10,-5]])
    P(cloth,[[-5,-15],[4,-15],[8,-5],[5,-3],[-6,-3],[-8,-5]])
    P('#e1bb95',[[-4,-16],[3,-16],[6,-5],[-5,-4]])
    line(c,-4,-13,5,-13,trim,2)
  }else if(name==='Porter'){
    rect(c,-11,-21,9,13,ink);rect(c,-10,-20,7,11,'#a2673e')
    rect(c,-10,-17,7,2,trim);line(c,5,-21,-4,-12,'#895134',2)
  }else if(name==='Ranger'){
    rect(c,10,-27,2,27,'#604137')
    P(ink,[[7,-26],[11,-40],[15,-26]])
    P(silver,[[9,-27],[11,-37],[13,-27]])
    rect(c,-6,-15,12,2,trim)
  }else if(sera){
    line(c,-5,-13,5,-13,leather,2);rect(c,-2,-13,4,2,gold)
  }

  // Arms, weapon blade/parry arc, watering can, and cyan Iris wrist prism
  for(const d of [-1,1]){
    const shX=d*(tw-.6)*wide,shY=-19.5
    let hx=d*(tw+1.1)*wide,hy=-12
    if(walk){hx-=side*d*cycle*2.8*id.armSwing;hy+=dy*d*cycle*1.5}
    if(stopping){hx-=side*d*1.4;hy-=1}
    if(m.victory&&d===1){hx=9.5;hy=-31}
    else if(m.greet&&d===1&&!walk){hx=9.5;hy=-24-Math.round(oWave*2)}
    else if(!walk&&pose==='idle'&&m.occ&&d===1){
      if(m.occ==='water'){hx=9.5;hy=-13+Math.round(oWave*1.5)}
      else if(m.occ==='sweep'){hx=Math.round(6+oWave*5);hy=-12}
      else if(m.occ==='mill'){hx=Math.round(8+oWave*2);hy=-16-Math.round(Math.abs(oWave)*3)}
      else if(m.occ==='hammer'){hx=9;hy=-18-Math.round(oWave*5)}
      else if(m.occ==='read'){hx=7.5;hy=-15}
      else if(m.occ==='stall'){hx=9;hy=-17+Math.round(oWave*2)}
      else if(m.occ==='cane'){hx=8.5;hy=-11}
    }
    const swing=m.blade==='pike'?0:stroke[phase]*(m.reverse?-1:1)
    if(prone||flinch){hx-=prone?4:flinch;hy-=d<0?5:1}
    if(m.blade==='fists'&&(pose==='strike'||pose==='parry')&&(d===1||(pose==='strike'&&m.reverse)||pose==='parry')){
      // Clean unarmed gloved punch / guard stance (zero sword blade!)
      const ang=Math.atan2(dy,side)+(pose==='strike'?swing*.35:-.45*d)
      const reach=pose==='parry'?6:9+thrust*1.15
      hx=Math.cos(ang)*reach+d*2;hy=-16+Math.sin(ang)*reach*.7
      disk(c,hx,hy,pose==='strike'?3.8:3.1,ink)
      disk(c,hx,hy,pose==='strike'?2.6:2.0,pose==='strike'?'#fff3d6':'#91f7f0')
    }else if((pose==='strike'||pose==='parry'||pose==='recoil')&&(d===1||m.blade==='tonfa'||pose==='parry')){
      const ang=Math.atan2(dy,side)+(pose==='strike'?swing:pose==='parry'?-.88*d:-kick*.07)
      const reach=(pose==='recoil'?11-kick:pose==='parry'?6.5:7+thrust)*(m.blade==='pike'?1.18:m.blade==='sabre'?1.06:1)
      hx=Math.cos(ang)*reach+d*2;hy=-16+Math.sin(ang)*reach
      const len=pose==='recoil'?7:m.blade==='pike'?24:m.blade==='tonfa'?9:16
      const tx=hx+Math.cos(ang)*len,ty=hy+Math.sin(ang)*len*.72
      line(c,hx,hy,tx,ty,ink,4)
      line(c,hx,hy,tx,ty,pose==='recoil'?silver:m.blade==='fists'?'#fff3d6':blades[m.blade].color,2)
      if(pose==='strike'||pose==='parry')line(c,hx,hy,tx,ty,ice,1)
      if(pose==='recoil'&&phase===0){disk(c,tx,ty,4.5,'#ffdfa8',.85);disk(c,tx,ty,2,ice)}
    }else if(hero&&!prone&&d===1&&m.sidearm){
      // Held sidearm silhouette in 2D/2.5D when selected & unlocked
      line(c,hx,hy,hx+7,hy-1,ink,4);line(c,hx,hy,hx+6,hy-1,'#8c92a6',2);rect(c,hx+5,hy-2,2,2,'#ffc572')
    }else if(hero&&!prone&&m.blade!=='fists'&&(d===1||m.blade==='tonfa')){
      // Immediate visible held melee weapon in 2D/2.5D idle, walk & sprint!
      const ang=m.blade==='pike'?-.78:m.blade==='tonfa'?.25:.32
      const len=m.blade==='pike'?20:m.blade==='tonfa'?9:m.blade==='sabre'?15:13
      const tx=hx+Math.cos(ang)*len*(d<0?-1:1),ty=hy+Math.sin(ang)*len-(m.blade==='pike'?4:0)
      line(c,hx,hy,tx,ty,ink,4)
      line(c,hx,hy,tx,ty,m.blade==='pike'?'#8a6345':silver,2)
      line(c,hx+Math.cos(ang)*3*(d<0?-1:1),hy+Math.sin(ang)*3-(m.blade==='pike'?1:0),tx,ty,blades[m.blade].color,1)
      if(m.blade==='pike')rect(c,tx-2,ty-2,4,3,'#ffc572')
      else if(m.blade==='sabre')rect(c,hx-1,hy-2,3,2,gold)
    }else if(d===1&&(pose==='water'||pose==='interact'||pose==='pickup'||(!walk&&pose==='idle'&&m.occ==='water'))){
      hx=9.5;hy=pose==='pickup'?-8:-14
      if(pose==='water'||m.occ==='water'){
        P(ink,[[7,-15],[15,-15],[19,-11],[18,-8],[7,-9]])
        P('#6bbab5',[[8,-14],[14,-14],[17,-11],[15,-9],[8,-10]])
        for(let k=0;k<3;k++)rect(c,18+k*1.2,-10+k*2.5+((oStep+phase)%3),2,2,'#b8fff9')
      }
    }else if(d===1&&!walk&&pose==='idle'&&m.occ==='sweep'){
      const bx=Math.round(oWave*4)
      line(c,hx,hy-4,hx+bx+4,-1,'#6d4c36',2)
      P('#d4b46c',[[hx+bx+1,-4],[hx+bx+7,-4],[hx+bx+9,0],[hx+bx,0]])
    }else if(d===1&&!walk&&pose==='idle'&&m.occ==='hammer'){
      const hy2=Math.round(oWave*4)
      line(c,hx,hy,hx+5,hy-5+hy2,'#6e4830',2)
      rect(c,hx+3,hy-8+hy2,6,4,'#8f97aa')
    }else if(d===1&&!walk&&pose==='idle'&&m.occ==='read'){
      rect(c,5,-17,7,5,'#e9ddc5');rect(c,8,-17,1,5,'#7f624e')
    }else if(d===1&&!walk&&pose==='idle'&&m.occ==='mill'){
      disk(c,-5,-18+Math.round(Math.abs(oWave)*1.5),5,'#e6dac4')
    }else if(d===1&&!walk&&pose==='idle'&&m.occ==='cane'){
      line(c,hx,hy,hx+1,0,'#6e4934',2)
    }else if(low){hx+=2.5;hy-=1.5}
    line(c,shX-2,shY,hx-2,hy-2,ink,5)
    line(c,shX-1,shY,hx-1,hy-2,cloth,3)
    if(hero){
      rect(c,shX-2,shY,5,3,'#76728c');rect(c,shX-2,shY,4,1,silver)
      rect(c,shX-1,shY+3,3,1,'#b59776')
    }
    rect(c,hx-1.5,hy-1.5,3.5,3.5,ink)
    rect(c,hx-1,hy-1,2.5,2.5,skin)
    // Iconic cyan Iris wrist prism on NICRIS's left wrist (crisp bright pixel glint!)
    if(d<0&&hero){
      disk(c,hx,hy-3,3,ink);disk(c,hx,hy-3,2,'#387892');rect(c,hx-1,hy-4,3,2,cyan)
      rect(c,hx-1,hy-5,1,2,ivory)
      if(pose==='interact'||pose==='parry')glow(c,hx,hy-2,4,'#7efaf144')
    }
  }

  // Expressive compact head scaled per character identity!
  const lookShift=m.look?Math.round(m.look*3):0
  c.translate(Math.round(side+(thrust-flinch-kick)*.35)+lookShift,prone?2:0)
  if(id.headScale!==1)c.scale(id.headScale,id.headScale)
  const hx=0,hy=-29
  // Back hair halo outline
  P(ink,[[hx-9,hy+1],[hx-9,hy-7],[hx-4,hy-12],[hx+4,hy-12],[hx+9,hy-7],[hx+9,hy+2],[hx+5,hy+7],[hx-5,hy+7]])
  P(hair,[[hx-8,hy+1],[hx-8,hy-6],[hx-4,hy-11],[hx+4,hy-11],[hx+8,hy-6],[hx+8,hy+2],[hx+5,hy+6],[hx-5,hy+6]])
  if(!north){
    // Rounded warm face plate inside clean bangs
    P('#1e172a',[[hx-6,hy-3],[hx+7,hy-3],[hx+7,hy+3],[hx+4,hy+6],[hx-3,hy+6],[hx-6,hy+3]])
    P(skin,[[hx-5,hy-2],[hx+6,hy-2],[hx+6,hy+3],[hx+3.5,hy+5.5],[hx-2.5,hy+5.5],[hx-5,hy+3]])
    if(hero){
      P('#d88c61',[[-6,-31],[7,-31],[7,-26],[4,-23],[-3,-23],[-6,-26]])
      rect(c,-8,-29,3,4,'#b96a50');rect(c,-7,-25,1,2,gold)
      rect(c,side*3,-24,2,1,'#803e38')
      rect(c,side*3+1,-25,2,1,'#f7b97e')
    }
    // Warm rosy cheek pixel
    if(hero||lina||tala)rect(c,hx-4+side*1.5,hy+3,2,1,'#e68b8b66')
    // Clear, charming expressive pixel eyes balanced inside three-quarter face plate
    const ex1=hx-3.2+side*1.5,ex2=hx+2.6+side*1.1,ey=hy+.5
    if(m.blink||pose==='hit'){
      rect(c,ex1,ey+1,2,1,ink)
      if(side<.95)rect(c,ex2,ey+1,2,1,ink)
    }else{
      rect(c,ex1,ey-1,2.6,3.5,ink);rect(c,ex1,ey-1,1.2,1.2,ivory)
      if(side<.95){rect(c,ex2,ey-1,2.4,3.5,ink);rect(c,ex2,ey-1,1.2,1.2,ivory)}
      if(hero){
        rect(c,ex1,ey+1,1,1,'#704242')
        if(pose==='strike'||pose==='recoil')line(c,ex1-1,ey-3,ex1+3,ey-1,ink)
      }
    }
    if(rook||sol){
      rect(c,ex1-1,ey-1,4,3,'#78a8b555');rect(c,ex1-1,ey-2,4,1,ink)
      if(side<.55){rect(c,ex2-1,ey-1,4,3,'#78a8b555');rect(c,ex2-1,ey-2,4,1,ink)}
    }
    if(jan){
      rect(c,hx-2+side*2,hy+4,5,1,'#e6d8c5')
      rect(c,ex1-1,ey-3,4,1,'#e6d8c5')
    }
  }
  // Crisp sculpted top hair silhouette + curved shine highlight
  P(ink,[[hx-9,hy-3],[hx-9,hy-8],[hx-4,hy-12],[hx+4,hy-12],[hx+9,hy-8],[hx+9,hy-2],[hx+4,hy-3],[hx-2,hy-1],[hx-6,hy-3]])
  P(hair,[[hx-8,hy-3],[hx-8,hy-7],[hx-4,hy-11],[hx+4,hy-11],[hx+8,hy-7],[hx+8,hy-3],[hx+4,hy-4],[hx-2,hy-2],[hx-6,hy-4]])
  line(c,hx-5,hy-9,hx+1,hy-10,'#ffffff38',2)
  // Signature hair/hat details readable even at wide Exploration View!
  if(hero){
    c.translate(Math.round((flinch-thrust)*.45),walk&&Math.abs(cycle)>.8?-1:0)
    // Swept fringe, separated tufts at the nape and one folded silver lock.
    P('#161321',[[-8,-26],[-13,-30],[-10,-31],[-14,-36],[-10,-36],[-12,-42],[-5,-40],[0,-44],[3,-42],[7,-43],[11,-37],[10,-30],[6,-34],[0,-30],[0,-33],[-6,-28],[-7,-32]])
    P('#302638',[[-8,-30],[-12,-35],[-8,-34],[-10,-40],[-5,-39],[0,-42],[6,-41],[9,-36],[2,-35],[-4,-32],[-3,-35]])
    P('#4c3f50',[[-9,-39],[-5,-38],[1,-41],[5,-40],[-2,-37],[-6,-35]])
    line(c,-9,-39,-6,-38,'#796470')
    P('#b2a8c0',[[3,-41],[6,-41],[8,-37],[5,-33],[2,-31],[4,-36]])
    P('#f9efdf',[[4,-41],[6,-40],[7,-37],[3,-32],[5,-37]])
    if(north)P('#3b3044',[[-8,-32],[6,-34],[0,-29],[-6,-27],[-3,-31]])
  }else if(jan){
    disk(c,-5,-38,4,hair);disk(c,-6,-38,3,'#f2ecdb')
    line(c,-8,-36,-6,-29,'#b6a9ab',2);line(c,0,-37,5,-34,'#b6a9ab',2)
    if(!north)rect(c,-4+side,-29,3,1,'#ab8068')
  }else if(name==='Porter'){
    disk(c,0,-37,10,ink,.55);disk(c,0,-38,9,'#456557',.49)
    rect(c,-9,-36,21,3,ink);rect(c,-8,-36,19,1,'#83a466');rect(c,3,-39,3,2,gold)
  }else if(name==='Florist'){
    disk(c,-7,-39,6,ink);disk(c,-7,-39,5,hair)
    line(c,-8,-36,4,-40,trim,2);disk(c,-7,-35,3,'#fdf0d1');disk(c,-7,-35,1,gold)
  }else if(name==='Scholar'){
    rect(c,-6,-31,13,1,ink);rect(c,-5,-30,4,3,'#79a4ac88');rect(c,2,-30,4,3,'#79a4ac88')
    line(c,-7,-36,5,-37,'#865240',2)
  }else if(name==='Ranger'){
    disk(c,0,-35,10,ink,.86);disk(c,0,-35,9,'#8586a0',.76)
    rect(c,-11,-35,22,4,ink);rect(c,-10,-34,20,1,silver)
    line(c,0,-43,0,-34,trim,2);rect(c,-6,-39,3,2,ivory)
  }else if(lina){
    // Slim connected auburn side braid tucked neatly along cheek edge
    for(let j=0;j<4;j++){
      const bx=hx-7.2-sway*.4,by=hy-1.2+j*3.0
      disk(c,bx,by,2.1,ink);disk(c,bx,by,1.4,hair)
      if(j%2===0)rect(c,bx-1,by-1,1,1,'#d48363')
    }
    rect(c,hx-8.5,hy+8,3,2,trim)
  }else if(ivara){
    disk(c,hx,hy-13,4.2,ink);disk(c,hx,hy-13,3,hair);rect(c,hx-2,hy-12,4,1,gold)
  }else if(bram){
    P(ink,[[hx-7,hy-8],[hx-8,hy-15],[hx,hy-17],[hx+8,hy-15],[hx+7,hy-8]])
    P('#f4eada',[[hx-6,hy-9],[hx-7,hy-14],[hx,hy-16],[hx+7,hy-14],[hx+6,hy-9]])
    rect(c,hx-6,hy-10,12,2,'#dac8b2')
  }else if(tala){
    P(ink,[[hx-8,hy-5],[hx-7,hy-12],[hx+7,hy-12],[hx+8,hy-5]])
    P('#d47f5d',[[hx-7,hy-6],[hx-6,hy-11],[hx+6,hy-11],[hx+7,hy-6]])
    line(c,hx-6,hy-7,hx+6,hy-7,gold)
  }else if(nera){
    P(ink,[[hx-7,hy-6],[hx-5,hy-12],[hx+6,hy-12],[hx+9,hy-7]])
    P('#2b5268',[[hx-6,hy-7],[hx-4,hy-11],[hx+5,hy-11],[hx+7,hy-7]])
    line(c,hx-5,hy-7,hx+6,hy-7,cyan)
  }else if(sera){
    P('#b85340',[[hx-7,hy-8],[hx+7,hy-8],[hx+7,hy-5],[hx-7,hy-5]])
    rect(c,hx-5,hy-9,4,3,'#8feae6');rect(c,hx+1,hy-9,4,3,'#8feae6')
  }else if(vey){
    P(ink,[[hx-7,hy-6],[hx-5,hy-12],[hx+6,hy-12],[hx+9,hy-7]])
    P('#343c56',[[hx-6,hy-7],[hx-4,hy-11],[hx+5,hy-11],[hx+7,hy-7]])
    rect(c,hx-1,hy-10,2,2,gold)
  }else if(miller||gardener){
    disk(c,hx,hy-7,11,ink,.42);disk(c,hx,hy-8,10,'#e0be7c',.38)
    rect(c,hx-6,hy-11,12,4,ink);rect(c,hx-5,hy-10,10,3,'#e0be7c')
    line(c,hx-5,hy-8,hx+5,hy-8,miller?trim:'#4d8e5f')
  }else if(guard){
    P(ink,[[hx-8,hy-4],[hx-7,hy-12],[hx+7,hy-12],[hx+8,hy-4]])
    P('#4c5773',[[hx-7,hy-5],[hx-6,hy-11],[hx+6,hy-11],[hx+7,hy-5]])
    line(c,hx-6,hy-7,hx+6,hy-7,gold);rect(c,hx-1,hy-14,2,4,trim)
  }else if(carpenter){
    rect(c,hx-7,hy-8,14,3,'#b85d40');rect(c,hx+3,hy-8,2,2,gold)
  }else if(artisan){
    rect(c,hx+1,hy-1,4,3,'#8feae688');rect(c,hx+1,hy-2,4,1,ink)
  }else if(innkeeper){
    disk(c,hx-9,hy-2,4.2,ink);disk(c,hx-9,hy-2,3,hair)
    disk(c,hx+9,hy-2,4.2,ink);disk(c,hx+9,hy-2,3,hair)
    rect(c,hx-4,hy-11,8,2,'#f0e5d4')
  }
  c.restore()
}
