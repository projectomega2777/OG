import {readFileSync,writeFileSync,readdirSync,existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {outside} from '../src/world.ts'

const folder='qa-output/realistic-20261231/'
const load=p=>readFileSync(folder+p,'utf8')
const json=p=>JSON.parse(load(p))
function poses(...names){
  return new Map(names.flatMap(name=>load(name+'.log').split(/\r?\n/).flatMap(line=>{
    const m=line.match(/^PASS \d+ (?:aven|neris|veyra) (.+?) (\{.+\}) (\w+)$/)
    return m?[[m[1],[JSON.parse(m[2]),m[3]]]]:[]
  })))
}
const report={build:readdirSync('dist/assets').find(s=>s.endsWith('.js')),doors:[],bosses:[],videos:[],images:[]}
const before=poses(...['before','before-veyra'].filter(p=>existsSync(folder+p+'.log')))
const after=poses(...['doors','doors-rest','doors-extra'].filter(p=>existsSync(folder+p+'.log')))
for(const region of ['aven','neris','veyra']){
  for(const {label} of outside(region).props.filter(o=>o.kind==='house')){
    assert(before.has(label),label)
    assert.deepEqual(after.get(label),before.get(label),label)
    const slug=label.toLowerCase().replaceAll(' ','-')
    for(const file of ['before/'+slug,'doors/'+slug,'doors/'+slug+'-room'])assert(existsSync(folder+file+'.png'),file)
    report.doors.push({label,region,pose:after.get(label)})
  }
}
assert.equal(report.doors.length,28)
for(const b of ['warden','sentinel']){
  const data=json('combat/'+b+'-realistic.json')
  const base=json('combat/'+b+'-classic.json')
  assert.deepEqual(data.snaps,base.snaps)
  assert.equal(Object.keys(data.snaps).length,3)
  assert.equal(data.events.at(-1).counts.bossShift,2)
  for(const [phase,[frame,pose]] of Object.entries(data.snaps))report.bosses.push({b,phase,frame,pose})
}
report.classicComparison={}
for(const image of readdirSync(folder+'views').filter(f=>f.endsWith('-classic.png'))){
  const old=folder+'baseline-scenes/'+image
  if(existsSync(old))report.classicComparison[image]=readFileSync(old).equals(readFileSync(folder+'views/'+image))
}
const state=json('toggle/state.json')
assert.deepEqual(state.map(s=>s.pack),['classic','realistic','classic'])
assert.deepEqual(state[0].checkpoint,state[1].checkpoint)
assert.deepEqual(state[0].checkpoint,state[2].checkpoint)
const miss=json('combat/miss-realistic.json').events
assert(miss.some(x=>x.pose==='strike')&&miss.every(x=>!x.hit))
assert(json('combat/light-realistic.json').events.some(x=>x.hit?.kind==='light'&&!x.counts.parry))
assert(json('combat/trial-realistic.json').events.some(x=>x.hit?.kind==='parry'))
for(const file of readdirSync(folder+'combat').filter(f=>f.endsWith('.mp4'))){
  const media=JSON.parse(execFileSync('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=width,height,nb_frames,duration,codec_name','-of','json',folder+'combat/'+file])).streams[0]
  assert(Number(media.nb_frames)>20,file)
  const bytes=readFileSync(folder+'combat/'+file)
  report.videos.push({file,...media,digest:createHash('sha256').update(bytes).digest('hex')})
}
assert.equal(report.videos.length,11)
assert.equal(new Set(report.videos.map(x=>x.digest)).size,11)
const html=load('review.html')
assert(!html.includes('Pending capture'))
for(const [,file] of html.matchAll(/src="([^"]+\.png)"/g)){
  const data=readFileSync(folder+file)
  assert(data.length>10000,file)
  assert.equal(data.readUInt32BE(16),1280)
  const height=data.readUInt32BE(20)
  assert([640,720].includes(height))
  report.images.push({file,height,bytes:data.length})
}
assert.equal(new Set(report.images.map(x=>x.file)).size,140)
writeFileSync(folder+'audit.json',JSON.stringify(report,null,2))
console.log(report.build,new Set(report.images.map(x=>x.file)).size,'unique images',report.videos.length,'distinct clips',report.doors.length,'matched doors',report.bosses.length,'matched phases')
