import type {World} from './world.ts'
import type {Run,Lang} from './save.ts'

// Optional work orders use existing discovery and inspection IDs. They do not
// consume a chapter stage, packet or slot from the Aven commission board.
export const fieldwork=[
  {region:'thalos',name:'Nima',role:'Scholar',room:'Polar Lab',site:'Ice core',x:1870,y:310,sx:2340,sy:830,
    goal:'Log the ice core at the eastern borehole',hi:'पूर्वी कुएँ से बर्फ का नमूना दर्ज करें',result:'Coolant sample archived',done:'शीतलक का नमूना दर्ज हुआ'},
  {region:'thalos',name:'Oryn',role:'Artisan',room:'Relay Shop',site:'Spare coupler',x:2670,y:590,sx:1850,sy:1280,
    goal:'Recover the coupler at the south bridge',hi:'दक्षिणी पुल से युग्मक लाएँ',result:'Receiver link restored',done:'रिसीवर की कड़ी बहाल हुई'},
  {region:'thalos',name:'Kevi',role:'Ranger',room:'Echo Annex',site:'Wind recorder',x:1890,y:1530,sx:880,sy:1450,
    goal:'Read the recorder in the western wind field',hi:'पश्चिमी मैदान का रिकॉर्डर पढ़ें',result:'Array wind noise filtered',done:'हवा का शोर हटा दिया गया'},
  {region:'thalos',name:'Tess',role:'Guard',room:'Rescue Hangar',site:'Rescue beacon',x:650,y:1210,sx:2670,sy:1610,
    goal:'Check the southeast rescue beacon',hi:'दक्षिण पूर्व का बचाव संकेत जाँचें',result:'Search channel on standby',done:'बचाव चैनल तैयार है'},
  {region:'veyra',name:'Pavi',role:'Gardener',room:'Orchard Store',site:'Seed crate',x:1560,y:400,sx:2380,sy:910,
    goal:'Collect seed stock from the east orchard',hi:'पूर्वी बाग से बीज लाएँ',result:'Shelter garden supplied',done:'बगीचे को बीज मिले'},
  {region:'veyra',name:'Yun',role:'Artisan',room:'Lamp Works',site:'Lantern cells',x:2590,y:650,sx:1390,sy:1390,
    goal:'Bring lantern cells from the southern fair',hi:'दक्षिणी मेले से बैटरियाँ लाएँ',result:'Shelter lamps charged',done:'आश्रय के दीपक चार्ज हुए'},
  {region:'veyra',name:'Mei',role:'Porter',room:'Water Depot',site:'Pump readings',x:1720,y:1630,sx:465,sy:1480,
    goal:'Read the west bank pump gauge',hi:'पश्चिमी किनारे का पंप मीटर पढ़ें',result:'Water reserve confirmed',done:'जल भंडार की पुष्टि हुई'},
  {region:'veyra',name:'Daro',role:'Carpenter',room:'Lift Shed',site:'Landing strut',x:410,y:1100,sx:2660,sy:1650,
    goal:'Recover the strut from the southeast pad',hi:'दक्षिण पूर्व के पैड से सहारा लाएँ',result:'Evacuation lift serviced',done:'निकासी लिफ्ट की मरम्मत हुई'}
] as const
export function ordersFor(region:string){return fieldwork.filter(f=>f.region===region)}
export function jobHint(f:typeof fieldwork[number],run:Run,lang:Lang){
  const finished=run.supplies.includes('work-'+f.name),found=run.finds.includes(f.site)
  if(finished)return lang==='hi'?f.done:f.result
  if(found)return (lang==='hi'?'रिपोर्ट दें · ':'Report to ')+f.name+' · '+f.room
  return lang==='hi'?f.hi:f.goal
}
export function extendDistrict(m:World){
  const ice=m.region==='thalos'
  m.w=3024;m.h=2000
  if(ice){
    m.river(1510,1640,278,770,1280,1780)
    m.road(60,[1258,462],[1410,278],[1760,278],[1870,333],[2340,333],[2700,277],[2670,613],[2340,830],[1890,770],[1083,764])
    m.road(52,[193,774],[340,1070],[650,1233],[880,1450],[1360,1280],[1850,1280],[1890,1553],[2230,1780],[1350,1780],[880,1450],[330,1760],[340,1070])
    m.road(58,[1870,333],[1890,770],[1850,1280],[2340,1180],[2340,830],[2340,333])
    m.road(56,[2670,613],[2830,1020],[2670,1610],[2230,1780],[2340,1180],[1890,1553])
    m.road(44,[697,679],[880,1000],[650,1233])
    for(const x of [625,775,925,1075,1225]){
      m.add('screen',x,1660,92,28);m.add('pylon',x,1600,21,14)
    }
    for(const x of [2020,2220,2420])for(const y of [460,555]){
      m.add('crystal',x,y,30,16);m.add('screen',x+58,y-45,62,21)
    }
    m.add('shuttle',496,1155,136,57);m.rings.push([2340,830],[2670,1610])
    m.find('Ice shelf',2700,277);m.find('Listening basin',340,1070)
  }else{
    m.waters[0].crossings.push(1190,1700)
    m.road(58,[1231,373],[1560,423],[1910,302],[2350,340],[2590,673],[2810,916],[2380,910],[1910,860],[1560,423])
    m.road(62,[1192,780],[1500,920],[1910,860],[2050,1270],[2380,910],[2660,1650],[2100,1780],[1720,1653],[1390,1390],[1500,920])
    m.road(53,[186,750],[410,1123],[570,1190],[1100,1190],[1390,1390],[1110,1700],[465,1700],[465,1480],[410,1123])
    m.road(46,[2100,1780],[2050,1270],[1390,1390],[1720,1653])
    for(const x of [1790,1950,2110,2270])for(const y of [511,611,711]){
      m.add('tree',x,y,24,15);m.add('flower',x+36,y,48,14)
    }
    for(const [i,x] of [1090,1230,1370,1510].entries()){
      m.add('stall',x,1530,78,27,['rose','amber','teal','violet'][i])
      m.add('bench',x-24,1570,30,12)
    }
    m.add('shuttle',2660,1550,136,57);m.rings.push([2660,1650],[1390,1390])
    m.find('Lantern walk',1910,302);m.find('Windbreak',2100,1780)
  }
  for(const j of ordersFor(m.region)){
    m.home(j.room,j.x,j.y,164)
    m.find(j.site,j.sx,j.sy)
    m.add(ice?'screen':'cargo',j.sx,j.sy-38,54,21)
    m.add('lamp',j.sx+41,j.sy,9,9)
  }
}
