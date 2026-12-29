import './style.css'
import {pos} from './world.ts'
import {chapter,allStages,commissions,type Beat} from './data.ts'
import {Game} from './game.ts'
import {Cinema} from './cinema.ts'
import {chart,Render} from './render.ts'
import {Audio} from './audio.ts'
import {portrait} from './actors.ts'
import {lines,type Line} from './dialogue.ts'
import {read,write,defaults,checkpoint,fresh,actions,clock,preferences,type Action,type Run} from './save.ts'
import {btn,guide,panel,title,settings,hud,journal,cap,key} from './ui.ts'
import {Camera,views,otherView} from './camera.ts'
import type {Input} from './player.ts'
const overlay=document.querySelector<HTMLElement>('#overlay')!,info=document.querySelector<HTMLElement>('#hud')!
const render=new Render(),sound=new Audio(),cinema=new Cinema()
const cameraButton=document.querySelector<HTMLButtonElement>('#camera')!
const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)')
const input:Input={held:new Set(),press:new Set()}
let opts=preferences(read('settings',{})),save=checkpoint(),run:Run=fresh(),g:Game
let mode='title',parent='title',bind:Action|undefined,notice='',timer=0,idx=0,dialogue:Line[]=[],after=()=>{},sceneTime=0
function apply(){
  sound.gain=opts.muted?0:opts.volume/100
  document.querySelector('#game')!.classList.toggle('large',opts.large)
  const shortcut=key(opts.keys.camera)
  cameraButton.querySelector('span')!.textContent=views[opts.camera]
  cameraButton.querySelector('kbd')!.textContent=shortcut
  cameraButton.title='Switch to '+views[otherView(opts.camera)]+' ('+shortcut+')'
  cameraButton.setAttribute('aria-label','Camera, '+views[opts.camera]+'. Switch to '+views[otherView(opts.camera)])
  cameraButton.setAttribute('aria-keyshortcuts',shortcut)
  if(g)g.cam.mode=opts.camera
  write('settings',opts)
}
function switchCamera(){
  opts.camera=otherView(opts.camera)
  apply()
}
cameraButton.onmousedown=e=>e.preventDefault()
cameraButton.onclick=()=>{
  if(mode==='play'){sound.unlock();sound.play('ui');switchCamera();cameraButton.blur()}
}
function clear(){input.held.clear();input.press.clear();delete input.mouse}
function show(state:string,html=''){
  if(state!=='play'||mode!=='play')clear()
  document.querySelector<HTMLElement>('#game')!.dataset.mode=state
  cameraButton.hidden=state!=='play'
  mode=state;overlay.innerHTML=html;info.innerHTML='';timer=0
}
function home(){show('title',title(save,opts))}
function store(){save=structuredClone(run);write('run',save)}
function load(retry=false,camera=new Camera(opts.camera)){
  const stage=allStages.find(s=>s.id===run.stage)!
  g=new Game(stage,run,sound.play,camera)
  lastHud=""
  if(run.board){board();return}
  if(retry)notice='Checkpoint restored'
  beat(retry?undefined:stage.intro,()=>show('play'))
}
function start(r:Run){run=structuredClone(r);run.orders??=[];notice='';store();load()}
function beat(b:Beat|undefined,next:()=>void){
  if(!b){next();return}
  show('clip')
  cinema.show(b[1],()=>{
    dialogue=lines(b[0]);idx=0;after=next
    if(dialogue.length)talk();else next()
  })
}
function talk(){
  const l=dialogue[idx]
  const lineNo=Number(l.id.split('.')[1])
  const worlds=['Aven','Neris','Thalos','Veyra']
  const map=l.id.startsWith('03.')||l.id.startsWith('12.')
  const gone=l.id.startsWith('12.')&&lineNo>=3
  show('talk',`${map?'<div class="map">'+worlds.map((w,i)=>'<div '+(gone&&i===3?'style="visibility:hidden"':'')+'><i></i>'+w+'</div>').join('')+(gone?'<span class="status">BOUNDARY 01: NO RECORD</span>':'')+'</div>':''}
  <section class="talk"><canvas width="64" height="64"></canvas><div><div class="row"><h3>${l.name}</h3><small>${idx+1} / ${dialogue.length}</small></div>
  <p></p><div class="row">${btn('skip',cap('Q')+' Skip scene')}${btn('advance',cap('Enter')+' Next ›')}</div></div></section>`)
  const status=overlay.querySelector<HTMLElement>('.status')
  if(status){
    if(lineNo<6)status.textContent='VEYRA   /   ENTRY NOT FOUND'
    if(lineNo>=10)status.textContent='DISTRESS TRANSMISSION   /   NICRIS VALE'
    if(lineNo===12)status.textContent='NICRIS VALE   /   TIMESTAMP PRECEDES BIRTH'
  }
  if(map&&!gone)overlay.querySelector('.map')!.insertAdjacentHTML('beforeend','<span class="status">VEYRA   /   BOUNDARY 01</span>')
  portrait(overlay.querySelector('canvas')!,l.name);sceneTime=0
  type()
}
function type(){
  const p=overlay.querySelector('p')!,words=dialogue[idx].words
  const text=opts.type?words.slice(0,Math.floor(sceneTime*52)):words
  if(p.textContent!==text)p.textContent=text
}
function advance(){
  if(opts.type&&sceneTime*52<dialogue[idx].words.length){sceneTime=100;type();return}
  if(++idx>=dialogue.length)after();else talk()
}
function pause(){
  show('pause',panel(run.hard?'Challenge   /   Paused':'Mission paused',g.stage.title,
  '<p>'+g.stage.goal+'</p><div class="stack">'+btn('resume','Resume',true)+btn('log','Mission log')+btn('settings','Settings & controls')+btn('retry','Restart checkpoint')+(commissions.includes(g.stage)?btn('board','Leave assignment'):'')+btn('home','Return to title')+'</div>'))
}
function board(){
  show('milestone',panel('◆ First Flight  /  '+clock(run.elapsed),'Aven complete',
    '<p>Briefing received. Depart for Neris or stay for optional field assignments. Each first clear earns 500 points.</p>'+
    btn('continue','Depart for Neris',true)+'<div class="grid">'+commissions.map(s=>btn('field-'+s.id,s.title+(run.orders.includes(s.id)?' <b>◆</b>':''))).join('')+
    '</div><div class="row">'+btn('new','New game')+btn('home','Title screen')+'</div>',true))
}
function returnToBoard(){
  run.stage='brief';run.room='';run.spawn=[782,953];run.board=true
  store();board()
}
function won(){
  const s=g.stage
  beat(s.outro,()=>{
    if(s.upgrade)show('upgrade',panel('Iris   /   Training complete','Choose a module',
      '<p>Equip one for the rest of this chapter.</p>'+btn('shell','Reinforced suit   /   +30 health',true)+btn('flux','Flux drive   /   Faster dash recharge')))
    else progress()
  })
}
function progress(){
  const s=g.stage,next=chapter[chapter.indexOf(s)+1]
  if(commissions.includes(s)){
    if(!run.orders.includes(s.id)){
      run.orders.push(s.id);run.score+=g.points+500;run.kills+=g.kills
    }
    returnToBoard();return
  }
  run.score+=g.points+(g.p.hp===g.p.max?350:100)+Math.max(0,Math.floor(g.timeLeft))*10
  run.kills+=g.kills;run.saved+=s.rescue||0
  if(s.packet)run.packets=s.packet
  if(s.reward)run.medals.push(s.reward)
  if(s.finish){returnToBoard();return}
  if(s.relic)run.relic=true
  notice=s.reward?'◆ '+s.reward:s.packet?'Evidence archived':s.upgrade?'Module equipped':s.relic?'Null Relic linked':''
  if(next){
    run.stage=next.id
    run.spawn=next.spawn||pos(g.p)
    run.room=next.spawn?(next.arrival||''):g.m.room
    store();load(false,next.spawn?undefined:g.cam)
  }
  else{
    run.done=true;store()
    const k=run.hard?'best-hard':'best'
    const best=Math.max(read<number>(k,0),run.score);write(k,best)
    show('complete',panel('◆   Evacuation complete','Chapter complete',
      `<p>Score ${run.score}   /   Best ${best}   /   ${clock(run.elapsed)}<br>Rescues ${run.saved} · Evidence ${run.packets}/3 · Retries ${run.deaths}</p>
      <div class="grid">${run.medals.map(m=>'<b>◆ '+m+'</b>').join('')}</div>
      <h3>To be continued</h3>${btn('replay','Replay chapter',true)}${btn('hard','Challenge   /   Faster enemies, tighter escapes')}${btn('home','Title screen')}`))
  }
}
function atlas(){
  parent='play'
  show('atlas',panel('Iris / District map',g.m.room||g.stage.title,
    '<div class="atlas"><canvas width="540" height="370"></canvas><div><h3>Objective</h3><p>'+g.stage.goal+'</p><p><b>◆ Gold</b> &nbsp; Objective<br>Blue &nbsp; Entrances<br>Violet &nbsp; Discoveries<br>Red &nbsp; Hostiles<br>White &nbsp; NICRIS</p><p>Follow the dashed line. Discoveries increase maximum health.</p>'+btn('back','Return',true)+'</div></div>',true))
  chart(overlay.querySelector('canvas')!.getContext('2d')!,g)
}
function back(){
  if(mode==='pause')show('play')
  else if(mode==='confirm')home()
  else if(parent==='lost'&&mode==='settings')defeat()
  else if(mode==='credits')show('guide',guide(opts))
  else if(parent==='pause')pause()
  else if(parent==='play')show('play')
  else home()
}
function defeat(){
  show('lost',panel('Signal lost',g.reason,'<p>'+g.stage.goal+'</p>'+btn('retry','Retry checkpoint',true)+btn('settings','Settings')+btn('home','Title screen')))
}
function doAction(id:string){
  sound.unlock();sound.play('ui')
  if(id==='start'){if(save?.done)show('confirm',panel('OG   /   Chapter 01','Replay chapter',btn('replay','Standard',true)+btn('hard','Challenge   /   Faster enemies, tighter escapes')+btn('home','Back')));else start(save??fresh())}
  else if(id==='new')show('confirm',panel('OG','New game?','<p>Starting over replaces this chapter’s checkpoint. Settings and best scores stay.</p>'+btn('home','Cancel')+btn('replay','Start over',true)))
  else if(id==='replay'||id==='hard')start(fresh(id==='hard'))
  else if(id==='home')home()
  else if(id==='board')returnToBoard()
  else if(id==='continue'||id.startsWith('field-')){
    const s=id==='continue'?chapter[chapter.findIndex(a=>a.finish)+1]:commissions.find(a=>a.id===id.slice(6))!
    run.board=false;run.stage=s.id;run.spawn=s.spawn||[782,953];run.room=''
    notice='';store();load()
  }
  else if(id==='resume')show('play')
  else if(id==='retry'){run.deaths++;store();load(true)}
  else if(id==='skip')after()
  else if(id==='advance')advance()
  else if(id==='shell'||id==='flux'){run.upgrade=id;progress()}
  else if(id==='back'){bind=undefined;back()}
  else if(id==='log'){parent=mode;show('log',journal(run,g))}
  else if(id==='guide'){parent=mode;show('guide',guide(opts))}
  else if(id==='credits')show('credits',panel('OG   /   Chapter 01','Credits','<p>Original story, world and characters by the creator of OG.<br>Runtime scenery and characters use temporary geometry. Sound effects use Web Audio.</p><p>Silkscreen and Space Grotesk • SIL Open Font License.</p>'+btn('back','Back',true)))
  else if(id==='full'){void (document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>{})}
  else if(id==='mute'){opts.muted=!opts.muted;apply();home()}
  else if(id==='settings'){parent=mode;show('settings',settings(opts))}
  else if(mode==='settings'){
    if(id.startsWith('key-'))bind=id.slice(4) as Action
    else if(id==='defaults'){opts=structuredClone(defaults);bind=undefined}
    else if(id==='quality')opts.quality=(opts.quality+1)%3
    else if(id==='camera')opts.camera=otherView(opts.camera)
    else if(id==='type'||id==='motion'||id==='assist'||id==='large'||id==='muted')opts[id]=!opts[id]
    apply();show('settings',settings(opts,bind))
  }
}
overlay.onclick=e=>{
  const id=(e.target as Element).closest('button')?.dataset.do
  if(id)doAction(id)
  else if(mode==='talk')advance()
}
overlay.oninput=e=>{
  const el=e.target as HTMLInputElement;opts.volume=Number(el.value)
  el.parentElement!.firstChild!.textContent='SFX '+el.value+'% ';apply()
}
const action=(code:string)=>actions.find(a=>opts.keys[a]===code)??({ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',ShiftRight:'dash',ShiftLeft:'dash'} as Record<string,Action>)[code]
window.onkeydown=e=>{
  const code=e.code,a=action(code)
  if(e.ctrlKey||e.metaKey||e.altKey)return
  if(['Space','Tab','ArrowDown','ArrowUp','Enter'].includes(code)||a)e.preventDefault()
  if(e.repeat)return
  sound.unlock()
  if(bind){
    if(code==='Escape')bind=undefined
    else if(/^(Key[A-Z]|Digit\d|ShiftLeft|Space)$/.test(code)&&code!=='KeyQ'){
      if(a)opts.keys[a]=opts.keys[bind]
      opts.keys[bind]=code;bind=undefined;apply()
    }
    show('settings',settings(opts,bind));return
  }
  if(mode==='clip'){cinema.skip();return}
  if(mode==='talk'){
    if(code==='KeyQ'||code==='Escape')after()
    else if(code==='Enter'||code==='Space'||a==='act')advance()
    return
  }
  if(mode==='play'){
    if(code==='Escape')pause()
    else if(code==='Enter'&&document.activeElement!==cameraButton)cameraButton.focus()
    else if((code==='Enter'||code==='Space')&&document.activeElement===cameraButton)cameraButton.click()
    else if(code==='Tab')doAction('log')
    else if(a==='map')atlas()
    else if(a==='camera')cameraButton.click()
    else if(a){cameraButton.blur();input.held.add(a);input.press.add(a)}
    return
  }
  if(code==='Escape'||code==='Tab'&&mode==='log'||mode==='atlas'&&a==='map'){
    if(['atlas','log','settings','guide','pause','credits'].includes(mode))back()
    else if(mode==='confirm')home()
    return
  }
  const buttons=[...overlay.querySelectorAll<HTMLButtonElement>('button')],n=buttons.indexOf(document.activeElement as HTMLButtonElement)
  if(code==='Enter'||code==='Space')buttons[Math.max(0,n)]?.click()
  if(code==='ArrowDown'||code==='ArrowUp'||code==='Tab'){
    const d=code==='ArrowUp'||e.shiftKey?-1:1
    buttons[n<0?0:(n+d+buttons.length)%buttons.length]?.focus()
  }
}
window.onkeyup=e=>{const a=action(e.code);if(a)input.held.delete(a)}
function aim(e:PointerEvent){
  const r=render.c.canvas.getBoundingClientRect()
  input.mouse={x:(e.clientX-r.x)/r.width,y:(e.clientY-r.y)/r.height}
}
render.c.canvas.onpointerdown=e=>{if(mode==='play'){sound.unlock();aim(e)}}
window.onpointermove=e=>{if(input.mouse)aim(e)}
window.onpointerup=window.onpointercancel=()=>{delete input.mouse}
window.onblur=()=>{clear();if(mode==='play')pause()}
let prev=performance.now(),acc=0,lastHud='',frames=0
function tick(now:number){
  const dt=Math.min(.1,(now-prev)/1000);prev=now;frames++
  if(mode==='play'||mode==='talk')run.elapsed+=dt
  if(mode==='play'){
    g.assist=opts.assist;acc+=dt
    g.cam.motion=opts.motion&&!reducedMotion.matches
    const found=run.finds.length
    while(acc>=1/120){g.step(1/120,input);input.press.clear();acc-=1/120}
    if(run.finds.length>found)store()
    if(g.status==='lost')defeat()
    else if(g.status==='won')won()
    else if(g.side){
      const key=g.side;g.side=''
      beat([key],()=>show('play'))
    }
    else if((timer-=dt)<=0){
      const h=hud(g,opts,notice)
      if(h!==lastHud||!info.firstChild)info.innerHTML=lastHud=h
      timer=.05
    }
  }else if(mode==='talk'){sceneTime+=dt;type()}
  if(g&&!['title','confirm','complete'].includes(mode)&&(!['settings','guide','credits'].includes(mode)||parent!=='title'))render.play(g,opts.quality,opts.motion)
  else render.title(opts.motion?now/1000:0,opts.quality)
  requestAnimationFrame(tick)
}
// A read-only probe for the browser regression driver. No input or save shortcuts.
if(location.search.includes('qa=1'))Object.defineProperty(window,'ogRead',{get:()=>({
  mode,frames,id:g?.stage.id,p:g?.p&&{...g.p},cam:g&&{...g.cam},target:g&&{...g.target},
  path:g?.path.map(p=>[...p]),focus:g?.focus,zone:g?.stage.region,room:g?.m.room,bolts:g?.bolts.map(b=>({...b})),
  foes:g?.foes.map(e=>({...e})),t:g?.t,run:structuredClone(run),line:dialogue[idx]?.id,energy:g?.energy
})})
apply();home();requestAnimationFrame(tick)
