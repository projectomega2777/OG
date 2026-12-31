import {jobHint,ordersFor} from './districts.ts'
import {actions,labels,clock,type Action,type Settings,type Run,persistent,type Lang} from './save.ts'
import {chapter,medals,records,names} from './data.ts'
import {blades,bladeKeys,weaponSlots,weaponUnlocked,type WeaponSlot} from './equipment.ts'
import type {Game} from './game.ts'
import {views} from './camera.ts'
import {realityOrder,hasTier,isFppLocked,tierLabel,tierHint} from './reality.ts'
import {cinematicReplayList} from './cinematics.ts'
import {dailySummary,skyReadings,localInspects,stagePrereqs} from './daily.ts'
import {timeOfDay} from './lighting.ts'
import {planetIds,planetStatus,canTravelTo,activePlanet,currentPlanet,transitUnlocked,type PlanetId} from './starmap.ts'
import {t,locAction,locFocus,locMedal,locNotice,locRecord,locRegion,locRoom,locStage,locView,bladeNames,bladeDesc,planetNames,planetDesc,planetStatusLabel,creativeOptions,weaponSlotNames,weaponLockHint} from './i18n.ts'

const paths:Record<string,string>={
 play:'M3 1h3v2h3v2h3v2h3v2h-3v2H9v2H6v2H3Z',
 tune:'M1 3h3V1h3v2h8v2H7v2H4V5H1ZM1 10h8V8h3v2h3v2h-3v2H9v-2H1Z',
 book:'M1 2h6v1h2V2h6v11H9v1H7v-1H1ZM3 4v7h4V5H6V4ZM9 5v6h4V4h-3v1Z',
 full:'M1 1h6v2H3v4H1ZM9 1h6v6h-2V3H9ZM1 9h2v4h4v2H1ZM13 9h2v6H9v-2h4Z',
 sound:'M1 6h3V4h2V2h2v12H6v-2H4v-2H1ZM10 5h2v6h-2ZM12 2h2v2h-2ZM14 4h2v8h-2ZM12 12h2v2h-2Z',
 mute:'M1 6h3V4h2V2h2v12H6v-2H4v-2H1ZM10 5h2v2h-2ZM14 5h2v2h-2ZM12 7h2v2h-2ZM10 9h2v2h-2ZM14 9h2v2h-2Z'
}
export const icon=(name:string)=>`<svg aria-hidden="true" class="icon" viewBox="0 0 16 16"><path fill-rule="evenodd" d="${paths[name]}"/></svg>`
export const btn=(id:string,label:string,primary=false,disabled=false)=>`<button data-do="${id}" class="${primary?'primary':''}"${disabled?' disabled':''}>${label}</button>`
export const key=(name:string)=>name.replace('Key','').replace('Digit','').replace(/^Shift.*/,'Shift').replace('Arrow','')
export const cap=(x:string)=>'<kbd>'+key(x)+'</kbd>'
export const hint=(s:string,o:Settings)=>s.replace(/\[(\w+)\]/g,(_,k:Action)=>cap(o.keys[k]))

