import {fallDuration,riseDuration,heroPose} from './combatMotion.ts'
import './style.css'
import {pos} from './world.ts'
import {chapter,allStages,commissions,type Beat} from './data.ts'
import {blades,sidearmUnlockStage,weaponSlots,weaponUnlocked,type WeaponSlot} from './equipment.ts'
import {Game} from './game.ts'
import {Cinema} from './cinema.ts'
import {chart,Render} from './render.ts'
import {MinimapRenderer} from './minimap.ts'
import {cinematicLevel} from './impact3d.ts'
import {renderImpactOverlay} from './impact.ts'
import {Audio,audioSurfaceFor} from './audio.ts'
import {portrait} from './actors.ts'
import {lines,type Line} from './dialogue.ts'
import {neighborScenes,beatText,sceneTitle,type CinScene} from './cinematics.ts'
import {read,write,defaults,checkpoint,fresh,actions,clock,preferences,type Action,type Run} from './save.ts'
import {btn,guide,panel,title,settings,hud,journal,cap,key,armory,designLab,starMapUI,shipUI,hotbar,scenesPanel,observePanel,type SettingsTab} from './ui.ts'
import {fieldwork,jobHint} from './districts.ts'
import {ShipSession} from './spaceship.ts'
import {Camera,views} from './camera.ts'
import {hasTier,isFppLocked,unlockedViews,nextUnlockedView,nextLockedViewHint,viewTier,syncRealityUnlocks,migrateReality,tierLabel,tierDesc,tierHint,type RealityTier} from './reality.ts'
import {StarMapView,currentPlanet,activePlanet,canTravelTo,transitUnlocked,revealedPlanets,planetIds,type PlanetId} from './starmap.ts'
import {contextualNpcReply,dailySummary,npcGreetings,stagePrereqs} from './daily.ts'
import {timeOfDay} from './lighting.ts'
import {skipFractureTransition} from './fracture.ts'
import {t,locSpeaker,locMedal,locStage,locReason,locView,locRoom,bladeNames,planetNames,planetStatusLabel,weaponSlotNames,weaponLockHint} from './i18n.ts'
import type {Input} from './player.ts'
import {clipUrl,type MusicCue} from './assets.ts'

const overlay=document.querySelector<HTMLElement>('#overlay')!,info=document.querySelector<HTMLElement>('#hud')!
const hotbarEl=document.querySelector<HTMLElement>('#hotbar')!
const minimapWrap=document.querySelector<HTMLButtonElement>('#minimap-wrap')!
const minimapCanvas=document.querySelector<HTMLCanvasElement>('#minimap')!
const fppReticle=document.querySelector<HTMLElement>('#fpp-reticle')!
const realityToast=document.querySelector<HTMLElement>('#reality-toast')!
const fxOverlay=document.querySelector<HTMLCanvasElement>('#fx-overlay')!
const minimap=new MinimapRenderer()
const render=new Render(),sound=new Audio(),cinema=new Cinema(),starmap=new StarMapView()
const cameraButton=document.querySelector<HTMLButtonElement>('#camera')!
const cinemaSkip=document.querySelector<HTMLButtonElement>('#cinema button')!
const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)')
const input:Input={held:new Set(),press:new Set()}
let opts=preferences(read('settings',{})),save=checkpoint(),run:Run=save?structuredClone(save):fresh(),g:Game
let mode='title',parent='title',bind:Action|undefined,settingsTab:SettingsTab='gameplay',confirmReset=false,notice='',timer=0,idx=0,dialogue:Line[]=[],after=()=>{},sceneTime=0
let smCanvas:HTMLCanvasElement|null=null
let shipCanvas:HTMLCanvasElement|null=null
const ship=new ShipSession(),shipHeld=new Set<string>(),flightKeys=new Map<string,string>()
function clearFlight(){flightKeys.clear();shipHeld.clear()}
let activeCin:CinScene|null=null,cinTime=0,cinBeatIdx=-1,cinReturn='play',cinCam=new Camera('cinematic')
let obsStep=0
let toastTimer=0,toastTier:RealityTier|null=null
function effectiveView(){
  if(isFppLocked(run?.reality))return 'retro3d'
  const want=opts.camera
  if(hasTier(run?.reality,viewTier(want)))return want
  const list=unlockedViews(run?.reality)
  return list[list.length-1]||'exploration'
}
function effectivePersp():'third'|'first'{
  if(isFppLocked(run?.reality))return 'first'
  return hasTier(run?.reality,'voxel3d')?opts.persp3d:'third'
}
function effectivePack():'classic'|'realistic'{
  return hasTier(run?.reality,'realistic3d')?opts.texPack3d:'classic'
}
function hideRealityToast(){toastTier=null;toastTimer=0;realityToast.hidden=true}
function showRealityToast(tier:RealityTier){
  toastTier=tier;toastTimer=7.5
  const s=t(opts.lang),canSwitch=!g?.foes.length
  realityToast.innerHTML=`<div><b>◆ ${s.realityUnlocked}</b><span>${tierLabel(tier,opts.lang)} — ${tierDesc(tier,opts.lang)}</span></div>`+
    (canSwitch?`<button type="button" class="primary" data-toast="try">${s.realityTryNow}</button>`:'')+
    `<button type="button" data-toast="dismiss">${s.realityDismiss}</button>`
  realityToast.hidden=false
}
realityToast.onclick=e=>{
  e.stopPropagation()
  const act=(e.target as Element).closest('button')?.getAttribute('data-toast')
  if(act==='try'&&toastTier){
    const tier=toastTier;hideRealityToast()
    if(tier==='cinematic25d'){opts.camera='cinematic';apply()}
    else if(tier==='voxel3d'){opts.camera='retro3d';apply()}
    else if(tier==='realistic3d'){opts.camera='retro3d';opts.texPack3d='realistic';apply()}
  }else if(act==='dismiss')hideRealityToast()
}

function unlockedSlots():WeaponSlot[]{
  return weaponSlots.filter(s=>weaponUnlocked(run,s))
}
let wheelTimer=0
function pulseWheel(){
  hotbarEl.classList.add('expanded')
  wheelTimer=1.8
}
function selectWeapon(slot:WeaponSlot,announce=true){
  if(!weaponUnlocked(run,slot)){
    if(announce&&g)g.info(weaponSlotNames[opts.lang][slot]+' · '+weaponLockHint[opts.lang][slot])
    sound.play('clang')
    pulseWheel()
    return false
  }
  run.activeWeapon=slot
  if(slot!=='sidearm'&&slot!=='fists')run.loadout.blade=slot
  run.tutSteps??=[]
  if(!run.tutSteps.includes('swap'))run.tutSteps.push('swap')
  store();updateHotbar();pulseWheel()
  if(announce&&g)g.info(weaponSlotNames[opts.lang][slot])
  sound.play('ui')
  return true
}
function cycleWeapon(dir:1|-1){
  const list=unlockedSlots()
  if(list.length<2)return
  const cur=Math.max(0,list.indexOf(run.activeWeapon||'fists'))
  selectWeapon(list[(cur+dir+list.length)%list.length])
}
function updateHotbar(){
  if(!g||mode!=='play'){hotbarEl.hidden=true;return}
  hotbarEl.hidden=false
  hotbarEl.innerHTML=hotbar(run,opts.lang)
}
hotbarEl.onmousedown=e=>{e.preventDefault();e.stopPropagation()}
hotbarEl.onpointerdown=e=>{e.stopPropagation()}
hotbarEl.onclick=e=>{
  e.stopPropagation()
  if(mode!=='play')return
  const btnEl=(e.target as Element).closest('button')
  const slot=btnEl?.getAttribute('data-slot') as WeaponSlot|null
  if(slot){clear();sound.unlock();selectWeapon(slot);if(e.detail>0)(btnEl as HTMLButtonElement).blur()}
}
minimapWrap.onmousedown=e=>{e.preventDefault();e.stopPropagation()}
minimapWrap.onpointerdown=e=>{e.stopPropagation()}
minimapWrap.onclick=e=>{
  e.stopPropagation()
  if(mode!=='play')return
  sound.unlock();sound.play('ui')
  opts.minimapZoom=opts.minimapZoom==='near'?'wide':'near'
  apply()
  if(g)minimap.draw(minimapCanvas,g,opts.minimapZoom,performance.now(),true)
  minimapWrap.blur()
}
// Mouse wheel weapon cycling strictly during live gameplay outside overlays/star map!
window.addEventListener('wheel',e=>{
  if(mode!=='play'||Math.abs(e.deltaY)<4)return
  if((e.target as Element).closest('#overlay'))return
  e.preventDefault()
  sound.unlock()
  cycleWeapon(e.deltaY>0?1:-1)
},{passive:false})

