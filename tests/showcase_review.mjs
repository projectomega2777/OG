import {readFileSync,writeFileSync,existsSync} from 'node:fs'
const root='qa-output/showcase-20261231/'
const exists=file=>existsSync(root+file)
const read=file=>readFileSync(root+file,'utf8')
const json=file=>JSON.parse(read(file+'.json'))
const packs=['classic','realistic'],stages=['lift','relay'],titles={lift:'Neris · Cargo Lift',relay:'Thalos · Before the Call'},weapons={fists:'Fists',pulse:'Pulse Blade',sabre:'Vane Sabre',tonfa:'Rift Tonfas',pike:'Lumen Pike'}
const data=json('after/pacing'),base=json('baseline/pacing'),ship=json('after/ship')
const after=json('after/input'),before=json('baseline/input'),original=json('before/input')
const statuses=Object.fromEntries(read('after/status.txt').trim().split(/\r?\n/).map(x=>x.trim().split(' ')))
const f=n=>Number.isFinite(n)?+n.toFixed(2):'—'
const raw=(to,name)=>`<a target="_blank" rel="noopener" href="${to}">${name}</a>`
const shot=(tag,id,caption)=>`<figure>${raw(tag+'/'+id+'.png',`<img width="1280" height="720" loading="lazy" src="${tag}/${id}.png" alt="${caption}">`)}<figcaption>${caption}</figcaption></figure>`
const pair=(id,name)=>`<div class="two">${shot('baseline',id,'Checkpoint · '+name)}${shot('after',id,'Current · '+name)}</div>`
const clip=(tag,id,title,still)=>`<figure><video controls playsinline preload="none" poster="${tag}/${still}.png" src="${tag}/${id}.mp4"></video><figcaption>${title} · ${raw(tag+'/'+id+'.mp4',f(json(tag+'/'+id+'-frames').seconds)+' s ↗')}</figcaption></figure>`
const table=(labels,rows)=>`<div class="scroll"><table><thead><tr>${labels.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>'<tr>'+row.map(cell=>`<td>${cell}</td>`).join('')+'</tr>').join('')}</tbody></table></div>`
const details=(heading,body)=>`<details><summary>${heading}</summary>${body}</details>`
const section=(id,number,name,about,body)=>`<section id="${id}"><div class="kicker">${number} &nbsp; / &nbsp; OG</div><h2>${name}</h2><p>${about}</p>${body}</section>`
function timing(row){
  return [row.fps,row.p50,row.p95,row.max,row.eventToMotionMs.join(' / ')||'—',row.calls,row.shadowCalls,row.bufferKB,row.textureSubmitMs,row.shaderMs]
}
const pacing=table(['Scenario','Build','FPS','p50','p95','Worst','Input ms','Draws','Shadows','KB / frame','Texture ms','Shader ms'],data.results.flatMap(row=>[[row.name,'Before',...timing(base.results.find(b=>b.name===row.name))],[row.name,'After',...timing(row)]]))
const travel=table(['Scene','Event','Original','Checkpoint','After','Start x, y','End x, y'],after.rows.map(r=>{
  const b=before.rows.find(b=>b.region===r.region&&b.test===r.test)
  return [r.region,r.test,original.rows.find(x=>x.region===r.region&&x.test===r.test).travel,b.travel,r.travel,r.a.slice(0,2).join(', '),r.b.slice(0,2).join(', ')]
}))
const results=Object.entries(statuses).map(([name,code])=>raw('after/'+name+'.log',name+' · '+code)).join(' ')
const evidence=['baseline/input','after/input','baseline/pacing','after/pacing','after/field','after/routes','after/ship','after/views','after/pixels','samples/review','samples/contact']
const sample=json('samples/review')
const samples=sample.sessions
const stations=['cosmic','neon'].map((id,i)=>{
  const title=i?'Veyra · Neon':'Thalos · Cosmic',url='http://127.0.0.1:46206/?sample='+id
  const a=samples.find(s=>s.id===id),b=samples.find(s=>s.id===id+'-before')
  for(const k of ['x','y','yaw','pitch','w','h'])if(a[k]!==b[k])throw Error(id+' mismatch '+k)
  const side=(tail,label)=>'<div class="two">'+shot('samples',id+'-before'+tail,'Realistic · '+label)+shot('samples',id+tail,title+' · '+label)+'</div>'
  return '<h3>'+title+'</h3><p class="logs">'+raw(url,'Play preview ↗')+raw(url+'&base=1','Play reference ↗')+raw(url+'&quality=0&still=1','Low · reduced motion ↗')+'</p>'+
    side('','Entry')+'<div class="two">'+clip('samples',id+'-before-play','Reference',id+'-before')+clip('samples',id+'-play',title,id)+'</div>'+
    details('Sky and interior',side('-sky','Looking up')+side('-room',a.room))+
    details('Combat · live matches', '<p>Contact stills are the native WebGL frame from a separate live strike. The HUD is a separate layer.</p>'+shot('samples',id+'-special-contact','Palm Breaker · extended shift')+['sword','punch','boss'].map(k=>'<div class="two">'+shot('samples',id+'-'+k,k)+shot('samples',id+'-'+k+'-contact','Contact · '+k)+'</div>').join(''))
}).join('')
const routes=table(['Origin','Destination','Shields','Hits','Arrival','Reload'],json('after/routes').history.map(r=>[r.from,r.dest,r.shields,r.hits,r.spawn.join(', '),r.reload.join(', ')]))
const frameTimes=table(['Sample','Resolution','FPS','p50 ms','p95 ms','Max ms'],samples.map(s=>[s.id,s.w+' × '+s.h,s.fps,s.p50,s.p95,s.max]))
const isolated=exists('samples/pacing.json')?json('samples/pacing'):null
const checkFrames=isolated?.bundle===sample.bundle?table(['Sample','Tier','Intervals','FPS','p50 ms','p95 ms','Max ms'],isolated.rows.map(r=>[r.name,['Low','Medium','High'][r.q],r.n,r.fps,r.p50,r.p95,r.max])):''
if(checkFrames)evidence.push('samples/pacing')
const cancel=exists('after/preparation.json')?json('after/preparation'):null
const cold=cancel?details('Cancel while preparing materials',shot('after','preparation','Escape returns to title')+'<p>Escape to visible title took '+cancel.cancelMs+' ms. Starting with prepared materials took '+cancel.preparedResumeMs+' ms in this run, including browser automation.</p>'):''
const sheet=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>OG · Showcase review</title>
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
</style><nav><a href="#top">OG</a><a href="#stations">Samples</a><a href="#flight">Flight</a><a href="#sky">Sky</a><a href="#melee">Melee</a><a href="#input">Movement</a><a href="#districts">Districts</a><a href="#perf">Performance</a><a href="#logs">Logs</a></nav>
<main id="top"><header><div class="kicker">Boundary 01 &nbsp; / &nbsp; Local review &nbsp; / &nbsp; 31 Dec 2026</div>
<h1>OG &nbsp;·&nbsp; Showcase review</h1><p>Chrome gameplay on <strong>${data.bundle.split('/').at(-1)}</strong> compared with ${base.bundle.split('/').at(-1)}. Open a still for its native capture. The silent recordings use browser timestamps. QA saves isolate scenes and gear. The chapter run begins from a fresh save.</p>
${raw('http://127.0.0.1:46205/','Play the checkpoint ↗')} &nbsp; ${raw('http://127.0.0.1:46204/review.html','Earlier prototype comparison ↗')}</header>
${section('stations','00','Visual review','Separate preview build '+sample.bundle.split('/').at(-1)+'. No progress is saved. Use WASD, hold right mouse to look, H to reset, I then E for the interior, N for sword sparring, P for fists and B for a boss. K strikes. Stage shortcuts are only for review. The comparison uses the same spawn and camera in the existing Realistic style. These two samples await approval.',stations+'<h3>Unrecorded walk</h3><p>54 Chrome frame intervals per route on Intel HD 620 during the regression suite. Default is high. Q1 is medium and Q0 is low with reduced motion. The silent clips use real browser timestamps resampled to 24 frames per second.</p>'+frameTimes+(checkFrames?'<h3>Separate pacing run</h3><p>Forward and backward walks after the chapter test, without recording or other test browsers.</p>'+checkFrames:''))}
${section('flight','01','Aven to Neris','Walk to the pilot seat with W. Press E to launch, then hold E for thrust. Steer with WASD, boost with Shift, brace with Space and change the view with C. Line up with the port, apply thrust and confirm arrival with Enter. Escape returns to the map.',
'<div class="two">'+clip('baseline','flight','Checkpoint','rear')+clip('after','flight','Manual flight','rear')+'</div>'+details('All 12 directed flights',routes+'<div class="three">'+json('after/routes').history.map(r=>shot('after','dock-'+r.from+'-'+r.dest,r.from+' → '+r.dest)).join('')+'</div>')+
`<p>During recording the browser averaged <strong>${f(ship.fps)} FPS</strong>. Frame times in milliseconds were ${f(ship.p50)} median, ${f(ship.p95)} at p95 and ${f(ship.max)} worst. The flight path is a bounded approach corridor with lateral and vertical control. Instruments and canopy graphics overlay the 3D scene.</p>`+
pair('interior','Flight deck')+pair('rear','Chase camera')+pair('cockpit','Forward instruments')+
'<div class="three">'+Object.entries({takeoff:'Ready for thrust',asteroid:'Rock field',boost:'Boost',approach:'Approach',landing:'Powered descent',docked:'Docked'}).map(([id,label])=>shot('after',id,label)).join('')+'</div>')}
${section('sky','02','Looking up','Identical ground coordinates and mouse travel. The five views check level, intermediate pitch, both limits and recovery. Neris uses [341, 464] and Thalos uses [193, 774]. The Thalos lock remains active.',
pair('lift-classic-up','Neris · Classic · +0.52 rad')+pair('relay-realistic-up','Thalos · Realistic · +0.52 rad')+
stages.map(stage=>packs.map(pack=>details(titles[stage]+' · '+pack,Object.entries({level:'Level',mid:'Mid up',up:'Maximum up',down:'Maximum down',recover:'Recentered'}).map(([id,label])=>pair(stage+'-'+pack+'-'+id,label)).join(''))).join('')).join(''))}
${section('melee','03','Hands & weapons','The first two clips show movement, changes of grip and practice swings in Aven. The next two show live encounters at the Neris depot.',
'<div class="two">'+clip('baseline','melee','Checkpoint · Aven','aven-realistic-first-fists')+clip('after','melee','Current · Aven','aven-realistic-first-fists')+clip('after','fight','Neris · Realistic','fight')+clip('after','fight-classic','Neris · Classic','fight-classic')+'</div>'+
pair('aven-realistic-first-fists','Aven · Fists')+pair('aven-classic-third-pulse','Aven · Third person')+
Object.entries(weapons).map(([id,label])=>details(label+' · both packs and views',packs.map(pack=>[['first','FPP'],['first','FPP ↑','-up'],['first','FPP ↓','-down'],['third','TPP']].map(([view,angle,tail])=>pair('aven-'+pack+'-'+view+'-'+id+(tail||''),pack+' · '+angle)).join('')).join(''))).join(''))}
${section('input','04','Movement after interruption','Distances are in world units over 300 ms unless the test specifies a longer idle. Delaying key release simulates losing the keyup event. Chrome delivered actual lock changes. Focus tests used browser tabs, frame focus and explicit blur and visibility events. Alt+Tab was a browser key sequence. The creator separately verified physical Shift + S and Alt+Tab in Aven. Drift after resuming was 0.000 units over two seconds. The original column uses the pre-fix prototype. The checkpoint and current build both include the movement fix.',travel)}
${section('districts','05','Beyond the main route','Four existing stations on each planet use paired locations and repeat-safe fieldwork. Research labs and service buildings use the existing visual language. The main quest route is unchanged.',
['thalos','veyra'].map(id=>'<div class="two">'+['station','inside','map','journal'].map(k=>shot('after',id+'-'+k,id+' · '+k)).join('')+'</div>').join(''))}
${section('perf','06','Frame pacing','Realistic FPP in Chrome. Time columns are milliseconds. Input samples span keydown to the next observed movement or swing. Cold includes page load, title, start and initial rendering. Rows marked low use the Neris low preset. Draw and upload averages include the shadow pass. Texture submission and shader calls report total CPU time per sample.',
  '<p>Intel Core i5-7200U · Intel HD 620 · Chrome 159. Cold rows include the worker and title screen. The longest frame is different from time to play. Worker preparation took 4.33 s on Aven and 4.38 s on Neris. The first Classic switch improved, but warm walking, especially on low, still has spikes.</p>'+pacing+cold)}
${section('logs','07','Evidence','Local logs and measurements. The number following each command is its exit code. The automated story run measures test time only.',
'<div class="logs">'+results+'</div><p>Raw measurements</p><div class="logs">'+evidence.map(id=>raw(id+'.json',id)).join('')+'</div>')}
</main></html>`
for(const [,file] of sheet.matchAll(/(?:href|poster|src)="((?:baseline|samples|after)\/[^"]+)"/g)){
  if(!exists(file))throw Error('Missing capture '+file)
}
writeFileSync(root+'review.html',sheet)
console.log('Local evidence verified',root+'review.html')
