import {readFileSync,writeFileSync,existsSync} from 'node:fs'
const root='qa-output/flight-20261231/'
const exists=file=>existsSync(root+file)
const read=file=>readFileSync(root+file,'utf8')
const json=file=>JSON.parse(read(file+'.json'))
const packs=['classic','realistic'],stages=['lift','relay'],titles={lift:'Neris · Cargo Lift',relay:'Thalos · Before the Call'},weapons={fists:'Fists',pulse:'Pulse Blade',sabre:'Vane Sabre',tonfa:'Rift Tonfas',pike:'Lumen Pike'}
const data=json('after/pacing'),base=json('before/pacing'),ship=json('after/ship')
const after=json('after/input'),before=json('before/input')
const statuses=Object.fromEntries(read('after/status.txt').trim().split(/\r?\n/).map(x=>x.trim().split(' ')))
const f=n=>Number.isFinite(n)?+n.toFixed(2):'—'
const raw=(to,name)=>`<a target="_blank" rel="noopener" href="${to}">${name}</a>`
const shot=(tag,id,caption)=>`<figure>${raw(tag+'/'+id+'.png',`<img width="1280" height="720" loading="lazy" src="${tag}/${id}.png" alt="${caption}">`)}<figcaption>${caption}</figcaption></figure>`
const pair=(id,name)=>`<div class="two">${shot('before',id,'Original · '+name)}${shot('after',id,'Current · '+name)}</div>`
const clip=(tag,id,title,still)=>`<figure><video controls playsinline preload="none" poster="${tag}/${still}.png" src="${tag}/${id}.mp4"></video><figcaption>${title} · ${raw(tag+'/'+id+'.mp4',f(json(tag+'/'+id+'-frames').seconds)+' s ↗')}</figcaption></figure>`
const table=(labels,rows)=>`<div class="scroll"><table><thead><tr>${labels.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>'<tr>'+row.map(cell=>`<td>${cell}</td>`).join('')+'</tr>').join('')}</tbody></table></div>`
const details=(heading,body)=>`<details><summary>${heading}</summary>${body}</details>`
const section=(id,number,name,about,body)=>`<section id="${id}"><div class="kicker">${number} &nbsp; / &nbsp; OG</div><h2>${name}</h2><p>${about}</p>${body}</section>`
function timing(row){
  return [row.fps,row.p50,row.p95,row.max,row.eventToMotionMs.join(' / ')||'—',row.calls,row.shadowCalls,row.bufferKB,row.textureSubmitMs,row.shaderMs]
}
const pacing=table(['Scenario','Build','FPS','p50','p95','Worst','Input ms','Draws','Shadows','KB / frame','Texture ms','Shader ms'],data.results.flatMap(row=>[[row.name,'Before',...timing(base.results.find(b=>b.name===row.name))],[row.name,'After',...timing(row)]]))
const travel=table(['Scene','Event','Before','After','Start x, y','End x, y'],after.rows.map(r=>{
  const b=before.rows.find(b=>b.region===r.region&&b.test===r.test)
  return [r.region,r.test,b.travel,r.travel,r.a.slice(0,2).join(', '),r.b.slice(0,2).join(', ')]
}))
const movement=json('after/perf-after')
const movementTable=table(['Route','FPS','p50','p95','Worst','Key to 2 units'],movement.results.map(r=>[r.name,r.fps,r.p50,r.p95,r.max,r.inputLatencyMs]))
const timings=table(['Event','Before (ms)','After (ms)'],[
  ...['turn','door','classic','realistic'].map(name=>[name,...['before','after'].map(tag=>json(tag+'/latency').samples.filter(x=>x.name===name).map(x=>x.ms).join(' / '))]),
  ...['classic','realistic'].map(name=>['Resume '+name,...['before','after'].map(tag=>json(tag+'/switch').samples.filter(x=>x.pack===name).map(x=>f(x.afterResumeMs)).join(' / '))])
])
const tests=['build','units','area',...Object.keys(statuses)]
const results='<div class="logs">'+tests.map(id=>raw('after/'+id+'.log',id+(statuses[id]?' · '+statuses[id]:''))).join('')+'</div>'
const evidence=['before/input','after/input','before/pacing','after/pacing','before/latency','after/latency','before/switch','after/switch','after/perf-after','after/views','after/pixels','after/ship','after/field']
const sheet=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>OG · Flight review</title>
<style>
*{box-sizing:border-box}body{margin:0;color:#e7e9fa;font:16px/1.55 system-ui;background:#10101c}
main,nav{margin:auto;max-width:1410px;padding:0 clamp(18px,4vw,70px)}
header{padding:56px 0 16px}nav{display:flex;align-items:center;overflow:auto;gap:24px;background:#10101cf7;position:sticky;top:0;z-index:1;border-bottom:1px solid #424052;white-space:nowrap}
nav a{padding:15px 0;font-weight:bold;font-size:14px}a{color:#77efe1;text-underline-offset:4px}a:hover{color:white}
h1,h2{line-height:1.1;letter-spacing:-.04em;margin:14px 0}h1{font-size:clamp(40px,6vw,85px)}h2{font-size:clamp(24px,4vw,48px)}p{color:#c2c4dd;max-width:86ch;margin:16px 0 24px}
.kicker,figcaption,th{font:600 13px/1.5 ui-monospace,Consolas,monospace;color:#f8ba76;text-transform:uppercase;letter-spacing:.09em}
section{padding:45px 0;border-bottom:1px solid #39374a;scroll-margin-top:52px}.two,.three{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}.three{grid-template-columns:repeat(3,minmax(0,1fr))}
video,img{border-radius:6px;aspect-ratio:16/9;width:100%;height:auto;background:#070717;display:block}
img:hover{outline:2px solid #77efe1}figure{margin:0 0 20px}figcaption{padding-top:8px;letter-spacing:.04em;color:#c6c7e1}
details{border:1px solid #434158;background:#181727;margin:10px 0;padding:12px 16px;border-radius:6px}summary{cursor:pointer;font-weight:600;color:#a9e8e5}details[open] summary{padding-bottom:18px}
.scroll{overflow-x:auto;margin:12px 0}table{font:14px/1.5 ui-monospace,Consolas,monospace;border-collapse:collapse;width:100%;text-align:right;white-space:nowrap}td,th{padding:9px 11px;border-bottom:1px solid #37374c}td:first-child,th:first-child{text-align:left}
tr:nth-child(even){background:#242334}tr:hover{color:#85fff3}strong{color:white}.logs{display:flex;gap:15px;flex-wrap:wrap}
@media(max-width:740px){.two,.three{grid-template-columns:1fr;gap:2px}summary{font-size:14px}nav{gap:16px}}
</style><nav><a href="#top">OG</a><a href="#flight">Flight</a><a href="#sky">Sky</a><a href="#melee">Melee</a><a href="#input">Movement</a><a href="#districts">Districts</a><a href="#perf">Performance</a><a href="#logs">Logs</a></nav>
<main id="top"><header><div class="kicker">Boundary 01 &nbsp; / &nbsp; Local review &nbsp; / &nbsp; 31 Dec 2026</div>
<h1>OG &nbsp;·&nbsp; Flight review</h1><p>Chrome gameplay on <strong>${data.bundle.split('/').at(-1)}</strong> compared with ${base.bundle.split('/').at(-1)}. Open a still for its full 1280 × 720 capture. The silent recordings use browser timestamps. QA saves isolate scenes and gear. The chapter run begins from a fresh save.</p>
${raw('http://127.0.0.1:46203/','Play the local build ↗')}</header>
${section('flight','01','Aven to Neris','Walk to the pilot seat with W. Press E to launch, then hold E for thrust. Steer with WASD, boost with Shift, brace with Space and change the view with V. Line up with the port, apply thrust and confirm arrival with Enter. Escape returns to the map.',
clip('after','flight','Manual flight','rear')+
`<p>During recording the browser averaged <strong>${f(ship.fps)} FPS</strong>. Frame times in milliseconds were ${f(ship.p50)} median, ${f(ship.p95)} at p95 and ${f(ship.max)} worst. The flight path is a bounded approach corridor with lateral and vertical control. Instruments and canopy graphics overlay the 3D scene.</p>`+
pair('interior','Flight deck')+pair('rear','Chase camera')+pair('cockpit','Forward instruments')+
'<div class="three">'+Object.entries({takeoff:'Ready for thrust',asteroid:'Rock field',boost:'Boost',approach:'Approach',landing:'Powered descent',docked:'Docked'}).map(([id,label])=>shot('after',id,label)).join('')+'</div>')}
${section('sky','02','Looking up','Identical ground coordinates and mouse travel. The five views check level, intermediate pitch, both limits and recovery. Neris uses [341, 464] and Thalos uses [193, 774]. The Thalos lock remains active.',
pair('lift-classic-up','Neris · Classic · +0.52 rad')+pair('relay-realistic-up','Thalos · Realistic · +0.52 rad')+
stages.map(stage=>packs.map(pack=>details(titles[stage]+' · '+pack,Object.entries({level:'Level',mid:'Mid up',up:'Maximum up',down:'Maximum down',recover:'Recentered'}).map(([id,label])=>pair(stage+'-'+pack+'-'+id,label)).join(''))).join('')).join(''))}
${section('melee','03','Hands & weapons','The first two clips show movement, changes of grip and practice swings in Aven. The next two show live encounters at the Neris depot.',
'<div class="two">'+clip('before','melee','Original · Aven','aven-realistic-first-fists')+clip('after','melee','Current · Aven','aven-realistic-first-fists')+clip('after','fight','Neris · Realistic','fight')+clip('after','fight-classic','Neris · Classic','fight-classic')+'</div>'+
pair('aven-realistic-first-fists','Aven · Fists')+pair('aven-classic-third-pulse','Aven · Third person')+
Object.entries(weapons).map(([id,label])=>details(label+' · both packs and views',packs.map(pack=>[['first','FPP'],['first','FPP ↑','-up'],['first','FPP ↓','-down'],['third','TPP']].map(([view,angle,tail])=>pair('aven-'+pack+'-'+view+'-'+id+(tail||''),pack+' · '+angle)).join('')).join(''))).join(''))}
${section('input','04','Movement after interruption','Distances are in world units over 300 ms unless the test specifies a longer idle. Delaying key release simulates losing the keyup event. Chrome delivered actual lock changes. Focus tests used browser tabs, frame focus and explicit blur and visibility events. Alt+Tab was a browser key sequence. The game uses right-drag for normal look.',travel)}
${section('districts','05','Beyond the main route','Four new stations on each planet use paired locations and repeat-safe fieldwork. Research labs and service buildings use the existing visual language. The main quest route is unchanged.',
['thalos','veyra'].map(id=>'<div class="two">'+['station','inside','map','journal'].map(k=>shot('after',id+'-'+k,id+' · '+k)).join('')+'</div>').join(''))}
${section('perf','06','Frame pacing','Realistic FPP in Chrome. Time columns are milliseconds. Input samples span keydown to the next observed movement or swing. Cold includes page load, title, start and initial rendering. Rows marked low use the Neris low preset. Draw and upload averages include the shadow pass. Texture submission and shader calls report total CPU time per sample.',
  '<p>The Aven walk used 173 draws per frame, down from 375. Cold starts still stalled for seconds. The longest Classic switch frame increased to 357.4 ms, and the longest depot combat frame reached 95.6 ms.</p>'+pacing+
  '<h3>Input samples</h3><p>Turn measures right-drag to yaw and door measures E to room change. The original texture samples span the entire menu interaction from click through two Escape presses. A repeat test isolates the time from the last Escape press to the first observed game frame using the chosen textures.</p>'+timings+
  '<h3>Earlier movement benchmark repeated</h3><p>This test includes browser automation time and waits for over two world units of travel. Its input times use a different threshold from the frame samples above. The route names are fixture labels. Story camera rules still apply.</p>'+movementTable)}
${section('logs','07','Evidence','Logs and scene measurements are local. A zero exit code indicates a passing script.',
'<p>Source 05a5c09 · 100 unit checks · 43 stages · 114 lines · six boss phases · zero deaths · 639.677 s automated · 57 FPS mean. The input suite recorded zero movement after release in all 44 trials.</p>'+results+
'<p>Raw measurements</p><div class="logs">'+evidence.map(id=>raw(id+'.json',id)).join('')+'</div><p>Diagnostic history</p><div class="logs">'+['before/views.log','after/status.txt','after/pixels-initial.log','after/pixels-hud.log'].map(id=>raw(id,id)).join('')+'</div><p>The first two pixel checks counted unrelated cloud edges and the lock notice. The corrected test measures a contiguous step outside the notice and reproduces the original 390-pixel seam.</p>')}
</main></html>`
for(const [,file] of sheet.matchAll(/(?:href|poster|src)="((?:before|after)\/[^"]+)"/g)){
  if(!exists(file))throw Error('Missing capture '+file)
}
writeFileSync(root+'review.html',sheet)
console.log('Local evidence verified',root+'review.html')
