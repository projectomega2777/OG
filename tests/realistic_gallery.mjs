import {existsSync,readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {outside} from '../src/world.ts'
const root='qa-output/realistic-20261231/'
const exists=p=>existsSync(root+p)
const row=(title,items)=>'<section><h3>'+title+'</h3><div>'+items.map(([file,label])=>{
  if(!exists(file))return '<p>Pending capture · '+file+'</p>'
  return '<figure><a href="'+file+'"><img loading="lazy" alt="'+label+' — '+title+'" src="'+file+'"></a><figcaption>'+label+'</figcaption></figure>'
}).join('')+'</div></section>'
const pair=(dir,title)=>row(title,['classic','realistic'].map((p,i)=>[dir+'/'+title+'-'+p+'.png',i?'Realistic · High':'Classic · High']))
const files=(dir,ext)=>exists(dir)?readdirSync(root+dir).filter(f=>f.endsWith(ext)).sort():[]
const captions={aven:'Aven',neris:'Neris',veyra:'Veyra'}
const asset=files('../../dist/assets','.js')[0]
let html=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="color-scheme" content="dark"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>OG • Realistic 3D capture review</title><style>
*{box-sizing:border-box}body{background:#100f1b;color:#e8e6f9;font:16px/1.5 system-ui;margin:0 auto;padding:3vw;max-width:1840px}a{color:#a2e8df}h1{font-size:clamp(30px,4vw,58px);margin:0}h2{color:#e7bc78;padding-top:2rem}h3{text-transform:capitalize;font-size:20px;margin:0 0 .6em}p{max-width:80ch}nav{background:#191729;padding:14px;display:flex;flex-wrap:wrap;gap:1em}section{margin:2em 0}div{display:flex;gap:12px;align-items:start}figure{margin:0;flex:1;min-width:0}img,video{width:100%;display:block}figcaption{background:#252237;padding:.6em 1em;font-weight:500}main{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(min(100%,530px),1fr))}table{border-collapse:collapse;width:100%;max-width:930px}td,th{text-align:right;padding:.4em;border-bottom:1px solid #343149}td:first-child,th:first-child{text-align:left}@media(max-width:780px){div{display:block}figure{margin-bottom:1em}}</style>
<h1>OG · Realistic 3D</h1><p>Local Chrome capture review · 31 December 2026 · ${asset}</p>
<nav><a href="#world">Worlds</a><a href="#cast">Cast</a><a href="#boss">Bosses</a><a href="#clips">Clips</a><a href="#doors">Interiors</a><a href="#settings">Settings</a><a href="#timing">Timing</a></nav>
<p>Open any image for its original resolution. Staged saves place the camera at the same coordinates, angle and time of day in each pair. Moving residents can be at different points on their routes.</p><h2 id="world">Streets, water and districts</h2>`
for(const f of ['estate','market','garden','river','falls','night','neris','thalos','veyra','port']){
  html+=pair('views',f)
  if(exists('baseline-scenes/'+f+'-realistic.png')){
    html+='<details><summary>Compare the earlier Realistic preset with this build</summary>'+
      row(f,[['baseline-scenes/'+f+'-realistic.png','Pass 4 C · Realistic'],['views/'+f+'-realistic.png','Enhanced · Realistic']])+'</details>'
  }
}
html+='<h2 id="cast">Costumes and faces</h2><p>The roster uses the game’s 3D inspection camera. The garden shows the playable NICRIS rig.</p>'
for(const f of ['nicris-lina','faces-0','faces-10','faces-20'])html+=pair('portraits',f)
html+='<h2 id="boss">Boss phases</h2>'
for(const b of ['warden','sentinel'])for(const n of [1,2,3])html+=pair('combat',b+'-p'+n)
html+='<h2 id="clips">Combat clips</h2><p>Chrome gameplay captured from the world and impact canvases at 24 simulated frames per second using keyboard inputs. The clips omit the HUD and audio.</p><main>'
for(const f of files('combat','.mp4'))html+='<figure><video controls muted playsinline preload="metadata" src="combat/'+f+'"></video><figcaption>'+f.slice(0,-4).replaceAll('-',' ')+'</figcaption></figure>'
html+='</main><h2 id="doors">Entrance audit</h2><p>Left and middle show the exit before and after the repair. The third view looks into the room after returning through the door.</p>'
for(const [id,region] of Object.entries(captions))for(const o of outside(id).props.filter(x=>x.kind==='house')){
  const slug=o.label.toLowerCase().replaceAll(' ','-')
  html+=row(region+' · '+o.label,[['before/'+slug+'.png','7bb8eb4 · Before'],['doors/'+slug+'.png','Repaired doorway'],['doors/'+slug+'-room.png','Furnishings']])
}
html+=row('Shared doorway',['classic','exploration','cinematic'].map((k,i)=>['portraits/door-'+k+'.png',['Classic 3D','2D','2.5D'][i]]))
html+='<h2 id="settings">Preference round trip</h2>'+row('Live Settings',['off','on','back'].map(k=>['toggle/'+k+'.png',k]))+'<a href="toggle/state.json">Compare the three saved runs</a>'
html+='<h2 id="timing">Frame timing</h2><p>Warm Aven market samples with motion enabled. Minimum FPS is the reciprocal of the longest frame interval. Cold material generation is excluded.</p>'
if(exists('bench/bench.json')){
  html+='<table><tr><th>View</th><th>Mean FPS</th><th>Minimum FPS</th><th>p95 ms</th><th>Max ms</th></tr>'
  for(const r of JSON.parse(readFileSync(root+'bench/bench.json')))html+='<tr><td>'+r.name+'</td>'+[r.meanFPS,r.minInstantFPS,r.p95,r.max].map(n=>'<td>'+n.toFixed(1)+'</td>').join('')+'</tr>'
  html+='</table><p><a href="bench/bench.json">Raw frame intervals</a></p>'
}
writeFileSync(root+'review.html',html)
console.log('Gallery',asset,'missing images',html.match(/Pending capture/g)?.length||0,'videos',files('combat','.mp4').length)
