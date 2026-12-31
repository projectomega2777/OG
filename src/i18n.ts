import type {Lang,Action} from './save.ts'
import type {BladeKey} from './equipment.ts'
import type {PlanetId,PlanetStatus} from './starmap.ts'
import type {Region} from './data.ts'
import type {View} from './camera.ts'

export const speakerHi:Record<string,string>={
  NICRIS:'निक्रिस',Lina:'लीना',Jan:'जान',Rook:'रूक',Ivara:'इवारा',
  Iris:'आइरिस',Sol:'प्रोफ़ेसर सोल',Sera:'सेरा',Sentinel:'सेंटिनल',
  'Dock operator':'डॉक ऑपरेटर',Survivor:'उत्तरजीवी',Radio:'रेडियो',Resident:'नागरिक',
  Tala:'ताला',Bram:'ब्राम',Nera:'नेरा',Vey:'वे',
  Miller:'मिलर',Gardener:'माली',Innkeeper:'सराय मालिक',Carpenter:'बढ़ई',Guard:'रक्षक',Artisan:'शिल्पकार',
  Florist:'फूलवाला',Porter:'भारवाहक',Scholar:'विद्वान',Ranger:'वनरक्षक'
}

export const regionHi:Record<Region,string>={
  aven:'एवेन',neris:'नेरिस',thalos:'थालोस',veyra:'वेरा',port:'एवेन · बाहरी बंदरगाह'
}

export const roomHi:Record<string,string>={
  'Vale Estate':'वेल एस्टेट',Observatory:'वेधशाला',Command:'कमांड हॉल',
  'Command HQ':'कमांड मुख्यालय','Command HQ F2':'कमांड मुख्यालय · तल 2','Command HQ F3':'कमांड मुख्यालय · तल 3',
  'Iris Row':'आइरिस रो','Lantern House':'लैंटर्न हाउस','South Lodge':'साउथ लॉज',
  'Market Hall':'बाज़ार हॉल','Cliff Bakery':'चट्टानी बेकरी','Courier House':'डाकघर','Watchtower':'निगरानी मीनार',
  Windmill:'पवनचक्की',Greenhouse:'काँच घर',Granary:'अनाजघर','East Tavern':'पूर्वी सराय','Carpenter Shop':'बढ़ई कार्यशाला',
  'Lantern Guild':'लालटेन गिल्ड',Bookbindery:'जिल्दसाज़ी','Orchard Villa':'बाग़ विला','Cliffside Chapel':'चट्टानी गिरजाघर',
  'South Gatehouse':'दक्षिणी द्वार','Tea House':'चायघर','River Cottage':'नदी कुटीर','Botanist Lodge':'वनस्पति लॉज','Guard Post':'रक्षक चौकी',
  'Dock office':'डॉक कार्यालय','Festival Hall':'फ़ेस्टिवल हॉल','North shelter':'उत्तरी आश्रय',Station:'स्टेशन',
  'Cargo Warehouse':'कार्गो गोदाम','Fuel Depot':'ईंधन डिपो','Rail Dispatch':'रेल डिस्पैच',
  'Shipwright Hall':'जहाज़ निर्माण हॉल','Harbor Canteen':'बंदरगाह कैंटीन',
  'Freight Exchange':'माल विनिमय केंद्र','Customs House':'सीमा शुल्क भवन','Sea Watch':'समुद्री निगरानी चौकी'
}

export const medalHi:Record<string,string>={
  'First Flight':'पहली उड़ान','Safe Passage':'सुरक्षित मार्ग','Signal Recovered':'सिग्नल बरामद','Aven Defended':'एवेन की रक्षा'
}

export const recordHi:Record<string,string>={
  'Neris   /   Witness statement':'नेरिस   /   गवाह का बयान',
  'Thalos   /   Manufacturer’s mark':'थालोस   /   निर्माता की मुहर',
  'Thalos   /   Signal  −9 seconds':'थालोस   /   सिग्नल  −9 सेकंड'
}

export const actionHi:Record<Action,string>={
  left:'पश्चिम',right:'पूर्व',up:'उत्तर',down:'दक्षिण',sprint:'दौड़ें',dash:'डॉज',fire:'फ़ायर',
  strike:'हल्का वार / पैरी',heavy:'भारी वार',special:'विशेष हमला',act:'बात / उपयोग',burst:'नल रेलिक',map:'नक़्शा',camera:'कैमरा बदलें',starmap:'स्टार मैप'
}

export const viewHi:Record<View,string>={
  exploration:'2D ऊपर से',cinematic:'2.5D तिरछा',retro3d:'3D तीसरा व्यक्ति'
}

export const bladeNames:Record<Lang,Record<BladeKey,string>>={
  en:{pulse:'Pulse Blade',sabre:'Vane Sabre',tonfa:'Rift Tonfas',pike:'Lumen Pike'},
  hi:{pulse:'पल्स ब्लेड',sabre:'वेन सेबर',tonfa:'रिफ़्ट टॉन्फ़ास',pike:'ल्यूमेन पाइक'}
}

export const bladeDesc:Record<Lang,Record<BladeKey,string>>={
  en:{
    pulse:'Balanced arc & parry',
    sabre:'Fast wide sweeping arc',
    tonfa:'Wide parry, breaks shields',
    pike:'Long reach, tip bonus, narrow & slow'
  },
  hi:{
    pulse:'संतुलित वार और पैरी',
    sabre:'तेज़ चौड़ा स्विपिंग वार',
    tonfa:'मज़बूत पैरी, ढाल तोड़ता है',
    pike:'लंबी पहुँच, नोक बोनस, धीमा वार'
  }
}

export const planetNames:Record<Lang,Record<PlanetId,string>>={
  en:{aven:'Aven',neris:'Neris',thalos:'Thalos',veyra:'Veyra'},
  hi:{aven:'एवेन',neris:'नेरिस',thalos:'थालोस',veyra:'वेरा'}
}

export const planetDesc:Record<Lang,Record<PlanetId,string>>={
  en:{
    aven:'Home world · Noble estate, observatory & Command capital',
    neris:'Industrial port world · Cargo docks & sea towers',
    thalos:'Research outpost · Arctic arrays & transit receivers',
    veyra:'Outer colony · Boundary 01 festival world'
  },
  hi:{
    aven:'मातृ ग्रह · वेल एस्टेट, वेधशाला और कमांड राजधानी',
    neris:'औद्योगिक बंदरगाह · कार्गो डॉक और समुद्री मीनारें',
    thalos:'अनुसंधान चौकी · बर्फीले एरे और ट्रांज़िट रिसीवर',
    veyra:'बाहरी बस्ती · सीमा 01 उत्सव ग्रह'
  }
}