export function title(save:Run|null,o:Settings){
  const s=t(o.lang)
  const start=save?save.done?s.replayChapter:s.resume:s.startMission
  return `<section class="title fade">
  <div class="brand">
  <svg viewBox="0 0 158 68" role="img" aria-label="OG" shape-rendering="crispEdges">
   <defs><linearGradient id="metal" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#fff9df" offset="0"/><stop stop-color="#fff6ec" offset=".58"/><stop stop-color="#e7dbfa" offset=".59"/><stop stop-color="#b7ade5" offset="1"/></linearGradient></defs>
   <g transform="translate(8,2) skewX(-7)" fill="url(#metal)" fill-rule="evenodd">
    <path d="M12 0H62V4H68V10H72V54H68V60H62V64H12V60H6V54H2V10H6V4H12ZM26 12V16H22V48H26V52H48V48H52V16H48V12Z"/>
    <path d="M90 0H140V4H146V10H150V20H130V16H126V12H103V16H99V48H103V52H128V40H114V28H150V54H146V60H140V64H90V60H84V54H80V10H84V4H90Z"/>
   </g><path fill="#7dfaf2" d="M41 21H43V29H46V32H53V34H46V37H43V45H41V37H38V34H31V32H38V29H41Z"/>
  </svg>
  <div class="subtitle">${s.subtitle}</div></div>
  <nav class="menu">${btn('start',icon('play')+start+'<span>›</span>',true)}
  ${btn('guide',icon('book')+s.fieldGuide)}${btn('settings',icon('tune')+s.settings)}
  ${save?'<button class="text" data-do="new" style="height:2.5cqw;font-size:1.08cqw">'+s.newGame+'</button>':''}</nav>
  <div class="tools"><button class="lang-btn" data-do="lang" aria-label="${s.langLabel}">${o.lang==='en'?'हिन्दी':'EN'}</button><button data-do="mute" aria-label="${s.muteToggle}">${icon(o.muted?'mute':'sound')}</button><button data-do="full" aria-label="${s.fullscreen}">${icon('full')}</button></div>
  <div class="foot"><small><b>◆</b> ${s.chapterFoot}</small><span>${persistent?cap('Enter')+' &nbsp; '+s.selectHint+' &nbsp; &nbsp; '+cap('↑')+' '+cap('↓')+' &nbsp; '+s.navHint:s.savesOff}</span></div>
  </section>`
}

export function panel(tag:string,name:string,inner:string,wide=false,foot=''){
  return `<div class="shade"><section class="panel ${wide?'wide':''} fade"><header class="panel-head"><h3>${tag}</h3><h2>${name}</h2></header><div class="panel-scroll">${inner}</div>${foot?`<footer class="panel-foot">${foot}</footer>`:''}</section></div>`
}

export type SettingsTab='gameplay'|'graphics'|'camera'|'controls'|'audio'
export const settingsTabs:SettingsTab[]=['gameplay','graphics','camera','controls','audio']

