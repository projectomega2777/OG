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

// Small, once-only grounded personal & neighborhood inspections inside existing Aven interiors.
// Zero extra maps, zero farming exploits, zero multiverse spoilers.
export interface LocalInspect extends Pt {
  id:string; room:string
  labelEn:string; labelHi:string
  noteEn:string; noteHi:string
  energy:number; score:number
}
export const localInspects:LocalInspect[]=[
  {id:'estate-seal',room:'Vale Estate',x:322,y:170,
    labelEn:'Inspect envoy seal',labelHi:'दूत की मुहर देखें',
    noteEn:'Father kept the brass compass seal beside the household ledger — names of docks and families who needed help.',
    noteHi:'पिताजी ने घर के बहीखाते के पास पीतल की कम्पास मुहर रखी थी — उन डॉक और परिवारों के नाम जिन्हें मदद चाहिए थी।',
    energy:15,score:80},
  {id:'bakery-ledger',room:'Cliff Bakery',x:322,y:170,
    labelEn:'Check hearth ledger',labelHi:'बेकरी बहीखाता देखें',
    noteEn:'Warm loaves cooled by dawn. Neris grain crate is marked late — no alarm issued.',
    noteHi:'सुबह की गर्म रोटियाँ ठंडी हो रही हैं। नेरिस अनाज की खेप पर “देरी” दर्ज है — कोई अलार्म नहीं।',
    energy:15,score:80},
  {id:'market-board',room:'Market Hall',x:322,y:170,
    labelEn:'Read market notice',labelHi:'बाज़ार सूचना पढ़ें',
    noteEn:'Festival ribbon crates from Veyra arrived early. Lina reserved a small spool for the terrace.',
    noteHi:'वेरा से उत्सव रिबन की पेटी समय से पहले पहुँची। लीना ने छत के लिए छोटा रोल अलग रखा है।',
    energy:15,score:80},
  {id:'courier-board',room:'Courier House',x:322,y:170,
    labelEn:'Check dispatch log',labelHi:'डाक सूची देखें',
    noteEn:'Two harbor dispatches bear matching dates without a port stamp.',
    noteHi:'बंदरगाह की मुहर के बिना दो संदेशों पर एक ही तारीख़ दर्ज है।',
    energy:15,score:80}
]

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
  if(n.errand){
    const [x,y]=n.errand
    const duration=Math.hypot(x-n.x,y-n.y)/22
    const cycle=2*duration+6
    const seconds=((t+n.x*.37)%cycle+cycle)%cycle
    // Pause at each end to browse or watch the road. Conversations pause game time.
    const u=Math.max(0,Math.min(1,(Math.min(seconds,cycle-seconds)-1.5)/duration))
    return {x:Math.round(n.x+(x-n.x)*u),y:Math.round(n.y+(y-n.y)*u)}
  }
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
  inspectedCount:number; totalInspects:number; inspected:string[]
  completed:number; total:number
}

export interface StagePrereq {
  done:number; total:number; complete:boolean
  nextRoom:string; nextPoint:Pt; nextLabel:string; hint:string
}