export const planetStatusLabel:Record<Lang,Record<PlanetStatus,string>>={
  en:{current:'Current world',available:'Ready · Select',visited:'Cleared',locked:'Locked',no_record:'NO RECORD'},
  hi:{current:'वर्तमान ग्रह',available:'तैयार · चुनें',visited:'पूर्ण',locked:'लॉक',no_record:'कोई रिकॉर्ड नहीं'}
}

export const uiStrings={
  en:{
    docTitle:'OG · Boundary 01',
    subtitle:'Boundary 01',
    startMission:'Start mission',resume:'Resume',replayChapter:'Replay chapter',
    fieldGuide:'Field guide',settings:'Settings',newGame:'New game',
    selectHint:'Select',navHint:'Navigate',savesOff:'Local saves unavailable',
    chapterFoot:'Chapter 01   /   Aven',
    langLabel:'Language',langName:'English',
    sfx:'SFX & Ambience',music:'Music',voice:'Voice',mute:'Mute',
    typewriter:'Typewriter',motion:'Motion & shake',largeText:'Large text',
    effects:'Effects',effectsLevels:['Low','Medium','High'],
    assist:'Rescue assist',camera:'Camera',guideTrail:'Route trail',
    minimap:'Minimap',minimapSize:'Minimap size',minimapSizes:['Compact','Large'],
    minimapZoomNear:'Near',minimapZoomWide:'Wide',minimapAria:'Minimap — click to toggle zoom',
    autoFollow3d:'3D auto-follow',followSmooth:'Follow speed',followSmoothLevels:['Smooth','Balanced','Snappy'],
    impactFrames:'Impact frames',
    texPack3d:'3D texture pack',texPackLevels:{classic:'Classic',realistic:'Realistic'},
    persp3d:'3D view',perspLevels:{third:'Third-person',first:'First-person (V)'},
    fov3d:'FPP FOV',sens3d:'Look sensitivity',comfort3d:'Motion comfort (FPP)',
    realityTitle:'Reality evolution',realityUnlocked:'Reality evolved',
    fppLockedMsg:'First-person locked from Thalos until chapter end',
    realityTryNow:'Switch now',realityDismiss:'Dismiss',
    unlockedTag:'Unlocked',lockedTag:'Locked',
    cinematics:'Cinematics',fractureFx:'Alt Fracture (Exp)',fracture3d:'Fracture 3D (Beta)',
    scenesReplay:'Replay scenes',scenesTag:'In-Engine Fallback · Video slot pending',
    neighborDone:'Neighbor update noted',
    tutScroll:'Scroll / 1–6 to switch unlocked weapons · Left-click attacks',
    tutCombo:'Tap K rapidly for a 3-hit combo · L heavy breaks shields · Parry orange attacks',
    tod:{morning:'Morning',day:'Day',evening:'Evening',night:'Night'},
    dailyTitle:'Morning & neighborhood',
    dailyGarden:'Water garden plants',dailyParcel:'Deliver estate parcel',dailyObserve:'Observatory sky sweep',dailyWatch:'Watchtower beacon check',dailyNotes:'Local notes',
    supplyNames:{'bakery-flatbread':'Warm Flatbread','market-ledger':'Dock Ledger','beacon-sync':'Beacon Sync'} as Record<string,string>,
    parcelTag:'Carrying parcel',obsTitle:'Sky observation',obsNext:'Next world ›',obsDone:'Log reading',
    obsReward:'Observation logged · +2 max health',
    skipFracture:'Skip FX',
    on:'On',off:'Off',
    rebindHint:'Select a key to rebind it. Rescue assist halves hit damage and extends timers outside Challenge.',
    rebindPrompt:'Press a letter, digit, Shift or Space. Esc cancels. Matching keys swap.',
    back:'Back',restoreDefaults:'Restore defaults',
    envoyTraining:'Envoy training',
    guideP1:'Use the view button (or C) to cycle 2D Top-down, 2.5D Angled, and 3D Third-Person. In 3D, drag right-click or press [ / ] to orbit camera (R resets north). Press G for the interactive Star Map. Gold marks your objective. Blue doors lead indoors. Violet discoveries raise maximum health. Shoot crates to heal.',
    guideP2:'Start unarmed with Fists [1]: Light (K) chains a 3-punch combo, Dodge-Counter right after Space, and timed Parry. Heavy (L) breaks shields with stamina; Special (U) triggers each style’s unique move. Blades and the Envoy Sidearm unlock through story milestones (use 1–6 to swap).',
    credits:'Credits',
    creditsBody:'Original story, world and characters by the creator of OG.<br>Temporary pixel scenery, characters, procedural star map and Web Audio effects are project-authored. Optional music and voice assets load cleanly when supplied.',
    creditsFonts:'Silkscreen and Space Grotesk • SIL Open Font License 1.1. Devanagari uses system fallback (Nirmala UI / Noto Sans Devanagari).',
    pause:'Mission paused',pauseHard:'Challenge   /   Paused',
    resumeBtn:'Resume',log:'Mission log',settingsBtn:'Settings & controls',armory:'Armory / Weapons',
    retry:'Restart checkpoint',leaveField:'Leave assignment',returnTitle:'Return to title',
    starMap:'Star map',openStarMap:'Open star map',
    starMapLocked:'Transit locked · Complete Commander Ivara’s briefing in Aven.',
    starMapLockedThalos:'Locked · Secure evidence packet 1 on Neris first.',
    starMapLockedVeyra:'Locked · Recover Sol’s recording on Thalos first.',
    starMapNoRecord:'BOUNDARY 01: NO RECORD',
    starMapHint:'Scroll or use +/- to zoom out and reveal all four planets. Select an unlocked planet to travel.',
    starMapZoomIn:'Zoom in',starMapZoomOut:'Zoom out',starMapTravel:'Jump to destination',
    starMapSkip:'Skip jump',starMapClose:'Close',
    starMapWarp:'TRANSIT JUMP',
    starMapQuick:'Quick travel',starMapResume:'Resume mission',starMapPilot:'Pilot ship',starMapCombatLock:'Finish the active encounter before traveling.',
    shipBayTitle:'Shuttle Bay',shipFlightTitle:'Transit Corridor',shipArrivedTitle:'Orbit Reached',
    shipLaunch:'Launch shuttle',shipLand:'Land at',shipViewRear:'Rear view',shipViewCockpit:'Cockpit view',
    shipBayHint:'Walk with WASD · [E] Inspect consoles or board Pilot Seat to launch',
    shipFlightHint:'WASD steer · Shift boost · Space shield brace · V camera',
    shipShields:'Shields',shipDist:'Distance',shipAbort:'Abort to map',
    starMapEscortLock:'Complete the active escort before traveling.',starMapFreeRoam:'Exploring unlocked world · Press [G] to return to active mission',
    starMapPlanets:'known worlds',
    tabGameplay:'Gameplay',tabGraphics:'Graphics',tabCamera:'Camera',tabControls:'Controls',tabAudio:'Audio',
    presetsLabel:'Quality preset',presetLow:'Low',presetMed:'Medium',presetHigh:'High',
    advOptions:'Advanced (Experimental)',resetTab:'Reset tab',confirmReset:'Click again to reset all',
    audioNote:'Music & voice slots fall back silently when optional external recordings are not supplied.',
    controlsNote:'Select any action to remap. Press Esc to cancel; matching keys swap cleanly.',
    avenComplete:'Aven complete',
    avenCompleteDesc:'Briefing received. Open the Star Map or depart for Neris, or stay for optional field assignments. Each first clear earns 500 points.',
    departNeris:'Depart for Neris',titleScreen:'Title screen',
    newGameAsk:'New game?',newGameDesc:'Starting over replaces this chapter’s checkpoint. Settings and best scores stay.',
    cancel:'Cancel',startOver:'Start over',
    replay:'Replay chapter',standard:'Standard',challengeBtn:'Challenge   /   Faster enemies, tighter escapes',
    chooseModule:'Choose a module',moduleTag:'Iris   /   Training complete',
    moduleDesc:'Equip one for the rest of this chapter.',
    shell:'Reinforced suit   /   +30 health',flux:'Flux drive   /   Faster dash recharge',
    evidence:'Evidence',achievements:'Achievements',abilities:'Abilities',
    notRecovered:'— Not recovered',
    districtMap:'Iris / District map',objective:'Objective',
    mapLegend:'<b>◆ Gold</b> &nbsp; Objective<br>Blue &nbsp; Entrances<br>Mint &nbsp; Neighbors<br>Violet &nbsp; Discoveries<br>Red &nbsp; Hostiles<br>White &nbsp; NICRIS',
    mapNote:'Follow the dashed line. Discoveries increase maximum health.',
    returnBtn:'Return',
    signalLost:'Signal lost',retryCheckpoint:'Retry checkpoint',
    skipScene:'Skip scene',next:'Next ›',skipClip:'Skip clip  ›',
    checkpointRestored:'Checkpoint restored',
    evacComplete:'◆   Evacuation complete',chapterComplete:'Chapter complete',
    toBeContinued:'To be continued',
    score:'Score',best:'Best',rescues:'Rescues',retries:'Retries',
    discoveries:'Discoveries',checkpoint:'Checkpoint',of:'of',fieldAssign:'Field assignment',
    bladeUnlocked:'New weapon unlocked',
    bladeEquipped:'Equipped',
    locked:'Locked',equip:'Equip',
    designLab:'Design Lab (Pending Choice)',
    designLabNote:'Optional creative concepts awaiting final creator selection. None alter default demo canon or spoil the story.',
    boundaryNoRecord:'BOUNDARY 01: NO RECORD',
    veyraNotFound:'VEYRA   /   ENTRY NOT FOUND',
    veyraTag:'VEYRA   /   BOUNDARY 01',
    distress:'DISTRESS TRANSMISSION   /   NICRIS VALE',
    timestampPre:'NICRIS VALE   /   TIMESTAMP PRECEDES BIRTH',
    protect:'Protection',defeat:'Defeat the',clearHostiles:'Clear hostiles',
    reflectFire:'Reflect turret fire',reachRing:'Reach the extraction ring',
    scanArchive:'Scan the archive',returnOutside:'Return outside',returnCommand:'Return to Command',
    enter:'Enter',goOutside:'Go outside',backOutside:'Back outside',
    discover:'Discover',talkTo:'Talk to',scan:'Scan',leadGroup:'Lead group',interact:'Interact',
    localDir:'Local directions',maxHpBonus:'+3 max health',
    relic:'Relic',warden:'Warden',sentinel:'Sentinel',phase:'Phase',
    savingOff:'Saving unavailable',
    armoryTitle:'Field armory',armoryTag:'NICRIS   /   Loadout',
    armoryTip:'Unlock fictional weapons through story progress. Swap anytime with keys 1–6 (1=Fists, 6=Envoy Sidearm).',
    mapTip:'Map',pauseTip:'Pause',journalTip:'Journal',
    cameraAria:'Camera',switchTo:'Switch to',
    boardTip:'Board',
    moduleEquipped:'Module equipped',evidenceSaved:'Evidence archived',relicLinked:'Null Relic linked',
    envoyDown:'Envoy down',escortLost:'Escort overwhelmed',gateLost:'Gate lost',missedExtract:'Missed extraction',
    dodge:'Dodge',pulseBlade:'Pulse blade',reinforcedSuit:'Reinforced suit',fluxDrive:'Flux drive',nullRelic:'Null Relic',
    muteToggle:'Toggle sound',fullscreen:'Fullscreen',
    pauseMenu:'Pause',logMenu:'Mission log',skipKey:'Skip scene',advanceKey:'Advance'
  },
  hi:{
    docTitle:'OG · सीमा 01',
    subtitle:'सीमा 01',
    startMission:'मिशन शुरू करें',resume:'आगे बढ़ें',replayChapter:'अध्याय फिर खेलें',
    fieldGuide:'फ़ील्ड गाइड',settings:'सेटिंग्स',newGame:'नया गेम',
    selectHint:'चुनें',navHint:'नेविगेट',savesOff:'लोकल सेव उपलब्ध नहीं',
    chapterFoot:'अध्याय 01   /   एवेन',
    langLabel:'भाषा',langName:'हिन्दी',
    sfx:'ध्वनि और परिवेश',music:'संगीत',voice:'आवाज़',mute:'म्यूट',
    typewriter:'टाइपराइटर',motion:'गति और कंपन',largeText:'बड़ा टेक्स्ट',
    effects:'प्रभाव',effectsLevels:['कम','मध्यम','उच्च'],
    assist:'बचाव सहायता',camera:'कैमरा',guideTrail:'मार्ग चिह्न',
    minimap:'मिनिमैप',minimapSize:'मिनिमैप आकार',minimapSizes:['छोटा','बड़ा'],
    minimapZoomNear:'पास',minimapZoomWide:'पूरा',minimapAria:'मिनिमैप — ज़ूम बदलने के लिए क्लिक करें',
    autoFollow3d:'3D ऑटो-फ़ॉलो',followSmooth:'फ़ॉलो गति',followSmoothLevels:['कोमल','संतुलित','तेज़'],
    impactFrames:'इम्पैक्ट फ़्रेम',
    texPack3d:'3D टेक्सचर पैक',texPackLevels:{classic:'क्लासिक',realistic:'रियलिस्टिक'},
    persp3d:'3D दृश्य',perspLevels:{third:'तीसरा व्यक्ति',first:'प्रथम व्यक्ति (V)'},
    fov3d:'FPP दृश्य क्षेत्र',sens3d:'दृष्टि संवेदनशीलता',comfort3d:'गति सुविधा (FPP)',
    realityTitle:'वास्तविकता विकास',realityUnlocked:'नई वास्तविकता अनलॉक',
    fppLockedMsg:'थालोस से अध्याय समाप्त होने तक प्रथम व्यक्ति दृश्य लॉक है',
    realityTryNow:'अभी बदलें',realityDismiss:'बंद करें',
    unlockedTag:'अनलॉक',lockedTag:'लॉक',
    cinematics:'सिनेमैटिक्स',fractureFx:'फ़्रैक्चर (प्रयोगात्मक)',fracture3d:'फ़्रैक्चर 3D (बीटा)',
    scenesReplay:'दृश्य फिर देखें',scenesTag:'इन-इंजन दृश्य · वीडियो फ़ाइल लंबित',
    neighborDone:'पड़ोसी संदेश दर्ज हुआ',
    tutScroll:'अनलॉक हथियार बदलने के लिए स्क्रॉल / 1–6 · बाएँ क्लिक से हमला',
    tutCombo:'3-वार कॉम्बो के लिए तेज़ी से K दबाएँ · L भारी वार ढाल तोड़ता है · नारंगी वार पैरी करें',
    tod:{morning:'सुबह',day:'दिन',evening:'शाम',night:'रात'},
    dailyTitle:'सुबह के कार्य और पड़ोस',
    dailyGarden:'बगीचे के पौधों को पानी दें',dailyParcel:'एस्टेट पार्सल पहुँचाएँ',dailyObserve:'वेधशाला आकाश निरीक्षण',dailyWatch:'वॉचटावर बीकन जाँच',dailyNotes:'स्थानीय टिप्पणियाँ',
    supplyNames:{'bakery-flatbread':'गर्म रोटी','market-ledger':'डॉक बहीखाता','beacon-sync':'बीकन सिंक'} as Record<string,string>,
    parcelTag:'पार्सल साथ है',obsTitle:'आकाश निरीक्षण',obsNext:'अगला ग्रह ›',obsDone:'रीडिंग दर्ज करें',
    obsReward:'निरीक्षण दर्ज · +2 अधिकतम स्वास्थ्य',
    skipFracture:'FX छोड़ें',
    on:'चालू',off:'बंद',
    rebindHint:'बदलने के लिए कोई कुंजी चुनें। बचाव सहायता क्षति आधी करती है और समय बढ़ाती है।',
    rebindPrompt:'कोई अक्षर, अंक, Shift या Space दबाएँ। Esc रद्द करता है।',
    back:'वापस',restoreDefaults:'डिफ़ॉल्ट लौटाएँ',
    envoyTraining:'दूत प्रशिक्षण',
    guideP1:'व्यू बटन (या C) से 2D ऊपर से, 2.5D तिरछा और 3D तीसरा व्यक्ति दृश्य बदलें। 3D में कैमरा घुमाने के लिए राइट-क्लिक ड्रैग या [ / ] दबाएँ (R से उत्तर दिशा)। इंटरैक्टिव स्टार मैप के लिए G दबाएँ। सोना लक्ष्य दिखाता है। नीले दरवाज़े अंदर ले जाते हैं। बैंगनी खोजें अधिकतम स्वास्थ्य बढ़ाती हैं।',
    guideP2:'मुक्कों [1] से शुरुआत करें: हल्का वार (K) 3-पंच कॉम्बो, डॉज-काउंटर और पैरी करता है। भारी वार (L) ढाल तोड़ता है और विशेष (U) अनोखी तकनीक चलाता है। कहानी में आगे बढ़ने पर तलवारें और साइडआर्म अनलॉक होते हैं (1–6 से बदलें)।',
    credits:'श्रेय',
    creditsBody:'मूल कहानी, दुनिया और पात्र OG के रचनाकार द्वारा बनाए गए हैं।<br>अस्थायी पिक्सेल दृश्य, पात्र, प्रोसीजरल स्टार मैप और Web Audio प्रभाव प्रोजेक्ट-निर्मित हैं। संगीत व वॉइस फ़ाइलें जोड़ने पर स्वतः चलेंगी।',
    creditsFonts:'Silkscreen और Space Grotesk • SIL Open Font License 1.1। देवनागरी के लिए सिस्टम फ़ॉन्ट (Nirmala UI / Noto Sans Devanagari)।',
    pause:'मिशन रुका है',pauseHard:'चुनौती   /   रुका है',
    resumeBtn:'जारी रखें',log:'मिशन लॉग',settingsBtn:'सेटिंग्स और नियंत्रण',armory:'शस्त्रागार / हथियार',
    retry:'चेकपॉइंट फिर शुरू करें',leaveField:'असाइनमेंट छोड़ें',returnTitle:'शीर्षक पर लौटें',
    starMap:'स्टार मैप',openStarMap:'स्टार मैप खोलें',
    starMapLocked:'ट्रांज़िट लॉक है · पहले एवेन में कमांडर इवारा की ब्रीफ़िंग पूरी करें।',
    starMapLockedThalos:'लॉक है · पहले नेरिस पर सबूत पैकेट 1 सुरक्षित करें।',
    starMapLockedVeyra:'लॉक है · पहले थालोस पर प्रोफ़ेसर सोल की रिकॉर्डिंग प्राप्त करें।',
    starMapNoRecord:'सीमा 01: कोई रिकॉर्ड नहीं',
    starMapHint:'चारों ग्रह देखने के लिए स्क्रॉल करें या +/- दबाएँ। अनलॉक ग्रह पर जाने के लिए उसे चुनें।',
    starMapZoomIn:'ज़ूम इन',starMapZoomOut:'ज़ूम आउट',starMapTravel:'गंतव्य पर जाएँ',
    starMapSkip:'जंप छोड़ें',starMapClose:'बंद करें',
    starMapWarp:'ट्रांज़िट जंप',
    starMapQuick:'त्वरित यात्रा',starMapResume:'मिशन जारी रखें',starMapPilot:'जहाज़ उड़ाएँ',starMapCombatLock:'यात्रा से पहले वर्तमान मुकाबला पूरा करें।',
    shipBayTitle:'शटल बे',shipFlightTitle:'अंतरिक्ष मार्ग',shipArrivedTitle:'कक्षा पहुँच गए',
    shipLaunch:'शटल प्रक्षेपण',shipLand:'उतरें:',shipViewRear:'पीछे का दृश्य',shipViewCockpit:'कॉकपिट दृश्य',
    shipBayHint:'WASD से चलें · [E] कंसोल जाँचें या उड़ान के लिए पायलट सीट चुनें',
    shipFlightHint:'WASD दिशा · Shift गति · Space कवच · V कैमरा',
    shipShields:'कवच',shipDist:'दूरी',shipAbort:'मानचित्र पर लौटें',
    starMapEscortLock:'यात्रा से पहले वर्तमान एस्कॉर्ट पूरा करें।',starMapFreeRoam:'अनलॉक ग्रह का भ्रमण · सक्रिय मिशन पर लौटने के लिए [G] दबाएँ',
    starMapPlanets:'ज्ञात ग्रह',
    tabGameplay:'गेमप्ले',tabGraphics:'ग्राफ़िक्स',tabCamera:'कैमरा',tabControls:'नियंत्रण',tabAudio:'ऑडियो',
    presetsLabel:'गुणवत्ता प्रीसेट',presetLow:'कम',presetMed:'मध्यम',presetHigh:'उच्च',
    advOptions:'उन्नत (प्रयोगात्मक)',resetTab:'टैब रीसेट',confirmReset:'सभी रीसेट करने को फिर दबाएँ',
    audioNote:'वैकल्पिक संगीत व वॉइस फ़ाइलें उपलब्ध न होने पर गेम बिना रुके मौन फ़ॉलबैक में चलता है।',
    controlsNote:'बदलने के लिए किसी भी क्रिया को चुनें। रद्द करने के लिए Esc दबाएँ।',
    avenComplete:'एवेन पूर्ण',
    avenCompleteDesc:'ब्रीफ़िंग मिल गई। स्टार मैप खोलें या नेरिस जाएँ, या वैकल्पिक फ़ील्ड असाइनमेंट पूरे करें। हर पहली जीत पर 500 अंक।',
    departNeris:'नेरिस के लिए प्रस्थान',titleScreen:'मुख्य स्क्रीन',
    newGameAsk:'नया गेम?',newGameDesc:'दोबारा शुरू करने पर वर्तमान चेकपॉइंट बदल जाएगा। सेटिंग्स और सर्वश्रेष्ठ स्कोर सुरक्षित रहेंगे।',
    cancel:'रद्द करें',startOver:'फिर से शुरू करें',
    replay:'अध्याय फिर खेलें',standard:'सामान्य',challengeBtn:'चुनौती   /   तेज़ शत्रु, कम समय',
    chooseModule:'मॉड्यूल चुनें',moduleTag:'आइरिस   /   प्रशिक्षण पूर्ण',
    moduleDesc:'इस अध्याय के बाक़ी हिस्से के लिए एक चुनें।',
    shell:'सुदृढ़ सूट   /   +30 स्वास्थ्य',flux:'फ़्लक्स ड्राइव   /   तेज़ डैश रिकवरी',
    evidence:'सबूत',achievements:'उपलब्धियाँ',abilities:'क्षमताएँ',
    notRecovered:'— प्राप्त नहीं',
    districtMap:'आइरिस / ज़िला नक़्शा',objective:'लक्ष्य',
    mapLegend:'<b>◆ सोना</b> &nbsp; लक्ष्य<br>नीला &nbsp; प्रवेश द्वार<br>फ़िरोज़ी &nbsp; पड़ोसी<br>बैंगनी &nbsp; खोजें<br>लाल &nbsp; शत्रु<br>सफ़ेद &nbsp; निक्रिस',
    mapNote:'टूटी हुई रेखा का पालन करें। खोजें अधिकतम स्वास्थ्य बढ़ाती हैं।',
    returnBtn:'लौटें',
    signalLost:'सिग्नल खो गया',retryCheckpoint:'चेकपॉइंट फिर आज़माएँ',
    skipScene:'दृश्य छोड़ें',next:'आगे ›',skipClip:'क्लिप छोड़ें  ›',
    checkpointRestored:'चेकपॉइंट पुनः प्राप्त',
    evacComplete:'◆   निकासी पूर्ण',chapterComplete:'अध्याय पूर्ण',
    toBeContinued:'जारी रहेगा',
    score:'स्कोर',best:'सर्वश्रेष्ठ',rescues:'बचाव',retries:'पुनः प्रयास',
    discoveries:'खोजें',checkpoint:'चेकपॉइंट',of:'में से',fieldAssign:'फ़ील्ड असाइनमेंट',
    bladeUnlocked:'नया हथियार अनलॉक',
    bladeEquipped:'सुसज्जित',
    locked:'लॉक',equip:'चुनें',
    designLab:'डिज़ाइन लैब (चयन लंबित)',
    designLabNote:'रचनाकार के अंतिम चयन की प्रतीक्षा में वैकल्पिक विचार। इनमें से कोई भी डिफ़ॉल्ट कहानी नहीं बदलता।',
    boundaryNoRecord:'सीमा 01: कोई रिकॉर्ड नहीं',
    veyraNotFound:'वेरा   /   कोई प्रविष्टि नहीं',
    veyraTag:'वेरा   /   सीमा 01',
    distress:'डिस्ट्रेस प्रसारण   /   निक्रिस वेल',
    timestampPre:'निक्रिस वेल   /   टाइमस्टैम्प जन्म से पहले का है',
    protect:'सुरक्षा',defeat:'हराएँ:',clearHostiles:'शत्रुओं को साफ़ करें',
    reflectFire:'टरेट फ़ायर परावर्तित करें',reachRing:'निकासी घेरे तक पहुँचें',
    scanArchive:'संग्रह स्कैन करें',returnOutside:'बाहर लौटें',returnCommand:'कमांड हॉल लौटें',
    enter:'प्रवेश करें',goOutside:'बाहर जाएँ',backOutside:'बाहर लौट आए',
    discover:'खोजें',talkTo:'बात करें:',scan:'स्कैन करें',leadGroup:'दल का नेतृत्व करें',interact:'उपयोग करें',
    localDir:'दिशा निर्देश',maxHpBonus:'+3 अधिकतम स्वास्थ्य',
    relic:'रेलिक',warden:'वार्डन',sentinel:'सेंटिनल',phase:'चरण',
    savingOff:'सेव उपलब्ध नहीं',
    armoryTitle:'फ़ील्ड शस्त्रागार',armoryTag:'निक्रिस   /   उपकरण',
    armoryTip:'कहानी आगे बढ़ने पर हथियार अनलॉक होते हैं। 1–6 कुंजियों से तुरंत बदलें (1=मुक्के, 6=साइडआर्म)।',
    mapTip:'नक़्शा',pauseTip:'रोकें',journalTip:'लॉग',
    cameraAria:'कैमरा',switchTo:'बदलें:',
    boardTip:'बोर्ड',
    moduleEquipped:'मॉड्यूल सुसज्जित',evidenceSaved:'सबूत सुरक्षित',relicLinked:'नल रेलिक जुड़ा',
    envoyDown:'दूत पराजित',escortLost:'दल घिर गया',gateLost:'गेट खो गया',missedExtract:'निकासी छूट गई',
    dodge:'डॉज',pulseBlade:'पल्स ब्लेड',reinforcedSuit:'सुदृढ़ सूट',fluxDrive:'फ़्लक्स ड्राइव',nullRelic:'नल रेलिक',
    muteToggle:'आवाज़ बदलें',fullscreen:'फ़ुलस्क्रीन',
    pauseMenu:'रोकें',logMenu:'मिशन लॉग',skipKey:'दृश्य छोड़ें',advanceKey:'आगे बढ़ें'
  }
}