export function settings(o:Settings,bind?:Action,run?:Run,tab:SettingsTab='gameplay',confirmReset=false){
  const s=t(o.lang)
  const toggle=(id:keyof Settings,label:string)=>btn(id,label+'<b>'+(o[id]?s.on:s.off)+'</b>')
  const rs=run?.reality
  const can3d=hasTier(rs,'voxel3d')
  const fppLock=isFppLocked(rs)
  const canReal=hasTier(rs,'realistic3d')
  const realLabel=canReal?(s.texPackLevels[o.texPack3d]+(o.texPack3d==='realistic'?' · '+s.effectsLevels[o.quality]:'')):s.lockedTag
  const perspLabel=fppLock?(s.perspLevels.first+' 🔒'):can3d?s.perspLevels[o.persp3d]:s.lockedTag
  const tabLabels:Record<SettingsTab,string>={
    gameplay:s.tabGameplay,graphics:s.tabGraphics,camera:s.tabCamera,controls:s.tabControls,audio:s.tabAudio
  }
  const tabBar=`<div class="set-tabs" role="tablist" aria-label="${s.settings}">`+
    settingsTabs.map(k=>`<button type="button" role="tab" aria-selected="${tab===k}" data-do="stab-${k}" class="${tab===k?'active':''}">${tabLabels[k]}</button>`).join('')+
    `</div>`
  let body=''
  if(tab==='gameplay'){
    body=`<div class="grid"><div class="stack">
      ${btn('lang',s.langLabel+' <b>'+(o.lang==='en'?'English / हिन्दी':'हिन्दी / English')+'</b>')}
      ${toggle('type',s.typewriter)}
      ${toggle('motion',s.motion)}
      ${toggle('large',s.largeText)}
      ${toggle('assist',s.assist)}
    </div><div class="stack">
      ${toggle('guideTrail',s.guideTrail)}
      ${toggle('minimap',s.minimap)}
      ${btn('minimapSize',s.minimapSize+' <b>'+s.minimapSizes[o.minimapSize==='md'?1:0]+'</b>')}
      ${toggle('impactFrames',s.impactFrames)}
      ${toggle('cinematics',s.cinematics)}
    </div></div>`
  }else if(tab==='graphics'){
    const realityRows=realityOrder.map(id=>{
      const ok=hasTier(rs,id)
      return `<div class="reality-item ${ok?'unlocked':''}"><span>${tierLabel(id,o.lang)}</span><small>${ok?s.unlockedTag:tierHint(id,o.lang)}</small></div>`
    }).join('')
    body=`<div class="stack">
      <div class="row preset-row"><small>${s.presetsLabel}</small>`+
        `<button type="button" data-do="preset-0" class="${o.quality===0?'active':''}">${s.presetLow}</button>`+
        `<button type="button" data-do="preset-1" class="${o.quality===1?'active':''}">${s.presetMed}</button>`+
        `<button type="button" data-do="preset-2" class="${o.quality===2?'active':''}">${s.presetHigh}</button>`+
      `</div>
      <div class="grid"><div class="stack">
        ${btn('quality',s.effects+' <b>'+s.effectsLevels[o.quality]+'</b>')}
        ${btn('texPack3d',s.texPack3d+' <b>'+realLabel+'</b>',false,!canReal)}
      </div><div class="reality-list"><h3>${s.realityTitle}</h3>${realityRows}</div></div>
      <details class="adv-details"><summary>${s.advOptions}</summary><div class="grid">
        ${toggle('fractureFx',s.fractureFx)}${toggle('fracture3d',s.fracture3d)}
      </div></details>
    </div>`
  }else if(tab==='camera'){
    body=`<div class="grid"><div class="stack">
      ${btn('camera',s.camera+' <b>'+locView(o.lang,fppLock?'retro3d':o.camera,views[fppLock?'retro3d':o.camera])+(fppLock?' 🔒':'')+'</b>',false,fppLock)}
      ${btn('persp3d',s.persp3d+' <b>'+perspLabel+'</b>',false,!can3d||fppLock)}
      ${toggle('autoFollow3d',s.autoFollow3d)}
      ${btn('followSmooth',s.followSmooth+' <b>'+s.followSmoothLevels[o.followSmooth]+'</b>')}
    </div><div class="stack">
      <label class="row"><small>${s.fov3d} ${o.fov3d}°</small><input data-vol="fov3d" type="range" min="62" max="98" value="${o.fov3d}"></label>
      <label class="row"><small>${s.sens3d} ${o.sens3d.toFixed(1)}×</small><input data-vol="sens3d" type="range" min="4" max="20" value="${Math.round(o.sens3d*10)}"></label>
      ${toggle('comfort3d',s.comfort3d)}
    </div></div>`
  }else if(tab==='controls'){
    body=`<div class="grid">${actions.map(a=>btn('key-'+a,locAction(o.lang,a,labels[a])+cap(bind===a?'…':o.keys[a]))).join('')}</div>`
  }else{
    body=`<div class="stack">
      <label class="row"><small>${s.sfx} ${o.volume}%</small><input data-vol="volume" type="range" min="0" max="100" value="${o.volume}"></label>
      <label class="row"><small>${s.music} ${o.musicVol}%</small><input data-vol="musicVol" type="range" min="0" max="100" value="${o.musicVol}"></label>
      <label class="row"><small>${s.voice} ${o.voiceVol}%</small><input data-vol="voiceVol" type="range" min="0" max="100" value="${o.voiceVol}"></label>
      ${toggle('muted',s.mute)}
      <p class="tab-note">${s.audioNote}</p>
    </div>`
  }
  const footMsg=bind?s.rebindPrompt:tab==='controls'?s.controlsNote:tab==='audio'?s.audioNote:tab==='gameplay'?s.rebindHint:''
  return `<div class="shade"><section class="panel wide fade"><header class="panel-head"><h3>OG   /   ${s.settings}</h3><h2>${s.settings}</h2>${tabBar}</header>`+
    `<div class="panel-scroll">${body}</div>`+
    `<footer class="panel-foot">${footMsg?`<p>${footMsg}</p>`:''}<div class="row">${btn('back',s.back,true)}${btn('reset-tab',s.resetTab)}${btn('defaults',confirmReset?s.confirmReset:s.restoreDefaults)}</div></footer></section></div>`
}

