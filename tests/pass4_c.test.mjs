import test from 'node:test'
import assert from 'node:assert/strict'
import {defaults,preferences} from '../src/save.ts'
import {uiStrings} from '../src/i18n.ts'
import {buildTextureBank} from '../src/textures3d.ts'

// Lightweight stub canvas/context to exercise deterministic texture bank creation in Node.
function installCanvasStub(){
  const makeCtx=(w,h)=>{
    let bytes=new Uint8ClampedArray(w*h*4)
    const noop=()=>{}
    const grad=()=>({addColorStop:noop})
    const ctx={
      canvas:{width:w,height:h,getContext:()=>ctx},
      fillStyle:'rgba(0,0,0,1)',strokeStyle:'#000',lineWidth:1,globalAlpha:1,imageSmoothingEnabled:false,
      clearRect:()=>{bytes.fill(0)},
      fillRect:(x,y)=>{
        const s=String(ctx.fillStyle)
        let hsh=0
        for(let i=0;i<s.length;i++)hsh=(Math.imul(hsh,31)+s.charCodeAt(i))|0
        const idx=((Math.abs(Math.floor(x))+Math.abs(Math.floor(y))*w)%(w*h))*4
        bytes[idx]=(hsh>>>16)&255;bytes[idx+1]=(hsh>>>8)&255;bytes[idx+2]=hsh&255;bytes[idx+3]=255
      },
      createImageData:(iw,ih)=>({data:new Uint8ClampedArray(iw*ih*4),width:iw,height:ih}),
      putImageData:img=>{bytes=img.data},
      getImageData:()=>({data:bytes,width:w,height:h}),
      createLinearGradient:grad,createRadialGradient:grad,
      save:noop,restore:noop,translate:noop,rotate:noop,scale:noop,drawImage:noop,
      beginPath:noop,closePath:noop,moveTo:noop,lineTo:noop,quadraticCurveTo:noop,
      arc:noop,ellipse:noop,roundRect:noop,stroke:noop,strokeRect:noop,fill:noop
    }
    return ctx
  }
  const prev=globalThis.document
  globalThis.document={
    createElement:tag=>{
      if(tag!=='canvas')return {}
      return {
        width:64,height:64,_ctx:null,
        getContext(){if(!this._ctx)this._ctx=makeCtx(this.width,this.height);return this._ctx}
      }
    }
  }
  return ()=>{if(prev===undefined)delete globalThis.document;else globalThis.document=prev}
}

test('texPack3d defaults to classic, persists valid values, and falls back safely',()=>{
  assert.equal(defaults.texPack3d,'classic')
  assert.equal(preferences({}).texPack3d,'classic')
  assert.equal(preferences({texPack3d:'realistic'}).texPack3d,'realistic')
  assert.equal(preferences({texPack3d:'classic'}).texPack3d,'classic')
  assert.equal(preferences({texPack3d:'ultra-fake'}).texPack3d,'classic')
  assert.equal(uiStrings.en.texPack3d,'3D texture pack')
  assert.equal(uiStrings.hi.texPack3d,'3D टेक्सचर पैक')
  assert.equal(uiStrings.en.texPackLevels.realistic,'Realistic')
  assert.equal(uiStrings.hi.texPackLevels.realistic,'रियलिस्टिक')
})

test('Classic and Realistic texture banks produce all 40 TexKeys at power-of-two sizes',()=>{
  const restore=installCanvasStub()
  try{
    const classic=buildTextureBank('aven','classic',2)
    const keys=Object.keys(classic)
    assert.equal(keys.length,40)
    for(const q of [0,1,2]){
      const real=buildTextureBank('aven','realistic',q)
      assert.deepEqual(Object.keys(real).sort(),keys.sort())
      for(const k of keys){
        const c=real[k]
        assert.ok(c.width>=64&&c.width<=512,`unexpected width ${k} q=${q}: ${c.width}`)
        assert.equal(c.width,c.height,`non-square ${k}`)
        // Must be power-of-two for WebGL 1 generateMipmap()
        assert.equal(c.width&(c.width-1),0,`non-PoT ${k}: ${c.width}`)
      }
      assert.equal(real.cobble.width,q===0?128:q===1?256:512)
      assert.equal(real.grass.width,q===0?128:q===1?256:512)
      assert.equal(real.ashlar.width,q===0?128:q===1?256:512)
    }
    const realHi=buildTextureBank('aven','realistic',2)
    const cData=classic.cobble.getContext().getImageData().data
    const rData=realHi.cobble.getContext().getImageData().data
    assert.notEqual(cData.length,rData.length)
    for(const reg of ['neris','thalos','veyra','port']){
      const bank=buildTextureBank(reg,'realistic',1)
      assert.equal(Object.keys(bank).length,40)
    }
  }finally{restore()}
})
