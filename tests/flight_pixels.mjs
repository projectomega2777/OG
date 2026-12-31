// Check the actual 1280 x 720 browser captures, independently of QA telemetry.
import {readFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const root=(process.env.OG_EVIDENCE||'qa-output/flight-20261231')+'/',tag=process.env.TAG||'after'
const {bundle,poses}=JSON.parse(readFileSync(root+tag+'/views.json','utf8'))
const log=readFileSync(root+'before/views.log','utf8')
const metrics=[]
function scan(name){
  const buf=execFileSync('ffmpeg',['-loglevel','error','-i',root+name+'.png','-vframes','1','-f','rawvideo','-pix_fmt','rgb24','-'],{maxBuffer:4e6})
  assert.equal(buf.length,1280*720*3)
  let seam=0,detail=0,edge=0,strip=0,rowChanges=0
  for(let y=65;y<344;y++){
    // Exclude the FPP lock notice at (386,130)..(894,171), including its outline.
    if(name.includes('relay-')&&y>=128&&y<=174)continue
    let row=0,run=0,prev=0
    for(let x=310;x<700;x++){
      const i=(1280*y+x)*3+1
      // A flat horizon discontinuity has a continuous, same-direction step.
      // Track all changed pixels too, including unrelated cloud edges.
      const delta=buf[i]-buf[i-3840]
      if(Math.abs(delta)>=12){
        row++
        run=Math.abs(delta-prev)<=1?run+1:1
        seam=Math.max(seam,run)
      }else run=0
      prev=delta
      if(y>255&&Math.abs(buf[i]-buf[i-6])>=2)detail++
    }
    rowChanges=Math.max(rowChanges,row)
  }
  for(let y=90;y<445;y++)for(let x=700;x<975;x++){
    const i=(1280*y+x)*3
    const r=buf[i],g=buf[i+1],b=buf[i+2]
    if(r>226&&g>230&&b>245)edge++
    if(r<140&&g>215&&b>206)strip++
  }
  return {seam,rowChanges,detail,edge,strip}
}
assert.equal(poses.length,20)
for(const p of poses){
  assert.match(p.label,/First-Person/)
  assert.equal(p.label.includes('🔒'),p.id.startsWith('relay'))
  assert.ok(log.includes([p.id,...p.spawn,p.pitch,'first pulse'].join(' ')),p.id)
  const a=scan('before/'+p.id),b=scan(tag+'/'+p.id)
  const row={pose:p.id,before:a,after:b}
  metrics.push(row);console.log(JSON.stringify(row))
  if(p.id.endsWith('-up')){
    if(p.id==='lift-classic-up')assert.equal(a.seam,390,'reproduce full-width baseline seam')
    assert.ok(b.seam<60&&b.detail>300,'continuous upper sky '+p.id)
    assert.ok(b.detail>a.detail,'sky variation '+p.id)
  }
  assert.ok(b.edge>1000&&b.strip>500,'visible blade '+p.id)
}
writeFileSync(root+tag+'/pixels.json',JSON.stringify({bundle,metrics},null,2))
console.log('PASS matched poses, FPP labels, sky and blade')