export function guide(o:Settings){
  const s=t(o.lang)
  return panel('OG   /   '+s.fieldGuide,s.envoyTraining,`<div class="grid">${actions.map(a=>'<div class="row">'+locAction(o.lang,a,labels[a])+cap(o.keys[a])+'</div>').join('')}</div>
  <p>${s.guideP1}</p>
  <p>${s.guideP2}</p>
  <p>${cap('Esc')} ${s.pauseMenu} &nbsp; ${cap('Tab')} ${s.logMenu} &nbsp; ${cap('Q')} ${s.skipKey} &nbsp; ${cap('Enter')} ${s.advanceKey}</p>`,true,
  `<div class="row">${btn('back',s.back,true)}${btn('designlab',s.designLab)}${btn('credits',s.credits)}</div>`)
}

export function designLab(o:Settings){
  const s=t(o.lang)
  return panel('OG   /   '+s.designLab,s.designLab,`<p>${s.designLabNote}</p><div class="stack">`+
    creativeOptions.map(item=>`<div class="lab-item ${item.favored?'favored':''}"><b>${o.lang==='hi'?item.hi:item.en}</b><p>${o.lang==='hi'?item.descHi:item.descEn}</p></div>`).join('')+
    `</div>`,true,`<div class="row">${btn('back',s.back,true)}</div>`)
}

export function armory(r:Run,o:Settings){
  const s=t(o.lang),stats=o.lang==='hi'?['क्षति','दूरी','पलटवार','मिसे']:['Damage','Reach','Parry','ms']
  return panel(s.armoryTag,s.armoryTitle,`<p>${s.armoryTip}</p><div class="armory-grid">`+
    bladeKeys.map((k,i)=>{
      const spec=blades[k]
      const unlocked=r.unlockedBlades.includes(k)
      const eq=r.loadout.blade===k
      return `<div class="blade-card ${eq?'equipped':unlocked?'':'locked'}">
        <div class="row"><h3>${i+1}. ${bladeNames[o.lang][k]}</h3><small>${eq?s.bladeEquipped:unlocked?'':s.locked}</small></div>
        <p>${bladeDesc[o.lang][k]}</p>
        <p><small>${stats[0]} ${spec.damage} · ${stats[1]} ${spec.reach} · ${stats[2]} ${Math.round(spec.reflect*1000)} ${stats[3]}</small></p>
        ${btn('equip-'+k,eq?s.bladeEquipped:unlocked?s.equip:s.locked,eq,!unlocked||eq)}
      </div>`
    }).join('')+
    `</div>`,true,`<div class="row">${btn('back',s.back,true)}</div>`)
}

