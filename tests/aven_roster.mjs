import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {createServer} from 'vite'
import {chromium} from 'playwright-core'

const outDir=process.env.OG_ROSTER_OUT||'qa-output/aven-expand-20261230/roster'
const out=resolve(outDir)
mkdirSync(out,{recursive:true})
const html=`<!doctype html><meta charset="utf-8"><style>
body{margin:0;padding:24px;background:#141224;color:#f5eee1;font:600 14px/1.3 system-ui}
h1{font-size:20px;margin:0 0 16px;color:#ffcc79}
.grid{display:grid;grid-template-columns:repeat(5,1fr);gap:14px}
.card{background:#1e1a33;border:1px solid #4e4570;padding:12px;text-align:center}
.row{display:flex;justify-content:center;align-items:end;gap:10px;margin-bottom:8px}
canvas{image-rendering:pixelated;background:#26213d;border:1px solid #3f365c}
canvas.spr{width:80px;height:82px;background:#3a4332}
canvas.prt{width:64px;height:64px}
small{display:block;color:#a89fc4;font-weight:500;margin-top:2px}
</style><h1>OG · Aven Character &amp; Neighborhood Roster (2D Portraits + Sprites)</h1>
<div class="grid" id="grid"></div>
<script type="module">
import {portrait,walker} from '/src/actors.ts'
import {locSpeaker} from '/src/i18n.ts'
const cast=[
  'NICRIS','Lina','Jan','Rook','Ivara',
  'Tala','Bram','Nera','Vey','Resident',
  'Miller','Gardener','Innkeeper','Carpenter','Guard',
  'Artisan','Florist','Porter','Scholar','Ranger'
]
const grid=document.getElementById('grid')
for(const name of cast){
  const card=document.createElement('div');card.className='card'
  const row=document.createElement('div');row.className='row'
  const prt=document.createElement('canvas');prt.width=64;prt.height=64;prt.className='prt'
  portrait(prt,name,name==='NICRIS'?'determined':'warm')
  const spr=document.createElement('canvas');spr.width=80;spr.height=82;spr.className='spr'
  const ctx=spr.getContext('2d');ctx.imageSmoothingEnabled=false
  walker(ctx,name,40,68,Math.PI/2,0.2)
  row.append(prt,spr);card.append(row)
  const label=document.createElement('div');label.textContent=name
  const hi=document.createElement('small');hi.textContent=locSpeaker('hi',name)
  card.append(label,hi);grid.append(card)
}
window.__rosterReady=true
</script>`
const htmlPath=join(out,'index.html')
writeFileSync(htmlPath,html)
const server=await createServer({
  root:process.cwd(),
  server:{host:'127.0.0.1',port:46179,open:false},
  configFile:false
})
await server.listen()
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
try{
  const page=await browser.newPage({viewport:{width:1280,height:920}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(server.resolvedUrls.local[0]+outDir.replace(/\\/g,'/')+'/index.html')
  await page.waitForFunction(()=>window.__rosterReady===true,null,{timeout:10000})
  await page.waitForTimeout(250)
  await page.screenshot({path:join(out,process.env.OG_ROSTER_FILE||'character-roster.png'),fullPage:true})
  if(errors.length)throw Error(errors.join('\n'))
  console.log('ROSTER SAVED',join(out,process.env.OG_ROSTER_FILE||'character-roster.png'))
}finally{await browser.close();await server.close()}
