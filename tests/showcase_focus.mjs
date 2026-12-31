import {cpSync,writeFileSync,existsSync} from 'node:fs'
import {defaults,fresh} from '../src/save.ts'
import {allPlayableReality} from '../src/reality.ts'
const root='qa-output/showcase-20261231/',dir=root+'focus/'
if(!existsSync(dir))cpSync(root+'build',dir,{recursive:true})
const settings={...defaults,muted:true,camera:'retro3d',persp3d:'first',autoFollow3d:true}
const save={...fresh(),stage:'witness',spawn:[760,960],location:'aven',visited:['aven','neris'],reality:allPlayableReality()}
writeFileSync(dir+'focus.html',`<!doctype html><meta charset="utf-8"><title>OG · Focus check</title>
<style>body{color:#e2ecff;background:#0a0c15;font:16px/1.4 system-ui;margin:auto;max-width:1150px;padding:15px}strong{color:#80e2dc}iframe{width:100%;height:min(70vh,630px);border:0}</style>
<p><strong>OG · Aven</strong> &nbsp; Click Continue. Hold Shift + S, press Alt+Tab, then release both while outside Chrome. Return, resume and leave the keys alone for two seconds.</p>
<p id="out">Waiting for gameplay</p><iframe title="OG"></iframe><script>
if(!localStorage.getItem('og.district.2.run')){
 localStorage.setItem('og.district.2.settings',JSON.stringify(${JSON.stringify(settings)}))
 localStorage.setItem('og.district.2.run',JSON.stringify(${JSON.stringify(save)}))
}
const frame=document.querySelector('iframe'),out=document.querySelector('#out')
let switchAt=0,prev,time,done=false
window.addEventListener('blur',()=>{if(frame.contentWindow.ogRead?.mode==='play'){switchAt++;prev=null;done=false}})
document.addEventListener('visibilitychange',()=>{if(document.hidden){switchAt++;prev=null;done=false}})
frame.src='/?qa=1'
setInterval(()=>{
 const s=frame.contentWindow.ogRead
 if(!s||!s.p||done)return
 if(s.mode!=='play'){prev=null;out.textContent='Paused · resume with Escape';return}
 if(!switchAt){out.textContent='Ready · hold Shift + S and switch applications';return}
 if(!prev){time=performance.now();prev=s.p}
 const d=Math.hypot(s.p.x-prev.x,s.p.y-prev.y)
 done=performance.now()-time>=2000
 out.textContent=(done?'Measured':'Checking')+' · '+d.toFixed(3)+' world units moved after focus returned'
},40)
</script>`)