export const stageHi:Record<string,{title:string;goal:string;verb?:string;tip?:string}>={
  promise:{title:'एक और दिन',goal:'बगीचे में लीना से मिलें',tip:'[up] [left] [down] [right] चलें   [act] बात/प्रवेश   [dash] डॉज   [map] नक़्शा'},
  rook:{title:'दो रिपोर्टें',goal:'चौक पर रूक से मिलें',tip:'सुनहरे चिह्न का पालन करें। नीले दरवाज़े और बैंगनी खोजें वैकल्पिक हैं।'},
  range:{title:'फ़ील्ड प्रशिक्षण',goal:'प्रैक्टिस रेंज साफ़ करें',tip:'मुक्कों से अभ्यास करें: [strike] 3-पंच कॉम्बो · [heavy] भारी वार · [dash] बचें'},
  trial:{title:'निकट रक्षा',goal:'प्रशिक्षण ड्रोन रोकें',tip:'गैर-घातक अभ्यास ड्रोन: [strike] से पैरी करें और [heavy] से ढाल तोड़ें।'},
  dispatch:{title:'फ़ील्ड किट',goal:'आइरिस रो के अंदर किट लें',verb:'किट लें',tip:'चौक से पश्चिम जाएँ। नीले दरवाज़े से अंदर जाकर नागरिक से बात करें।'},
  circuit:{title:'बचाव अभ्यास',goal:'तीनों डिस्ट्रेस सिग्नल तक पहुँचें',tip:'[act] से हर सिग्नल टैग करें। नक़्शे पर अपना रास्ता चुनें।'},
  hold:{title:'पुल निगरानी',goal:'क्रॉसिंग की रक्षा करें',tip:'नीले घेरे की रक्षा करें। ब्लेड से हमलावरों को पीछे धकेलें।'},
  scout:{title:'नदी किनारे सर्वेक्षण',goal:'दोनों वन चौकियाँ स्कैन करें',tip:'किसी भी क्रम में [act] से स्कैन करें। नक़्शे पर रास्ते देखें।'},
  ridge:{title:'ऊँची ज़मीन',goal:'चट्टानी पहरेदारों को हटाएँ',tip:'परावर्तन का अभ्यास करें। नारंगी शॉट से ठीक पहले [strike] दबाएँ।'},
  trail:{title:'नदी दौड़',goal:'अभ्यास बीकन ट्रैक करें',tip:'सुनहरे घेरे ट्रैकिंग स्टेशन हैं। लाल प्रभाव क्षेत्रों से दूर रहें।'},
  escort:{title:'फ़ील्ड अभ्यास',goal:'प्रशिक्षण इकाई को सुरक्षित ले जाएँ',tip:'इकाई के पास [act] दबाएँ। ड्रोन से बचाते हुए घेरे तक ले जाएँ।'},
  arena:{title:'परीक्षण मैदान',goal:'प्रशिक्षण वार्डन के साथ अभ्यास',tip:'नियंत्रित अभ्यास मुकाबला: नारंगी लेन से [dash] बचें और वार के बीच प्रहार करें।'},
  brief:{title:'चार दुनियाएँ',goal:'कमांड हॉल में रिपोर्ट करें',tip:'पश्चिम लौटें। चमकते दरवाज़े से [act] द्वारा कमांड हॉल में जाएँ।'},
  walk:{title:'खुली गश्त',goal:'छह स्थल और चार घर संग्रह खोजें',verb:'गश्त समाप्त करें',tip:'किसी भी क्रम में खोजें। हर खोज +3 अधिकतम स्वास्थ्य देती है।'},
  express:{title:'एक्सप्रेस मार्ग',goal:'कूरियर स्टॉप टैग करें',tip:'समय से पहले सभी आठ स्टॉप टैग करने के लिए तेज़ रास्ता चुनें।'},
  mirror:{title:'काउंटरफ़ायर',goal:'टरेट फ़ायर परावर्तित करें',tip:'टरेट सीधे वार झेलते हैं। ठीक पहले [strike] से शॉट लौटाएँ।'},
  lifeline:{title:'जीवन रेखा',goal:'इकाई को दक्षिणी किनारे ले जाएँ',tip:'नदी पार करते हुए इकाई को हमलों से बचाएँ।'},
  recon:{title:'वन सफ़ाई',goal:'वन चौकियाँ सुरक्षित करें',tip:'किसी भी क्रम में चौकियाँ साफ़ करें और हरी मरम्मत लें।'},
  overdrive:{title:'ओवरड्राइव',goal:'वार्डन को मात दें',tip:'किनारे के ड्रोन गिराएँ और शॉट्स के बीच लगातार हिलते रहें।'},
  quay:{title:'बंदरगाह लॉकडाउन',goal:'कार्गो डिपो सुरक्षित करें',tip:'कार्गो का कवर लें। [strike] से ढाल खोलें।'},
  lift:{title:'कार्गो लिफ़्ट',goal:'कार्गो बीकन बहाल करें'},
  witness:{title:'डॉक पर',goal:'फँसे हुए गवाह को खोजें'},
  extraction:{title:'सुरक्षित मार्ग',goal:'गवाह को बाहर ले जाएँ',tip:'उत्तरजीवी के पास रहें। नारंगी क्षेत्रों से बचते हुए घेरे तक पहुँचें।'},
  relay:{title:'कॉल से पहले',goal:'प्रोफ़ेसर सोल तक पहुँचें'},
  wreck:{title:'निशान',goal:'मलबे को स्कैन करें',tip:'किसी भी क्रम में तीनों स्थल [act] से स्कैन करें।'},
  technician:{title:'स्टेशन दल',goal:'तकनीशियन को सुरक्षित ले जाएँ'},
  array:{title:'नौ सेकंड',goal:'रिसीवर एरे की रक्षा करें',tip:'नीले घेरे से ड्रोन को दूर रखें।'},
  recording:{title:'असली सिग्नल',goal:'प्रोफ़ेसर सोल की रिकॉर्डिंग लें'},
  festival:{title:'सीमा 01',goal:'गेट पर सेरा से मिलें'},
  invasion:{title:'कोई सुरक्षित मार्ग नहीं',goal:'ट्रांज़िट स्टेशन तक पहुँचें'},
  north:{title:'आख़िरी समूह',goal:'फँसे हुए समूह को खोजें'},
  intercept:{title:'आख़िरी परिवहन',goal:'समूह को शटल तक पहुँचाएँ',tip:'गिरते मलबे से बचें और प्रस्थान से पहले नहर पार करें।'},
  vault:{title:'कोई पंजीकृत उत्पत्ति नहीं',goal:'रिसर्च वॉल्ट तक पहुँचें'},
  awakening:{title:'नल रेलिक',goal:'नल रेलिक सक्रिय करें',tip:'प्रिज़्म के पास जाकर रास्ता खोलने के लिए [burst] दबाएँ।'},
  departure:{title:'आपातकालीन जंप',goal:'रूक के शटल तक पहुँचें',tip:'हमलों से डॉज करें और रूक के पास [act] दबाएँ।'},
  debrief:{title:'क्वारंटीन',goal:'सबूतों की रिपोर्ट दें'},
  bond:{title:'सिंक्रोनाइज़्ड',goal:'स्कैन के बाद रूक से मिलें'},
  return:{title:'अब भी प्रतीक्षा में',goal:'लीना के पास लौटें'},
  alarm:{title:'बंदरगाह आपातकाल',goal:'प्रस्थान के लिए रूक से मिलें'},
  apron:{title:'बाहरी बंदरगाह',goal:'डॉक दल को सुरक्षित ले जाएँ'},
  gate:{title:'गेट थामे रखो',goal:'शटल 1 / 3 की रक्षा करें',tip:'नीले घेरे की रक्षा करें। आपात ख़तरों पर [burst] प्रयोग करें।'},
  engines:{title:'शटल ऊर्जा',goal:'लॉन्च ऊर्जा बहाल करें'},
  launch:{title:'आसमान साफ़ करो',goal:'शटल 2 / 3 की रक्षा करें',tip:'हमले परावर्तित करें। इलाज के लिए सप्लाई क्रेट तोड़ें।'},
  crossing:{title:'अंतिम बोर्डिंग',goal:'आख़िरी समूह को बाहर निकालें'},
  last:{title:'अंतिम पड़ाव',goal:'शटल 3 / 3 की रक्षा करें'},
  sentinel:{title:'सेंटिनल',goal:'शटल की रक्षा करें',tip:'चार्ज से डॉज करें, फ़ैन लौटाएँ और सुनहरी ढाल गिरते ही वार करें।'},
  chart:{title:'चार सीमाएँ',goal:'वेधशाला का नक़्शा देखें',verb:'नक़्शा देखें'},
  logs:{title:'सीमा 01',goal:'ट्रांज़िट लॉग जाँचें',verb:'लॉग पढ़ें'},
  signal:{title:'डिस्ट्रेस प्रसारण',goal:'रिकॉर्डिंग सुनें',verb:'रिकॉर्डिंग चलाएँ'}
}

