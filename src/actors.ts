import {bossAnim} from './anim.ts'
import {getIdentity} from './characterStyle.ts'
import {type Pen,rect,line,disk,glow,gold,cyan,ice,night} from './paint.ts'
import {type Enemy,shielding,mid} from './enemies.ts'
import {coats,type Loadout} from './equipment.ts'
import {figure,likeness,type Motion} from './costume.ts'
import {polygon} from './illustration.ts'
import {asset} from './assets.ts'
export type Expression='neutral'|'warm'|'alert'|'determined'|'worried'|'quiet'
const styles:Record<string,string[]>={
  NICRIS:['#303049','#8e66fe','#211930','#c47c60'],
  Lina:['#545276','#c394ff','#a65042','#dc926a'],Jan:['#474365','#ffbb76','#e9d7c5','#a8674e'],
  Rook:['#545065','#ffc05a','#412331','#bd7c5f'],Ivara:['#353252','#fdb870','#514057','#b87a5f'],
  Sol:['#c9ccdc','#ad8cf8','#f4ede1','#bf7d63'],Sera:['#944236','#f19e64','#311b26','#94543e'],
  Survivor:['#564564','#85daca','#4f3a4a','#aa6d55'],'Dock operator':['#87584a','#ffcd91','#594363','#bf7858'],
  Resident:['#4b4564','#e898a8','#4e3a46','#c27f62'],
  Florist:['#8e5159','#f8d99a','#653f34','#ce8e63'],
  Porter:['#537569','#c89554','#342532','#a46544'],
  Ranger:['#364566','#f5b164','#564050','#b47956'],
  Scholar:['#586793','#f6cd8d','#3d2e35','#d8986c'],
  Tala:['#6b4558','#ffca75','#2d1c30','#bd785d'],
  Bram:['#7d503e','#f8e2b5','#5e4a44','#c98968'],
  Nera:['#2f566c','#7efaf1','#1d182f','#b6725a'],
  Vey:['#3b425c','#ffc572','#8a839e','#a36752'],
  Miller:['#8a755b','#c85a4a','#523a2c','#c68a65'],
  Gardener:['#4c6e4b','#e8c77a','#5c3f31','#b57758'],
  Innkeeper:['#783948','#f2cf94','#3a242c','#c88868'],
  Carpenter:['#6e5038','#d4a86a','#422e24','#a66849'],
  Guard:['#384460','#f2b866','#2d2534','#bd8262'],
  Artisan:['#474b78','#92d8e0','#5a3832','#cc8d6e']
}
const ink='#1a1529'
export const slug=(s:string)=>s.toLowerCase().replaceAll(' ','-')

