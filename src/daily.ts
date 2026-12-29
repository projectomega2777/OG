import type {Pt} from './data.ts'
import type {Npc} from './world.ts'
import type {Run} from './save.ts'

export interface GardenPlot extends Pt {id:string}
export const gardenPlots:GardenPlot[]=[
  {id:'plot-west',x:276,y:284},
  {id:'plot-south',x:621,y:418},
  {id:'plot-seedling',x:698,y:322}
]

export const parcelSpot:Pt={x:446,y:262}
export const observatoryConsole:Pt={x:288,y:126}
export const watchtowerConsole:Pt={x:322,y:160}

export interface SkyReading {
  planet:'aven'|'neris'|'thalos'|'veyra'
  en:string
  hi:string
}
// Harmless grounded world observation inside Aven's Observatory (zero multiverse spoilers!).
export const skyReadings:SkyReading[]=[
  {planet:'aven',
    en:'Clear morning atmosphere above the cliff plateau. Wind drifting north-east.',
    hi:'चट्टानी पठार के ऊपर साफ़ सुबह का आसमान। हवा उत्तर-पूर्व की ओर बह रही है।'},
  {planet:'neris',
    en:'Harbor beacon pattern flickers briefly near the outer dock sector.',
    hi:'बाहरी डॉक क्षेत्र के पास बंदरगाह बीकन की रोशनी हल्की झिलमिला रही है।'},
  {planet:'thalos',
    en:'High-altitude research array steady. Faint recurring timestamp drift logged.',
    hi:'ऊँचाई पर स्थित अनुसंधान एरे स्थिर है। हल्का आवर्ती टाइमस्टैम्प अंतर दर्ज।'},
  {planet:'veyra',
    en:'Warm festival lanterns visible along Boundary 01. Transit lane quiet.',
    hi:'सीमा 01 पर उत्सव की गर्म रोशनियाँ दिखाई दे रही हैं। मार्ग शांत है।'}
]

export const npcPatrols:Record<string,{dx:number;dy:number;speed:number}>={
  Jan:{dx:20,dy:0,speed:.48},
  Tala:{dx:28,dy:0,speed:.55},
  Bram:{dx:22,dy:0,speed:.44},
  Vey:{dx:30,dy:0,speed:.38},
  Nera:{dx:18,dy:0,speed:.46}
}

export function liveNpcPos(n:Npc,t:number,player:Pt,activeCombat:boolean):Pt{
  const p=npcPatrols[n.label]
  if(!p||activeCombat||Math.hypot(player.x-n.x,player.y-n.y)<72)return {x:n.x,y:n.y}
  const offset=Math.sin(t*p.speed)
  return {x:Math.round(n.x+offset*p.dx),y:Math.round(n.y+offset*p.dy)}
}

export interface DailyProgress {
  wateredCount:number; totalPlots:number; gardenDone:boolean
  parcelState:'none'|'carried'|'bram'|'tala'; parcelDone:boolean
  observed:boolean; watchtowerChecked:boolean
  supplies:string[]
  completed:number; total:number
}

export function dailySummary(run:Run):DailyProgress{
  const watered=Array.isArray(run.watered)?run.watered:[]
  const parcel=run.parcel||'none'
  const gardenDone=watered.length>=gardenPlots.length
  const parcelDone=parcel==='bram'||parcel==='tala'
  const observed=Boolean(run.observed)
  const watchtowerChecked=Boolean(run.watchtowerChecked)
  const supplies=Array.isArray(run.supplies)?run.supplies:[]
  return {
    wateredCount:watered.length,
    totalPlots:gardenPlots.length,
    gardenDone,
    parcelState:parcel,
    parcelDone,
    observed,
    watchtowerChecked,
    supplies,
    completed:Number(gardenDone)+Number(parcelDone)+Number(observed)+Number(watchtowerChecked),
    total:4
  }
}

export function contextualNpcReply(label:string,run:Run,lang:'en'|'hi'):string|null{
  const d=dailySummary(run)
  if(label==='Lina'&&d.gardenDone){
    return lang==='hi'
      ?'लीना: पौधे तो चमक उठे! अब सच में लग रहा है कि कल तक कली खिल जाएगी।'
      :'Lina: Look how bright the garden looks! That bud might actually open by tomorrow.'
  }
  if(label==='Jan'&&d.parcelState==='carried'){
    return lang==='hi'
      ?'जान: पार्सल मिल गया? पूर्व में ताला या बेकरी में ब्राम—दोनों को इसकी ज़रूरत थी।'
      :'Jan: You grabbed the parcel! Tala at Market Hall or Bram at the Bakery will gladly take it.'
  }
  if(label==='Jan'&&d.parcelDone){
    return lang==='hi'
      ?'जान: पार्सल पहुँचाने के लिए शुक्रिया। मोहल्ले का भरोसा छोटी मदद से ही बनता है।'
      :'Jan: Thank you for dropping off the parcel. Good neighbors keep this cliff-top running.'
  }
  if(label==='Bram'&&d.parcelState==='bram'){
    return lang==='hi'
      ?'ब्राम: गर्म रोटियों के साथ धन्यवाद, दूत! नेरिस से आने वाले आटे की देरी की खबर मिली क्या?'
      :'Bram: Much appreciated, envoy! Still no word why the Neris flour crate missed the lift.'
  }
  if(label==='Tala'&&d.parcelState==='tala'){
    return lang==='hi'
      ?'ताला: एकदम सही समय पर! बाक़ी कूरियर भी कह रहे थे कि उत्तरी डॉक पर कुछ अजीब हुआ है।'
      :'Tala: Right on time! Two couriers mentioned strange light drops near the outer docks.'
  }
  if(label==='Vey'&&d.watchtowerChecked){
    return lang==='hi'
      ?'वे: वह अनजान गूँज अभी भी चार-ग्रह चार्ट से मेल नहीं खाती। कमांडर के सामने इसे ज़रूर रखना।'
      :'Vey: That premature echo still matches none of our four worlds. Keep your guard up.'
  }
  if(label==='Nera'&&(d.watchtowerChecked||d.observed)){
    return lang==='hi'
      ?'नेरा: बिना मुहर वाली नेरिस सूची और बीकन की गूँज—दोनों एक ही तरफ़ इशारा कर रहे हैं।'
      :'Nera: An unstamped Neris manifest and an early beacon echo—both point to trouble past the docks.'
  }
  if((label==='Rook'||label==='Ivara')&&d.observed){
    return lang==='hi'
      ?'वेधशाला की रीडिंग दर्ज हो चुकी है। चारों ग्रहों में नेरिस का बीकन सबसे अजीब लगा।'
      :'Your sky sweep is logged. Of all four worlds, the Neris beacon flicker stands out.'
  }
  return null
}