// Explicit mandatory prerequisites for opening Aven story progression ('promise').
// Never locks saves already past 'promise', never blocks free exploration, zero duplicate rewards.
export function stagePrereqs(stageId:string,run:Run,lang:'en'|'hi'='en'):StagePrereq|null{
  if(stageId!=='promise')return null
  const watered=Array.isArray(run.watered)?run.watered:[]
  const inspected=Array.isArray(run.inspected)?run.inspected:[]
  const parcel=run.parcel||'none'
  const sealDone=inspected.includes('estate-seal')
  const parcelDone=parcel==='bram'||parcel==='tala'
  const gardenDone=watered.length>=gardenPlots.length
  const done=Number(sealDone)+Number(parcelDone)+Number(gardenDone)
  const total=3
  if(done===total)return {done,total,complete:true,nextRoom:'',nextPoint:{x:660,y:313},nextLabel:'',hint:''}
  if(!sealDone){
    const seal=localInspects.find(x=>x.id==='estate-seal')!
    return {
      done,total,complete:false,nextRoom:'Vale Estate',nextPoint:{x:seal.x,y:seal.y},
      nextLabel:lang==='hi'?'वेल एस्टेट में मुहर देखें':'Inspect envoy seal in Vale Estate',
      hint:lang==='hi'?'लीना से पहले: वेल एस्टेट में मुहर देखें, पार्सल पहुँचाएँ और पौधों को पानी दें।'
        :'Before meeting Lina: check Vale Estate seal, deliver the parcel & water all 3 plants.'
    }
  }
  if(!parcelDone){
    if(parcel==='carried'){
      return {
        done,total,complete:false,nextRoom:'',nextPoint:{x:1960,y:595},
        nextLabel:lang==='hi'?'पार्सल ताला या ब्राम को दें':'Deliver parcel to Tala or Bram',
        hint:lang==='hi'?'पार्सल पूर्व में ताला (बाज़ार हॉल) या ब्राम (बेकरी) को दें।'
          :'Deliver the parcel east to Tala (Market Hall) or Bram (Cliff Bakery).'
      }
    }
    return {
      done,total,complete:false,nextRoom:'',nextPoint:{...parcelSpot},
      nextLabel:lang==='hi'?'एस्टेट से पार्सल उठाएँ':'Pick up estate parcel',
      hint:lang==='hi'?'वेल एस्टेट के बाहर से पार्सल उठाकर ताला या ब्राम को दें।'
        :'Pick up the parcel outside Vale Estate and deliver it to Tala or Bram.'
    }
  }
  const plot=gardenPlots.find(p=>!watered.includes(p.id))||gardenPlots[0]
  const left=gardenPlots.length-watered.length
  return {
    done,total,complete:false,nextRoom:'',nextPoint:{x:plot.x,y:plot.y},
    nextLabel:lang==='hi'?`पौधों को पानी दें (${left} शेष)`:`Water garden plants (${left} left)`,
    hint:lang==='hi'?`बगीचे के ${left} पौधों को पानी देकर लीना से मिलें।`
      :`Water ${left} remaining garden plant${left===1?'':'s'} before meeting Lina.`
  }
}

export function dailySummary(run:Run):DailyProgress{
  const watered=Array.isArray(run.watered)?run.watered:[]
  const parcel=run.parcel||'none'
  const gardenDone=watered.length>=gardenPlots.length
  const parcelDone=parcel==='bram'||parcel==='tala'
  const observed=Boolean(run.observed)
  const watchtowerChecked=Boolean(run.watchtowerChecked)
  const supplies=Array.isArray(run.supplies)?run.supplies:[]
  const inspected=Array.isArray(run.inspected)?run.inspected:[]
  return {
    wateredCount:watered.length,
    totalPlots:gardenPlots.length,
    gardenDone,
    parcelState:parcel,
    parcelDone,
    observed,
    watchtowerChecked,
    supplies,
    inspectedCount:inspected.length,
    totalInspects:localInspects.length,
    inspected,
    completed:Number(gardenDone)+Number(parcelDone)+Number(observed)+Number(watchtowerChecked),
    total:4
  }
}