// Single cohesive handcrafted pixel silhouettes for every enemy & boss role
// (fixes the prior double-drawn flat-rect + polygon overlap bug!).
export function robot(c:Pen,e:Enemy,t:number,down=0){
  const {wind,kick,lean,charge,recoil,phaseFlare,phaseUrgency,breath}=bossAnim(e,t)
  const {role:r,warning,flash,dir:facing}=e
  const dir=Math.cos(facing)<0?-1:1
  const boss=r==='sentinel'||r==='warden'
  const hot=e.hp<=0?'#645369':warning>0?gold:r==='warden'?cyan:'#ff626d'
  const armor=flash?'#fff4ea':r==='warden'?'#424a6e':r==='sentinel'?'#593151':'#473c5c'
  const plate=flash?'#fffaf2':r==='warden'?'#6c7aa0':r==='sentinel'?'#8a4e73':'#786c8c'
  const trim=flash?ice:r==='warden'?'#8ef2f2':r==='sentinel'?'#f7ba74':'#b8adc9'
  const bob=r==='target'?0:Math.round((boss?breath*1.7:Math.sin(t*(r==='scout'?7:4.5)+e.x*.05)*1.4))

  c.save()
  c.translate(Math.round(e.x),Math.round(e.y))
  c.scale(dir,1)
  c.translate(-3*recoil,-down*(boss?18:9))
  c.rotate(lean*.65+(boss?phaseFlare*.08:0)-down*1.49)
  c.translate(0,Math.round(mid(e)-e.y+(e.hp>0?bob:0)+wind*3+recoil*2))
  if(boss)c.scale(1.85+phaseFlare*.08,1.85-phaseFlare*.04)

  const pic=asset('sprites/enemies/'+r)
  if(pic){
    if(boss&&pic.naturalWidth>=128)c.scale(.5,.5)
    const size=boss&&pic.naturalWidth>=128?96:36
    c.drawImage(pic,-size/2,-size/2,size,size)
  }else if(r==='target'){
    // Clean wood-and-enamel training target post with concentric crisp rings
    rect(c,-2,6,4,10,ink);rect(c,-1,7,2,8,'#7c5a52')
    disk(c,0,0,12,ink);disk(c,0,0,10,'#e8d5bd');disk(c,0,0,7,hot);disk(c,0,0,4,'#2b223d');disk(c,0,0,2,hot)
  }else if(r==='scout'){
    // Hovering winged reconnaissance drone — compact, expressive, distinct silhouette
    for(const d of [-1,1]){
      c.save();c.translate(d*wind*3,-wind*5+kick*4)
      polygon(c,ink,[[d*7,-5],[d*16,-8],[d*15,2],[d*8,4]])
      polygon(c,plate,[[d*8,-4],[d*14,-6],[d*13,1],[d*8,2]])
      rect(c,d*10-1,2,3,2+Math.round(Math.abs(Math.sin(t*19))*3),e.hp>0?cyan:ink);c.restore()
    }
    polygon(c,ink,[[-9,-7],[0,-11],[9,-7],[10,2],[4,9],[-4,9],[-10,2]])
    polygon(c,armor,[[-8,-6],[0,-9],[8,-6],[8,1],[3,7],[-3,7],[-8,1]])
    polygon(c,plate,[[-6,-5],[0,-7],[6,-5],[4,-1],[-4,-1]])
    rect(c,-5,-2,10,4,ink);rect(c,-3,-1,7,2,hot);rect(c,2,-1,2,1,ice)
  }else if(r==='turret'){
    // Heavy tripod emitter turret with brass pivot ring
    for(const d of [-1,1]){line(c,d*4,4,d*10,12,ink,4);line(c,d*4,4,d*9,11,plate,2)}
    disk(c,0,2,10,ink,.75);disk(c,0,1,8,armor,.7)
    polygon(c,ink,[[-9,-8],[9,-8],[11,-1],[6,5],[-6,5],[-11,-1]])
    polygon(c,plate,[[-7,-6],[7,-6],[9,-1],[5,3],[-5,3],[-9,-1]])
    rect(c,4,-3,11+wind*4-kick*5,4,ink);rect(c,5,-2,9+wind*4-kick*5,2,hot)
    disk(c,0,-2,3.5,ink);disk(c,0,-2,2,hot)
  }else{
    // Armored walker / rusher / guard / Warden / Sentinel — clean cohesive crest & shoulder plates
    const wide=boss?12:r==='guard'?10:8
    // Grounded piston legs
    const stride=warning>0?1:Math.round(Math.sin(e.stride||0)*(charge?3:1))
    for(const d of [-1,1]){
      rect(c,d*(wide*.5)-3,5+stride*d,6,8,ink)
      rect(c,d*(wide*.5)-2,6+stride*d,4,6,plate)
      rect(c,d*(wide*.5)-3,11+stride*d,7,3,ink)
    }
    // Swept shoulder pauldrons
    for(const d of [-1,1]){
      c.save();c.translate(d*wind*2,-4*wind+3*kick)
      line(c,d*wide,-4,d*wide+charge*7-kick*4,7-8*wind,ink,5)
      line(c,d*wide,-4,d*wide+charge*7-kick*4,6-8*wind,plate,3)
      polygon(c,ink,[[d*4,-10],[d*(wide+6),-12],[d*(wide+7),-2],[d*(wide+1),4],[d*5,1]])
      polygon(c,plate,[[d*5,-9],[d*(wide+4),-10],[d*(wide+5),-2],[d*(wide),2],[d*6,0]])
      line(c,d*6,-9,d*(wide+4),-10,trim)
      rect(c,d*(wide+2)-1,-5,2,5,hot);c.restore()
    }
    // Armored torso chassis
    polygon(c,ink,[[-wide,-10],[wide,-10],[wide-1,5],[4,9],[-4,9],[-wide+1,5]])
    polygon(c,armor,[[-wide+1,-8],[wide-1,-8],[wide-2,4],[3,7],[-3,7],[-wide+2,4]])
    polygon(c,plate,[[-wide+2,-7],[0,-7],[wide-3,-4],[0,1],[-wide+2,-2]])
    // Glowing chest core diamond
    polygon(c,ink,[[0,-4],[4,0],[0,5],[-4,0]])
    polygon(c,hot,[[0,-2],[2.5,0],[0,3],[-2.5,0]])
    rect(c,-1,-1,2,2,ice)
    // Distinct head/helmet visor silhouette with coherent boss Phase 1->2->3 evolution
    if(boss){
      const ph=Math.max(1,Math.min(3,e.phase||1))
      const flare=Math.round(phaseFlare*3+Math.sin(t*5*phaseUrgency)*phaseFlare)
      if(r==='warden'){
        // Same cyan-crested Warden evolving cleanly: Phase 2 wider shoulders + ribs, Phase 3 triple-prism crown + floating wing-plates!
        if(ph>=2){
          for(const d of [-1,1]){
            rect(c,d*(wide+2)-1,-7,2,8,cyan)
            polygon(c,ink,[[d*(wide+7),-14-flare],[d*(wide+11),-9],[d*(wide+8),-1],[d*(wide+5),-4]])
            polygon(c,plate,[[d*(wide+7),-13-flare],[d*(wide+10),-9],[d*(wide+8),-2],[d*(wide+6),-4]])
            if(ph===3)line(c,d*(wide+8),-12-flare,d*(wide+9),-3,cyan,2)
          }
        }
        polygon(c,ink,[[-6-flare,-21],[0,-26-flare],[6+flare,-21],[0,-17]])
        polygon(c,cyan,[[-4-flare,-21],[0,-24-flare],[4+flare,-21],[0,-19]])
        if(ph===3){
          // Twin angled flanking cyan crown shards hovering cleanly beside the core prism
          for(const d of [-1,1]){
            polygon(c,ink,[[d*7,-19],[d*(13+flare),-28-flare],[d*14,-18],[d*9,-15]])
            polygon(c,cyan,[[d*8,-19],[d*(12+flare),-26-flare],[d*12,-18],[d*9,-16]])
            rect(c,d*10-1,-22-flare,2,4,ice)
          }
          // Vertical chest energy conduits (same armor silhouette!)
          for(const d of [-1,1])rect(c,d*5-1,-6,2,10,cyan)
        }
      }else{
        // Equivalent crimson-gold Sentinel evolution: flared horns + swept mantle fins in Phase 3
        if(ph>=2){
          for(const d of [-1,1]){
            polygon(c,ink,[[d*(wide+6),-15-flare],[d*(wide+12),-20-flare],[d*(wide+10),-2],[d*(wide+5),-4]])
            polygon(c,ph===3?'#c95e36':plate,[[d*(wide+6),-14-flare],[d*(wide+11),-19-flare],[d*(wide+9),-3],[d*(wide+6),-5]])
            if(ph===3)line(c,d*(wide+7),-14-flare,d*(wide+10),-4,gold,2)
          }
        }
        for(const d of [-1,1]){
          polygon(c,ink,[[d*4,-15],[d*(12+flare),-24-flare],[d*8,-14]])
          polygon(c,gold,[[d*5,-16],[d*(10+flare),-21-flare],[d*7,-15]])
        }
        if(ph===3){
          for(const d of [-1,1])rect(c,d*5-1,-6,2,10,'#ff7a70')
          polygon(c,gold,[[-3,-20],[0,-25],[3,-20],[0,-16]])
        }
      }
    }
    polygon(c,ink,[[-7,-17],[7,-17],[8,-10],[5,-8],[-5,-8],[-8,-10]])
    polygon(c,r==='warden'?'#7ab5d6':r==='sentinel'?'#d9c6c9':plate,[[-6,-16],[6,-16],[6,-11],[4,-9],[-4,-9],[-6,-11]])
    rect(c,-5,-14,11,4,ink)
    rect(c,-2,-13,7,2,hot);rect(c,3,-13,2,1,ice)
    // Heavy directional riot shield for guard units
    if(e.hp>0&&shielding(e)){
      polygon(c,ink,[[10,-15],[17,-12],[17,11],[10,14]])
      polygon(c,'#c95e36',[[11,-13],[15,-11],[15,10],[11,12]])
      line(c,14,-11,14,10,gold,2)
      rect(c,12,-4,2,6,'#ffe7b0')
    }
    // Staggered / open vulnerable sparks
    if(e.open>0){
      rect(c,-4,-22,2,3,'#e7e4f8');rect(c,2,-24,2,4,'#ffd790')
    }
  }
  if(warning>0){
    rect(c,-1,-27,2,6,gold);rect(c,-1,-20,2,2,ice)
    glow(c,0,-8,11,'#ff7c4d3e')
  }
  c.restore()
  if(e.hp>0&&!boss&&e.hp<e.max){
    rect(c,e.x-11,mid(e)-23,22,3,ink)
    rect(c,e.x-10,mid(e)-22,Math.round(20*e.hp/e.max),1,'#ff8c71')
  }
}

