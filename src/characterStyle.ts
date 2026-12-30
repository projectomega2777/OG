// Pure shared character identity table consumed by 2D portraits, 2D/2.5D sprites,
// and 3D voxel rigs so face shapes, proportions, postures and silhouettes match 1:1
// at playable scale across all three views. Zero DOM/WebGL imports.

export type FaceShape='oval'|'round'|'square'|'angular'|'heart'|'elder'|'long'
export type EyeShape='sharp'|'wide'|'narrow'|'warm'|'stern'|'tired'|'squint'
export type BrowShape='angled'|'soft'|'bushy'|'arched'|'heavy'|'flat'
export type HairStyle='spiky'|'braid'|'sidepart'|'crop'|'bun'|'scarf'|'bob'|'undercut'|'swept'|'none'|'bangs'|'shaggy'|'puffs'
export type BuildPreset='athletic'|'petite'|'stooped'|'broad'|'tall'|'stocky'|'lean'|'muscular'|'slight'|'sturdy'
export type IdleAction='breath'|'water'|'sweep'|'mill'|'carry'|'stall'|'hammer'|'patrol'|'read'|'cane'|'lookout'
export type Accessory='prism'|'hairclip'|'cane'|'goggles'|'badge'|'visor'|'satchel'|'toque'|'shawl'|'sack'|'strawhat'|'brooch'|'headband'|'halberd'|'monocle'|'blossom'|'crate'|'glasses'|'staff'|'none'

export interface CharIdentity {
  colors:[string,string,string,string] // [coat, trim, hair, skin]
  face:FaceShape
  eyes:EyeShape
  brows:BrowShape
  hair:HairStyle
  build:BuildPreset
  height:number      // 0.92..1.08 multiplier applied in 2D/2.5D & 3D
  shoulder:number    // 0.86..1.18 torso/shoulder width factor
  belly:number       // 0..0.28 waist/belly roundness
  headScale:number   // 0.94..1.08 head proportion
  stoop:number       // 0..0.22 forward resting hunch (Jan, Porter)
  age:'young'|'adult'|'mature'|'elder'
  iris:string
  pace:number        // walk/breath speed factor
  bounce:number      // vertical step bounce factor
  armSwing:number    // arm swing amplitude
  idleAction:IdleAction
  accessory:Accessory
  skirt?:boolean
  scar?:boolean
  mustache?:boolean
  stubble?:boolean
  freckles?:boolean
  wrinkles?:boolean
  eyepiece?:'glasses'|'goggles'|'monocle'|'none'
  hat?:'toque'|'scarf'|'capNera'|'capVey'|'strawMiller'|'strawGardener'|'helm'|'headband'|'capPorter'|'capRanger'|'blossom'|'none'
  cape?:'hero'|'ivara'|'vey'|'none'
}