export const landmarkHi:Record<string,string>={
  'West orchard':'पश्चिमी बाग़','Star terrace':'स्टार टेरेस','Old jetty':'पुरानी जेटी',
  'Glasswood':'ग्लासवुड','South overlook':'दक्षिणी झरोखा','River shrine':'नदी मंदिर',
  'Market terrace':'बाज़ार झरोखा','Cascade park':'झरना उद्यान',
  'Sunmeadow mill':'सनमेडो पवनचक्की','Glass conservatory':'काँच उद्यान','East cliff vista':'पूर्वी झरोखा',
  'Artisan court':'शिल्पकार चौक','Cliffside bell':'चट्टानी घंटी','Riverbend garden':'नदी मोड़ उद्यान',
  'Vale Estate archive':'वेल एस्टेट संग्रह','Iris Row archive':'आइरिस रो संग्रह',
  'Lantern House archive':'लैंटर्न हाउस संग्रह','South Lodge archive':'साउथ लॉज संग्रह',
  'Dry dock':'ड्राई डॉक','Crane tower':'क्रेन टावर','Cryo array':'क्रायो एरे',
  'East gantry':'पूर्वी गैन्ट्री','Fuel wharf':'ईंधन घाट','Lower slipway':'निचला स्लिपवे',
  'Signal pier':'सिग्नल घाट','Freight plaza':'माल चौक','Outer seawall':'बाहरी समुद्री दीवार',
  'Deep receiver':'डीप रिसीवर','Outer terrace':'बाहरी छत','Festival bell':'उत्सव घंटी',
  'Landing apron':'लैंडिंग एप्रन','Service dock':'सर्विस डॉक'
}