export function journal(r:Run,g:Game,lang:Lang){
  const s=t(lang),st=locStage(lang,g.stage.id,g.stage),ds=dailySummary(r)
  const jobs=ordersFor(g.m.region)
  const work=jobs.map((f,i)=>'<li>'+ (r.supplies.includes('work-'+f.name)?'◆ ':i+1+'. ')+f.room+' · '+f.name+' · '+jobHint(f,r,lang)+'</li>').join('')
  ds.supplies=ds.supplies.filter(k=>!k.startsWith('work-'))
  return panel((lang==='hi'?'आइरिस':'Iris')+'   /   '+s.log,st.title,`<p>${st.goal} · ${chapter.includes(g.stage)?s.checkpoint+' '+(chapter.indexOf(g.stage)+1)+' '+s.of+' '+chapter.length:s.fieldAssign}</p>
    <div class="grid"><div><h3>${s.evidence}</h3>${records.map((v,i)=>i<r.packets?'<li>'+(lang==='hi'?locRecord(lang,v):v)+'</li>':'<li class="dim">'+s.notRecovered+'</li>').join('')}</div>
    <div><h3>${s.achievements}</h3>${medals.map(m=>r.medals.includes(m)?'<li class="gold">◆ '+locMedal(lang,m)+'</li>':'<li class="dim">◇ '+locMedal(lang,m)+'</li>').join('')}</div></div>
    ${work?'<h3>'+(lang==='hi'?'स्थानीय काम · मानचित्र':'Local work · numbered on map')+'</h3>'+work:''}
    <h3>${s.dailyTitle} (${ds.completed}/${ds.total})</h3>
    <div class="grid"><li class="${ds.gardenDone?'gold':'dim'}">${ds.gardenDone?'◆':'◇'} ${s.dailyGarden} (${ds.wateredCount}/${ds.totalPlots})</li>
    <li class="${ds.parcelDone?'gold':'dim'}">${ds.parcelDone?'◆':'◇'} ${s.dailyParcel}${ds.parcelDone?' ('+(ds.parcelState==='bram'?(lang==='hi'?'ब्राम':'Bram'):(lang==='hi'?'ताला':'Tala'))+')':''}</li>
    <li class="${ds.observed?'gold':'dim'}">${ds.observed?'◆':'◇'} ${s.dailyObserve}</li>
    <li class="${ds.watchtowerChecked?'gold':'dim'}">${ds.watchtowerChecked?'◆':'◇'} ${s.dailyWatch}</li></div>
    ${ds.inspectedCount?`<h3>${s.dailyNotes} (${ds.inspectedCount}/${ds.totalInspects})</h3><p>${ds.inspected.map(id=>{const it=localInspects.find(x=>x.id===id);return it?(lang==='hi'?it.noteHi:it.noteEn):''}).filter(Boolean).join(' · ')}</p>`:''}
    ${ds.supplies.length?`<p>${ds.supplies.map(k=>'◆ '+(s.supplyNames[k]||k)).join(' · ')}</p>`:''}
    <h3>${s.abilities}</h3><p>${s.dodge} · ${r.unlockedBlades.length?bladeNames[lang][r.loadout.blade]:weaponSlotNames[lang].fists} ${r.sidearmUnlocked?'· '+weaponSlotNames[lang].sidearm:''} ${r.upgrade==='shell'?'· '+s.reinforcedSuit:r.upgrade?'· '+s.fluxDrive:''} ${r.relic?'· '+s.nullRelic:''}</p>
    <p>${s.discoveries} ${r.finds.length} · ${s.score} ${r.score+g.points} &nbsp; / &nbsp; ${s.rescues} ${r.saved+g.rescued} &nbsp; / &nbsp; ${clock(r.elapsed)}</p>
    <div class="row">${btn('back',s.back,true)}${btn('starmap',s.openStarMap)}${btn('scenes',s.scenesReplay)}${btn('designlab',s.designLab)}</div>`,true)
}

export function observePanel(step:number,lang:Lang){
  const s=t(lang),rd=skyReadings[Math.min(step,skyReadings.length-1)]
  const last=step>=skyReadings.length-1
  return panel('OG   /   '+locRoom(lang,'Observatory'),s.obsTitle,
    `<h3>${planetNames[lang][rd.planet]} (${step+1} / ${skyReadings.length})</h3>
    <p>${lang==='hi'?rd.hi:rd.en}</p>
    <div class="row">${btn(last?'obs-finish':'obs-next',last?s.obsDone:s.obsNext,true)}</div>`)
}

export function scenesPanel(r:Run,lang:Lang){
  const s=t(lang)
  return panel('OG   /   '+s.cinematics,s.scenesReplay,`<p>${s.scenesTag}</p><div class="stack">`+
    cinematicReplayList.map(item=>btn('play-scene-'+item.key,(lang==='hi'?item.titleHi:item.titleEn)+(r.seenScenes?.includes(item.key)?' <b>◆</b>':''))).join('')+
    `</div><div class="row">${btn('back',s.back,true)}</div>`,true)
}

