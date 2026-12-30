import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
import {speakerHi} from '../src/i18n.ts'

const out=process.env.OG_ROSTER_OUT||'qa-output/pass2-20261230/after'
mkdirSync(out,{recursive:true})
const URL=process.env.URL||'http://127.0.0.1:46151/'
const names=[
  'NICRIS','Lina','Jan','Rook','Ivara',
  'Tala','Bram','Nera','Vey','Resident',
  'Miller','Gardener','Innkeeper','Carpenter','Guard',
  'Artisan','Florist','Porter','Scholar','Ranger'
]

const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
const page=await browser.newPage({viewport:{width:1280,height:720}})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
await page.goto(URL+'?qa=1')
await page.evaluate(()=>localStorage.setItem('og.district.2.settings',JSON.stringify({camera:'retro3d',muted:true,lang:'en'})))
await page.reload()
await page.locator('[data-do=start]').click()
await page.waitForFunction(()=>['talk','play'].includes(window.ogRead?.mode))
const rawDataUrl=await page.evaluate(n=>window.ogRenderLineup3D(n),names)

// Overlay crisp EN/HI labels via an offscreen 2D canvas in the same page
const labeled=await page.evaluate(async ({url,names,hi})=>{
  const img=new Image();img.src=url;await img.decode()
  const c=document.createElement('canvas');c.width=1280;c.height=700
  const x=c.getContext('2d')
  x.fillStyle='#131022';x.fillRect(0,0,1280,700)
  x.fillStyle='#eac88f';x.font='bold 20px sans-serif';x.textAlign='left'
  x.fillText('OG · Pass 2 · 3D Voxel Character Rig Lineup (Production WebGL emitNpc)',20,34)
  x.drawImage(img,0,50,1280,640)
  const cw=1280/5,ch=640/4
  x.strokeStyle='#352e52';x.lineWidth=1
  for(let i=0;i<names.length;i++){
    const col=i%5,row=Math.floor(i/5)
    const bx=col*cw,by=50+row*ch
    x.strokeRect(bx+.5,by+.5,cw-1,ch-1)
    x.fillStyle='#f6f0e4';x.font='bold 13px sans-serif';x.textAlign='center'
    x.fillText(names[i]+' · '+(hi[names[i]]||names[i]),bx+cw/2,by+ch-8)
  }
  return c.toDataURL('image/png')
},{url:rawDataUrl,names,hi:speakerHi})

const b64=labeled.replace(/^data:image\/png;base64,/,'')
writeFileSync(out+'/roster-3d.png',Buffer.from(b64,'base64'))
console.log('ROSTER 3D SAVED',out+'/roster-3d.png','errors',errors.length)
await browser.close()
if(errors.length)throw new Error(errors.join('; '))