export const weaponSlotNames={
  en:{fists:'Fists',sidearm:'Envoy Sidearm',pulse:'Pulse Blade',sabre:'Vane Sabre',tonfa:'Rift Tonfas',pike:'Lumen Pike'},
  hi:{fists:'मुक्के',sidearm:'दूत साइडआर्म',pulse:'पल्स ब्लेड',sabre:'वेन सेबर',tonfa:'रिफ़्ट टॉन्फ़ास',pike:'ल्यूमेन पाइक'}
}

export const weaponLockHint={
  en:{fists:'',pulse:'Unlocks with Field Kit (Iris Row)',sabre:'Unlocks after Training Warden sparring',tonfa:'Unlocks during Neris defense',sidearm:'Unlocks after Neris witness rescue',pike:'Unlocks after Thalos recording'},
  hi:{fists:'',pulse:'फ़ील्ड किट (आइरिस रो) मिलने पर अनलॉक',sabre:'प्रशिक्षण वार्डन अभ्यास के बाद अनलॉक',tonfa:'नेरिस रक्षा के दौरान अनलॉक',sidearm:'नेरिस गवाह बचाव के बाद अनलॉक',pike:'थालोस रिकॉर्डिंग के बाद अनलॉक'}
}

// CORRECTED per creator confirmation (29 Dec 2026):
// Borrowed Future & Cost of Victory are favored concepts; Echo Combat remains a draft.
export const creativeOptions=[
  {id:'borrowed',favored:true,en:'Borrowed Future (Favored concept)',hi:'उधार भविष्य (पसंदीदा विचार)',
   descEn:'Brief preview of an enemy attack with subtle world consequences.',
   descHi:'शत्रु के हमले की संक्षिप्त झलक, सूक्ष्म विश्व परिणामों के साथ।'},
  {id:'cost',favored:true,en:'Cost of Victory (Favored concept)',hi:'जीत की क़ीमत (पसंदीदा विचार)',
   descEn:'Boss-tier power gained at an emotional/memory trade-off.',
   descHi:'स्मृति या भावनात्मक क़ीमत के बदले बॉस स्तर की शक्ति।'},
  {id:'echo',favored:false,en:'Echo Combat (Draft)',hi:'इको कॉम्बैट (ड्राफ़्ट)',
   descEn:'A brief translucent echo reproduces your recent actions.',
   descHi:'एक क्षणिक पारदर्शी प्रतिध्वनि आपकी हालिया हरकतों को दोहराती है।'},
  {id:'remembers',favored:false,en:'World Remembers (Draft)',hi:'विश्व याद रखता है (ड्राफ़्ट)',
   descEn:'Decisions subtly shift NPC lines and town details over time.',
   descHi:'आपके फ़ैसलों से समय के साथ NPC संवाद और शहर के विवरण बदलते हैं।'},
  {id:'living',favored:false,en:'Living Battlefield (Draft)',hi:'जीवंत युद्धक्षेत्र (ड्राफ़्ट)',
   descEn:'Persistent battle marks and changed props remain after fights.',
   descHi:'लड़ाई के बाद मैदान में स्थायी चिह्न और बदले हुए दृश्य बने रहते हैं।'}
]