function pickCue():MusicCue{
  if(mode==='complete'||['chart','logs','signal'].includes(run.stage))return 'cliffhanger_end'
  if(mode==='starmap')return 'transit_mystery'
  if(g?.foes.some(e=>e.boss))return 'boss_encounter'
  if(g&&(g.foes.length>0||['invasion','north','intercept','departure','apron','gate','launch','last'].includes(g.stage.id)))return 'combat_tension'
  if(['neris','thalos'].includes(g?.stage.region||''))return 'transit_mystery'
  return 'aven_peace'
}
function apply(){
  const s=t(opts.lang)
  document.documentElement.lang=opts.lang
  document.title=s.docTitle
  cinemaSkip.textContent=s.skipClip
  sound.gain=opts.muted?0:opts.volume/100
  sound.musicVol=opts.musicVol/100
  sound.voiceVol=opts.voiceVol/100
  sound.muted=opts.muted
  sound.syncLevels()
  document.querySelector('#game')!.classList.toggle('large',opts.large)
  const shortcut=key(opts.keys.camera)
  const curV=effectiveView()
  const nextV=nextUnlockedView(curV,run?.reality)
  const canMore=unlockedViews(run?.reality).length>1
  const badge:Record<typeof nextV,string>={exploration:'↔ 2D',cinematic:'↔ 2.5D',retro3d:'↔ 3D'}
  const effPersp=effectivePersp()
  cameraButton.querySelector('span')!.textContent=curV==='retro3d'&&effPersp==='first'?(opts.lang==='hi'?'3D प्रथम व्यक्ति':'3D First-Person'):locView(opts.lang,curV,views[curV])
  cameraButton.querySelector('small')!.textContent=canMore?badge[nextV]:'🔒'
  cameraButton.querySelector('kbd')!.textContent=shortcut
  cameraButton.title=canMore?(s.switchTo+' '+locView(opts.lang,nextV,views[nextV])+' ('+shortcut+')'):(nextLockedViewHint(run?.reality,opts.lang)||'')
  if(curV==='retro3d'){
    cameraButton.title+=effPersp==='first'?(opts.lang==='hi'?' · FPP · V से बदलें · [ ] घुमाएँ':' · FPP · V toggle · [ ] Turn'):(opts.lang==='hi'?' · V FPP · [ ] घुमाएँ · + − ज़ूम · R रीसेट':' · V FPP · [ ] Orbit · + − Zoom · R Reset')
  }
  cameraButton.setAttribute('aria-label',s.cameraAria+', '+cameraButton.querySelector('span')!.textContent)
  cameraButton.setAttribute('aria-keyshortcuts',shortcut)
  if(g){
    g.cam.mode=curV;g.cam.autoFollow3d=opts.autoFollow3d;g.cam.followSmooth=opts.followSmooth
    g.cam.persp3d=effPersp;g.cam.fov3d=opts.fov3d;g.cam.comfort3d=opts.comfort3d
    g.trailOn=opts.guideTrail;g.impactFrames=opts.impactFrames;g.fractureFx=opts.fractureFx;g.fracture3d=opts.fracture3d
  }
  const effPack=effectivePack()
  render.r3d.texPack=effPack
  render.r3d.texQuality=opts.quality
  render.world3d.classList.toggle('realistic',render.r3d.effectivePack==='realistic')
  fppReticle.hidden=!(mode==='play'&&curV==='retro3d'&&effPersp==='first')
  minimapWrap.hidden=mode!=='play'||!opts.minimap
  minimapWrap.classList.toggle('md',opts.minimapSize==='md')
  minimapWrap.setAttribute('aria-label',s.minimapAria)
  minimapWrap.querySelector('span')!.textContent=opts.minimapZoom==='wide'?s.minimapZoomWide:s.minimapZoomNear
  write('settings',opts)
  updateHotbar()
}
function switchCamera(){
  if(isFppLocked(run?.reality)){
    if(g)g.info(t(opts.lang).fppLockedMsg)
    sound.play('clang');return
  }
  const curV=effectiveView()
  const list=unlockedViews(run?.reality)
  if(list.length<=1){
    const hintMsg=nextLockedViewHint(run?.reality,opts.lang)
    if(g&&hintMsg)g.info(hintMsg)
    return
  }
  const nextV=nextUnlockedView(curV,run?.reality)
  clear()
  opts.camera=nextV
  apply()
  if(nextV==='retro3d'&&!render.is3DAvailable&&g){
    g.info(opts.lang==='hi'?'3D उपलब्ध नहीं · 2D फ़ॉलबैक चालू':'3D unavailable · Canvas fallback active')
  }
}
function toggleFpp(){
  if(isFppLocked(run?.reality)){
    if(g)g.info(t(opts.lang).fppLockedMsg)
    sound.play('clang');return
  }
  if(!hasTier(run?.reality,'voxel3d')){
    if(g)g.info(tierLabel('voxel3d',opts.lang)+' · '+tierHint('voxel3d',opts.lang))
    sound.play('clang');return
  }
  clear()
  opts.persp3d=opts.persp3d==='first'?'third':'first'
  if(opts.persp3d==='first'&&effectiveView()!=='retro3d')opts.camera='retro3d'
  apply()
  if(g)g.info(t(opts.lang).perspLevels[opts.persp3d])
  sound.play('ui')
}
function toggleLang(){
  opts.lang=opts.lang==='en'?'hi':'en'
  apply()
  if(mode==='title')home()
  else if(mode==='settings')show('settings',settings(opts,bind,run,settingsTab,confirmReset))
  else if(mode==='guide')show('guide',guide(opts))
  else if(mode==='designlab')show('designlab',designLab(opts))
  else if(mode==='armory')show('armory',armory(run,opts))
  else if(mode==='scenes')show('scenes',scenesPanel(run,opts.lang))
  else if(mode==='pause')pause()
  else if(mode==='log')show('log',journal(run,g,opts.lang))
  else if(mode==='atlas')atlas()
  else if(mode==='starmap')renderStarMapUI()
  else if(mode==='milestone')board()
}
cameraButton.onmousedown=e=>{e.preventDefault();e.stopPropagation()}
cameraButton.onpointerdown=e=>{e.stopPropagation()}
cameraButton.onclick=e=>{
  e.stopPropagation()
  if(mode==='play'){sound.unlock();sound.play('ui');switchCamera();cameraButton.blur()}
}
// A physical key owns its original action until release, even with aliases or remapping.
const pressed=new Map<string,Action>()
let orbiting=false,orbitX=0,orbitY=0
function clear(){
  pressed.clear();input.held.clear();input.press.clear()
  delete input.moveVec;delete input.mouse;delete input.mouseClick
  orbiting=false
  wheelTimer=0;hotbarEl.classList.remove('expanded')
}
function interrupt(){
  clear();clearFlight();sound.engine(0,false)
}
function suspend(){
  interrupt()
  if(mode==='play')pause()
}
function show(state:string,html=''){
  if(state==='play'&&g&&g.cam.mode==='retro3d'&&effectivePack()==='realistic'){
    const pending=render.r3d.prepare(g.m.region,opts.quality)
    if(pending){
      waitForWorld(pending,()=>show('play'))
      return
    }
  }
  const opened=state==='settings'?performance.now():0
  if(state!=='talk'&&state!=='cinematic')sound.stopVoice()
  if(state!=='play'||mode!=='play')clear()
  if(state!==mode){clearFlight();sound.engine(0,false)}
  document.querySelector<HTMLElement>('#game')!.dataset.mode=state
  cameraButton.hidden=state!=='play'
  hotbarEl.hidden=state!=='play'
  fppReticle.hidden=!(state==='play'&&effectiveView()==='retro3d'&&effectivePersp()==='first')
  minimapWrap.hidden=state!=='play'||!opts.minimap
  if(state!=='play')realityToast.hidden=true
  else if(toastTier)realityToast.hidden=false
  const sameMode=state===mode
  const prevScroll=sameMode?overlay.querySelector<HTMLElement>('.panel-scroll')?.scrollTop??0:0
  const prevFocus=sameMode?(document.activeElement as HTMLElement|null)?.getAttribute('data-do')||null:null
  mode=state;overlay.innerHTML=html;info.innerHTML='';timer=0
  if(sameMode){overlay.querySelector('.panel')?.classList.remove('fade');overlay.querySelector('.ship-shell')?.classList.remove('fade')}
  if(prevScroll>0){const sc=overlay.querySelector<HTMLElement>('.panel-scroll');if(sc)sc.scrollTop=prevScroll}
  if(prevFocus){
    const el=overlay.querySelector<HTMLElement>(`[data-do="${prevFocus}"]`)
    if(el)el.focus({preventScroll:true})
  }
  smCanvas=state==='starmap'?overlay.querySelector<HTMLCanvasElement>('#starmap-canvas'):null
  shipCanvas=state==='ship'?overlay.querySelector<HTMLCanvasElement>('#ship-canvas'):null
  if(state==='play')updateHotbar()
  if(g)sound.setAmbience(state==='play'&&!g.m.room)
  sound.setMusic(pickCue())
  if(opened&&location.search.includes('qa=1'))performance.measure('OG settings · DOM',{start:opened})
}
let waiting=0
function waitForWorld(pending:Promise<void>,next:()=>void){
  const id=++waiting
  const text=opts.lang==='hi'?'दृश्य तैयार हो रहा है':'Preparing terrain and materials'
  show('loading','<div class="prep" role="status">'+text+'<progress></progress><kbd>Esc</kbd></div>')
  pending.then(()=>{if(mode==='loading'&&waiting===id){prev=performance.now();next()}})
}
function prepareSave(){
  if(effectiveView()!=='retro3d'||effectivePack()!=='realistic')return
  const region=run.location||allStages.find(s=>s.id===run.stage)!.region
  return render.r3d.prepare(region,opts.quality)
}
function home(){show('title',title(save,opts))}
function store(){save=structuredClone(run);write('run',save)}
function load(retry=false,camera=new Camera(effectiveView()),skipIntro=false){
  run.reality=migrateReality(run.reality,run.stage,run.done)
  const effV=effectiveView()
  camera.mode=effV
  const stage=allStages.find(s=>s.id===run.stage)!
  const revive=retry&&g?.p.hp===0
  const settling=g?.cam===camera?g.fallen:[]
  g=new Game(stage,run,sound.play,camera)
  g.fallen=settling
  if(revive&&opts.motion&&!reducedMotion.matches)g.rising=riseDuration
  g.trailOn=opts.guideTrail
  g.cam.autoFollow3d=opts.autoFollow3d
  g.cam.followSmooth=opts.followSmooth
  g.cam.persp3d=effectivePersp()
  g.cam.fov3d=opts.fov3d;g.cam.comfort3d=opts.comfort3d
  g.impactFrames=opts.impactFrames
  g.fractureFx=opts.fractureFx
  g.fracture3d=opts.fracture3d
  render.r3d.texPack=effectivePack()
  render.world3d.classList.toggle('realistic',render.r3d.effectivePack==='realistic')
  lastHud=""
  apply()
  if(effV==='retro3d'&&effectivePack()==='realistic'){
    const region=g.m.region
    const prime=()=>{if(g?.m.region===region)render.r3d.primeClassic(region)}
    if(window.requestIdleCallback)window.requestIdleCallback(prime,{timeout:1400})
    else setTimeout(prime,450)
  }
  if(run.board&&!g.roaming){board();return}
  if(retry)notice=t(opts.lang).checkpointRestored
  beat(retry||skipIntro||g.roaming?undefined:stage.intro,()=>show('play'))
}
function start(r:Run){
  run=structuredClone(r)
  run.orders??=[]
  run.unlockedBlades??=[]
  run.sidearmUnlocked??=false
  run.visited??=['aven']
  run.activeWeapon=run.activeWeapon&&weaponUnlocked(run,run.activeWeapon)?run.activeWeapon:'fists'
  run.seenScenes??=[]
  run.tasks??=[]
  run.tutSteps??=[]
  run.watered??=[]
  run.parcel??='none'
  run.observed??=false
  run.watchtowerChecked??=false
  run.supplies??=[]
  run.inspected??=[]
  run.reality=migrateReality(r.reality,r.stage,r.done)
  notice='';store()
  const pending=prepareSave()
  if(pending)waitForWorld(pending,()=>load())
  else load()
}
function beat(b:Beat|undefined,next:()=>void){
  if(!b){next();return}
  show('clip')
  cinema.show(b[1],()=>{
    dialogue=lines(b[0],opts.lang);idx=0;after=next
    if(dialogue.length)talk();else next()
  })
}
// In-engine 10–14s animated 2.5D fallback cinematic (zero fake videos, skippable, EN/HI voice + subtitles).
function startNeighborScene(keyStr:string,returnTo='play'){
  const sc=neighborScenes[keyStr]
  if(!sc)return
  if(sc.rewardTask&&!run.tasks.includes(sc.rewardTask)){
    run.tasks.push(sc.rewardTask);run.score+=150
  }
  run.seenScenes??=[]
  const first=!run.seenScenes.includes(keyStr)
  if(first)run.seenScenes.push(keyStr)
  store()
  // Respect cinematics toggle or repeat-visit concise mode
  if(!opts.cinematics||(!first&&returnTo==='play')){
    dialogue=sc.beats.map(b=>({id:b.id,name:b.name,words:beatText(b,opts.lang),expr:b.expr}))
    idx=0;after=()=>show(returnTo==='scenes'?'scenes':'play')
    talk();return
  }
  const launchFallback=()=>{
    activeCin=sc;cinTime=0;cinBeatIdx=-1;cinReturn=returnTo
    cinCam=new Camera('cinematic');cinCam.motion=false
    show('cinematic',`<div class="cinema-bars"></div>
      <div class="cinema-tag">${sceneTitle(sc,opts.lang)} · ${t(opts.lang).scenesTag}</div>
      <section class="cinema-box"><canvas width="64" height="64"></canvas>
        <div><h3></h3><p></p></div>
        ${btn('skip-cin',cap('Q')+' '+t(opts.lang).skipScene,true)}
      </section>`)
    stepNeighborScene(0)
  }
  // If the creator supplied a real approved MP4/WebM clip, play it silently then sync dialogue.
  if(clipUrl(sc.id)){
    show('clip')
    cinema.show(sc.id,()=>{
      dialogue=sc.beats.map(b=>({id:b.id,name:b.name,words:beatText(b,opts.lang),expr:b.expr}))
      idx=0;after=()=>show(returnTo==='scenes'?'scenes':'play')
      talk()
    })
    return
  }
  launchFallback()
}
function stepNeighborScene(dt:number){
  if(!activeCin)return
  const sc=activeCin
  cinTime+=dt
  let accT=0,cur=0
  for(let i=0;i<sc.beats.length;i++){
    if(cinTime<accT+sc.beats[i].dur){cur=i;break}
    accT+=sc.beats[i].dur
    cur=sc.beats.length
  }
  if(cur>=sc.beats.length){finishNeighborScene();return}
  const b=sc.beats[cur]
  if(cur!==cinBeatIdx){
    cinBeatIdx=cur
    const h3=overlay.querySelector('.cinema-box h3')
    const p=overlay.querySelector('.cinema-box p')
    const cvs=overlay.querySelector<HTMLCanvasElement>('.cinema-box canvas')
    if(h3)h3.textContent=locSpeaker(opts.lang,b.name)
    if(p)p.textContent=beatText(b,opts.lang)
    if(cvs)portrait(cvs,b.name,b.expr)
    sound.playVoice(opts.lang,b.id)
  }
  const total=sc.beats.reduce((s,x)=>s+x.dur,0)
  const k=Math.min(1,cinTime/total)
  const pan=opts.motion&&!reducedMotion.matches?k:.5
  cinCam.snap({x:sc.focusX+sc.panX*(pan-.5),y:sc.focusY+sc.panY*(pan-.5)},g.m)
}
function finishNeighborScene(){
  sound.stopVoice()
  const backTo=cinReturn
  activeCin=null;cinBeatIdx=-1
  if(backTo==='scenes')show('scenes',scenesPanel(run,opts.lang))
  else{show('play');if(g)g.info(t(opts.lang).neighborDone)}
}
function talk(){
  const l=dialogue[idx],ui=t(opts.lang)
  const lineNo=Number(l.id.split('.')[1])
  const worlds=['aven','neris','thalos','veyra'] as const
  const map=l.id.startsWith('03.')||l.id.startsWith('12.')
  const gone=l.id.startsWith('12.')&&lineNo>=3
  show('talk',`${map?'<div class="map">'+worlds.map((w,i)=>'<div '+(gone&&i===3?'style="visibility:hidden"':'')+'><i></i>'+planetNames[opts.lang][w]+'</div>').join('')+(gone?'<span class="status">'+ui.boundaryNoRecord+'</span>':'')+'</div>':''}
  <section class="talk"><canvas width="64" height="64"></canvas><div><div class="row"><h3>${locSpeaker(opts.lang,l.name)}</h3><small>${idx+1} / ${dialogue.length}</small></div>
  <p></p><div class="row">${btn('skip',cap('Q')+' '+ui.skipScene)}${btn('advance',cap('Enter')+' '+ui.next)}</div></div></section>`)
  const status=overlay.querySelector<HTMLElement>('.status')
  if(status){
    if(lineNo<6)status.textContent=ui.veyraNotFound
    if(lineNo>=10)status.textContent=ui.distress
    if(lineNo===12)status.textContent=ui.timestampPre
  }
  if(map&&!gone)overlay.querySelector('.map')!.insertAdjacentHTML('beforeend','<span class="status">'+ui.veyraTag+'</span>')
  portrait(overlay.querySelector('canvas')!,l.name,l.expr);sceneTime=0
  sound.playVoice(opts.lang,l.id)
  type()
}
function type(){
  const p=overlay.querySelector('p')!,words=dialogue[idx].words
  const text=opts.type?words.slice(0,Math.floor(sceneTime*52)):words
  if(p.textContent!==text)p.textContent=text
}
function advance(){
  if(opts.type&&sceneTime*52<dialogue[idx].words.length){sceneTime=100;type();return}
  if(++idx>=dialogue.length){sound.stopVoice();after()}else talk()
}
function pause(){
  const ui=t(opts.lang),st=locStage(opts.lang,g.stage.id,g.stage)
  show('pause',panel(run.hard?ui.pauseHard:ui.pause,st.title,
  '<p>'+st.goal+'</p><div class="stack">'+btn('resume',ui.resumeBtn,true)+btn('starmap',ui.openStarMap)+btn('armory',ui.armory)+btn('log',ui.log)+btn('settings',ui.settingsBtn)+btn('retry',ui.retry)+(commissions.includes(g.stage)?btn('board',ui.leaveField):'')+btn('home',ui.returnTitle)+'</div>'))
}
function board(){
  const ui=t(opts.lang)
  show('milestone',panel('◆ '+locMedal(opts.lang,'First Flight')+'  /  '+clock(run.elapsed),ui.avenComplete,
    '<p>'+ui.avenCompleteDesc+'</p>'+
    '<div class="row">'+btn('continue',ui.departNeris,true)+btn('starmap',ui.openStarMap)+'</div>'+
    '<div class="grid">'+commissions.map(s=>btn('field-'+s.id,locStage(opts.lang,s.id,s).title+(run.orders.includes(s.id)?' <b>◆</b>':''))).join('')+
    '</div><div class="row">'+btn('armory',ui.armory)+btn('new',ui.newGame)+btn('home',ui.titleScreen)+'</div>',true))
}
function returnToBoard(){
  run.stage='brief';run.room='';run.spawn=[782,953];run.board=true
  store();board()
}
function renderStarMapUI(){
  const html=starMapUI(run,opts,starmap.selected,Boolean(starmap.warp),Boolean(g?.foes.length),Boolean(g?.escort))
  show('starmap',html)
  if(smCanvas){
    smCanvas.onwheel=e=>{
      e.preventDefault();e.stopPropagation()
      starmap.zoomBy(e.deltaY>0?-.14:.14)
      sound.play('zoom')
    }
    smCanvas.onclick=e=>{
      if(starmap.warp)return
      const r=smCanvas!.getBoundingClientRect()
      const hit=starmap.pick((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height,smCanvas!.width,smCanvas!.height)
      if(hit){starmap.selected=hit;sound.play('ui');renderStarMapUI()}
    }
  }
}
function renderShipUI(){
  show('ship',shipUI(ship.from,ship.to,ship.phase,ship.view,ship.shields,ship.distanceLeft,ship.bayNoteT>0?ship.bayNote:'',opts.lang,opts.keys))
}
function openStarMap(from:string){
  parent=from
  starmap.reset(run)
  renderStarMapUI()
}
function travelToPlanet(dest:PlanetId){
  const check=canTravelTo(dest,run,Boolean(g?.foes.length),Boolean(g?.escort))
  if(!check.allowed)return
  if(check.mode==='advance'&&check.targetStage){
    const s=allStages.find(x=>x.id===check.targetStage)!
    run.board=false;run.stage=s.id;run.location='';run.spawn=s.spawn||check.spawn;run.room=''
    if(!run.visited.includes(dest))run.visited.push(dest)
    syncRealityUnlocks(run.reality,s.id,run.done)
    notice=isFppLocked(run.reality)&&dest==='thalos'?t(opts.lang).fppLockedMsg:''
  }else if(check.mode==='resume'){
    const s=allStages.find(x=>x.id===run.stage)!
    run.location='';run.spawn=s.spawn||check.spawn;run.room=''
    notice=''
  }else{
    // Free revisit to any unlocked/visited world — preserves canonical run.stage, rewards & locks!
    run.location=dest;run.spawn=[...check.spawn];run.room=''
    if(!run.visited.includes(dest))run.visited.push(dest)
    notice=t(opts.lang).starMapFreeRoam.replace('[G]',key(opts.keys.starmap))
  }
  store();sound.play('arrive');load(false,undefined,check.mode!=='advance')
}
function won(){
  const s=g.stage
  beat(s.outro,()=>{
    if(s.upgrade){
      const ui=t(opts.lang)
      show('upgrade',panel(ui.moduleTag,ui.chooseModule,
        '<p>'+ui.moduleDesc+'</p>'+btn('shell',ui.shell,true)+btn('flux',ui.flux)))
    }else progress()
  })
}
function unlockBladesFor(stageId:string){
  let unlocked=''
  for(const k of ['pulse','sabre','tonfa','pike'] as const){
    if(blades[k].unlockStage===stageId&&!run.unlockedBlades.includes(k)){
      run.unlockedBlades.push(k)
      if(k==='pulse'&&run.activeWeapon==='fists'){run.activeWeapon='pulse';run.loadout.blade='pulse'}
      unlocked=bladeNames[opts.lang][k]
    }
  }
  if(stageId===sidearmUnlockStage&&!run.sidearmUnlocked){
    run.sidearmUnlocked=true
    unlocked=weaponSlotNames[opts.lang].sidearm
  }
  return unlocked
}
function progress(){
  const s=g.stage,next=chapter[chapter.indexOf(s)+1],ui=t(opts.lang)
  const newBlade=unlockBladesFor(s.id)
  if(commissions.includes(s)){
    if(!run.orders.includes(s.id)){
      run.orders.push(s.id);run.score+=g.points+500;run.kills+=g.kills
    }
    returnToBoard();return
  }
  run.score+=g.points+(g.p.hp===g.p.max?350:100)+Math.max(0,Math.floor(g.timeLeft))*10
  run.kills+=g.kills;run.saved+=s.rescue||0
  if(s.packet)run.packets=s.packet
  if(s.reward&&!run.medals.includes(s.reward))run.medals.push(s.reward)
  if(s.finish){returnToBoard();return}
  if(s.relic)run.relic=true
  notice=newBlade?ui.bladeUnlocked+': '+newBlade:s.reward?'◆ '+s.reward:s.packet?'Evidence archived':s.upgrade?'Module equipped':s.relic?'Null Relic linked':''
  if(next){
    run.stage=next.id
    run.spawn=next.spawn||pos(g.p)
    run.room=next.spawn?(next.arrival||''):g.m.room
    const destPlanet=currentPlanet(next.id)
    if(!run.visited.includes(destPlanet))run.visited.push(destPlanet)
    const gained=syncRealityUnlocks(run.reality,next.id,run.done)
    store();load(false,next.spawn?undefined:g.cam)
    if(next.id==='relay'&&isFppLocked(run.reality))g.info(ui.fppLockedMsg)
    if(gained.length)showRealityToast(gained[gained.length-1])
  }else{
    run.done=true;run.reality.fppLocked=false;store()
    const k=run.hard?'best-hard':'best'
    const best=Math.max(read<number>(k,0),run.score);write(k,best)
    show('complete',panel(ui.evacComplete,ui.chapterComplete,
      `<p>${ui.score} ${run.score}   /   ${ui.best} ${best}   /   ${clock(run.elapsed)}<br>${ui.rescues} ${run.saved} · ${ui.evidence} ${run.packets}/3 · ${ui.retries} ${run.deaths}</p>
      <div class="grid">${run.medals.map(m=>'<b>◆ '+locMedal(opts.lang,m)+'</b>').join('')}</div>
      <h3>${ui.toBeContinued}</h3>${btn('replay',ui.replay,true)}${btn('hard',ui.challengeBtn)}${btn('home',ui.titleScreen)}`))
  }
}
function atlas(){
  const ui=t(opts.lang)
  parent='play'
  show('atlas',panel(ui.districtMap,g.m.room?locRoom(opts.lang,g.m.room):locStage(opts.lang,g.stage.id,g.stage).title,
    '<div class="atlas"><canvas width="540" height="370"></canvas><div><h3>'+ui.objective+'</h3><p>'+locStage(opts.lang,g.stage.id,g.stage).goal+'</p><p>'+ui.mapLegend+'</p><p>'+ui.mapNote+'</p>'+btn('toggle-trail',ui.guideTrail+' <b>'+(opts.guideTrail?ui.on:ui.off)+'</b>')+btn('starmap',ui.openStarMap)+btn('back',ui.returnBtn,true)+'</div></div>',true))
  chart(overlay.querySelector('canvas')!.getContext('2d')!,g)
}
function back(){
  if(mode==='pause')show('play')
  else if(mode==='confirm')home()
  else if(mode==='cinematic')finishNeighborScene()
  else if(parent==='lost'&&mode==='settings')defeat()
  else if(mode==='credits'||mode==='designlab'||mode==='scenes'){
    if(parent==='log')show('log',journal(run,g,opts.lang))
    else show('guide',guide(opts))
  }
  else if(mode==='armory'){if(parent==='milestone')board();else pause()}
  else if(mode==='ship'){shipHeld.clear();renderStarMapUI()}
  else if(mode==='starmap'){
    if(starmap.warp){starmap.skipWarp();return}
    if(parent==='milestone')board()
    else if(parent==='pause')pause()
    else if(parent==='atlas')atlas()
    else if(parent==='log')show('log',journal(run,g,opts.lang))
    else show('play')
  }
  else if(parent==='pause')pause()
  else if(parent==='play')show('play')
  else home()
}
function defeat(){
  const ui=t(opts.lang)
  show('lost',panel(ui.signalLost,locReason(opts.lang,g.reason),'<p>'+locStage(opts.lang,g.stage.id,g.stage).goal+'</p>'+btn('retry',ui.retryCheckpoint,true)+btn('settings',ui.settings)+btn('home',ui.titleScreen)))
}
function doAction(id:string){
  sound.unlock();sound.play('ui')
  const ui=t(opts.lang)
  if(id==='lang'){toggleLang();return}
  if(id==='start'){
    if(save?.done)show('confirm',panel('OG   /   Chapter 01',ui.replayChapter,btn('replay',ui.standard,true)+btn('hard',ui.challengeBtn)+btn('home',ui.back)))
    else start(save??fresh())
  }
  else if(id==='new')show('confirm',panel('OG',ui.newGameAsk,'<p>'+ui.newGameDesc+'</p>'+btn('home',ui.cancel)+btn('replay',ui.startOver,true)))
  else if(id==='replay'||id==='hard')start(fresh(id==='hard'))
  else if(id==='home')home()
  else if(id==='board')returnToBoard()
  else if(id==='toggle-trail'){opts.guideTrail=!opts.guideTrail;apply();atlas()}
  else if(id==='starmap')openStarMap(mode)
  else if(id==='armory'){parent=mode;show('armory',armory(run,opts))}
  else if(id==='scenes'){parent=mode;show('scenes',scenesPanel(run,opts.lang))}
  else if(id==='obs-next'){obsStep++;show('observe',observePanel(obsStep,opts.lang))}
  else if(id==='obs-finish'){
    run.observed=true;g.p.max+=2;g.p.hp=g.p.max;run.score+=150;store()
    g.info(ui.obsReward);sound.play('get');show('play')
  }
  else if(id.startsWith('play-scene-')){startNeighborScene(id.slice(11),'scenes')}
  else if(id==='skip-cin'){finishNeighborScene()}
  else if(id.startsWith('equip-')){
    const k=id.slice(6) as typeof run.loadout.blade
    if(run.unlockedBlades.includes(k)){selectWeapon(k,false);show('armory',armory(run,opts))}
  }
  else if(id==='designlab'){parent=mode;show('designlab',designLab(opts))}
  else if(id==='sm-in'){starmap.zoomBy(.18);sound.play('zoom')}
  else if(id==='sm-out'){starmap.zoomBy(-.18);sound.play('zoom')}
  else if(id.startsWith('sm-planet-')){
    const pid=id.slice(10) as PlanetId
    if(planetIds.includes(pid)){
      starmap.selected=pid
      if(pid==='neris'&&starmap.targetZoom>.64)starmap.setZoom(.60)
      if(pid==='thalos'&&starmap.targetZoom>.42)starmap.setZoom(.40)
      if(pid==='veyra'&&starmap.targetZoom>.30)starmap.setZoom(.28)
      renderStarMapUI()
    }
  }
  else if(id==='sm-pilot'){
    const dest=starmap.selected
    const check=canTravelTo(dest,run,Boolean(g?.foes.length),Boolean(g?.escort))
    if(check.allowed){
      shipHeld.clear()
      ship.reset(activePlanet(run),dest)
      renderShipUI()
    }
  }
  else if(id==='ship-launch'&&mode==='ship'&&ship.phase==='bay'){ship.launch();clearFlight();sound.play('warp');renderShipUI()}
  else if(id==='ship-view'){ship.toggleView();renderShipUI()}
  else if(id==='ship-land'&&mode==='ship'&&ship.phase==='arrived'){shipHeld.clear();sound.play('arrive');travelToPlanet(ship.to)}
  else if(id==='sm-travel'){
    const dest=starmap.selected
    const check=canTravelTo(dest,run,Boolean(g?.foes.length),Boolean(g?.escort))
    if(check.allowed){
      sound.play('warp')
      starmap.startWarp(activePlanet(run),dest,opts.motion&&!reducedMotion.matches,travelToPlanet)
      if(starmap.warp)renderStarMapUI()
    }
  }
  else if(id==='sm-skip'){starmap.skipWarp()}
  else if(id==='continue'||id.startsWith('field-')){
    const s=id==='continue'?chapter[chapter.findIndex(a=>a.finish)+1]:commissions.find(a=>a.id===id.slice(6))!
    run.board=false;run.stage=s.id;run.location='';run.spawn=s.spawn||[782,953];run.room=''
    notice='';store();load()
  }
  else if(id==='resume')show('play')
  else if(id==='retry'){run.deaths++;store();load(true)}
  else if(id==='skip'){sound.stopVoice();after()}
  else if(id==='advance')advance()
  else if(id==='shell'||id==='flux'){run.upgrade=id;progress()}
  else if(id==='back'){bind=undefined;back()}
  else if(id==='log'){parent=mode;show('log',journal(run,g,opts.lang))}
  else if(id==='guide'){parent=mode;show('guide',guide(opts))}
  else if(id==='credits')show('credits',panel('OG   /   Chapter 01',ui.credits,'<p>'+ui.creditsBody+'</p><p>'+ui.creditsFonts+'</p>'+btn('back',ui.back,true)))
  else if(id==='full'){void (document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>{})}
  else if(id==='mute'){opts.muted=!opts.muted;apply();home()}
  else if(id==='settings'){parent=mode;confirmReset=false;show('settings',settings(opts,undefined,run,settingsTab,false))}
  else if(mode==='settings'){
    if(id.startsWith('stab-')){settingsTab=id.slice(5) as SettingsTab;bind=undefined;confirmReset=false}
    else if(id.startsWith('preset-')){
      const lvl=Number(id.slice(7))
      opts.quality=Math.max(0,Math.min(2,lvl))
      if(lvl===0){opts.impactFrames=false;opts.fractureFx=false;opts.fracture3d=false}
      else if(lvl===2){opts.impactFrames=true}
      confirmReset=false
    }
    else if(id==='reset-tab'){
      confirmReset=false;bind=undefined
      if(settingsTab==='gameplay'){
        opts.type=defaults.type;opts.motion=defaults.motion;opts.large=defaults.large
        opts.assist=defaults.assist;opts.guideTrail=defaults.guideTrail;opts.minimap=defaults.minimap
        opts.minimapSize=defaults.minimapSize;opts.impactFrames=defaults.impactFrames;opts.cinematics=defaults.cinematics
      }else if(settingsTab==='graphics'){
        opts.quality=defaults.quality;opts.texPack3d=defaults.texPack3d;opts.fractureFx=defaults.fractureFx;opts.fracture3d=defaults.fracture3d
      }else if(settingsTab==='camera'){
        if(!isFppLocked(run?.reality)){opts.camera=defaults.camera;opts.persp3d=defaults.persp3d}
        opts.autoFollow3d=defaults.autoFollow3d;opts.followSmooth=defaults.followSmooth
        opts.fov3d=defaults.fov3d;opts.sens3d=defaults.sens3d;opts.comfort3d=defaults.comfort3d
      }else if(settingsTab==='controls'){
        opts.keys={...defaults.keys}
      }else if(settingsTab==='audio'){
        opts.volume=defaults.volume;opts.musicVol=defaults.musicVol;opts.voiceVol=defaults.voiceVol;opts.muted=defaults.muted
      }
    }
    else if(id.startsWith('key-')){bind=id.slice(4) as Action;confirmReset=false}
    else if(id==='defaults'){
      if(!confirmReset){confirmReset=true}
      else{opts=structuredClone(defaults);bind=undefined;confirmReset=false}
    }
    else if(id==='quality'){opts.quality=(opts.quality+1)%3;confirmReset=false}
    else if(id==='camera'){if(!isFppLocked(run?.reality))opts.camera=nextUnlockedView(effectiveView(),run?.reality);confirmReset=false}
    else if(id==='persp3d'){if(hasTier(run?.reality,'voxel3d')&&!isFppLocked(run?.reality))opts.persp3d=opts.persp3d==='first'?'third':'first';confirmReset=false}
    else if(id==='texPack3d'){if(hasTier(run?.reality,'realistic3d'))opts.texPack3d=opts.texPack3d==='classic'?'realistic':'classic';confirmReset=false}
    else if(id==='minimapSize'){opts.minimapSize=opts.minimapSize==='sm'?'md':'sm';confirmReset=false}
    else if(id==='followSmooth'){opts.followSmooth=(opts.followSmooth+1)%3;confirmReset=false}
    else if(id==='type'||id==='motion'||id==='assist'||id==='large'||id==='muted'||id==='guideTrail'||id==='minimap'||id==='autoFollow3d'||id==='impactFrames'||id==='cinematics'||id==='fractureFx'||id==='fracture3d'||id==='comfort3d'){opts[id]=!opts[id];confirmReset=false}
    apply();show('settings',settings(opts,bind,run,settingsTab,confirmReset))
  }
}
overlay.onclick=e=>{
  const id=(e.target as Element).closest('button')?.dataset.do
  if(id)doAction(id)
  else if(mode==='talk')advance()
}
overlay.oninput=e=>{
  const el=e.target as HTMLInputElement
  const field=el.dataset.vol as 'volume'|'musicVol'|'voiceVol'|'fov3d'|'sens3d'|undefined
  const v=Number(el.value)
  if(field==='musicVol'){opts.musicVol=v;el.parentElement!.firstChild!.textContent=t(opts.lang).music+' '+v+'%'}
  else if(field==='voiceVol'){opts.voiceVol=v;el.parentElement!.firstChild!.textContent=t(opts.lang).voice+' '+v+'%'}
  else if(field==='fov3d'){opts.fov3d=Math.max(62,Math.min(98,Math.round(v)));el.parentElement!.firstChild!.textContent=t(opts.lang).fov3d+' '+opts.fov3d+'°'}
  else if(field==='sens3d'){opts.sens3d=Math.max(0.4,Math.min(2,Math.round(v)/10));el.parentElement!.firstChild!.textContent=t(opts.lang).sens3d+' '+opts.sens3d.toFixed(1)+'×'}
  else{opts.volume=v;el.parentElement!.firstChild!.textContent=t(opts.lang).sfx+' '+v+'%'}
  apply()
}
const action=(code:string)=>actions.find(a=>opts.keys[a]===code)??({ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',ShiftRight:'sprint'} as Record<string,Action>)[code]
window.onkeydown=e=>{
  const code=e.code,a=action(code)
  if(e.altKey||e.metaKey||code.startsWith('Meta')||code.startsWith('Alt')){interrupt();return}
  if(e.ctrlKey||document.hidden)return
  if(['Space','Tab','ArrowDown','ArrowUp','Enter'].includes(code)||a)e.preventDefault()
  if(mode==='loading'){if(code==='Escape'){waiting++;home()}return}
  if(e.repeat)return
  sound.unlock()
  if(bind){
    if(code==='Escape')bind=undefined
    else if(/^(Key[A-Z]|Digit\d|ShiftLeft|ShiftRight|Space)$/.test(code)&&code!=='KeyQ'){
      if(a)opts.keys[a]=opts.keys[bind]
      opts.keys[bind]=code;bind=undefined;apply()
    }
    show('settings',settings(opts,bind,run,settingsTab,false));return
  }
  if(mode==='clip'){cinema.skip();return}
  if(mode==='cinematic'){
    if(code==='KeyQ'||code==='Escape'||code==='Enter'||code==='Space')finishNeighborScene()
    return
  }
  if(mode==='talk'){
    if(code==='KeyQ'||code==='Escape'){sound.stopVoice();after()}
    else if(code==='Enter'||code==='Space'||a==='act')advance()
    return
  }
  if(mode==='ship'){
    if(code==='Escape'){shipHeld.clear();renderStarMapUI();return}
    const control=a==='sprint'?'boost':a==='act'?'thrust':a
    if(control&&(['up','down','left','right','boost'].includes(control)||control==='thrust'&&ship.phase==='flight')){
      flightKeys.set(code,control);shipHeld.add(control)
    }
    else if((code==='KeyV'||a==='camera')&&ship.phase==='flight'){ship.toggleView();renderShipUI()}
    else if(a==='dash'&&ship.phase==='flight'&&!ship.cooldown){ship.triggerBrace();sound.play('brace')}
    else if((a==='act'||code==='Enter')&&ship.phase==='bay'){
      const res=ship.interact(opts.lang)
      if(res==='launch'){clearFlight();sound.play('warp');renderShipUI()}
      else if(res==='abort'){shipHeld.clear();renderStarMapUI()}
      else if(res==='note')renderShipUI()
    }
    else if(code==='Enter'&&ship.phase==='arrived'){shipHeld.clear();sound.play('arrive');travelToPlanet(ship.to)}
    return
  }
  if(mode==='starmap'){
    if(starmap.warp){if(['Escape','Enter','Space','KeyQ'].includes(code))starmap.skipWarp();return}
    if(code==='Escape'||a==='starmap')back()
    else if(code==='Equal'||code==='NumpadAdd'){starmap.zoomBy(.18);sound.play('zoom')}
    else if(code==='Minus'||code==='NumpadSubtract'){starmap.zoomBy(-.18);sound.play('zoom')}
    else if(code==='Enter'&&canTravelTo(starmap.selected,run,Boolean(g?.foes.length),Boolean(g?.escort)).allowed)doAction('sm-travel')
    else if(code==='ArrowRight'||code==='ArrowLeft'){
      const i=planetIds.indexOf(starmap.selected)
      starmap.selected=planetIds[(i+(code==='ArrowRight'?1:3))%planetIds.length]
      renderStarMapUI()
    }
    return
  }
  if(mode==='play'){
    if(code==='Escape')pause()
    else if(code==='KeyQ'&&g.bossShift)g.skipBossShift()
    else if(code==='KeyQ'&&(g.fracture.phase==='entering'||g.fracture.phase==='exiting'))skipFractureTransition(g.fracture)
    else if(code==='Enter'&&document.activeElement!==cameraButton)cameraButton.focus()
    else if((code==='Enter'||code==='Space')&&document.activeElement===cameraButton)cameraButton.click()
    else if(code==='Tab')doAction('log')
    else if(a==='map')atlas()
    else if(a==='starmap')openStarMap('play')
    else if(a==='camera')cameraButton.click()
    else if(code==='KeyV'&&!a)toggleFpp()
    else if(code==='BracketLeft'&&g.cam.mode==='retro3d')g.cam.orbit(-0.35)
    else if(code==='BracketRight'&&g.cam.mode==='retro3d')g.cam.orbit(0.35)
    else if(code==='KeyR'&&g.cam.mode==='retro3d')g.cam.resetYaw()
    else if(!a&&g.cam.mode==='retro3d'&&(code==='Equal'||code==='NumpadAdd'))g.cam.zoomRear(-.12)
    else if(!a&&g.cam.mode==='retro3d'&&(code==='Minus'||code==='NumpadSubtract'))g.cam.zoomRear(.12)
    else if(/^Digit[1-6]$/.test(code)){
      const slot=weaponSlots[Number(code.slice(5))-1]
      if(slot)selectWeapon(slot)
    }
    else if(a){cameraButton.blur();pressed.set(code,a);input.held.add(a);input.press.add(a)}
    return
  }
  if(code==='Escape'||code==='Tab'&&mode==='log'||mode==='atlas'&&a==='map'){
    if(['atlas','log','settings','guide','pause','credits','armory','designlab','scenes','observe'].includes(mode))back()
    else if(mode==='confirm')home()
    return
  }
  const buttons=[...overlay.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')],n=buttons.indexOf(document.activeElement as HTMLButtonElement)
  if(code==='Enter'||code==='Space')buttons[Math.max(0,n)]?.click()
  if(code==='ArrowDown'||code==='ArrowUp'||code==='Tab'){
    const d=code==='ArrowUp'||e.shiftKey?-1:1
    const next=buttons[n<0?0:(n+d+buttons.length)%buttons.length]
    if(next){next.focus();next.scrollIntoView({block:'nearest'})}
  }
}
window.addEventListener('keyup',e=>{
  const c=e.code
  const held=flightKeys.get(c)
  flightKeys.delete(c)
  if(held&&![...flightKeys.values()].includes(held))shipHeld.delete(held)
  const a=pressed.get(c)
  pressed.delete(c)
  if(a&&![...pressed.values()].includes(a))input.held.delete(a)
},true)
const gameEl=document.querySelector<HTMLElement>('#game')!
function aim(e:PointerEvent){
  const r=gameEl.getBoundingClientRect()
  input.mouse={x:(e.clientX-r.x)/r.width,y:(e.clientY-r.y)/r.height}
}
const onDown=(e:PointerEvent)=>{
  if(mode!=='play')return
  sound.unlock()
  if(e.button!==0&&e.button!==2)return
  if(e.pointerId>=0)(e.currentTarget as Element).setPointerCapture(e.pointerId)
  if(e.button===2&&g?.cam.mode==='retro3d'){orbiting=true;orbitX=e.clientX;orbitY=e.clientY;return}
  if(g?.cam.mode==='retro3d'&&g.cam.persp3d==='first'){input.mouse={x:0.5,y:0.5};return}
  aim(e)
}
render.c.canvas.onpointerdown=onDown
render.world3d.onpointerdown=onDown
gameEl.oncontextmenu=e=>{if(mode==='play'&&g?.cam.mode==='retro3d')e.preventDefault()}
window.onpointermove=e=>{
  if(mode!=='play')return
  if(!(e.buttons&1))delete input.mouse
  if(!(e.buttons&2))orbiting=false
  if(orbiting&&g?.cam.mode==='retro3d'){
    const dx=(e.clientX-orbitX)*0.008*opts.sens3d
    const dy=(e.clientY-orbitY)*0.006*opts.sens3d
    if(g.cam.persp3d==='first')g.cam.lookFpp(dx,-dy)
    else g.cam.orbit(dx)
    orbitX=e.clientX;orbitY=e.clientY
    return
  }
  if(input.mouse&&!(g?.cam.mode==='retro3d'&&g.cam.persp3d==='first'))aim(e)
}
function releasePointer(){orbiting=false;delete input.mouse}
window.addEventListener('pointerup',releasePointer,true)
window.addEventListener('pointercancel',interrupt,true)
document.addEventListener('lostpointercapture',releasePointer,true)
document.addEventListener('pointerlockchange',interrupt)
document.addEventListener('pointerlockerror',interrupt)
window.addEventListener('blur',suspend)
window.addEventListener('pagehide',suspend)
window.addEventListener('focus',interrupt)
document.addEventListener('visibilitychange',()=>document.hidden?suspend():interrupt())
let prev=performance.now(),acc=0,lastHud='',frames=0,lastStepBeat=-1
function tick(now:number){
  const dt=Math.min(.1,(now-prev)/1000);prev=now;frames++
  if(mode==='play'||mode==='talk'||mode==='cinematic')run.elapsed+=dt
  if(mode==='cinematic'&&activeCin){
    render.use3d(false)
    stepNeighborScene(dt)
    render.draw(g.m,cinCam,now/1000,opts.quality,g,opts.motion)
  }
  if(mode==='ship'&&shipCanvas){
    const prevPhase=ship.phase
    const prevNote=ship.bayNoteT>0
    const wasBoost=ship.boost
    const hit=ship.step(dt,shipHeld)
    if(hit)sound.play('hull')
    if(!wasBoost&&ship.boost)sound.play('burn')
    sound.engine(ship.phase==='flight'&&document.hasFocus()?ship.speed+12:0,ship.boost)
    if(ship.phase!==prevPhase||(prevNote&&ship.bayNoteT<=0))renderShipUI()
    if(shipCanvas)ship.render(shipCanvas,opts.lang,opts.motion&&!reducedMotion.matches,opts.quality)
    const values=overlay.querySelectorAll('.ship-stats b')
    const update=(i:number,v:string)=>{if(values[i]&&values[i].textContent!==v)values[i].textContent=v}
    update(0,Math.round(ship.shields)+'%');update(1,ship.distanceLeft+' km')
  }
  if(mode==='starmap'&&smCanvas){
    starmap.render(
      smCanvas,run,dt,opts.motion&&!reducedMotion.matches,
      planetNames[opts.lang],
      st=>planetStatusLabel[opts.lang][st]
    )
  }
  if(mode==='play'){
    if(wheelTimer>0){wheelTimer-=dt;if(wheelTimer<=0)hotbarEl.classList.remove('expanded')}
    if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)hideRealityToast()}
    g.assist=opts.assist;g.trailOn=opts.guideTrail;g.impactFrames=opts.impactFrames;g.fractureFx=opts.fractureFx;g.fracture3d=opts.fracture3d;acc+=dt
    g.cam.motion=opts.motion&&!reducedMotion.matches
    g.cam.autoFollow3d=opts.autoFollow3d;g.cam.followSmooth=opts.followSmooth
    // Camera-relative steering when exploring in 3D (keeps WASD identical to 2D/2.5D at default north yaw!)
    g.cam.canvasFallback=g.cam.mode==='retro3d'&&!render.is3DAvailable
    if(g.cam.mode==='retro3d'&&!g.cam.canvasFallback){
      const f=Number(input.held.has('up'))-Number(input.held.has('down'))
      const s=Number(input.held.has('right'))-Number(input.held.has('left'))
      if(f||s){
        const cs=Math.cos(g.cam.yaw),sn=Math.sin(g.cam.yaw)
        input.moveVec={x:f*cs-s*sn,y:f*sn+s*cs}
      }else delete input.moveVec
    }else delete input.moveVec
    const supplies=run.supplies.length,found=run.finds.length,waterCount=run.watered.length,parcelPrev=run.parcel,inspCount=run.inspected.length,roomPrev=g.m.room
    const hadBoss=g.foes.some(e=>e.boss),hadFoes=g.foes.length>0
    while(acc>=1/120){
      const frozen=Boolean(g.impact.active?.hitstop||g.bossShift)
      g.step(1/120,input)
      if(g.m.room!==roomPrev&&input.press.has('act')){
        clear()
        Object.assign(g.p,{vx:0,vy:0,dashCoast:false,sprinting:false,run:0})
      }
      if(!frozen)input.press.clear()
      acc-=1/120
    }
    if(g.cam.mode==='retro3d'&&!g.cam.canvasFallback){
      const reverse=input.held.has('down')&&!input.held.has('up')&&!input.held.has('left')&&!input.held.has('right')
      const aiming=Boolean(input.mouse)||input.held.has('fire')
      g.cam.alignRear(g.p.vx,g.p.vy,dt,aiming,reverse)
    }
    if(opts.minimap&&!minimapWrap.hidden)minimap.draw(minimapCanvas,g,opts.minimapZoom,now)
    if(g.m.room!==roomPrev&&!g.foes.length&&!g.escort&&(g.m.room.startsWith('Command HQ')||roomPrev.startsWith('Command HQ'))){
      run.room=g.m.room;run.spawn=[Math.round(g.p.x),Math.round(g.p.y)];store()
    }
    if(run.supplies.length!==supplies||run.finds.length>found||run.watered.length!==waterCount||run.parcel!==parcelPrev||run.inspected.length!==inspCount)store()
    if(hadBoss!==g.foes.some(e=>e.boss)||hadFoes!==(g.foes.length>0))sound.setMusic(pickCue())
    if(g.p.hp&&!g.p.dodge&&Math.hypot(g.p.vx,g.p.vy)>28){
      const beat=Math.floor(g.p.run/Math.PI)
      if(beat!==lastStepBeat){
        lastStepBeat=beat
        if(g.p.sprinting)sound.play('sprintStep')
        else{
          const mat=audioSurfaceFor(g.m.region,g.m.room)
          sound.play(mat==='wood'?'stepWood':mat==='metal'?'stepMetal':mat==='stone'?'stepStone':'stepGrass')
        }
      }
    }else if(!g.p.run)lastStepBeat=-1
    if(g.observePending){
      g.observePending=false;obsStep=0;show('observe',observePanel(0,opts.lang))
    }else if(g.status==='lost'){
      if(!g.p.hp&&g.cam.motion)show('fall')
      else{g.downAge=fallDuration;defeat()}
    }
    else if(g.status==='won')won()
    else if(g.side){
      const key=g.side;g.side=''
      const ctxName=key.startsWith('ctx:')?key.slice(4)
        :key==='01.5'&&run.watered.length>=3?'Lina'
        :key==='01.1'&&(run.parcel!=='none'||run.inspected.includes('estate-seal'))?'Jan'
        :key==='02.1'&&run.observed?'Rook'
        :key==='nb:bram'&&(run.parcel==='bram'||run.inspected.includes('bakery-ledger'))&&run.seenScenes.includes('nb:bram')?'Bram'
        :key==='nb:tala'&&(run.parcel==='tala'||run.inspected.includes('market-board'))&&run.seenScenes.includes('nb:tala')?'Tala'
        :key==='nb:nera'&&(run.watchtowerChecked||run.observed||run.inspected.includes('courier-board'))&&run.seenScenes.includes('nb:nera')?'Nera'
        :''
      const ctxReply=ctxName?contextualNpcReply(ctxName,run,opts.lang):null
      const job=fieldwork.find(f=>'work-'+f.name===key)
      if(job)g.info(job.name+' · '+jobHint(job,run,opts.lang))
      else if(ctxReply){
        dialogue=[{id:'ctx.'+ctxName,name:ctxName,words:ctxReply.replace(/^[^:]+:\s*/,''),expr:'warm'}]
        idx=0;after=()=>show('play');talk()
      }else if(key.startsWith('nb:'))startNeighborScene(key,'play')
      else if(key.startsWith('ctx:')){
        const role=key.slice(4),greet=npcGreetings[role]?.[opts.lang]
        if(greet){
          dialogue=[{id:'ctx.'+role,name:role,words:greet,expr:'warm'}]
          idx=0;after=()=>show('play');talk()
        }else g.info(t(opts.lang).localDir)
      }
      else beat([key],()=>show('play'))
    }
    else if((timer-=dt)<=0){
      const h=hud(g,opts,notice)
      if(h!==lastHud||!info.firstChild)info.innerHTML=lastHud=h
      timer=.05
    }
  }else if(mode==='fall'){
    // No simulation ticks, targeting, inputs or repeated damage after defeat.
    g.downAge+=dt;g.ageRemnants(dt)
    if(g.downAge>=fallDuration)defeat()
  }else if(mode==='talk'){g?.ageRemnants(dt);sceneTime+=dt;type()}
  if(g&&!['loading','title','confirm','complete','starmap','ship','cinematic','clip'].includes(mode)&&(!['settings','guide','credits','designlab','scenes'].includes(mode)||parent!=='title')){
    // Keep the current frame under the settings overlay during a pack change.
    if((mode==='settings'||mode==='pause')&&effectiveView()==='retro3d'&&effectivePack()==='realistic'&&render.r3d.prepare(g.m.region,opts.quality)){
      requestAnimationFrame(tick);return
    }
    render.play(g,opts.quality,opts.motion&&!reducedMotion.matches,opts.lang)
    renderImpactOverlay(fxOverlay,g,g.cam,mode==='play'&&g.fracture.phase==='off'&&opts.impactFrames,opts.motion&&!reducedMotion.matches,
      cinematicLevel(render.r3d.effectivePack,!render.world3d.hidden,opts.impactFrames,opts.motion&&!reducedMotion.matches,opts.quality))
  }else{
    if(fxOverlay.dataset.dirty==='1'){fxOverlay.getContext('2d')?.clearRect(0,0,fxOverlay.width,fxOverlay.height);fxOverlay.dataset.dirty='0'}
    if(!['starmap','ship','cinematic'].includes(mode))render.title(opts.motion?now/1000:0,opts.quality,effectiveView()==='retro3d')
  }
  requestAnimationFrame(tick)
}
// Read-only probe for browser regression drivers. No input or save shortcuts.
if(location.search.includes('qa=1')){
  Object.defineProperty(window,'ogRead',{get:()=>({
    mode,frames,pose:g&&heroPose(g),fallen:g?.fallen.length,strikes:g?.strikes,parries:g?.parryFx.length,id:g?.stage.id,p:g?.p&&{...g.p},
    cam:g&&{...g.cam,view3d:g.cam.view3d?{eye:[...g.cam.view3d.eye],target:[...g.cam.view3d.target],yaw:g.cam.view3d.yaw,pitch:g.cam.view3d.pitch,dist:g.cam.view3d.dist}:undefined},
    render3d:{available:render.is3DAvailable,active:!render.world3d.hidden,w:render.world3d.width,h:render.world3d.height,frames:render.r3d.frameCount,texPack:render.r3d.effectivePack,texQuality:opts.quality,texCache:render.r3d.texCacheSize},
    texPack3d:opts.texPack3d,
    reality:{unlocked:[...run.reality.unlocked],fppLocked:isFppLocked(run.reality),persp3d:g?.cam.persp3d||'third',fov3d:opts.fov3d,sens3d:opts.sens3d,comfort3d:opts.comfort3d},
    target:g&&{...g.target},
    path:g?.path.map(p=>[...p]),focus:g?.focus,zone:g?.stage.region,region:g?.m.region,roaming:Boolean(g?.roaming),room:g?.m.room,bolts:g?.bolts.map(b=>({...b})),
    foes:g?.foes.map(e=>({...e})),t:g?.t,run:structuredClone(run),line:dialogue[idx]?.id,energy:g?.energy,
    lang:opts.lang,blade:run.loadout.blade,activeWeapon:run.activeWeapon,unlockedBlades:[...run.unlockedBlades],sidearmUnlocked:Boolean(run.sidearmUnlocked),
    trailOn:g?.trailOn,minimap:{visible:!minimapWrap.hidden,on:opts.minimap,size:opts.minimapSize,zoom:opts.minimapZoom},
    autoFollow:{on:opts.autoFollow3d,smooth:opts.followSmooth,override:g?.cam.manualOverride||0},
    seenScenes:[...run.seenScenes],tasks:[...run.tasks],
    tod:g?timeOfDay(g.m.region,g.roaming?'brief':g.stage.id,run.board):'morning',
    daily:dailySummary(run),
    prereq:g&&stagePrereqs(g.stage.id,run,opts.lang),
    fracture:g&&{phase:g.fracture.phase,beat:g.fracture.beat,chain:g.fracture.chain,fx:g.fractureFx,d3:g.fracture3d},
    impact:g&&{on:opts.impactFrames,active:g.impact.active?{seq:g.impact.active.seq,kind:g.impact.active.kind,motif:g.impact.active.motif,major:g.impact.active.major}:null,counts:{...g.impact.counts}},
    bossShift:g?.bossShift?{...g.bossShift}:null,
    starmap:{zoom:starmap.zoom,selected:starmap.selected,revealed:revealedPlanets(starmap.zoom+.06),unlocked:transitUnlocked(run),location:run.location||'',activePlanet:activePlanet(run)},
    ship:mode==='ship'?{phase:ship.phase,leg:ship.leg,speed:ship.speed,boost:ship.boost,portX:ship.portX,portY:ship.portY,aligned:ship.aligned,brace:ship.braceT,focus:ship.bayFocus,from:ship.from,to:ship.to,view:ship.view,progress:Math.round(ship.progress*100),shields:Math.round(ship.shields),x:Math.round(ship.sx),y:Math.round(ship.sy),hits:ship.hits}:null,
    audio:{volume:opts.volume,musicVol:opts.musicVol,voiceVol:opts.voiceVol,muted:opts.muted,cue:sound.currentCue}
  })})
  // Non-gameplay diagnostic trigger strictly for QA fallback / context-loss recovery tests.
  Object.defineProperty(window,'ogTest3DFallback',{value:(drop:boolean)=>{
    if(drop)render.r3d.forceContextLoss();else render.r3d.restoreContext()
  }})
  Object.defineProperty(window,'ogRenderLineup3D',{value:(names:string[])=>render.r3d.renderLineup(names,1280,640)})
}
apply();home();requestAnimationFrame(tick)
prepareSave()