export const npcGreetings:Record<string,Record<'en'|'hi',string>>={
  Miller:{
    en:'Wind is steady off the east ridge—the sails are grinding this week’s flour. The granary sits just down the lane.',
    hi:'पूर्वी चोटी से हवा ठीक बह रही है—पवनचक्की में इस सप्ताह का आटा पिस रहा है। अनाजघर आगे ही है।'
  },
  Gardener:{
    en:'Most terrace beds come from our glass conservatory. Follow the stone lane west if you want the riverbend garden.',
    hi:'अधिकांश क्यारियाँ हमारे काँच घर से तैयार होती हैं। नदी किनारे के बगीचे के लिए पश्चिम की राह जाएँ।'
  },
  Innkeeper:{
    en:'Kettle is warm and benches are clear. Travelers from the southern gate usually stop here before dusk.',
    hi:'चाय गरम है और आँगन शांत है। दक्षिणी द्वार के यात्री अक्सर शाम से पहले यहीं रुकते हैं।'
  },
  Carpenter:{
    en:'We milled fresh timber beams for the southern bridge rails. Good wood holds a ridge town together.',
    hi:'दक्षिणी पुल की रेलिंग के लिए नई लकड़ी तैयार की है। मज़बूत ढाँचे ही पहाड़ी शहर को सँभालते हैं।'
  },
  Guard:{
    en:'All six river bridges are open and lantern posts are stocked. Keep to the lit roads after sunset.',
    hi:'सभी छह नदी पुल खुले हैं और लालटेनें तैयार हैं। सूर्यास्त के बाद रोशनी वाले रास्तों पर रहें।'
  },
  IvaraHQ:{
    en:'Command HQ coordinates Aven’s watch, archives and field teams across all three wings. Use the stairs below whenever you wish to review operations.',
    hi:'कमांड मुख्यालय तीनों तलों से एवेन की निगरानी, संग्रह और फ़ील्ड दलों का समन्वय करता है। जब चाहें नीचे की सीढ़ियों से कार्य देख सकते हैं।'
  },
  Artisan:{
    en:'Brass lantern glass and sewn field ledgers—half the cliff-top shops carry our mark from the artisan ward.',
    hi:'पीतल के लालटेन और सिले हुए बहीखाते—पहाड़ी की आधी दुकानें हमारी कार्यशाला से आती हैं।'
  },
  Florist:{
    en:'Fresh meadow sprays for the market stalls and Vale Estate planters. Mind the gravel edges.',
    hi:'बाज़ार की दुकानों और वेल एस्टेट की क्यारियों के लिए ताज़े फूल हैं। रास्ते साफ़ रखे हैं।'
  },
  Porter:{
    en:'Grain sacks north to the mill, lanterns south to the gate—busy morning on the terraces.',
    hi:'अनाज की बोरियाँ उत्तर चक्की तक और लालटेनें दक्षिण द्वार तक—आज सुबह काम तेज़ है।'
  },
  Scholar:{
    en:'The chapel bell and watchtower both track clear skies today. Lovely light over the valley.',
    hi:'गिरजाघर की घंटी और निगरानी मीनार—दोनों आज साफ़ आसमान दिखा रहे हैं।'
  },
  Ranger:{
    en:'East cliff vista offers the cleanest view of the lower falls. Stay inside the stone rim.',
    hi:'पूर्वी झरोखे से निचले झरने का सबसे साफ़ दृश्य दिखता है। पत्थर की रेलिंग के भीतर ही रहें।'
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
  if(label==='Jan'&&d.inspected.includes('estate-seal')){
    return lang==='hi'
      ?'जान: वह मुहर अभी भी मेज़ पर है। तुम्हारे पिता ने कहा था कि ज़रूरत पड़े तो दूत नाम नहीं, लोग बचाता है।'
      :'Jan: The seal still rests on the ledger. Your father said titles matter far less than keeping people safe.'
  }
  if(label==='Bram'&&d.parcelState==='bram'){
    return lang==='hi'
      ?'ब्राम: गर्म रोटियों के साथ धन्यवाद, दूत! नेरिस से आने वाले आटे की देरी की खबर मिली क्या?'
      :'Bram: Much appreciated, envoy! Still no word why the Neris flour crate missed the lift.'
  }
  if(label==='Bram'&&d.inspected.includes('bakery-ledger')){
    return lang==='hi'
      ?'ब्राम: तुमने बहीखाता देखा? आटा देर से आया, पर सुबह की रोटियाँ फिर भी तैयार हैं।'
      :'Bram: Saw the ledger? Grain ran late, yet the morning hearth stayed warm.'
  }
  if(label==='Tala'&&d.parcelState==='tala'){
    return lang==='hi'
      ?'ताला: एकदम सही समय पर! बाक़ी कूरियर भी कह रहे थे कि उत्तरी डॉक पर कुछ अजीब हुआ है।'
      :'Tala: Right on time! Two couriers mentioned strange light drops near the outer docks.'
  }
  if(label==='Tala'&&d.inspected.includes('market-board')){
    return lang==='hi'
      ?'ताला: लीना के रिबन अलग रखे हैं। उत्सव से पहले एक बार ज़रूर ले जाना।'
      :'Tala: Lina’s ribbon spool is set aside. Stop by before the lanterns go up.'
  }
  if(label==='Vey'&&d.watchtowerChecked){
    return lang==='hi'
      ?'वे: वह अनजान गूँज अभी भी चार-ग्रह चार्ट से मेल नहीं खाती। कमांडर के सामने इसे ज़रूर रखना।'
      :'Vey: That premature echo still matches none of our four worlds. Keep your guard up.'
  }
  if(label==='Nera'&&(d.watchtowerChecked||d.observed||d.inspected.includes('courier-board'))){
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