export const t=(lang:Lang)=>uiStrings[lang]
export const locSpeaker=(lang:Lang,name:string)=>lang==='hi'?(speakerHi[name]||name):name
export const locRegion=(lang:Lang,r:Region)=>lang==='hi'?(regionHi[r]||r):(r==='port'?'Aven · Outer port':r[0].toUpperCase()+r.slice(1))
export const locRoom=(lang:Lang,r:string)=>lang==='hi'?(roomHi[r]||r):r
export const locMedal=(lang:Lang,m:string)=>lang==='hi'?(medalHi[m]||m):m
export const locRecord=(lang:Lang,v:string)=>lang==='hi'?(recordHi[v]||v):v
export const locLandmark=(lang:Lang,l:string)=>lang==='hi'?(landmarkHi[l]||l):l
export const locAction=(lang:Lang,a:Action,enFallback:string)=>lang==='hi'?(actionHi[a]||enFallback):enFallback
export const locView=(lang:Lang,v:View,enFallback:string)=>lang==='hi'?(viewHi[v]||enFallback):enFallback
export function locStage(lang:Lang,id:string,fallback:{title:string;goal:string;verb?:string;tip?:string}){
  if(lang!=='hi')return fallback
  const h=stageHi[id]
  return h?{title:h.title,goal:h.goal,verb:h.verb??fallback.verb,tip:h.tip??fallback.tip}:fallback
}
export function locReason(lang:Lang,reason:string){
  if(lang!=='hi')return reason
  if(reason==='Envoy down')return uiStrings.hi.envoyDown
  if(reason==='Escort overwhelmed')return uiStrings.hi.escortLost
  if(reason==='Gate lost')return uiStrings.hi.gateLost
  if(reason==='Missed extraction')return uiStrings.hi.missedExtract
  return reason
}
const stallCards:Record<string,Record<Lang,string>>={
  plum:{en:'Orchard fruit · Follow the western path to the orchard',hi:'ताज़े फल · पश्चिम का रास्ता बाग तक जाता है'},
  amber:{en:'Bread basket · Cliff Bakery lies south of Market Hall',hi:'रोटी की टोकरी · क्लिफ़ बेकरी बाज़ार भवन के दक्षिण में है'},
  teal:{en:'River fruit · Six bridges cross the gorge',hi:'नदी किनारे के फल · घाटी पर छह पुल हैं'},
  rose:{en:'Cut flowers · Look for three planters near the estate',hi:'ताज़े फूल · हवेली के पास तीन गमले खोजें'},
  violet:{en:'Ribbon stall · Check the board inside Market Hall',hi:'रिबन की दुकान · बाज़ार भवन के अंदर सूचना पट्ट देखें'}
}
export function locNotice(lang:Lang,notice:string){
  if(notice?.startsWith('stall.'))return stallCards[notice.slice(6)]?.[lang]||''
  if(lang!=='hi'||!notice)return notice
  if(notice==='Checkpoint restored')return uiStrings.hi.checkpointRestored
  if(notice==='Evidence archived')return uiStrings.hi.evidenceSaved
  if(notice==='Module equipped')return uiStrings.hi.moduleEquipped
  if(notice==='Null Relic linked')return uiStrings.hi.relicLinked
  if(notice==='Back outside')return uiStrings.hi.backOutside
  if(notice.startsWith('◆ '))return '◆ '+locMedal('hi',notice.slice(2))
  if(notice.endsWith(' · +3 max health'))return locLandmark('hi',notice.slice(0,-16))+' · '+uiStrings.hi.maxHpBonus
  if(notice.startsWith('Local directions · '))return uiStrings.hi.localDir
  if(notice.startsWith('Plant watered · '))return 'पौधे को पानी दिया · '+notice.slice(16)
  if(notice==='Garden watered · +2 max health')return 'बगीचा हरा-भरा हुआ · +2 अधिकतम स्वास्थ्य'
  if(notice==='Parcel collected · Deliver to Tala or Bram')return 'पार्सल लिया · ताला या ब्राम को दें'
  if(notice==='Parcel delivered · +3 max health')return 'पार्सल पहुँचाया · +3 अधिकतम स्वास्थ्य'
  if(notice==='Observation logged · +2 max health')return uiStrings.hi.obsReward
  if(notice==='Note logged: estate-seal')return 'दूत की मुहर दर्ज · +15 ऊर्जा'
  if(notice==='Note logged: bakery-ledger')return 'बेकरी बहीखाता दर्ज · +15 ऊर्जा'
  if(notice==='Note logged: market-board')return 'बाज़ार सूचना दर्ज · +15 ऊर्जा'
  if(notice==='Note logged: courier-board')return 'डाक सूची दर्ज · +15 ऊर्जा'
  if(notice.startsWith('Note logged: '))return 'टिप्पणी दर्ज · +15 ऊर्जा'
  for(const k of Object.keys(weaponSlotNames.en) as (keyof typeof weaponSlotNames.en)[]){
    if(notice===weaponSlotNames.en[k])return weaponSlotNames.hi[k]
  }
  return locRoom('hi',notice)
}
export function locFocus(lang:Lang,action:string,label:string){
  if(lang!=='hi')return label
  const s=uiStrings.hi
  if(action==='water')return 'पौधे को पानी दें'
  if(action==='browse')return 'दुकान देखें'
  if(action==='parcel-pick')return 'पार्सल उठाएँ'
  if(action==='parcel-deliver')return 'पार्सल दें: '+locSpeaker('hi',label.slice(18))
  if(action==='observe')return 'आकाश देखें'
  if(action==='watchtower')return 'बीकन जाँचें'
  if(action==='inspect'){
    if(label==='Inspect envoy seal')return 'दूत की मुहर देखें'
    if(label==='Check hearth ledger')return 'बेकरी बहीखाता देखें'
    if(label==='Read market notice')return 'बाज़ार सूचना पढ़ें'
    if(label==='Check dispatch log')return 'डाक सूची देखें'
  }
  if(action==='exit')return s.goOutside
  if(action==='stair'){
    if(label==='Up to Floor 2')return 'तल 2 पर जाएँ'
    if(label==='Up to Floor 3')return 'तल 3 पर जाएँ'
    if(label==='Down to Floor 1')return 'तल 1 पर जाएँ'
    if(label==='Down to Floor 2')return 'तल 2 पर जाएँ'
    return label
  }
  if(action==='door')return s.enter+' '+locRoom('hi',label.slice(6))
  if(action==='find')return s.discover+' '+locLandmark('hi',label.slice(9))
  if(action==='npc')return s.talkTo+' '+locSpeaker('hi',label.slice(8))
  if(label==='Scan')return s.scan
  if(label==='Lead group')return s.leadGroup
  if(label==='Interact')return s.interact
  if(label.startsWith('Talk to '))return s.talkTo+' '+locSpeaker('hi',label.slice(8))
  return label
}