const weaponIcons:Record<WeaponSlot,string>={
  fists:'M4 5h8v2h1v4h-1v2H5v-2H3V7h1ZM6 3h2v2H6ZM9 3h2v2H9Z',
  sidearm:'M2 6h11v3H9v1H6v3H3V9H2ZM13 7h2v1h-2Z',
  pulse:'M13 1h2v2l-7 7-2-2ZM4 9l3 3-2 2-2-2-1 1-1-1 1-1-1-1 2-2Z',
  sabre:'M13 1h2v3L8 11H6L12 3V1ZM5 10l2 2-3 3H2v-2Z',
  tonfa:'M2 4h11v2H6v5H4V6H2ZM7 8h7v2h-5v4H7Z',
  pike:'M13 1h2v3l-2 2-1-1L3 14H2v-1L11 4 10 3Z'
}
const engraving:Record<WeaponSlot,string>={
  fists:'M5 7h6v1H5zm0 2h6v1H5z',
  sidearm:'M3 7h7v1H3zm1 3h1v2H4z',pulse:'M8 8l5-5v1L9 9z',
  sabre:'M7 10l6-7-1 4-4 4z',tonfa:'M3 4h8v1H3zm5 4h5v1H8z',pike:'M12 4l2-2v2l-1 1z'
}
export function hotbar(r:Run,lang:Lang){
  const cur:WeaponSlot=r.activeWeapon&&weaponUnlocked(r,r.activeWeapon)?r.activeWeapon:'fists'
  const curName=weaponSlotNames[lang][cur]
  const n=weaponSlots.length
  const segs=weaponSlots.map((slot,i)=>{
    const unlocked=weaponUnlocked(r,slot)
    const active=cur===slot
    const name=weaponSlotNames[lang][slot]
    const lockMsg=weaponLockHint[lang][slot]
    const title=unlocked?`${i+1}. ${name}`:`${name} — ${lockMsg}`
    const ang=(-90+i*(360/n))*Math.PI/180
    const rx=Math.round(Math.cos(ang)*37*10)/10
    const ry=Math.round(Math.sin(ang)*37*10)/10
    return `<button type="button" data-slot="${slot}" class="wheel-slot${active?' active':''}${unlocked?'':' locked'}" style="--wx:${rx}%;--wy:${ry}%" aria-label="${title}" title="${title}" aria-pressed="${active}">`+
      `<kbd>${i+1}</kbd><svg viewBox="0 0 16 16" aria-hidden="true" shape-rendering="crispEdges"><path d="${weaponIcons[slot]}"/><path fill="#b58f68" d="${engraving[slot]}"/></svg>`+
      (unlocked?'':'<span class="lock">◆</span>')+'</button>'
  }).join('')
  return `<div class="wheel-ring" aria-hidden="true"></div>`+
    `<div class="wheel-hub" aria-hidden="true"><svg viewBox="0 0 16 16" shape-rendering="crispEdges"><path d="${weaponIcons[cur]}"/><path fill="#b58f68" d="${engraving[cur]}"/></svg></div>`+
    segs+
    `<span class="wheel-label" aria-live="polite">${curName}</span>`
}

