import {actions,labels,clock,type Action,type Settings,type Run,persistent} from './save.ts'
import {chapter,medals,records,names} from './data.ts'
import type {Game} from './game.ts'
import {views} from './camera.ts'
const paths:Record<string,string>={
 play:'M3 1h3v2h3v2h3v2h3v2h-3v2H9v2H6v2H3Z',
 tune:'M1 3h3V1h3v2h8v2H7v2H4V5H1ZM1 10h8V8h3v2h3v2h-3v2H9v-2H1Z',
 book:'M1 2h6v1h2V2h6v11H9v1H7v-1H1ZM3 4v7h4V5H6V4ZM9 5v6h4V4h-3v1Z',
 full:'M1 1h6v2H3v4H1ZM9 1h6v6h-2V3H9ZM1 9h2v4h4v2H1ZM13 9h2v6H9v-2h4Z',
 sound:'M1 6h3V4h2V2h2v12H6v-2H4v-2H1ZM10 5h2v6h-2ZM12 2h2v2h-2ZM14 4h2v8h-2ZM12 12h2v2h-2Z',
 mute:'M1 6h3V4h2V2h2v12H6v-2H4v-2H1ZM10 5h2v2h-2ZM14 5h2v2h-2ZM12 7h2v2h-2ZM10 9h2v2h-2ZM14 9h2v2h-2Z'
}
export const icon=(name:string)=>`<svg aria-hidden="true" class="icon" viewBox="0 0 16 16"><path fill-rule="evenodd" d="${paths[name]}"/></svg>`
export const btn=(id:string,label:string,primary=false)=>`<button data-do="${id}" class="${primary?'primary':''}">${label}</button>`
export const key=(name:string)=>name.replace('Key','').replace('Digit','').replace(/^Shift.*/,'Shift').replace('Arrow','')
export const cap=(x:string)=>'<kbd>'+key(x)+'</kbd>'
export const hint=(s:string,o:Settings)=>s.replace(/\[(\w+)\]/g,(_,k:Action)=>cap(o.keys[k]))
export function title(save:Run|null,o:Settings){
  const start=save?save.done?'Replay chapter':'Resume':'Start mission'
  return `<section class="title fade">
  <div class="brand">
  <svg viewBox="0 0 158 68" role="img" aria-label="OG" shape-rendering="crispEdges">
   <defs><linearGradient id="metal" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#fff9df" offset="0"/><stop stop-color="#fff6ec" offset=".58"/><stop stop-color="#e7dbfa" offset=".59"/><stop stop-color="#b7ade5" offset="1"/></linearGradient></defs>
   <g transform="translate(8,2) skewX(-7)" fill="url(#metal)" fill-rule="evenodd">
    <path d="M12 0H62V4H68V10H72V54H68V60H62V64H12V60H6V54H2V10H6V4H12ZM26 12V16H22V48H26V52H48V48H52V16H48V12Z"/>
    <path d="M90 0H140V4H146V10H150V20H130V16H126V12H103V16H99V48H103V52H128V40H114V28H150V54H146V60H140V64H90V60H84V54H80V10H84V4H90Z"/>
   </g><path fill="#7dfaf2" d="M41 21H43V29H46V32H53V34H46V37H43V45H41V37H38V34H31V32H38V29H41Z"/>
  </svg>
  <div class="subtitle">Boundary 01</div></div>
  <nav class="menu">${btn('start',icon('play')+start+'<span>›</span>',true)}
  ${btn('guide',icon('book')+'Field guide')}${btn('settings',icon('tune')+'Settings')}
  ${save?'<button class="text" data-do="new" style="height:2.6cqw;font-size:1.08cqw">New game</button>':''}</nav>
  <div class="tools"><button data-do="mute" aria-label="Toggle sound">${icon(o.muted?'mute':'sound')}</button><button data-do="full" aria-label="Fullscreen">${icon('full')}</button></div>
  <div class="foot"><small><b>◆</b> Chapter 01 &nbsp; / &nbsp; Aven</small><span>${persistent?cap('Enter')+' &nbsp; Select &nbsp; &nbsp; '+cap('↑')+' '+cap('↓')+' &nbsp; Navigate':'Local saves unavailable'}</span></div>
  </section>`
}
export function panel(tag:string,name:string,inner:string,wide=false){
  return `<div class="shade"><section class="panel ${wide?'wide':''} fade"><h3>${tag}</h3><h2>${name}</h2>${inner}</section></div>`
}
export function settings(o:Settings,bind?:Action){
  const toggle=(id:keyof Settings,label:string)=>btn(id,label+'<b>'+(o[id]?'On':'Off')+'</b>')
  return panel('OG   /   Preferences','Settings',`<div class="grid">
  <div class="stack">
  <label class="row">SFX ${o.volume}% <input type="range" min="0" max="100" value="${o.volume}"></label>
  ${toggle('muted','Mute')}${toggle('type','Typewriter')}${toggle('motion','Motion & shake')}${toggle('large','Large text')}
  ${btn('quality','Effects <b>'+['Low','Medium','High'][o.quality]+'</b>')}${toggle('assist','Rescue assist')}
  ${btn('camera','Camera <b>'+views[o.camera]+'</b>')}
  </div><div class="stack">${actions.map(a=>btn('key-'+a,labels[a]+cap(bind===a?'…':o.keys[a]))).join('')}</div></div>
  <p>${bind?'Press a letter, digit, Shift or Space. Esc cancels. Matching keys swap.':'Select a key to rebind it. Rescue assist halves hit damage and extends timers outside Challenge.'}</p>
  <div class="row">${btn('back','Back',true)}${btn('defaults','Restore defaults')}</div>`,true)
}
export function guide(o:Settings){
  return panel('OG   /   Field guide','Envoy training',`<div class="grid">${actions.map(a=>'<div class="row">'+labels[a]+cap(o.keys[a])+'</div>').join('')}</div>
  <p>Switch between wide Exploration View and close Cinematic View. Gold marks your objective. Blue doors lead indoors. Violet discoveries raise maximum health. Shoot crates to heal.</p>
  <p>Hold fire to track nearby enemies, or aim and shoot with the mouse. Slash to open shields and reflect fire. Dodge out of orange attack lanes.</p>
  <p>${cap('Esc')} Pause &nbsp; ${cap('Tab')} Mission log &nbsp; ${cap('Q')} Skip scene &nbsp; ${cap('Enter')} Advance</p>
  <div class="row">${btn('back','Back',true)}${btn('credits','Credits')}</div>`,true)
}
export function journal(r:Run,g:Game){
  return panel('Iris   /   Mission log',g.stage.title,`<p>${g.stage.goal} · ${chapter.includes(g.stage)?'Checkpoint '+(chapter.indexOf(g.stage)+1)+' of '+chapter.length:'Field assignment'}</p>
    <div class="grid"><div><h3>Evidence</h3>${records.map((v,i)=>i<r.packets?'<li>'+v+'</li>':'<li class="dim">— Not recovered</li>').join('')}</div>
    <div><h3>Achievements</h3>${medals.map(m=>r.medals.includes(m)?'<li class="gold">◆ '+m+'</li>':'<li class="dim">◇ '+m+'</li>').join('')}</div></div>
    <h3>Abilities</h3><p>Dodge · Pulse blade ${r.upgrade==='shell'?'· Reinforced suit':r.upgrade?'· Flux drive':''} ${r.relic?'· Null Relic':''}</p>
    <p>Discoveries ${r.finds.length} · Score ${r.score+g.points} &nbsp; / &nbsp; Rescues ${r.saved+g.rescued} &nbsp; / &nbsp; ${clock(r.elapsed)}</p>${btn('back','Back',true)}`,true)
}
const bar=(amount:number,second=false)=>'<div class="track '+(second?'amber':'')+'"><i style="width:'+Math.round(100*Math.max(0,Math.min(1,amount)))+'%"></i></div>'
export function hud(g:Game,o:Settings,notice:string){
  const {stage:s,p,run:r}=g,boss=g.foes.find(e=>e.boss),focus=g.focus
  const stats=[s.seconds?clock(Math.ceil(g.timeLeft)):'',g.escort||s.guard?'Protection '+Math.ceil(g.gate)+'%':''].filter(Boolean).join(' · ')
  let goal=s.goal
  if(!g.here)goal=g.m.room?'Return outside':('Enter '+s.room)
  if(s.survey)goal=g.m.room?(g.m.finds.some(f=>!r.finds.includes(f.label))?'Scan the archive':'Return outside'):
    g.remaining.length?'Discoveries · '+(g.survey.length-g.remaining.length)+' / '+g.survey.length:'Return to Command'
  else if(g.foes.length)goal=s.counter?'Reflect turret fire · '+g.foes.length:boss?'Defeat the '+(boss.role==='warden'?'warden':'Sentinel'):'Clear hostiles · '+g.foes.length
  else if(g.escort)goal='Reach the extraction ring'
  else if(g.pending.length)goal+=' · '+g.pending.length
  const msg=g.until>g.t?g.message:g.t<3?notice:''
  return `<div class="health"><div class="row"><small>NICRIS</small><small>${p.hp} / ${p.max}</small></div>
  ${bar(p.hp/p.max)}${bar(1-p.cool/(r.upgrade==='flux'?.47:.88),true)}${r.relic?'<small class="gold">Relic ['+key(o.keys.burst)+'] '+Math.floor(g.energy)+'%</small>':''}</div>
  <div class="goal"><small>${g.m.room||names[s.region]} / ${s.title}</small>${goal}</div>
  ${boss?'<div class="meter">'+(boss.role==='warden'?'Warden':'Sentinel')+' / Phase '+boss.phase+bar(boss.hp/boss.max,true)+'</div>':stats?'<div class="meter">'+stats+'</div>':''}
  ${focus?'<div class="action">'+cap(o.keys.act)+' '+focus.label+'</div>':''}
  ${msg?'<div class="notice">'+msg+'</div>':!persistent?'<div class="notice">Saving unavailable</div>':''}
  <div class="tip">${s.tip&&g.t<11?hint(s.tip,o):cap(o.keys.map)+' Map &nbsp; '+cap('Esc')+' Pause &nbsp; '+cap('Tab')+' Journal &nbsp; • &nbsp; '+String(r.score+g.points).padStart(6,'0')}</div>`
}