export const charIdentities:Record<string,CharIdentity>={
  NICRIS:{
    colors:['#303049','#8e66fe','#211930','#c47c60'],
    face:'angular',eyes:'sharp',brows:'angled',hair:'spiky',build:'athletic',
    height:1.0,shoulder:1.0,belly:0,headScale:1.0,stoop:0,age:'young',
    iris:'#2e3f64',pace:1.0,bounce:1.0,armSwing:1.0,idleAction:'lookout',
    accessory:'prism',eyepiece:'none',hat:'none',cape:'hero'
  },
  Lina:{
    colors:['#545276','#c394ff','#a65042','#dc926a'],
    face:'heart',eyes:'wide',brows:'soft',hair:'braid',build:'petite',
    height:0.93,shoulder:0.86,belly:0,headScale:1.03,stoop:0,age:'young',
    iris:'#6c4435',pace:1.12,bounce:1.25,armSwing:1.12,idleAction:'water',
    accessory:'hairclip',skirt:true,freckles:true,eyepiece:'none',hat:'none',cape:'none'
  },
  Jan:{
    colors:['#474365','#ffbb76','#e9d7c5','#a8674e'],
    face:'elder',eyes:'warm',brows:'bushy',hair:'sidepart',build:'stooped',
    height:0.94,shoulder:0.96,belly:0.14,headScale:1.02,stoop:0.18,age:'elder',
    iris:'#46383e',pace:0.72,bounce:0.55,armSwing:0.5,idleAction:'cane',
    accessory:'cane',mustache:true,wrinkles:true,eyepiece:'none',hat:'none',cape:'none'
  },
  Rook:{
    colors:['#545065','#ffc05a','#412331','#bd7c5f'],
    face:'square',eyes:'sharp',brows:'heavy',hair:'shaggy',build:'broad',
    height:1.03,shoulder:1.12,belly:0.06,headScale:0.98,stoop:0.02,age:'adult',
    iris:'#4d382c',pace:1.06,bounce:1.08,armSwing:1.14,idleAction:'stall',
    accessory:'goggles',eyepiece:'goggles',hat:'none',cape:'none'
  },
  Ivara:{
    colors:['#353252','#fdb870','#514057','#b87a5f'],
    face:'long',eyes:'stern',brows:'angled',hair:'bun',build:'tall',
    height:1.06,shoulder:1.04,belly:0,headScale:0.96,stoop:-0.05,age:'mature',
    iris:'#3e3148',pace:0.92,bounce:0.62,armSwing:0.72,idleAction:'patrol',
    accessory:'badge',scar:true,wrinkles:true,eyepiece:'none',hat:'none',cape:'ivara'
  },
  Sol:{
    colors:['#c9ccdc','#ad8cf8','#f4ede1','#bf7d63'],
    face:'long',eyes:'tired',brows:'soft',hair:'bob',build:'slight',
    height:0.99,shoulder:0.9,belly:0,headScale:1.0,stoop:0.1,age:'mature',
    iris:'#54466b',pace:0.86,bounce:0.7,armSwing:0.65,idleAction:'read',
    accessory:'visor',wrinkles:true,eyepiece:'glasses',hat:'none',cape:'none',skirt:true
  },
  Sera:{
    colors:['#944236','#f19e64','#311b26','#94543e'],
    face:'angular',eyes:'squint',brows:'heavy',hair:'undercut',build:'athletic',
    height:0.98,shoulder:1.02,belly:0,headScale:0.98,stoop:0.03,age:'adult',
    iris:'#55352d',pace:1.08,bounce:1.05,armSwing:1.15,idleAction:'hammer',
    accessory:'goggles',eyepiece:'goggles',hat:'headband',cape:'none'
  },
  Tala:{
    colors:['#6b4558','#ffca75','#2d1c30','#bd785d'],
    face:'round',eyes:'warm',brows:'arched',hair:'scarf',build:'stocky',
    height:0.95,shoulder:0.98,belly:0.1,headScale:1.03,stoop:0,age:'adult',
    iris:'#422a2a',pace:0.98,bounce:0.98,armSwing:1.1,idleAction:'stall',
    accessory:'shawl',skirt:true,eyepiece:'none',hat:'scarf',cape:'none'
  },
  Bram:{
    colors:['#7d503e','#f8e2b5','#5e4a44','#c98968'],
    face:'round',eyes:'warm',brows:'bushy',hair:'crop',build:'stocky',
    height:1.03,shoulder:1.18,belly:0.26,headScale:1.01,stoop:0.02,age:'mature',
    iris:'#4f3728',pace:0.85,bounce:0.9,armSwing:0.95,idleAction:'mill',
    accessory:'toque',mustache:true,wrinkles:true,eyepiece:'none',hat:'toque',cape:'none'
  },
  Nera:{
    colors:['#2f566c','#7efaf1','#1d182f','#b6725a'],
    face:'angular',eyes:'narrow',brows:'angled',hair:'undercut',build:'lean',
    height:0.92,shoulder:0.88,belly:0,headScale:0.99,stoop:0.06,age:'young',
    iris:'#284b59',pace:1.24,bounce:1.18,armSwing:1.26,idleAction:'carry',
    accessory:'satchel',eyepiece:'none',hat:'capNera',cape:'none'
  },
  Vey:{
    colors:['#3b425c','#ffc572','#8a839e','#a36752'],
    face:'square',eyes:'narrow',brows:'heavy',hair:'sidepart',build:'tall',
    height:1.05,shoulder:1.08,belly:0.06,headScale:0.97,stoop:0,age:'mature',
    iris:'#3e3b4f',pace:0.84,bounce:0.65,armSwing:0.78,idleAction:'lookout',
    accessory:'badge',stubble:true,wrinkles:true,eyepiece:'none',hat:'capVey',cape:'vey'
  },
  Miller:{
    colors:['#8a755b','#c85a4a','#523a2c','#c68a65'],
    face:'square',eyes:'squint',brows:'bushy',hair:'shaggy',build:'broad',
    height:1.05,shoulder:1.15,belly:0.14,headScale:0.99,stoop:0.05,age:'mature',
    iris:'#4b3526',pace:0.88,bounce:0.86,armSwing:1.05,idleAction:'mill',
    accessory:'sack',stubble:true,eyepiece:'none',hat:'strawMiller',cape:'none'
  },
  Gardener:{
    colors:['#4c6e4b','#e8c77a','#5c3f31','#b57758'],
    face:'oval',eyes:'warm',brows:'soft',hair:'bob',build:'stooped',
    height:0.96,shoulder:0.92,belly:0.08,headScale:1.02,stoop:0.11,age:'elder',
    iris:'#3f4c36',pace:0.8,bounce:0.72,armSwing:0.9,idleAction:'water',
    accessory:'strawhat',wrinkles:true,eyepiece:'none',hat:'strawGardener',cape:'none'
  },
  Innkeeper:{
    colors:['#783948','#f2cf94','#3a242c','#c88868'],
    face:'round',eyes:'wide',brows:'arched',hair:'puffs',build:'stocky',
    height:0.98,shoulder:1.02,belly:0.14,headScale:1.04,stoop:0,age:'adult',
    iris:'#4b2e2e',pace:1.02,bounce:1.1,armSwing:1.16,idleAction:'sweep',
    accessory:'brooch',skirt:true,eyepiece:'none',hat:'none',cape:'none'
  },
  Carpenter:{
    colors:['#6e5038','#d4a86a','#422e24','#a66849'],
    face:'square',eyes:'squint',brows:'heavy',hair:'crop',build:'muscular',
    height:1.07,shoulder:1.18,belly:0.05,headScale:0.96,stoop:0.03,age:'adult',
    iris:'#3f2b22',pace:0.94,bounce:0.84,armSwing:1.12,idleAction:'hammer',
    accessory:'headband',stubble:true,eyepiece:'none',hat:'headband',cape:'none'
  },
  Guard:{
    colors:['#384460','#f2b866','#2d2534','#bd8262'],
    face:'long',eyes:'stern',brows:'flat',hair:'crop',build:'tall',
    height:1.08,shoulder:1.14,belly:0,headScale:0.95,stoop:-0.04,age:'adult',
    iris:'#30384f',pace:0.88,bounce:0.55,armSwing:0.65,idleAction:'patrol',
    accessory:'halberd',eyepiece:'none',hat:'helm',cape:'none'
  },
  Artisan:{
    colors:['#474b78','#92d8e0','#5a3832','#cc8d6e'],
    face:'oval',eyes:'squint',brows:'arched',hair:'swept',build:'lean',
    height:0.98,shoulder:0.9,belly:0,headScale:1.0,stoop:0.06,age:'adult',
    iris:'#354a5c',pace:0.95,bounce:0.8,armSwing:0.88,idleAction:'stall',
    accessory:'monocle',eyepiece:'monocle',hat:'none',cape:'none'
  },
  Florist:{
    colors:['#8e5159','#f8d99a','#653f34','#ce8e63'],
    face:'heart',eyes:'wide',brows:'soft',hair:'bun',build:'petite',
    height:0.92,shoulder:0.86,belly:0,headScale:1.05,stoop:0,age:'young',
    iris:'#5c382c',pace:1.06,bounce:1.18,armSwing:1.05,idleAction:'water',
    accessory:'blossom',skirt:true,freckles:true,eyepiece:'none',hat:'blossom',cape:'none'
  },
  Porter:{
    colors:['#537569','#c89554','#342532','#a46544'],
    face:'square',eyes:'tired',brows:'heavy',hair:'crop',build:'sturdy',
    height:1.03,shoulder:1.15,belly:0.12,headScale:0.97,stoop:0.15,age:'adult',
    iris:'#362a26',pace:0.82,bounce:0.78,armSwing:0.75,idleAction:'carry',
    accessory:'crate',stubble:true,eyepiece:'none',hat:'capPorter',cape:'none'
  },
  Scholar:{
    colors:['#586793','#f6cd8d','#3d2e35','#d8986c'],
    face:'long',eyes:'narrow',brows:'soft',hair:'bob',build:'slight',
    height:0.97,shoulder:0.86,belly:0,headScale:1.02,stoop:0.08,age:'adult',
    iris:'#443d58',pace:0.84,bounce:0.65,armSwing:0.62,idleAction:'read',
    accessory:'glasses',skirt:true,eyepiece:'glasses',hat:'none',cape:'none'
  },
  Ranger:{
    colors:['#364566','#f5b164','#564050','#b47956'],
    face:'angular',eyes:'sharp',brows:'flat',hair:'swept',build:'tall',
    height:1.06,shoulder:1.02,belly:0,headScale:0.96,stoop:0,age:'adult',
    iris:'#3f3c42',pace:1.04,bounce:0.9,armSwing:0.82,idleAction:'lookout',
    accessory:'staff',eyepiece:'none',hat:'capRanger',cape:'none'
  },
  Resident:{
    colors:['#4b4564','#e898a8','#4e3a46','#c27f62'],
    face:'oval',eyes:'warm',brows:'soft',hair:'bangs',build:'athletic',
    height:0.98,shoulder:0.95,belly:0.04,headScale:1.01,stoop:0.02,age:'adult',
    iris:'#42323c',pace:0.96,bounce:0.96,armSwing:0.96,idleAction:'breath',
    accessory:'none',eyepiece:'none',hat:'none',cape:'none'
  },
  Survivor:{
    colors:['#564564','#85daca','#4f3a4a','#aa6d55'],
    face:'oval',eyes:'tired',brows:'soft',hair:'shaggy',build:'lean',
    height:0.97,shoulder:0.92,belly:0,headScale:1.0,stoop:0.08,age:'adult',
    iris:'#3f313e',pace:0.94,bounce:0.88,armSwing:0.88,idleAction:'breath',
    accessory:'none',eyepiece:'none',hat:'none',cape:'none'
  },
  'Dock operator':{
    colors:['#87584a','#ffcd91','#594363','#bf7858'],
    face:'square',eyes:'squint',brows:'heavy',hair:'crop',build:'sturdy',
    height:1.02,shoulder:1.1,belly:0.1,headScale:0.98,stoop:0.04,age:'mature',
    iris:'#43322c',pace:0.92,bounce:0.82,armSwing:0.95,idleAction:'carry',
    accessory:'satchel',stubble:true,eyepiece:'none',hat:'capPorter',cape:'none'
  }
}

export const RESIDENT_SWATCHES:[string,string,string,string][]=[
  ['#4b4564','#e898a8','#4e3a46','#c27f62'],
  ['#43616b','#f2c87e','#2f242c','#a6684c'],
  ['#6e4d57','#9adfd4','#6b4838','#d4916b'],
  ['#5b6248','#e8c994','#3a3038','#b57858']
]

export function getIdentity(name:string,variant=0):CharIdentity{
  const base=charIdentities[name]||charIdentities.Resident
  if(name==='Resident'&&variant>0){
    const sw=RESIDENT_SWATCHES[variant%RESIDENT_SWATCHES.length]
    const heights=[0.95,0.99,1.03,0.93]
    const hairs:HairStyle[]=['bangs','bob','crop','swept']
    const faces:FaceShape[]=['oval','round','angular','heart']
    const idx=variant%4
    return {...base,colors:sw,height:heights[idx],hair:hairs[idx],face:faces[idx],skirt:idx===1||idx===3,idleAction:idx===2?'sweep':'breath'}
  }
  return base
}