export function portrait(canvas:HTMLCanvasElement,name:string,expr:Expression='neutral',variant=0){
  const c=canvas.getContext('2d')!;c.imageSmoothingEnabled=false
  c.clearRect(0,0,canvas.width,canvas.height)
  const img=asset('portraits/'+slug(name)+'-'+expr)||asset('portraits/'+slug(name))
  if(img)c.drawImage(img,0,0,64,64)
  else if(['Iris','Radio'].includes(name)){
    const waveCol=expr==='alert'?gold:cyan
    for(let n=-20;n<=20;n++){
      const h=(20-Math.abs(n))*(name==='Radio'?.2+Math.abs(Math.sin(n)):.9)
      rect(c,n+32,32-h,1,2*h,n<0?waveCol:'#815dea')
    }
    glow(c,32,32,26,expr==='alert'?'#ffca7577':'#98fff777')
  }else if(name==='Sentinel'){
    c.save();c.translate(32,48);c.scale(1.4,1.4)
    robot(c,{x:0,y:29,boss:true,role:'sentinel',dir:1,hp:1,max:1,open:0,warning:0,flash:0} as Enemy,0)
    c.restore()
  }else{
    const id=getIdentity(name,variant)
    likeness(c,name,expr,styles[name]||id.colors,variant)
  }
}

