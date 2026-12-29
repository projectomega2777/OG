import type {Region,XY,Pt} from './data.ts'
import {rand} from './paint.ts'
import {chapter} from './data.ts'
export type Kind='house'|'tree'|'pine'|'lamp'|'wall'|'flower'|'rock'|'fountain'|'screen'|'table'|'shelf'|'shuttle'|'pylon'|'cargo'|'crystal'|'stall'|'bench'
export interface Prop extends Pt {kind:Kind;w:number;h:number;seed:number;label:string}
export interface Road{points:XY[];width:number}
export interface Landmark extends Pt{label:string}
export type Npc=Landmark&{line:string;outfit?:'Florist'|'Porter'|'Ranger'|'Scholar';errand?:XY}
export interface Water{left:number;right:number;crossings:number[];falls:XY[]}
export const halfBridge=37
export class World{
  region:Region;room:string
  w=1800;h=1240
  props:Prop[]=[];npcs:Npc[]=[];roads:Road[]=[];waters:Water[]=[];rings:XY[]=[]
  finds:Landmark[]=[];boxes:XY[]=[]
  constructor(region:Region,room=''){this.region=region;this.room=room}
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
  river(left:number,right:number,...crossings:number[]){this.waters.push({left,right,crossings,falls:[]})}
  water(x:number,y:number,r=0){
    return this.waters.some(b=>x>b.left-r&&x<b.right+r&&!b.crossings.some(v=>Math.abs(y-v)<halfBridge-r))
  }
  solid(x:number,y:number,r=7){
    const edge=this.room?31:23
    return x<edge+r||x>this.w-edge-r||y<edge+r||y>this.h-edge-r||this.water(x,y,r)||
      this.props.some(o=>Math.abs(x-o.x)<o.w/2+r&&y>o.y-o.h-r&&y<o.y+r)
  }
  door(name:string){return this.props.find(o=>o.kind==='house'&&o.label===name)!}
}
export const exterior=(o:Prop):XY=>[o.x,o.y+23]
export const inside:XY=[288,260]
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
  const ops=operations(name)||name==='Watchtower'
  // Keep side furniture cleanly framed inside cutaway walls and both camera views (no clipping!).
  for(const x of [118,458]){
    m.add('shelf',x,84,56,30)
    m.add(ops?'screen':'table',x,172,56,30)
    m.add(ops?'pylon':'flower',x,242,32,24)
  }
  m.add(ops?'screen':'shelf',288,78,104,28)
  if(name==='Command')m.npc('Ivara',290,120,'03.1')
  else if(name==='Observatory'){m.npc('Ivara',190,120);m.npc('Rook',380,135);m.npc('Lina',406,180)}
  else if(name==='Market Hall'){m.npc('Tala',236,135,'nb:tala');m.add('table',322,160,72,35)}
  else if(name==='Cliff Bakery'){m.npc('Bram',236,135,'nb:bram');m.add('table',322,160,72,35)}
  else if(name==='Courier House'){m.npc('Nera',236,135,'nb:nera');m.add('table',322,160,72,35)}
  else if(name==='Watchtower'){m.npc('Vey',236,135,'nb:vey');m.add('screen',322,160,72,33)}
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
  // Expanded semi-open mountain cliff-top neighborhood (2320x1520).
  // Preserves all original west/central coordinates and adds Market Quarter + South Cascade Park.
  m.w=2320;m.h=1520
  m.river(909,1039,305,735,1050,1320)
  m.waters[0].falls=[[126,224],[1386,1500]]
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
  // Market stalls framing the east Market Terrace (colorful pixel awnings, non-blocking)
  for(const [sx,sy,lbl] of [[1825,470,'amber'],[2088,470,'teal'],[1830,820,'rose'],[2065,830,'violet']] as const){
    m.add('stall',sx,sy,88,35,lbl)
  }
  m.add('stall',209,314,88,34,'plum')
  m.add('stall',836,274,77,32,'teal')
  m.add('stall',280,685,78,31,'rose')
  m.add('stall',1757,537,74,32,'plum')
  m.add('stall',2093,573,86,33,'amber')
  for(const [x,y,w] of [[333,254,48],[454,249,43],[591,235,97],[779,240,34],[868,409,59],
    [321,601,68],[564,795,80],[103,866,79],[621,1160,94],[854,1214,86],[1267,1378,77],
    [1775,716,65],[2070,722,83],[1848,940,53],[2032,940,47],[1880,1103,80]]){
    m.add('wall',x,y,w,7,y>500?'rail':'terrace')
  }
  for(const [x,y] of [[317,177],[465,189],[857,449],[1100,398],[1836,411],[2096,389],[2024,688],[1788,902],[1850,1006],[666,677],[583,811]]){
    if(!m.solid(x,y,20))m.add('tree',x,y,18,14,'orchard')
  }
  // Scenic wooden overlook benches
  for(const [bx,by] of [[575,126],[626,126],[1845,670],[1935,670],[1570,1060],[1145,1340],[700,1340]] as const){
    m.add('bench',bx,by,30,12)
  }
  for(const x of [276,514]){
    m.add('tree',x,224,21,14);m.add('flower',x,260,62,23)
    m.add('flower',x,416,84,27);m.add('lamp',x,389,7,6)
  }
  for(const [x,y] of [[179,238],[607,198],[849,207],[818,397],[231,432],[443,461],[610,850],[476,968],[642,1051],[166,887],[295,827],[146,1055],[826,823],[615,304],[1745,270],[2150,310],[2210,640],[2120,1240],[1705,1390],[430,1380],[720,1395],[1180,1410]]){
    m.add('tree',x,y,19,15)
  }
  for(const [x,y] of [[300,364],[449,347],[610,349],[696,285],[170,658],[288,733],[452,683],[642,759],[816,779],[228,981],[552,926],[810,1020],[1122,730],[1103,314],[1314,960],[1820,580],[2144,580],[1885,990],[2025,1010],[1760,1245],[1460,1300],[1120,1300],[845,1300],[485,1315]])m.add('lamp',x,y,7,6)
  for(const x of [621,743])m.add('flower',x,396,65,26)
  m.add('flower',676,276,65,20)
  m.add('flower',1825,600,56,22)
  m.add('flower',2090,620,56,22)
  m.add('flower',1140,1255,68,24)
  for(const [x,y,w] of [[249,263,34],[230,377,109],[460,403,65],[710,447,127],[129,633,46],[440,598,68],[845,976,81],[334,787,96],[645,940,85],[1730,430,72],[2145,510,64],[1480,1240,86]]){
    m.add('wall',x,y,w,11)
  }
  m.rings.push([714,528],[1470,612])
  for(const [x,y] of [[1332,490],[1597,490],[1331,736],[1600,736]])m.add('pylon',x,y,24,17)
  // Six core survey finds + two new expanded district discoveries (+3 max HP each!)
  m.find('West orchard',139,351);m.find('Star terrace',600,93);m.find('Old jetty',134,976)
  m.find('Glasswood',1493,222);m.find('South overlook',1615,1020);m.find('River shrine',1101,583)
  m.find('Market terrace',2095,695);m.find('Cascade park',1160,1385)
  m.boxes=[[256,694],[359,856],[655,605],[1086,318],[1260,622],[1600,674],[1207,1021],[788,696],[1790,740],[1995,1140],[710,1245]]
  const errands=m.npcs.flatMap(n=>n.errand?[n.errand]:[])
  decorate(m,[...chapterAnchors('aven'),...errands],310)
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
export function decorate(m:World,anchors:XY[],count:number){
  const r=rand(1008+m.region.length*103)
  const industrial=['neris','port','thalos'].includes(m.region)
  for(let j=0,tries=count*5;j<tries;j++){
    const x=Math.round(30+r(m.w-60)),y=Math.round(42+r(m.h-75))
    if(m.solid(x,y,22)||m.roads.some(road=>lane(x,y,road)<24))continue
    if(m.rings.some(([a,b])=>Math.hypot(x-a,y-b)<(a>1200?184:127)))continue
    if([...anchors,...m.boxes].some(([a,b])=>Math.hypot(x-a,y-b)<79))continue
    if([...m.npcs,...m.finds].some(a=>Math.hypot(x-a.x,y-a.y)<43))continue
    const kind:Kind=industrial?(r()<.44?'cargo':r()<.52?'pylon':'rock'):(r()<.16?'rock':r()<.54?'tree':'pine')
    // The estate has two planted rows. Keep a clear path behind each
    // blossom tree, between the entrance court and the northern terrace.
    if(m.region==='aven'&&y>148&&y<210&&(Math.abs(x-514)<32||Math.abs(x-276)<32))continue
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
    m.river(630,808,221,536,816)
    m.road(68,[166,714],[218,599],[341,464],[198,235],[517,165],[640,221],[808,221],[1090,224],[1265,294],[1277,525],[1230,784])
    m.road(48,[166,714],[504,658],[509,535],[1000,536],[1080,393],[1090,224])
    m.road(44,[341,464],[509,535],[526,368],[517,165])
    m.road(62,[504,658],[587,816],[875,816],[1015,732],[1230,784])
    m.road(45,[1000,536],[1015,732],[1207,580],[1277,525])
    m.home('Dock office',412,299,125);m.npc('Dock operator',215,706)
    m.add('shuttle',1230,737,144,56);m.rings.push([341,464])
    m.find('Dry dock',1273,292);m.find('Crane tower',881,816)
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
    if(!m.solid(x+39,y+31,14)&&anchors.every(([u,v])=>Math.hypot(x+39-u,y+31-v)>28))m.add('lamp',x+39,y+31,7,7)
  }
  m.boxes=m.roads.flatMap(a=>a.points).filter((p,i)=>i%4===1&&!m.solid(p[0],p[1]+28,15)).map(([x,y])=>[x,y+28])
  decorate(m,anchors,149)
  return m
}
export function outside(region:Region){
  if(!worlds.has(region))worlds.set(region,region==='aven'?avenue():district(region))
  return worlds.get(region)!
}
export function xy([x,y]:XY):Pt{return {x,y}}
export function pos({x,y}:Pt):XY{return [x,y]}