export function starMapUI(run:Run,o:Settings,selected:PlanetId,warping:boolean,inCombat=false,hasEscort=false){
  const s=t(o.lang)
  const st=planetStatus(selected,run)
  const check=canTravelTo(selected,run,inCombat,hasEscort)
  const canTravel=check.allowed
  const cta=check.mode==='revisit'?s.starMapQuick+' · '+planetNames[o.lang][selected]+' ›'
    :check.mode==='resume'?s.starMapResume+' · '+planetNames[o.lang][selected]+' ›'
    :s.starMapTravel+' · '+planetNames[o.lang][selected]+' ›'
  const hint=check.reason==='combat'?s.starMapCombatLock
    :check.reason==='escort'?s.starMapEscortLock
    :!transitUnlocked(run)&&selected!=='aven'?s.starMapLocked
    :st==='no_record'?s.starMapNoRecord
    :st==='locked'&&selected==='thalos'?s.starMapLockedThalos
    :st==='locked'&&selected==='veyra'?s.starMapLockedVeyra
    :planetDesc[o.lang][selected]
  return `<section class="starmap-shell fade">
    <div class="starmap-top">
      <div><h3>OG · 4 ${s.starMapPlanets}</h3><h2>${s.starMap}</h2></div>
      <div class="planet-pills">${planetIds.map(id=>{
        const ps=planetStatus(id,run)
        const tag=ps==='current'?'●':ps==='available'?'◆':ps==='visited'?'✓':'🔒'
        return `<button data-do="sm-planet-${id}" class="${selected===id?'active':''}">${tag} ${planetNames[o.lang][id]}</button>`
      }).join('')}</div>
      ${btn('back',s.starMapClose)}
    </div>
    <div class="starmap-stage">
      <canvas id="starmap-canvas" width="640" height="360"></canvas>
      ${warping?`<div class="starmap-warp-skip">${btn('sm-skip',s.starMapSkip+' ›',true)}</div>`
        :`<div class="starmap-zoom">${btn('sm-out','− '+s.starMapZoomOut)}${btn('sm-in','+ '+s.starMapZoomIn)}</div>`}
    </div>
    <div class="starmap-bottom">
      <div class="starmap-info">
        <h3>${planetNames[o.lang][selected]} · ${planetStatusLabel[o.lang][st]}</h3>
        <p>${warping?s.starMapWarp+'…':hint}</p>
      </div>
      ${warping?'':canTravel?`<div class="row sm-ctas">${btn('sm-pilot',s.starMapPilot+' ›')}${btn('sm-travel',cta,true)}</div>`:`<small>${s.starMapHint}</small>`}
    </div>
  </section>`
}

export function shipUI(from:PlanetId,to:PlanetId,phase:'bay'|'flight'|'arrived',view:'rear'|'cockpit',shields:number,dist:number,note:string,lang:Lang,keys:Settings['keys']){
  const s=t(lang)
  const pTitle=phase==='bay'?s.shipBayTitle:phase==='flight'?s.shipFlightTitle:s.shipArrivedTitle
  const move=[keys.up,keys.left,keys.down,keys.right].map(key).join('')
  const flightHint=move+' · '+key(keys.act)+(lang==='hi'?' उड़ान · ':' thrust · ')+key(keys.sprint)+(lang==='hi'?' गति · ':' boost · ')+key(keys.dash)+(lang==='hi'?' कवच · ':' shield · ')+key(keys.camera)+(lang==='hi'?' कैमरा':' view')
  const footHint=phase==='bay'?s.shipBayHint.replace('WASD',move).replace('[E]','['+key(keys.act)+']'):phase==='flight'?flightHint:`${planetNames[lang][to]} · ${s.shipArrivedTitle}`
  const rightBtn=phase==='bay'?btn('ship-launch',s.shipLaunch+' ›',true)
    :phase==='flight'?btn('ship-view',view==='rear'?s.shipViewCockpit:s.shipViewRear)
    :btn('ship-land',s.shipLand+' '+planetNames[lang][to]+' ›',true)
  return `<section class="starmap-shell ship-shell fade">
    <div class="starmap-top">
      <div><h3>OG · ${planetNames[lang][from]} → ${planetNames[lang][to]}</h3><h2>${pTitle}</h2></div>
      <div class="ship-stats"><span>${s.shipShields}: <b>${Math.round(shields)}%</b></span>${phase==='flight'?`<span>${s.shipDist}: <b>${dist} km</b></span>`:''}</div>
      ${btn('back',s.shipAbort)}
    </div>
    <div class="starmap-stage ship-stage">
      <canvas id="ship-canvas" width="640" height="360"></canvas>
      ${note?`<div class="ship-note">${note}</div>`:''}
    </div>
    <div class="starmap-bottom">
      <div class="starmap-info"><p>${footHint}</p></div>
      <div class="row">${rightBtn}</div>
    </div>
  </section>`
}