export function seedling(c:Pen,x:number,y:number,t:number){
  const sway=Math.round(Math.sin(t*2.1))
  c.save();c.translate(Math.round(x),Math.round(y))
  disk(c,0,0,8,'#0e0a2088',.36)
  // Glazed terracotta planter with curved rim & dark damp soil
  polygon(c,ink,[[-6,-9],[6,-9],[5,0],[-5,0]])
  polygon(c,'#9c574e',[[-5,-8],[5,-8],[4,-1],[-4,-1]])
  rect(c,-4,-8,2,7,'#c47864')
  rect(c,-6,-10,12,3,ink);rect(c,-5,-9,10,1,'#d48b6e')
  rect(c,-4,-9,8,2,'#3a2729')
  // Two fresh sprout leaves and one closed violet-rose bud (unopened in demo!)
  line(c,0,-9,sway,-16,'#4d9e66',2)
  polygon(c,'#67be7e',[[0,-13],[-5+sway,-15],[-6+sway,-12],[-1,-11]])
  polygon(c,'#91e39e',[[1,-13],[5+sway,-14],[6+sway,-11],[1,-11]])
  disk(c,sway,-17,2.4,'#c394ff');rect(c,sway-1,-18,2,2,'#ffd8ee')
  c.restore()
}

export function walker(c:Pen,name:string,x:number,y:number,a:number,t:number,step=0,gun=false,loadout?:Loadout,action?:Motion){
  const style=coats[loadout?.look||'envoy']
  const id=getIdentity(name,action?.variant||0)
  const colors=name==='NICRIS'?[style.cloth,style.trim,style.hair,'#c47c60']:name==='Resident'&&(action?.variant||0)>0?id.colors:styles[name]||id.colors
  const blink=Math.sin(t*.85+x*.03)>.965
  const motion:Motion=action||{
    pose:gun?'recoil':step?'walk':'idle',
    phase:Math.floor((step?step/6.28:t*.48)*8)%8,
    blade:loadout?.blade||'pulse',
    blink,
    sway:Math.sin(t*2.1+x*.04)*.16
  }
  const base='sprites/characters/'+slug(name),sheet=asset(base+'-'+motion.pose)
  const d=(Math.round(a/(Math.PI/4))+8)%8
  if(sheet&&sheet.width>=512&&sheet.height>=512){
    c.drawImage(sheet,motion.phase*64,d*64,64,64,Math.round(x)-32,Math.round(y)-56,64,64);return
  }
  const pic=asset(base)
  if(pic){
    const frame=gun?5:step?1+Math.floor(step/2)%4:0
    const row=Math.sin(a)<-.5?2:Math.abs(Math.cos(a))>.64?1:0
    c.save();c.translate(Math.round(x),Math.round(y));c.scale(Math.cos(a)<0?-1:1,1)
    c.drawImage(pic,pic.width>64*frame?64*frame:0,pic.height>row*64?64*row:0,64,64,-18,-36,36,36)
    c.restore();return
  }
  figure(c,name,colors,x,y,a,{...motion,blink:motion.blink??blink})
}
