import {fieldwork,extendDistrict} from './districts.ts'
import type {Region,XY,Pt} from './data.ts'
import {rand} from './paint.ts'
import {chapter} from './data.ts'
export type Kind='house'|'tree'|'pine'|'lamp'|'wall'|'flower'|'rock'|'fountain'|'screen'|'table'|'shelf'|'shuttle'|'pylon'|'cargo'|'crystal'|'stall'|'bench'
export interface Prop extends Pt {kind:Kind;w:number;h:number;seed:number;label:string}
export interface Road{points:XY[];width:number}
export interface Landmark extends Pt{label:string}
export interface Stair extends Pt{label:string;to:string;spawn:XY;dir:'up'|'down'}
export type Npc=Landmark&{line:string;outfit?:'Florist'|'Porter'|'Ranger'|'Scholar'|'Miller'|'Gardener'|'Innkeeper'|'Carpenter'|'Guard'|'Artisan';errand?:XY}
export interface Water{left:number;right:number;crossings:number[];falls:XY[]}
export const halfBridge=37
const CELL=128
export class World{
  region:Region;room:string
  w=1800;h=1240
  props:Prop[]=[];npcs:Npc[]=[];roads:Road[]=[];waters:Water[]=[];rings:XY[]=[]
  finds:Landmark[]=[];stairs:Stair[]=[];boxes:XY[]=[]
  private grid?:Map<number,Prop[]>
  private indexedCount=-1
  private gridCols=0
  constructor(region:Region,room=''){this.region=region;this.room=room}
  private buildIndex(){
    const cols=Math.ceil(this.w/CELL)+1,map=new Map<number,Prop[]>()
    for(const o of this.props){
      const x0=Math.max(0,Math.floor((o.x-o.w/2-24)/CELL))
      const x1=Math.floor((o.x+o.w/2+24)/CELL)
      const y0=Math.max(0,Math.floor((o.y-o.h-24)/CELL))
      const y1=Math.floor((o.y+24)/CELL)
      for(let cy=y0;cy<=y1;cy++)for(let cx=x0;cx<=x1;cx++){
        const k=cx+cy*cols
        let list=map.get(k);if(!list){list=[];map.set(k,list)}
        list.push(o)
      }
    }
    this.grid=map;this.gridCols=cols;this.indexedCount=this.props.length
  }
  queryProps(minX:number,minY:number,maxX:number,maxY:number):Prop[]{
    if(!this.grid||this.indexedCount!==this.props.length)this.buildIndex()
    const cols=this.gridCols,map=this.grid!
    const x0=Math.max(0,Math.floor(minX/CELL)),x1=Math.floor(maxX/CELL)
    const y0=Math.max(0,Math.floor(minY/CELL)),y1=Math.floor(maxY/CELL)
    const seen=new Set<Prop>(),out:Prop[]=[]
    for(let cy=y0;cy<=y1;cy++)for(let cx=x0;cx<=x1;cx++){
      const list=map.get(cx+cy*cols);if(!list)continue
      for(const o of list)if(!seen.has(o)){seen.add(o);out.push(o)}
    }
    return out
  }
  add(kind:Kind,x:number,y:number,w=12,h=10,label=''){
    const o={kind,x,y,w,h,label,seed:x*43+y*17}
    this.props.push(o);return o
  }
  road(width:number,...points:XY[]){this.roads.push({width,points})}
  home(label:string,x:number,y:number,w=102){
    this.add('house',x,y,w,67,label)
    this.add('lamp',x-w/2+7,y+9,7,7)
    this.add('lamp',x+w/2-7,y+9,7,7)
  }
  npc(label:string,x:number,y:number,line=''){this.npcs.push({label,x,y,line})}
  find(label:string,x:number,y:number){this.finds.push({label,x,y})}
  stair(label:string,x:number,y:number,to:string,spawn:XY,dir:'up'|'down'){this.stairs.push({label,x,y,to,spawn,dir})}
  river(left:number,right:number,...crossings:number[]){this.waters.push({left,right,crossings,falls:[]})}
  water(x:number,y:number,r=0){
    return this.waters.some(b=>x>b.left-r&&x<b.right+r&&!b.crossings.some(v=>Math.abs(y-v)<halfBridge-r))
  }
  solid(x:number,y:number,r=7){
    const edge=this.room?31:23
    if(x<edge+r||x>this.w-edge-r||y<edge+r||y>this.h-edge-r||this.water(x,y,r))return true
    if(r>24)return this.props.some(o=>Math.abs(x-o.x)<o.w/2+r&&y>o.y-o.h-r&&y<o.y+r)
    if(!this.grid||this.indexedCount!==this.props.length)this.buildIndex()
    const list=this.grid!.get(Math.floor(x/CELL)+Math.floor(y/CELL)*this.gridCols)
    if(!list)return false
    for(const o of list)if(Math.abs(x-o.x)<o.w/2+r&&y>o.y-o.h-r&&y<o.y+r)return true
    return false
  }
  door(name:string){return this.props.find(o=>o.kind==='house'&&o.label===name)!}
}
export const exterior=(o:Prop):XY=>[o.x,o.y+23]
export const inside:XY=[288,260]
export const exitDoorName=(room:string)=>room.startsWith('Command HQ')?'Command HQ':room
const operations=(s:string)=>s==='Command'||s==='Observatory'
const coreSurveyHomes=['Vale Estate','Iris Row','Lantern House','South Lodge']
const coreSurveyFinds=['West orchard','Star terrace','Old jetty','Glasswood','South overlook','River shrine']
// Keep the original 10-stop Aven survey contract intact while expanding the neighborhood.
export function surveyStops(m:World){
  return m.finds.filter(o=>coreSurveyFinds.includes(o.label))
    .concat(m.props.filter(o=>o.kind==='house'&&coreSurveyHomes.includes(o.label))
      .map(o=>({...xy(exterior(o)),label:o.label+' archive'})))
}
export function interior(region:Region,name:string){
  const m=new World(region,name)
  m.w=576;m.h=324
  // Three-floor Aven Command Headquarters (preserves all 28 prior interiors below untouched!)
  if(name==='Command HQ'||name==='Command HQ F2'||name==='Command HQ F3'){
    // Side bays sit at y=84, 156, 264 leaving wide y=156..240 corridors straight to East/West stairs.
    if(name==='Command HQ'){
      m.add('shelf',118,84,56,28);m.add('screen',118,156,56,28);m.add('pylon',118,264,32,22)
      m.add('shelf',458,84,56,28);m.add('table',458,156,56,28);m.add('flower',458,264,32,22)
      m.add('screen',288,78,112,28)
      m.add('table',288,162,76,30)
      m.npc('Guard',186,126,'ctx:Guard')
      m.npc('Scholar',390,126,'ctx:Scholar')
      m.stair('Up to Floor 2',494,202,'Command HQ F2',[134,202],'up')
    }else if(name==='Command HQ F2'){
      m.add('shelf',118,84,56,28);m.add('screen',118,156,56,28);m.add('pylon',118,264,32,22)
      m.add('shelf',458,84,56,28);m.add('table',458,156,56,28);m.add('pylon',458,264,32,22)
      m.add('screen',288,78,112,28)
      m.add('table',288,162,76,30)
      m.npc('Carpenter',192,126,'ctx:Carpenter')
      m.npc('Guard',384,126,'ctx:Guard')
      m.stair('Down to Floor 1',82,202,'Command HQ',[442,202],'down')
      m.stair('Up to Floor 3',494,202,'Command HQ F3',[134,202],'up')
    }else{
      m.add('shelf',118,84,56,28);m.add('screen',118,156,56,28);m.add('flower',118,264,32,22)
      m.add('shelf',458,84,56,28);m.add('table',458,156,56,28);m.add('flower',458,264,32,22)
      m.add('screen',288,78,112,28)
      m.add('table',288,162,76,30)
      m.npc('Scholar',192,126,'ctx:Scholar')
      m.npc('Ivara',384,126,'ctx:IvaraHQ')
      m.stair('Down to Floor 2',82,202,'Command HQ F2',[442,202],'down')
    }
    return m
  }
  const job=fieldwork.find(f=>f.room===name&&f.region===region)
  const ops=operations(name)||name==='Watchtower'||!!job&&region==='thalos'
  // Keep side furniture cleanly framed inside cutaway walls and both camera views (no clipping!).
  for(const x of [118,458]){
    m.add('shelf',x,84,56,30)
    m.add(ops?'screen':'table',x,172,56,30)
    m.add(ops?'pylon':'flower',x,242,32,24)
  }
  m.add(ops?'screen':'shelf',288,78,104,28)
  if(job){
    m.npcs.push({label:job.name,outfit:job.role,line:'work-'+job.name,x:232,y:147})
    m.add(ops?'screen':'table',322,160,72,33)
  }else if(name==='Command')m.npc('Ivara',290,120,'03.1')
  else if(name==='Observatory'){m.npc('Ivara',190,120);m.npc('Rook',380,135);m.npc('Lina',406,180)}
  else if(name==='Market Hall'){m.npc('Tala',236,135,'nb:tala');m.add('table',322,160,72,35)}
  else if(name==='Cliff Bakery'){m.npc('Bram',236,135,'nb:bram');m.add('table',322,160,72,35)}
  else if(name==='Courier House'){m.npc('Nera',236,135,'nb:nera');m.add('table',322,160,72,35)}
  else if(name==='Watchtower'){m.npc('Vey',236,135,'nb:vey');m.add('screen',322,160,72,33)}
  else if(name==='Windmill'){m.npc('Miller',236,135,'ctx:Miller');m.add('table',322,160,72,35)}
  else if(name==='Greenhouse'){m.npc('Gardener',236,135,'ctx:Gardener');m.add('flower',322,160,72,35)}
  else if(name==='East Tavern'){m.npc('Innkeeper',236,135,'ctx:Innkeeper');m.add('table',322,160,72,35)}
  else if(name==='Carpenter Shop'){m.npc('Carpenter',236,135,'ctx:Carpenter');m.add('table',322,160,72,35)}
  else if(name==='Granary'){m.npc('Miller',236,135,'ctx:Miller');m.add('table',322,160,72,35)}
  else if(name==='Lantern Guild'){m.npc('Artisan',236,135,'ctx:Artisan');m.add('table',322,160,72,35)}
  else if(name==='Bookbindery'){m.npc('Artisan',236,135,'ctx:Artisan');m.add('table',322,160,72,35)}
  else if(name==='Cliffside Chapel'){m.npc('Scholar',236,135,'ctx:Artisan');m.add('table',322,160,72,35)}
  else if(name==='South Gatehouse'||name==='Guard Post'){m.npc('Guard',236,135,'ctx:Guard');m.add('table',322,160,72,35)}
  else if(name==='Tea House'){m.npc('Innkeeper',236,135,'ctx:Innkeeper');m.add('table',322,160,72,35)}
  else if(name==='Botanist Lodge'){m.npc('Gardener',236,135,'ctx:Gardener');m.add('flower',322,160,72,35)}
  else if(name==='Cargo Warehouse'){m.npc('Porter',236,135,'ctx:Porter');m.add('table',322,160,72,35)}
  else if(name==='Fuel Depot'){m.npc('Guard',236,135,'ctx:Guard');m.add('screen',322,160,72,33)}
  else if(name==='Rail Dispatch'){m.npc('Scholar',236,135,'ctx:Scholar');m.add('screen',322,160,72,33)}
  else if(name==='Shipwright Hall'){m.npc('Carpenter',236,135,'ctx:Carpenter');m.add('table',322,160,72,35)}
  else if(name==='Harbor Canteen'){m.npc('Innkeeper',236,135,'ctx:Innkeeper');m.add('table',322,160,72,35)}
  else if(name==='Freight Exchange'){m.npc('Artisan',236,135,'ctx:Artisan');m.add('table',322,160,72,35)}
  else if(name==='Customs House'){m.npc('Guard',236,135,'ctx:Guard');m.add('table',322,160,72,35)}
  else if(name==='Sea Watch'){m.npc('Ranger',236,135,'ctx:Ranger');m.add('screen',322,160,72,33)}
  else{
    const family=name==='Vale Estate'
    m.npc(family?'Jan':'Resident',236,135,family?'01.1':'')
    m.add('table',322,160,72,35)
    if(coreSurveyHomes.includes(name))m.find(name+' archive',418,108)
  }
  return m
}
export function avenue(){
  const m=new World('aven')
  // Expanded cliff-top Aven town (3680x2420, ~2.5x reachable outdoor area).
  // Preserves all original west/central/market coordinates (0..2320, 0..1520)
  // and connects Sunmeadow Farms, Mill Quarter, Artisan Ward & Riverbend Commons.
  m.w=3680;m.h=2420
  m.river(909,1039,305,735,1050,1320,1720,2120)
  m.waters[0].falls=[[126,224],[1386,1500],[2260,2400]]
  // Core original homes & civic buildings
  m.home('Vale Estate',394,234,196)
  m.home('Observatory',739,207,140)
  m.home('Iris Row',192,548)
  m.home('Lantern House',517,571)
  m.home('South Lodge',251,914,120)
  m.home('Command',782,930,171)
  // New expanded neighborhood homes & gathering spaces
  m.home('Market Hall',1960,540,164)
  m.home('Cliff Bakery',1940,940,124)
  m.home('Courier House',590,1280,132)
  m.home('Watchtower',1360,1280,116)
  // Expanded East district: Sunmeadow Farms & Mill Quarter
  m.home('Windmill',2760,480,132)
  m.home('Greenhouse',3240,460,156)
  m.home('Granary',2680,960,136)
  m.home('East Tavern',3180,1000,148)
  m.home('Carpenter Shop',2640,1400,124)
  // Major Landmark: 3-Floor Aven Command Headquarters (~5.8x ordinary house footprint, open civic plaza)
  m.add('house',2290,1410,380,126,'Command HQ')
  for(const lx of [2290-174,2290+174,2290-48,2290+48])m.add('lamp',lx,1421,7,7)
  // Expanded South-East district: Harbor Terrace & Artisan Ward
  m.home('Lantern Guild',1520,1800,142)
  m.home('Bookbindery',2180,1820,128)
  m.home('Orchard Villa',2860,1840,160)
  m.home('Cliffside Chapel',3340,1880,138)
  m.home('South Gatehouse',1440,2220,132)
  // Expanded South-West district: Riverbend Cottages & Botanical Commons
  m.home('Tea House',380,1740,132)
  m.home('River Cottage',700,1760,116)
  m.home('Botanist Lodge',320,2140,138)
  m.home('Guard Post',720,2160,118)
  // Cast & neighborhood NPCs with distinct interactive daily beats
  m.npc('Jan',337,273,'01.1')
  m.npc('Lina',660,313,'01.5')
  m.npc('Rook',448,736,'02.1')
  m.npc('Tala',1960,595,'nb:tala')
  m.npc('Bram',1940,995,'nb:bram')
  m.npc('Nera',590,1332,'nb:nera')
  m.npc('Vey',1360,1332,'nb:vey')
  m.npc('Resident',233,614);m.npc('Resident',305,956);m.npc('Resident',1810,645);m.npc('Resident',1190,1338)
  // Round trips start and end on the public side of each counter or gate.
  function local(outfit:Npc['outfit'],x:number,y:number,tx:number,ty:number){
    m.npcs.push({label:'Resident',line:'',outfit,x,y,errand:[tx,ty]})
  }
  local('Florist',162,340,191,329)
  local('Porter',340,356,377,393)
  local('Scholar',545,342,584,327)
  local('Ranger',894,315,969,310)
  local('Florist',1826,496,1866,552)
  local('Scholar',2072,502,2125,526)
  local('Porter',1995,607,2043,591)
  local('Ranger',1746,618,1792,550)
  local('Porter',1831,842,1862,872)
  local('Florist',2054,849,2022,903)
  local('Scholar',347,746,322,702)
  // Populated new neighborhoods (distinct roles, spacious routes, zero crowding)
  function resident(outfit:Npc['outfit'],x:number,y:number,tx:number,ty:number,ctxName=outfit||'Resident'){
    m.npcs.push({label:ctxName,line:'ctx:'+ctxName,outfit,x,y,errand:[tx,ty]})
  }
  resident('Miller',2796,558,2864,558)
  resident('Gardener',3202,540,3282,540)
  resident('Gardener',566,1962,626,1962)
  resident('Innkeeper',3140,1096,3226,1096)
  resident('Carpenter',2604,1462,2686,1462)
  resident('Guard',1400,2280,1486,2280)
  resident('Artisan',2144,1920,2228,1920)
  resident('Artisan',1558,1902,1486,1902)
  m.npcs.push({label:'Guard',line:'ctx:Guard',outfit:'Guard',x:762,y:2204})
  resident('Porter',2648,1082,2724,1082,'Porter')
  resident('Florist',3362,1980,3434,1980,'Florist')
  resident('Scholar',2860,1924,2930,1924,'Scholar')
  resident('Ranger',3484,740,3524,792,'Ranger')
  resident('Florist',350,1838,426,1838,'Florist')
  resident('Porter',668,1842,742,1842,'Porter')
  resident('Scholar',292,2240,368,2240,'Scholar')
  // Original core street network
  m.road(59,[394,233],[394,410],[351,517],[353,622],[407,724],[406,902],[530,1031],[779,1030],[974,1050],[1198,1085],[1315,997])
  m.road(48,[140,355],[291,342],[394,354],[558,329],[677,328],[845,303],[970,305],[1144,295])
  m.road(40,[739,207],[740,312],[704,425],[714,528],[743,673],[816,733],[1034,735],[1100,750])
  m.road(48,[191,546],[190,669],[310,740],[413,724],[605,741],[815,733])
  m.road(43,[515,564],[539,646],[515,729],[548,900],[669,996],[782,976],[782,929])
  m.road(35,[257,912],[259,963],[351,969],[408,904])
  m.road(32,[192,546],[159,482],[140,355],[198,208],[244,146],[307,95],[600,91],[690,89],[821,151],[851,309])
  m.road(35,[191,672],[131,780],[131,967],[259,963])
  m.road(34,[516,608],[622,539],[710,535])
  // Proving ground & woodland trails
  m.road(46,[1144,295],[1260,206],[1488,222],[1642,332],[1635,520],[1470,612],[1379,815],[1462,955],[1315,997])
  m.road(39,[1144,295],[1163,469],[1272,579],[1470,612],[1241,683],[1100,750],[1199,910],[1315,997])
  m.road(28,[1163,469],[1102,589],[1100,750])
  m.road(27,[1462,955],[1607,1034],[1690,913],[1628,742],[1470,612])
  // New organic branching streets for Market Quarter & South Cascade Park!
  m.road(50,[1642,332],[1840,340],[2080,410],[2120,585],[1960,605],[1760,575],[1635,520])
  m.road(46,[1960,540],[1960,720],[1940,940],[1940,1080],[1820,1260],[1620,1320],[1360,1332],[1034,1320],[880,1320],[590,1332],[340,1280],[259,963])
  m.road(40,[1690,913],[1820,990],[1940,995])
  m.road(38,[782,976],[780,1180],[590,1280])
  m.road(36,[1315,997],[1360,1160],[1360,1280])
  m.road(34,[1960,720],[2160,760],[2180,1080],[1960,1260],[1820,1260])
  // Sunmeadow Farms & Mill Quarter road loop
  m.road(58,[2080,410],[2340,440],[2540,560],[2760,565],[3020,560],[3240,540],[3500,560],[3520,740])
  m.road(58,[2760,503],[2760,740],[2960,740],[3240,740],[3520,740])
  m.road(56,[3240,540],[3240,740],[3480,920],[3480,1140],[3180,1100],[2960,1100],[2680,1080],[2380,1080],[2180,1080])
  m.road(54,[2160,760],[2440,760],[2760,740])
  m.road(52,[2680,983],[2680,1080],[2640,1260],[2520,1360],[2520,1460],[2640,1460])
  // Grand civic forecourt connecting Aven Command Headquarters cleanly to west & east avenues
  m.road(80,[2290,1433],[2290,1520])
  m.road(56,[2020,1515],[2290,1520],[2520,1460])
  m.road(54,[2060,1620],[2290,1520])
  m.road(50,[3180,1023],[3180,1100],[3240,1460],[2860,1520],[2640,1460])
  // Bridge 5 (y=1720) -> Artisan Ward -> Cliffside Chapel
  m.road(62,[590,1332],[580,1560],[520,1720],[700,1840],[820,1720],[1120,1720],[1340,1720],[1520,1900],[1840,1920],[2180,1920],[2640,1920],[2860,1920],[3180,1960],[3340,1980],[3480,1980])
  m.road(54,[1360,1332],[1360,1560],[1260,1720])
  m.road(48,[1520,1823],[1520,1900])
  m.road(50,[1940,1080],[1980,1420],[2060,1620],[2060,1920])
  m.road(52,[2640,1460],[2540,1660],[2640,1920])
  m.road(52,[3240,1460],[3340,1660],[3480,1860],[3480,1980],[3480,2240],[3080,2280],[2540,2280],[2020,2280],[1440,2280])
  // Bridge 6 (y=2120) -> South-West Riverbend Loop -> South Gatehouse
  m.road(60,[259,963],[220,1420],[220,1800],[380,1840],[520,1960],[520,2240],[720,2220],[820,2120],[1120,2120],[1320,2120],[1320,2280],[1440,2280])
  m.road(52,[520,1720],[520,1960],[520,2240],[320,2240],[180,2060],[220,1800])
  m.road(48,[700,1783],[700,1840])
  m.road(48,[380,1763],[380,1840])
  m.road(46,[320,2163],[320,2240])
  m.road(46,[720,2183],[720,2220],[520,2240])
  m.road(48,[2180,1843],[2180,1920],[2020,2280])
  m.road(48,[2860,1863],[2860,1920],[2860,2280])
  m.road(48,[3340,1903],[3340,1980])
  m.road(48,[1440,2243],[1440,2280])
  // New plazas around Mill fountain & Riverbend courtyard
  m.road(96,[2860,720],[2960,740],[3060,720])
  m.road(88,[340,1995],[460,1995],[540,1960])
  // Broader courses under the estate steps, the eastern arcade and civic squares.
  m.road(94,[214,341],[355,336],[474,321],[540,332],[688,328],[799,302],[895,305])
  m.road(74,[386,231],[397,333],[356,507])
  m.road(69,[236,278],[384,257],[509,274])
  m.road(89,[1780,568],[1925,616],[2070,553],[2087,464])
  m.road(90,[1800,472],[1840,579],[1866,685],[1958,705],[2088,623])
  m.road(83,[1827,811],[1940,862],[2068,829])
  m.road(84,[292,734],[423,719],[508,740])
  // Market Plaza & South Cascade gathering hubs
  m.add('fountain',531,297,53,34)
  m.add('fountain',401,702,62,39)
  m.add('fountain',1890,695,54,35)
  m.add('fountain',2960,660,54,34)
  m.add('fountain',390,1935,52,34)
  // Market stalls framing the east Market Terrace (colorful pixel awnings, non-blocking)
  for(const [sx,sy,lbl] of [[1825,470,'amber'],[2088,470,'teal'],[1830,820,'rose'],[2065,830,'violet']] as const){
    m.add('stall',sx,sy,88,35,lbl)
  }
  m.add('stall',209,314,88,34,'plum')
  m.add('stall',836,274,77,32,'teal')
  m.add('stall',280,685,78,31,'rose')
  m.add('stall',1757,537,74,32,'plum')
  m.add('stall',2093,573,86,33,'amber')
  // Additional town stalls off road spines in Mill Quarter, Tea plaza & Artisan Ward
  m.add('stall',2890,690,82,32,'amber')
  m.add('stall',3100,690,82,32,'rose')
  m.add('stall',465,1655,78,32,'plum')
  m.add('stall',2025,1845,82,32,'violet')
  for(const [x,y,w] of [[333,254,48],[454,249,43],[591,235,97],[779,240,34],[868,409,59],
    [285,580,62],[595,815,72],[103,866,79],[621,1160,94],[854,1214,86],[1267,1378,77],
    [1775,716,65],[2070,722,83],[1848,940,53],[2032,940,47],[1880,1138,80]]){
    m.add('wall',x,y,w,7,y>500?'rail':'terrace')
  }
  for(const [x,y] of [[317,177],[465,189],[857,449],[1100,398],[1836,411],[2096,389],[2135,705],[1788,902],[1805,1045],[666,677],[583,811]]){
    if(!m.solid(x,y,20))m.add('tree',x,y,18,14,'orchard')
  }
  // Scenic wooden overlook benches (placed off road spines & fountain plazas)
  for(const [bx,by] of [[575,126],[626,126],[1795,670],[1935,670],[1570,1060],[1085,1390],[700,1390],
    [2930,805],[3035,805],[3570,695],[2245,1995],[2940,1995],[3315,2045],[445,2055],[635,2055],[1520,2345]] as const){
    m.add('bench',bx,by,30,12)
  }
  for(const x of [276,514]){
    m.add('tree',x,224,21,14);m.add('flower',x,260,62,23)
    m.add('flower',x,416,84,27);m.add('lamp',x,389,7,6)
  }
  for(const [x,y] of [[179,238],[607,198],[849,207],[818,397],[231,432],[443,461],[610,850],[515,960],[642,1105],[166,887],[295,827],[146,1055],[826,823],[615,304],[1745,270],[2150,310],[2210,640],[2045,1240],[1705,1390],[430,1380],[720,1395],[1180,1410]]){
    m.add('tree',x,y,19,15)
  }
  for(const [x,y] of [[300,364],[449,392],[610,349],[696,285],[170,658],[288,775],[452,683],[642,759],[816,779],[228,981],[552,926],[810,1020],[1122,795],[1103,314],[1314,960],[1820,528],[2144,580],[1848,990],[2025,1010],[1760,1245],[1460,1300],[1120,1300],[845,1300],[485,1272],
    [2440,595],[2700,615],[3030,520],[3370,595],[3440,860],[3100,1155],[2560,1135],[2540,1520],[3160,1555],
    [1385,1790],[1720,1985],[2060,1985],[2480,1985],[2980,1985],[3425,2050],[2980,2340],[2380,2340],[1720,2340],
    [1365,2335],[455,1785],[640,1905],[255,1930],[450,2300],[785,2290]])m.add('lamp',x,y,7,6)
  // Raised farm & garden beds strictly off road spines
  for(const [fx,fy,fw] of [[2420,400,72],[2520,400,72],[2420,860,72],[2520,860,72],
    [3360,390,74],[3460,390,74],[3440,795,70],[2880,1410,78],[3010,1410,78],
    [1720,1740,76],[2400,1750,76],[3040,1760,76],[140,1640,66],[220,2290,70],[680,2030,64]]){
    m.add('flower',fx,fy,fw,24)
  }
  for(const [wx,wy,ww] of [[2420,660,76],[3580,680,68],[2960,1200,90],[3540,1210,82],
    [1640,2060,88],[2360,2060,88],[3100,2060,88],[1840,2355,96],[2680,2355,96],[860,1850,48],[860,2240,48]]){
    m.add('wall',wx,wy,ww,7,'rail')
  }
  for(const x of [621,790])m.add('flower',x,396,65,26)
  m.add('flower',676,276,65,20)
  m.add('flower',1852,600,42,18)
  m.add('flower',2090,620,56,22)
  m.add('flower',1140,1255,68,24)
  for(const [x,y,w] of [[249,263,34],[230,377,109],[460,403,65],[635,455,105],[129,633,46],[440,598,68],[845,976,81],[334,787,96],[645,940,85],[1730,430,72],[2145,510,64],[1480,1240,86]]){
    m.add('wall',x,y,w,11)
  }
  m.rings.push([714,528],[1470,612])
  for(const [x,y] of [[1332,490],[1597,490],[1331,736],[1600,736]])m.add('pylon',x,y,24,17)
  // Six core survey finds + two new expanded district discoveries (+3 max HP each!)
  m.find('West orchard',139,351);m.find('Star terrace',600,93);m.find('Old jetty',134,976)
  m.find('Glasswood',1493,222);m.find('South overlook',1615,1020);m.find('River shrine',1101,583)
  m.find('Market terrace',2095,695);m.find('Cascade park',1160,1385)
  // Six new optional discovery landmarks across expanded Aven (+3 max HP once each)
  m.find('Sunmeadow mill',2760,585);m.find('Glass conservatory',3240,555)
  m.find('East cliff vista',3520,740);m.find('Artisan court',2180,1935)
  m.find('Cliffside bell',3340,1985);m.find('Riverbend garden',520,1965)
  m.boxes=[[256,694],[359,856],[655,605],[1086,318],[1260,622],[1600,674],[1207,1021],[788,696],[1790,740],[1995,1140],[710,1245],
    [2520,700],[3380,1040],[2380,1860],[3140,2210],[380,1905]]
  const errands=m.npcs.flatMap(n=>n.errand?[n.errand]:[])
  decorate(m,[...chapterAnchors('aven'),...errands],680)
  return m
}
// Minimum distance to the spine of a paved lane, negative within the lane.
export function lane(x:number,y:number,r:Road){
  let best=Infinity
  for(let i=1;i<r.points.length;i++){
    const [a,b]=r.points[i-1],[endX,endY]=r.points[i],u=endX-a,v=endY-b
    const t=Math.max(0,Math.min(1,((x-a)*u+(y-b)*v)/(u*u+v*v||1)))
    best=Math.min(best,(x-a-u*t)**2+(y-b-v*t)**2)
  }
  return Math.sqrt(best)-r.width/2
}
export function decorate(m:World,anchors:XY[],count:number,extension=false){
  const r=rand(1008+m.region.length*103)
  const industrial=['neris','port','thalos'].includes(m.region)
  for(let j=0,tries=count*(m.region==='aven'?6:5);j<tries;j++){
    const x=Math.round(30+r(m.w-60)),y=Math.round(42+r(m.h-75))
    if(extension&&x<1470&&y<990)continue
    const roadClear=m.region==='aven'?32:24
    if(m.solid(x,y,22)||m.roads.some(road=>lane(x,y,road)<roadClear))continue
    if(m.rings.some(([a,b])=>Math.hypot(x-a,y-b)<(a>1200?184:127)))continue
    if([...anchors,...m.boxes].some(([a,b])=>Math.hypot(x-a,y-b)<79))continue
    if([...m.npcs,...m.finds].some(a=>Math.hypot(x-a.x,y-a.y)<46))continue
    if(extension||m.region==='aven'||m.region==='neris'){
      // Keep every doorway approach, stall front and bridge apron completely unobstructed.
      if(m.props.some(o=>o.kind==='house'&&Math.abs(x-o.x)<o.w/2+26&&y>o.y-o.h-18&&y<o.y+54))continue
      if(m.props.some(o=>o.kind==='stall'&&Math.abs(x-o.x)<o.w/2+24&&y>o.y-o.h-14&&y<o.y+48))continue
      if(m.waters.some(w=>w.crossings.some(cy=>Math.abs(y-cy)<halfBridge+34&&x>w.left-48&&x<w.right+48)))continue
      if(m.region==='aven'){
        if(x>2040&&x<2540&&y>1200&&y<1540)continue
        if(y>148&&y<210&&(Math.abs(x-514)<32||Math.abs(x-276)<32))continue
        if(Math.abs(x-1440)<96&&y>2220)continue
      }
    }
    const kind:Kind=industrial?(r()<.44?'cargo':r()<.52?'pylon':'rock'):(r()<.16?'rock':r()<.54?'tree':'pine')
    m.add(kind,x,y,kind==='cargo'?34:19,kind==='cargo'?23:14)
    if(!--count)break
  }
}
const worlds=new Map<Region,World>()
function chapterAnchors(region:Region):XY[]{
  return chapter.filter(s=>s.region===region).flatMap(s=>[s.at,...s.pins||[],...s.escort?[s.escort]:[],...s.spawn?[s.spawn]:[]])
}
function district(region:Region){
  const m=new World(region)
  m.w=1440;m.h=960
  if(region==='neris'){
    // Expanded 5x industrial harbor world (2880x1920, ~4.52M reachable outdoor sq units).
    // Preserves ALL original NW harbor coordinates (0..1440, 0..960) & mission anchors intact.
    m.w=2880;m.h=1920
    m.river(630,808,221,536,816,1180,1520,1760)
    // Original NW harbor roads & landmarks (untouched)
    m.road(68,[166,714],[218,599],[341,464],[198,235],[517,165],[640,221],[808,221],[1090,224],[1265,294],[1277,525],[1230,784])
    m.road(48,[166,714],[504,658],[509,535],[1000,536],[1080,393],[1090,224])
    m.road(44,[341,464],[509,535],[526,368],[517,165])
    m.road(62,[504,658],[587,816],[875,816],[1015,732],[1230,784])
    m.road(45,[1000,536],[1015,732],[1207,580],[1277,525])
    m.home('Dock office',412,299,125);m.npc('Dock operator',215,706)
    m.add('shuttle',1230,737,144,56);m.rings.push([341,464])
    m.find('Dry dock',1273,292);m.find('Crane tower',881,816)
    // District 1: East Cargo Terminal & Fuel Yard
    m.road(66,[1265,294],[1580,294],[1880,410],[2200,360],[2420,410],[2720,380],[2720,760],[2260,820],[1860,820],[1230,784])
    m.road(58,[1277,525],[1620,560],[1880,560],[2260,560],[2720,560])
    m.road(52,[1880,363],[1880,820])
    m.road(52,[2420,363],[2420,560],[2260,783])
    m.home('Cargo Warehouse',1880,340,164)
    m.home('Fuel Depot',2420,340,148)
    m.home('Rail Dispatch',2260,760,140)
    m.add('stall',1720,515,84,32,'amber')
    m.add('stall',2060,515,84,32,'teal')
    m.add('pylon',1620,210,24,18);m.add('pylon',2140,210,24,18);m.add('pylon',2660,210,24,18)
    m.npcs.push({label:'Porter',line:'ctx:Porter',outfit:'Porter',x:1840,y:440,errand:[1940,440]})
    m.npcs.push({label:'Guard',line:'ctx:Guard',outfit:'Guard',x:2380,y:440,errand:[2460,440]})
    m.npcs.push({label:'Carpenter',line:'ctx:Carpenter',outfit:'Carpenter',x:2220,y:850,errand:[2310,850]})
    m.find('East gantry',2680,290);m.find('Fuel wharf',2680,760)
    // District 2: South-West Dry Dock & Shipwright Yards (crossings 1180, 1520, 1760)
    m.road(64,[166,714],[166,1180],[340,1360],[560,1180],[860,1180])
    m.road(60,[166,1180],[166,1540],[340,1760],[580,1760],[860,1760])
    m.road(56,[560,1180],[560,1520],[860,1520])
    m.road(50,[340,1303],[340,1520],[560,1520])
    m.road(50,[340,1703],[340,1760])
    m.home('Shipwright Hall',340,1280,152)
    m.home('Harbor Canteen',340,1680,136)
    m.add('bench',440,1410,30,12);m.add('bench',220,1790,30,12)
    m.npcs.push({label:'Carpenter',line:'ctx:Carpenter',outfit:'Carpenter',x:300,y:1375,errand:[390,1375]})
    m.npcs.push({label:'Innkeeper',line:'ctx:Innkeeper',outfit:'Innkeeper',x:300,y:1770,errand:[390,1770]})
    m.find('Lower slipway',250,1560);m.find('Signal pier',520,1800)
    // District 3: South-East Freight Market & Outer Lighthouse
    m.road(68,[860,1180],[1140,1180],[1440,1360],[1820,1360],[2120,1400],[2560,1400],[2720,1160],[2720,760])
    m.road(62,[860,1520],[1180,1520],[1440,1520],[1840,1560],[2120,1760],[2560,1760],[2720,1660],[2720,1400])
    m.road(58,[860,1760],[1440,1760],[2120,1760])
    m.road(54,[1440,816],[1440,1180],[1440,1360])
    m.road(52,[1440,1303],[1440,1520],[1440,1760])
    m.road(52,[2120,1343],[2120,1760])
    m.road(52,[2260,820],[2120,1140],[2120,1320])
    m.home('Freight Exchange',1440,1280,156)
    m.home('Customs House',2120,1320,148)
    m.home('Sea Watch',2560,1660,132)
    m.add('stall',1180,1460,84,32,'rose')
    m.add('stall',1660,1460,84,32,'violet')
    m.add('stall',1920,1460,84,32,'plum')
    m.add('bench',1310,1610,30,12);m.add('bench',2280,1610,30,12)
    m.add('pylon',1020,1040,24,18);m.add('pylon',1880,1040,24,18);m.add('pylon',2680,1800,24,18)
    m.npcs.push({label:'Artisan',line:'ctx:Artisan',outfit:'Artisan',x:1400,y:1375,errand:[1490,1375]})
    m.npcs.push({label:'Guard',line:'ctx:Guard',outfit:'Guard',x:2075,y:1410,errand:[2170,1410]})
    m.npcs.push({label:'Ranger',line:'ctx:Ranger',outfit:'Ranger',x:2515,y:1750,errand:[2605,1750]})
    m.npcs.push({label:'Scholar',line:'ctx:Scholar',outfit:'Scholar',x:1640,y:1560,errand:[1740,1560]})
    m.find('Freight plaza',1680,1560);m.find('Outer seawall',2745,1780)
  }else if(region==='thalos'){
    m.road(62,[193,774],[323,515],[350,215],[702,154],[1071,199],[1258,462],[1083,764],[697,679],[193,774])
    m.road(56,[323,515],[550,420],[731,450],[930,392],[1258,462])
    m.road(41,[350,215],[570,284],[731,450],[697,679],[930,392],[1071,199])
    m.npc('Sol',731,450)
    m.add('screen',731,392,122,29)
    for(const [x,y] of [[400,422],[588,182],[950,758],[1146,488],[551,659]])m.add('screen',x,y,84,33)
    m.rings.push([697,679],[1071,199])
    m.find('Cryo array',702,154);m.find('Deep receiver',326,519)
  }else if(region==='veyra'){
    m.river(703,802,214,490,771)
    m.road(51,[186,750],[206,670],[139,464],[250,198],[475,232],[481,503],[535,789],[186,750])
    m.road(53,[475,232],[678,214],[922,214],[1107,232],[1231,373],[1192,780],[535,771])
    m.road(48,[206,670],[481,503],[671,490],[1020,490],[1231,373])
    m.road(35,[1107,232],[1020,490],[1053,675],[1192,780])
    m.home('Festival Hall',486,450,148);m.home('North shelter',182,577)
    m.home('Station',345,765);m.add('shuttle',1192,729,136,57)
    m.npc('Sera',481,503);m.rings.push([250,198],[1107,232])
    m.find('Outer terrace',921,215);m.find('Festival bell',137,461)
  }else{
    m.river(653,767,219,443,767)
    m.road(65,[175,804],[402,657],[305,518],[251,298],[594,186],[652,219],[1120,232],[1270,469],[1034,732],[782,767],[560,776],[402,657])
    m.road(57,[305,518],[555,443],[874,443],[1270,469])
    m.road(48,[594,186],[555,443],[560,776],[175,804])
    m.road(53,[1120,232],[874,443],[1034,732])
    for(const [x,y] of [[251,298],[1120,232],[1034,732]] as XY[]){
      m.rings.push([x,y]);m.add('shuttle',x,y-108,148,55)
    }
    m.find('Landing apron',177,804);m.find('Service dock',874,443)
  }
  const anchors=chapterAnchors(region)
  for(const road of m.roads)for(const [x,y] of road.points){
    if(!m.solid(x+39,y+31,14)&&anchors.every(([u,v])=>Math.hypot(x+39-u,y+31-v)>28)&&m.finds.every(f=>Math.hypot(x+39-f.x,y+31-f.y)>28))m.add('lamp',x+39,y+31,7,7)
  }
  m.boxes=m.roads.flatMap(a=>a.points).filter((p,i)=>i%4===1&&!m.solid(p[0],p[1]+28,15)).map(([x,y])=>[x,y+28])
  decorate(m,anchors,region==='neris'?280:149)
  if(region==='thalos'||region==='veyra'){
    // Keep original mission, crate and foliage coordinates. Add lanes beyond the old map.
    const old=m.roads.length
    extendDistrict(m)
    for(const road of m.roads.slice(old))for(const [x,y] of road.points){
      if(x<1440&&y<960)continue
      if(!m.solid(x-43,y+39,15)&&!m.props.some(p=>p.kind==='lamp'&&Math.hypot(p.x-x,p.y-y)<70))m.add('lamp',x-43,y+39,9,8)
    }
    decorate(m,anchors,276,true)
  }
  return m
}
export function outside(region:Region){
  if(!worlds.has(region))worlds.set(region,region==='aven'?avenue():district(region))
  return worlds.get(region)!
}
export function xy([x,y]:XY):Pt{return {x,y}}
export function pos({x,y}:Pt):XY{return [x,y]}