const bar=(amount:number,second=false)=>'<div class="track '+(second?'amber':'')+'"><i style="width:'+Math.round(100*Math.max(0,Math.min(1,amount)))+'%"></i></div>'
export function hud(g:Game,o:Settings,notice:string){
  const s=g.stage,p=g.p,r=g.run,ui=t(o.lang)
  const st=locStage(o.lang,s.id,s)
  const boss=g.foes.find(e=>e.boss),focus=g.focus
  const stats=[s.seconds?clock(Math.ceil(g.timeLeft)):'',g.escort||s.guard?ui.protect+' '+Math.ceil(g.gate)+'%':''].filter(Boolean).join(' · ')
  let goal=st.goal
  const pre=stagePrereqs(s.id,r,o.lang)
  if(g.roaming){
    goal=ui.starMapFreeRoam.replace('[G]',key(o.keys.starmap))+' · '+locRegion(o.lang,currentPlanet(s.id))
  }else{
    if(pre&&!pre.complete)goal=pre.nextLabel+' · '+pre.done+'/'+pre.total
    else if(!g.here)goal=g.m.room?ui.returnOutside:(ui.enter+' '+locRoom(o.lang,s.room!))
    if(s.survey)goal=g.m.room?(g.m.finds.some(f=>!r.finds.includes(f.label))?ui.scanArchive:ui.returnOutside):
      g.remaining.length?ui.discoveries+' · '+(g.survey.length-g.remaining.length)+' / '+g.survey.length:ui.returnCommand
    else if(g.foes.length)goal=s.counter?ui.reflectFire+' · '+g.foes.length:boss?ui.defeat+' '+(boss.role==='warden'?ui.warden:ui.sentinel):ui.clearHostiles+' · '+g.foes.length
    else if(g.escort)goal=ui.reachRing
    else if(g.pending.length)goal+=' · '+g.pending.length
  }
  const msg=g.until>g.t?locNotice(o.lang,g.message):g.t<3?locNotice(o.lang,notice):''
  const loc=g.m.room?locRoom(o.lang,g.m.room):o.lang==='hi'?locRegion(o.lang,g.m.region):names[g.m.region]
  const tod=g.m.region==='aven'&&!g.m.room?' · '+ui.tod[timeOfDay(g.m.region,g.roaming?'brief':s.id,r.board)]:''
  const tip=!g.roaming&&st.tip&&g.t<11?hint(st.tip,o):!g.roaming&&g.foes.length&&!r.tutSteps?.includes('combo')?ui.tutCombo:!g.roaming&&g.stage.id==='range'&&!r.tutSteps?.includes('melee')?ui.tutScroll:cap(o.keys.map)+' '+ui.mapTip+' &nbsp; '+cap(o.keys.starmap)+' '+ui.starMap+' &nbsp; '+cap('Esc')+' '+ui.pauseTip+' &nbsp; '+cap('Tab')+' '+ui.journalTip+' &nbsp; • &nbsp; '+String(r.score+g.points).padStart(6,'0')
  return `<div class="health"><div class="row"><small>${o.lang==='hi'?'निक्रिस':'NICRIS'}</small><small>${p.hp} / ${p.max}</small></div>
  ${bar(p.hp/p.max)}${bar(1-p.cool/(r.upgrade==='flux'?.47:.88),true)}${bar((p.stamina??100)/100)}
  <small>${weaponSlotNames[o.lang][r.activeWeapon||'fists']}${r.parcel==='carried'?' · <b class="gold">'+ui.parcelTag+'</b>':''}${r.relic?' · '+ui.relic+' ['+key(o.keys.burst)+'] '+Math.floor(g.energy)+'%':''}</small></div>
  <div class="goal"><small>${loc}${tod} / ${st.title}</small>${goal}</div>
  ${boss?'<div class="meter">'+(boss.role==='warden'?ui.warden:ui.sentinel)+' / '+ui.phase+' '+boss.phase+bar(boss.hp/boss.max,true)+'</div>':stats?'<div class="meter">'+stats+'</div>':''}
  ${focus?'<div class="action">'+cap(o.keys.act)+' '+locFocus(o.lang,focus.action,focus.label)+'</div>':''}
  ${msg?'<div class="notice">'+msg+'</div>':!persistent?'<div class="notice">'+ui.savingOff+'</div>':''}
  <div class="tip">${tip}</div>`
}
