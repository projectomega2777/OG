import type {PlanetId} from './starmap.ts'
import {drawFlightDeck} from './flightDeck.ts'
import type {Lang} from './save.ts'

// Bounded powered transfer between known worlds. The pilot controls every leg.
// Preserves single shared Run/save/location state: arrival delegates straight to travelToPlanet().
export type ShipPhase='bay'|'flight'|'arrived'
export type ShipView='rear'|'cockpit'

interface Meteor {
  x:number; y:number; z:number; r:number; rot:number; spin:number; hit:boolean
}
interface Star {
  x:number; y:number; z:number; b:number
}

const CORRIDOR_LEN=1800
const BOUND_X=148
const BOUND_Y=84
const BASE_SPEED=155
const BOOST_SPEED=285

function seedRand(seed:number){
  let s=seed>>>0
  return ()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}
}

export class ShipSession {
  phase:ShipPhase='bay'
  view:ShipView='rear'
  from:PlanetId='aven'
  to:PlanetId='neris'
  // Walkable shuttle interior bay state (400x240 local deck)
  bx=200; by=164; bDir=-Math.PI/2
  bayNote=''
  bayNoteT=0
  inspected:Set<string>=new Set()
  // Bounded 3D corridor flight state
  speed=0;boost=false;energy=100;cooldown=0
  get portX(){return this.to==='neris'||this.to==='veyra'?51:-51}
  get portY(){return this.to==='thalos'||this.to==='veyra'?24:-24}
  linedUp=false
  get aligned(){return this.linedUp&&Math.hypot(this.portX-this.sx,this.portY-this.sy)<23}
  get leg(){
    if(this.phase==='bay')return 'deck'
    if(this.phase==='arrived')return 'docked'
    return this.z<140?'takeoff':this.z<1450?'cruise':this.z<1670?'approach':'landing'
  }
  sx=0; sy=0; vx=0; vy=0; z=0
  shields=100; shieldWait=0; braceT=0; hurtT=0; hits=0
  t=0; shake=0
  meteors:Meteor[]=[]
  private stars:Star[]=[]
  constructor(){
    const rnd=seedRand(4201)
    this.stars=Array.from({length:110},()=>({
      x:(rnd()*2-1)*360,y:(rnd()*2-1)*210,z:rnd()*CORRIDOR_LEN,b:.35+rnd()*.65
    }))
  }
  get progress(){return Math.max(0,Math.min(1,this.z/CORRIDOR_LEN))}
  get distanceLeft(){return Math.max(0,Math.round((CORRIDOR_LEN-this.z)*0.8))}
  get bayFocus():'pilot'|'cargo'|'shield'|'airlock'|null{
    const d=(x:number,y:number)=>Math.hypot(this.bx-x,this.by-y)
    if(d(200,72)<42)return 'pilot'
    if(d(104,126)<42)return 'shield'
    if(d(296,126)<42)return 'cargo'
    if(d(200,206)<36)return 'airlock'
    return null
  }
  reset(from:PlanetId,to:PlanetId){
    this.from=from;this.to=to;this.phase='bay';this.view='rear'
    this.bx=200;this.by=162;this.bDir=-Math.PI/2;this.bayNote='';this.bayNoteT=0
    this.inspected.clear()
    this.speed=this.cooldown=0;this.linedUp=false;this.boost=false;this.energy=100
    this.sx=0;this.sy=0;this.vx=0;this.vy=0;this.z=0
    this.shields=100;this.shieldWait=0;this.braceT=0;this.hurtT=0;this.hits=0;this.t=0;this.shake=0
    // Deterministic varied meteor field per route (non-overlapping corridor pockets)
    const key=(from.charCodeAt(0)*31+to.charCodeAt(0)*97+from.length*13)>>>0
    const rnd=seedRand(key)
    this.meteors=[]
    for(let i=0;i<22;i++){
      const z=210+i*((CORRIDOR_LEN-340)/22)+(rnd()*28-14)
      const r=13+rnd()*19
      // Keep an open navigable lane near each meteor cluster so dodging feels fair
      const x=(rnd()*2-1)*(BOUND_X-20)
      const y=(rnd()*2-1)*(BOUND_Y-16)
      this.meteors.push({x:i===3?0:x,y:i===3?0:y,z,r,rot:rnd()*Math.PI*2,spin:(rnd()-.5)*1.6,hit:false})
    }
  }
  launch(){
    if(this.phase!=='bay')return
    this.phase='flight';this.z=0;this.sx=0;this.sy=0;this.vx=0;this.vy=0
    this.shields=100;this.shieldWait=0;this.braceT=0;this.hurtT=0
  }
  toggleView(){this.view=this.view==='rear'?'cockpit':'rear'}
  interact(lang:Lang):'launch'|'abort'|'note'|null{
    if(this.phase==='arrived')return null
    if(this.phase!=='bay')return null
    const f=this.bayFocus
    if(f==='pilot'){this.launch();return 'launch'}
    if(f==='airlock')return 'abort'
    if(f==='shield'){
      this.inspected.add('shield')
      this.bayNote=lang==='hi'?'कवच 100% · प्रक्षेप पथ स्थिर है।':'Shields 100% · Hull stabilizer nominal.'
      this.bayNoteT=3.2;return 'note'
    }
    if(f==='cargo'){
      this.inspected.add('cargo')
      this.bayNote=lang==='hi'?'आपूर्ति सुरक्षित · कोई अनधिकृत सिग्नल नहीं।':'Supplies secured · No unauthorized cargo signals.'
      this.bayNoteT=3.2;return 'note'
    }
    return null
  }
  step(dt:number,held:Set<string>){
    this.t+=dt
    if(this.bayNoteT>0)this.bayNoteT=Math.max(0,this.bayNoteT-dt)
    if(this.hurtT>0)this.hurtT=Math.max(0,this.hurtT-dt)
    if(this.braceT>0)this.braceT=Math.max(0,this.braceT-dt)
    if(this.shake>0)this.shake=Math.max(0,this.shake-dt*3.5)

    const mx=(held.has('right')?1:0)-(held.has('left')?1:0)
    const my=(held.has('down')?1:0)-(held.has('up')?1:0)
    if(this.phase==='bay'){
      if(mx||my){
        const len=Math.hypot(mx,my)
        const spd=135
        const nx=Math.max(66,Math.min(334,this.bx+(mx/len)*spd*dt))
        const ny=Math.max(58,Math.min(208,this.by+(my/len)*spd*dt))
        // Keep away from side bulkhead consoles
        const hitLeft=nx<112&&ny>102&&ny<150
        const hitRight=nx>288&&ny>102&&ny<150
        if(!hitLeft&&!hitRight){this.bx=nx;this.by=ny}
        this.bDir=Math.atan2(my,mx)
      }
      return false
    }
    if(this.phase!=='flight')return false

    // Thrust is deliberate. Release to coast to rest, steer at zero throttle, and
    // line up with the destination beacon before making the final powered descent.
    this.boost=held.has('boost')&&this.z<1490&&this.energy>(this.boost?0:12)
    const thrust=held.has('thrust')||held.has('boost')
    this.energy=Math.min(100,Math.max(0,this.energy+(this.boost?-12:9)*dt))
    const throttle=this.boost?BOOST_SPEED:BASE_SPEED
    const target=thrust?(this.z<140?100:this.z<1480?throttle:this.z<1680?102:55):0
    this.speed+=(target-this.speed)*(1-Math.exp(-dt*4.8))
    if(this.speed<.2)this.speed=0
    this.vx+=(mx*99-this.vx)*(1-Math.exp(-dt*(mx?8.4:11)))
    this.vy+=(my*87-this.vy)*(1-Math.exp(-dt*(my?8.4:11)))
    this.sx=Math.max(-BOUND_X,Math.min(BOUND_X,this.sx+this.vx*dt))
    this.sy=Math.max(-BOUND_Y,Math.min(BOUND_Y,this.sy+this.vy*dt))
    this.z=Math.min(CORRIDOR_LEN,this.z+this.speed*dt)
    if(this.z>=1400&&(mx||my))this.linedUp=true
    if(this.z>=1670&&(!this.aligned||!thrust)){
      this.z=Math.max(1670,this.z-dt*(this.speed+30));this.speed=0
    }
    this.cooldown=Math.max(0,this.cooldown-dt)
    if(this.shieldWait>0)this.shieldWait-=dt
    else if(this.shields<100)this.shields=Math.min(100,this.shields+11*dt)

    let hitNow=false
    for(const m of this.meteors){
      m.rot+=m.spin*dt
      if(m.hit)continue
      const dz=m.z-this.z
      if(Math.abs(dz)<m.r+14){
        const dist=Math.hypot(this.sx-m.x,this.sy-m.y)
        if(dist<m.r+10){
          m.hit=true;hitNow=true;this.hits++
          const dmg=this.braceT>0?8:22
          this.shields=Math.max(0,this.shields-dmg)
          this.shieldWait=2.1;this.hurtT=.45;this.shake=1
          // Deflect ship slightly outward from rock center
          const nx=(this.sx-m.x)/(dist||1),ny=(this.sy-m.y)/(dist||1)
          this.vx+=nx*130;this.vy+=ny*100
          if(this.shields<=0){
            // Emergency auto-stabilizer prevents unfair save corruption or softlock
            this.shields=50
            this.bayNote='AUTO-STABILIZER ENGAGED · SHIELDS RESTORED TO 50%'
            this.bayNoteT=2.4
          }
        }
      }
    }
    if(this.z>=CORRIDOR_LEN){this.z=CORRIDOR_LEN;this.phase='arrived';this.speed=this.vx=this.vy=0;this.boost=false}
    return hitNow
  }
  triggerBrace(){
    if(this.phase==='flight'&&this.cooldown<=0){this.braceT=1.1;this.cooldown=2.5}
  }
  render(canvas:HTMLCanvasElement,lang:Lang,motion:boolean,quality=2){
    if(drawFlightDeck(canvas,this,lang,motion,quality))return
    // Keep the original Canvas-only cockpit usable on devices without WebGL.
    if(canvas.width!==640){canvas.width=640;canvas.height=360}
    const c=canvas.getContext('2d')!
    const W=canvas.width,H=canvas.height
    c.imageSmoothingEnabled=false
    if(this.phase==='bay'){this.drawBay(c,W,H,lang);return}
    this.drawFlight(c,W,H,motion)
    c.fillStyle="#9effeb";c.font="14px monospace";c.fillText(this.leg.toUpperCase()+"  "+(this.aligned?"ALIGNED":"X "+Math.round(this.portX-this.sx)+" Y "+Math.round(this.portY-this.sy)),20,52)
  }
  private drawBay(c:CanvasRenderingContext2D,W:number,H:number,lang:Lang){
    // Dark grey / black / white industrial shuttle interior bay
    c.fillStyle='#08080b';c.fillRect(0,0,W,H)
    const ox=Math.round((W-400)/2),oy=Math.round((H-240)/2)
    // Outer hull shell
    c.fillStyle='#191a20';c.fillRect(ox-12,oy-12,424,264)
    c.strokeStyle='#a8acb8';c.lineWidth=2;c.strokeRect(ox-10,oy-10,420,260)
    // Floor deck grid plates
    c.fillStyle='#24262e';c.fillRect(ox+44,oy+26,312,190)
    c.strokeStyle='#3d414d';c.lineWidth=1
    for(let x=44;x<=356;x+=26){c.beginPath();c.moveTo(ox+x,oy+26);c.lineTo(ox+x,oy+216);c.stroke()}
    for(let y=26;y<=216;y+=24){c.beginPath();c.moveTo(ox+44,oy+y);c.lineTo(ox+356,oy+y);c.stroke()}
    // Center runway stripe leading straight to cockpit seat
    c.fillStyle='#d4d8e0';c.fillRect(ox+198,oy+58,4,138)
    // Forward viewport glass (starry black void ahead)
    c.fillStyle='#050508';c.fillRect(ox+136,oy+14,128,28)
    c.strokeStyle='#e5e8f0';c.lineWidth=2;c.strokeRect(ox+136,oy+14,128,28)
    for(let i=0;i<18;i++){
      c.fillStyle=i%3===0?'#ffffff':'#9fa5b4'
      c.fillRect(ox+142+((i*37)%116),oy+18+((i*19)%20),1,1)
    }
    // Cockpit Pilot Seat (north)
    const f=this.bayFocus
    c.fillStyle=f==='pilot'?'#ffffff':'#c8ccd6'
    c.fillRect(ox+182,oy+50,36,24)
    c.fillStyle='#191a20';c.fillRect(ox+186,oy+54,28,16)
    c.strokeStyle='#e5e8f0';c.lineWidth=1;c.strokeRect(ox+182,oy+50,36,24)
    // Left Shield Console
    c.fillStyle=f==='shield'?'#e5e8f0':'#525663'
    c.fillRect(ox+60,oy+104,48,44)
    c.fillStyle='#111217';c.fillRect(ox+66,oy+110,36,16)
    c.fillStyle='#d4d8e0';c.fillRect(ox+70,oy+114,28,3)
    // Right Cargo Stack
    c.fillStyle=f==='cargo'?'#e5e8f0':'#5c5f6b'
    c.fillRect(ox+292,oy+104,48,44)
    c.fillStyle='#2a2c35';c.fillRect(ox+296,oy+108,18,18);c.fillRect(ox+318,oy+118,18,22)
    // Aft Airlock
    c.fillStyle=f==='airlock'?'#d4d8e0':'#454954'
    c.fillRect(ox+172,oy+208,56,12)
    // Player avatar (monochrome-lit NICRIS inside bay)
    const px=ox+Math.round(this.bx),py=oy+Math.round(this.by)
    c.fillStyle='rgba(0,0,0,0.45)';c.beginPath();c.ellipse(px,py+8,10,5,0,0,Math.PI*2);c.fill()
    c.fillStyle='#2a2d3a';c.fillRect(px-6,py-10,12,18)
    c.fillStyle='#f4f6fb';c.fillRect(px-5,py-18,10,9)
    c.fillStyle='#191a20';c.fillRect(px-6,py-21,12,5)
    c.fillStyle='#ffffff';c.fillRect(px+1,py-20,3,3)
    // Crisp contextual station labels
    c.font='bold 10px "Space Grotesk","Nirmala UI",sans-serif';c.textAlign='center'
    c.fillStyle=f==='pilot'?'#ffffff':'#aeb3c2'
    c.fillText(lang==='hi'?'[E] कॉकपिट / उड़ान':'[E] PILOT / LAUNCH',ox+200,oy+90)
    c.fillStyle=f==='shield'?'#ffffff':'#8f94a3'
    c.fillText(lang==='hi'?'कवच कंसोल':'SHIELDS',ox+84,oy+162)
    c.fillStyle=f==='cargo'?'#ffffff':'#8f94a3'
    c.fillText(lang==='hi'?'कार्गो बे':'CARGO',ox+316,oy+162)
    c.fillStyle=f==='airlock'?'#ffffff':'#8f94a3'
    c.fillText(lang==='hi'?'एयरलॉक (वापस)':'AIRLOCK (EXIT)',ox+200,oy+232)
  }
  private drawFlight(c:CanvasRenderingContext2D,W:number,H:number,motion:boolean){
    const cx=W/2+(motion?Math.sin(this.t*48)*this.shake*7:0)
    const cy=H/2+(motion?Math.cos(this.t*53)*this.shake*5:0)
    const fov=260
    // Pure retro deep black/charcoal sci-fi space
    c.fillStyle='#050508';c.fillRect(0,0,W,H)
    // Subtle horizon band / corridor guide frame
    const grd=c.createRadialGradient(cx,cy,18,cx,cy,W*.65)
    grd.addColorStop(0,'#1a1c22');grd.addColorStop(1,'#040406')
    c.fillStyle=grd;c.fillRect(0,0,W,H)
    // Depth star streaks
    for(const st of this.stars){
      let dz=((st.z-this.z)%CORRIDOR_LEN+CORRIDOR_LEN)%CORRIDOR_LEN
      if(dz<12)dz+=CORRIDOR_LEN
      const sc=fov/(dz+20)
      const px=cx+(st.x-this.sx*.28)*sc
      const py=cy+(st.y-this.sy*.28)*sc
      if(px<-20||px>W+20||py<-20||py>H+20)continue
      const sz=Math.max(1,Math.min(3,Math.round(sc*2.2)))
      const a=Math.min(1,st.b*(1-dz/CORRIDOR_LEN*0.65))
      c.fillStyle=`rgba(236,240,248,${a.toFixed(2)})`
      c.fillRect(Math.round(px),Math.round(py),sz,sz)
      if(motion){
        c.strokeStyle=`rgba(210,216,228,${(a*.35).toFixed(2)})`;c.lineWidth=1
        c.beginPath();c.moveTo(px,py);c.lineTo(px+(px-cx)*.06,py+(py-cy)*.06);c.stroke()
      }
    }
    // Subtle bounded corridor perspective rails (shows steering limits clearly!)
    c.strokeStyle='#2f333e';c.lineWidth=1;c.setLineDash([6,8])
    for(const [bx,by] of [[-BOUND_X,-BOUND_Y],[BOUND_X,-BOUND_Y],[-BOUND_X,BOUND_Y],[BOUND_X,BOUND_Y]]){
      const near=fov/80,far=fov/900
      c.beginPath()
      c.moveTo(cx+(bx-this.sx)*near,cy+(by-this.sy)*near)
      c.lineTo(cx+(bx-this.sx)*far,cy+(by-this.sy)*far)
      c.stroke()
    }
    c.setLineDash([])
    // Destination planet looming ahead (retro monochrome-lit wireframe/shaded sphere)
    const pScale=0.14+Math.pow(this.progress,1.75)*1.45
    const pr=Math.max(10,Math.round(92*pScale))
    const px=cx+(-this.sx*.18)
    const py=cy+(-this.sy*.18)-8
    const pGrad=c.createRadialGradient(px-pr*.32,py-pr*.28,pr*.12,px,py,pr)
    pGrad.addColorStop(0,'#e8ecf2');pGrad.addColorStop(0.55,'#5e6473');pGrad.addColorStop(1,'#14151b')
    c.fillStyle=pGrad;c.beginPath();c.arc(px,py,pr,0,Math.PI*2);c.fill()
    c.strokeStyle='#cfd4e055';c.lineWidth=1.5;c.beginPath();c.arc(px,py,pr+4,0,Math.PI*2);c.stroke()
    if(this.to==='thalos'){
      c.strokeStyle='#d4d8e066';c.beginPath();c.ellipse(px,py,pr*1.5,pr*.32,-.2,0,Math.PI*2);c.stroke()
    }
    // Sort meteors back-to-front
    const vis=this.meteors.filter(m=>{const dz=m.z-this.z;return dz>8&&dz<1100&&!m.hit}).sort((a,b)=>b.z-a.z)
    for(const m of vis){
      const dz=m.z-this.z
      const sc=fov/(dz+12)
      const mx=cx+(m.x-this.sx)*sc
      const my=cy+(m.y-this.sy)*sc
      const mr=Math.max(3,m.r*sc)
      if(mx+mr<-40||mx-mr>W+40||my+mr<-40||my-mr>H+40)continue
      c.save();c.translate(mx,my);c.rotate(m.rot)
      // Octagonal retro grey/white rock
      c.beginPath()
      for(let i=0;i<7;i++){
        const a=(i/7)*Math.PI*2
        const rr=mr*(i%2===0?1:.78)
        if(i===0)c.moveTo(Math.cos(a)*rr,Math.sin(a)*rr)
        else c.lineTo(Math.cos(a)*rr,Math.sin(a)*rr)
      }
      c.closePath()
      const shade=Math.max(40,Math.min(205,Math.round(215-dz*.17)))
      c.fillStyle=`rgb(${Math.round(shade*.52)},${Math.round(shade*.54)},${Math.round(shade*.6)})`
      c.fill()
      c.strokeStyle=`rgb(${shade},${shade},${Math.min(255,shade+12)})`;c.lineWidth=1.5;c.stroke()
      c.restore()
    }
    // Rear chase ship OR cockpit struts
    if(this.view==='rear'){
      const bank=Math.max(-0.34,Math.min(0.34,this.vx/240))
      const shipX=cx+this.vx*0.09,shipY=H-102+this.vy*0.05
      c.save();c.translate(shipX,shipY);c.rotate(bank)
      // Thruster plumes
      const fLen=12+Math.sin(this.t*40)*4
      c.fillStyle='#f4f6fb';c.fillRect(-16,10,5,fLen);c.fillRect(11,10,5,fLen)
      // Angular dark-grey/white Envoy Shuttle silhouette
      c.fillStyle='#2a2d36';c.beginPath()
      c.moveTo(0,-24);c.lineTo(44,12);c.lineTo(20,14);c.lineTo(0,6);c.lineTo(-20,14);c.lineTo(-44,12);c.closePath();c.fill()
      c.strokeStyle='#e8ecf2';c.lineWidth=2;c.stroke()
      c.fillStyle='#d4d8e0';c.beginPath();c.moveTo(0,-22);c.lineTo(9,4);c.lineTo(-9,4);c.closePath();c.fill()
      if(this.braceT>0){
        c.strokeStyle='rgba(255,255,255,0.75)';c.lineWidth=2
        c.beginPath();c.ellipse(0,-2,52,26,0,0,Math.PI*2);c.stroke()
      }
      c.restore()
    }else{
      // Minimal cockpit canopy struts + clean reticle
      c.strokeStyle='#393d48';c.lineWidth=12
      c.beginPath();c.moveTo(0,H);c.lineTo(130,H-130);c.lineTo(W-130,H-130);c.lineTo(W,H);c.stroke()
      c.lineWidth=3;c.strokeStyle='#a8aebc'
      c.beginPath();c.moveTo(0,H-2);c.lineTo(130,H-130);c.lineTo(W-130,H-130);c.lineTo(W,H-2);c.stroke()
      c.strokeStyle='#e8ecf2aa';c.lineWidth=1.5
      c.beginPath();c.arc(cx,cy,14,0,Math.PI*2);c.stroke()
      c.beginPath();c.moveTo(cx-22,cy);c.lineTo(cx-9,cy);c.moveTo(cx+9,cy);c.lineTo(cx+22,cy);c.stroke()
    }
    // Brief shield hit edge flash (restrained, anti-strobe)
    if(this.hurtT>0){
      c.fillStyle=`rgba(255,140,120,${(this.hurtT*.55).toFixed(2)})`
      c.fillRect(0,0,W,8);c.fillRect(0,H-8,W,8);c.fillRect(0,0,8,H);c.fillRect(W-8,0,8,H)
    }
  }
}
