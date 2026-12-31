// Pure audio cue definitions & material footstep mapping (Vite-independent so Node tests import directly).
export const audioEffects:Record<string,[number,number,number,number,OscillatorType?]>={
  burn:[68,293,.66,.18,'sawtooth'],
  brace:[2400,126,.48,.18,'sine'],
  hull:[172,23,.39,.32,'square'],
  incoming:[270,75,.35,.08,'triangle'],
  impact:[120,26,.26,.26,'triangle'],
  fire:[680,111,.085,.12,'square'],
  dash:[450,50,.18,.2,'triangle'],
  blade:[920,80,.16,.18,'triangle'],
  bladeHeavy:[1180,68,.24,.24,'sawtooth'],
  parry:[1480,2240,.22,.22,'sine'],
  clang:[520,240,.11,.15,'square'],
  get:[640,1130,.1,.12,'triangle'],
  hurt:[158,31,.22,.32,'triangle'],
  break:[220,33,.21,.28,'triangle'],
  burst:[345,23,.55,.47,'sawtooth'],
  ui:[500,702,.055,.1,'triangle'],
  zoom:[280,440,.14,.10,'sine'],
  warp:[180,760,.65,.22,'sawtooth'],
  arrive:[440,880,.28,.18,'sine'],
  step:[140,70,.04,.04,'triangle'],
  stepStone:[210,95,.035,.04,'triangle'],
  stepGrass:[130,68,.045,.035,'sine'],
  stepWood:[185,82,.042,.045,'triangle'],
  stepMetal:[320,120,.038,.042,'square'],
  sprintStep:[240,98,.032,.05,'triangle'],
  punchHit:[165,42,.11,.22,'triangle'],
  punchHeavy:[130,28,.18,.28,'sawtooth'],
  punchMiss:[340,150,.06,.07,'sine'],
  swordMiss:[760,240,.08,.07,'triangle'],
  land:[145,48,.09,.14,'triangle'],
  fall:[220,44,.32,.22,'triangle'],
  defeat:[190,34,.55,.26,'sawtooth'],
  bossPhase:[260,48,.52,.30,'sawtooth'],
  water:[480,1040,.20,.14,'sine'],
  parcel:[360,640,.14,.14,'triangle'],
  inspect:[580,860,.14,.10,'sine'],
  fracture:[520,62,.58,.30,'sawtooth'],
  breakHit:[1380,180,.26,.28,'sawtooth']
}
export const audioCueList=Object.keys(audioEffects)
export const expectedMusicCues=['aven_peace','transit_mystery','combat_tension','boss_encounter','cliffhanger_end'] as const
export function audioSurfaceFor(region:string,room:string):'wood'|'metal'|'stone'|'grass'{
  if(room){
    if(room==='Command'||room==='Observatory'||room==='Watchtower'||room.endsWith('F2')||room.endsWith('F3')
      ||['Fuel Depot','Rail Dispatch','Customs House','Sea Watch','Dock office'].includes(room))return 'metal'
    return 'wood'
  }
  if(region==='neris'||region==='port')return 'metal'
  if(region==='thalos')return 'stone'
  return 'grass'
}
