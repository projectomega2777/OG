// Original neighbor dialogue beats (bilingual EN/HI) & in-engine animated fallback cutscenes.
// Video files are NOT fabricated; when creator-supplied MP4/WebM files are absent, these
// 10–14s skippable pixel-styled 2.5D camera sequences play cleanly and return to gameplay.
import type {Lang} from './save.ts'
import type {Expression} from './actors.ts'

export interface CinBeat {id:string;name:string;expr:Expression;en:string;hi:string;dur:number}
export interface CinScene {
  id:string; key:string; titleEn:string; titleHi:string
  focusX:number; focusY:number; panX:number; panY:number
  beats:CinBeat[]; rewardTask?:string
}

export const neighborScenes:Record<string,CinScene>={
  'nb:tala':{
    id:'NB_MARKET',key:'nb:tala',titleEn:'Market Terrace',titleHi:'बाज़ार झरोखा',
    focusX:1960,focusY:590,panX:-85,panY:20,rewardTask:'task-tala',
    beats:[
      {id:'NB.T1',name:'Tala',expr:'warm',dur:3.8,
        en:'Morning, envoy. Our Neris spice crate missed the first lift again.',
        hi:'सुप्रभात, दूत। नेरिस से आने वाला हमारा मसाला क्रेट आज फिर पहली लिफ़्ट में नहीं आया।'},
      {id:'NB.T2',name:'NICRIS',expr:'neutral',dur:2.6,
        en:'Delayed cargo, or silent dock?',
        hi:'सिर्फ़ देरी है, या डॉक से कोई जवाब ही नहीं आया?'},
      {id:'NB.T3',name:'Tala',expr:'worried',dur:4.0,
        en:'Two couriers said the quay lights dropped right before dawn. Tell Rook when you pass the square.',
        hi:'दो कूरियर कह रहे थे कि भोर से ठीक पहले बंदरगाह की बत्तियाँ बुझ गईं। चौक से गुज़रो तो रूक को बता देना।'}
    ]
  },
  'nb:bram':{
    id:'NB_BAKERY',key:'nb:bram',titleEn:'Cliffside Bakery',titleHi:'चट्टानी बेकरी',
    focusX:1940,focusY:990,panX:60,panY:-28,rewardTask:'task-bram',
    beats:[
      {id:'NB.B1',name:'Bram',expr:'warm',dur:3.8,
        en:'Fresh flatbread for the terrace crew. Lina always grabs the warm corner piece.',
        hi:'झरोखे के दल के लिए ताज़ी रोटियाँ बनी हैं। लीना हमेशा सबसे गर्म कोने वाला टुकड़ा ले जाती है।'},
      {id:'NB.B2',name:'NICRIS',expr:'warm',dur:2.6,
        en:'I’ll take one before she gets here.',
        hi:'उसके पहुँचने से पहले एक मैं ही ले लेता हूँ।'},
      {id:'NB.B3',name:'Bram',expr:'quiet',dur:4.0,
        en:'Take care near the east bridge. Even the valley wind sounds restless today.',
        hi:'पूर्वी पुल के पास संभलकर जाना। आज तो घाटी की हवा भी बेचैन सी लग रही है।'}
    ]
  },
  'nb:nera':{
    id:'NB_COURIER',key:'nb:nera',titleEn:'South Dispatch',titleHi:'दक्षिणी डाकघर',
    focusX:590,focusY:1325,panX:72,panY:-18,rewardTask:'task-nera',
    beats:[
      {id:'NB.N1',name:'Nera',expr:'alert',dur:3.8,
        en:'NICRIS! A sealed Neris manifest landed here without a shuttle departure stamp.',
        hi:'निक्रिस! यहाँ नेरिस की एक सीलबंद सूची पहुँची है—बिना किसी शटल प्रस्थान मुहर के।'},
      {id:'NB.N2',name:'NICRIS',expr:'determined',dur:2.7,
        en:'That doesn’t happen on a normal lane.',
        hi:'सामान्य मार्ग पर ऐसा कभी नहीं होता।'},
      {id:'NB.N3',name:'Nera',expr:'worried',dur:4.0,
        en:'I logged it for Command. Whatever hit the outer docks didn’t wait for paperwork.',
        hi:'मैंने इसे कमांड हॉल के लिए दर्ज कर दिया है। बाहरी डॉक पर जो भी हुआ, उसने काग़ज़ों का इंतज़ार नहीं किया।'}
    ]
  },
  'nb:vey':{
    id:'NB_WATCH',key:'nb:vey',titleEn:'Horizon Watch',titleHi:'क्षितिज निगरानी',
    focusX:1360,focusY:1325,panX:-64,panY:-30,rewardTask:'task-vey',
    beats:[
      {id:'NB.V1',name:'Vey',expr:'quiet',dur:3.8,
        en:'Look past the south waterfall. Twice this morning our beacon echoed back early.',
        hi:'दक्षिणी झरने के पार देखो। आज सुबह दो बार हमारा बीकन समय से पहले गूँज उठा।'},
      {id:'NB.V2',name:'NICRIS',expr:'worried',dur:2.6,
        en:'Echoed back? From what?',
        hi:'समय से पहले गूँज उठा? किस चीज़ से?'},
      {id:'NB.V3',name:'Vey',expr:'determined',dur:4.2,
        en:'Nothing on our four-world chart. Keep your blade sharp before Commander Ivara calls you in.',
        hi:'हमारे चार-ग्रहों के नक़्शे पर कुछ नहीं है। कमांडर इवारा के बुलाने से पहले अपना ब्लेड तैयार रखना।'}
    ]
  }
}

export const cinematicReplayList=[
  {key:'nb:tala',titleEn:'Market Terrace (Neighbor Intro)',titleHi:'बाज़ार झरोखा (पड़ोसी परिचय)'},
  {key:'nb:bram',titleEn:'Cliffside Bakery (Daily Task)',titleHi:'चट्टानी बेकरी (दैनिक कार्य)'},
  {key:'nb:nera',titleEn:'South Dispatch (First Report)',titleHi:'दक्षिणी डाकघर (पहली रिपोर्ट)'},
  {key:'nb:vey',titleEn:'Horizon Watch (Anomaly)',titleHi:'क्षितिज निगरानी (अजीब संकेत)'}
]

export function beatText(b:CinBeat,lang:Lang){return lang==='hi'?b.hi:b.en}
export function sceneTitle(s:CinScene,lang:Lang){return lang==='hi'?s.titleHi:s.titleEn}
