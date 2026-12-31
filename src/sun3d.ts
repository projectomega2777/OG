import {lookAtMat4,mulMat4,norm3,type Vec3} from './math3d.ts'

// A single light-space target, shared by architecture, alpha-cut foliage and
// moving rigs. Pack depth into RG so WebGL 1 needs no depth-texture extension.
export const sunVertex=`
attribute vec3 aPos;
attribute vec2 aUv;
uniform mat4 uViewProj;
varying vec2 vUv;
void main(){vUv=aUv;gl_Position=uViewProj*vec4(aPos,1.0);}`
export const sunFragment=`
precision highp float;
uniform sampler2D uTex;
uniform float uCut;
varying vec2 vUv;
void main(){
  if(uCut>.5 && texture2D(uTex,vUv).a<.5)discard;
  float z=gl_FragCoord.z*255.;
  gl_FragColor=vec4(floor(z)/255.,fract(z),0.,1.);
}`
export const sunlight=`
uniform sampler2D uDepth;
uniform highp mat4 uLight;
uniform float uPixel;
float compareSun(vec2 uv,float z){
  vec2 rg=texture2D(uDepth,uv).rg;
  return smoothstep(.0001,.0011,z-rg.x-rg.y/255.);
}
float shade(vec3 pos,vec3 normal){
  if(uPixel==0.)return 0.;
  highp vec3 uv=(uLight*vec4(pos+normal*.55,1.)).xyz*.5+.5;
  float fade=1.-smoothstep(.39,.49,max(abs(uv.x-.5),abs(uv.y-.5)));
  if(fade<=.0)return 0.;
  float z=uv.z-.00024-uPixel*.43;
  vec2 a=vec2(.52,1.03)*uPixel;
  vec2 b=vec2(-a.y,a.x);
  float cover=compareSun(uv.xy,z)*2.+compareSun(uv.xy+a,z)+compareSun(uv.xy-a,z)
    +compareSun(uv.xy+b,z)+compareSun(uv.xy-b,z);
  return fade*cover/6.;
}`

export function sunMatrix(x:number,z:number,dir:Vec3,size:number){
  const [a,b,c]=norm3(dir)
  const view=lookAtMat4([x+a*650,b*650,z+c*650],[x,0,z])
  // Snap the projected origin to whole texels to keep the penumbra still in motion.
  const span=340
  for(const i of [12,13])view[i]=Math.round(view[i]*size/(2*span))*(2*span)/size
  return new Float32Array(mulMat4([1/span,0,0,0,0,1/span,0,0,0,0,-1/650,0,0,0,-1,1],view))
}

export class SunTarget{
  readonly gl:WebGLRenderingContext
  readonly tex:WebGLTexture
  readonly fbo:WebGLFramebuffer
  readonly depth:WebGLRenderbuffer
  size=0
  constructor(gl:WebGLRenderingContext){
    this.gl=gl
    this.tex=gl.createTexture()!
    this.fbo=gl.createFramebuffer()!
    this.depth=gl.createRenderbuffer()!
  }
  begin(size:number){
    const {gl,tex,fbo,depth}=this
    gl.bindFramebuffer(gl.FRAMEBUFFER,fbo)
    if(size!==this.size){
      gl.bindTexture(gl.TEXTURE_2D,tex)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
      gl.bindRenderbuffer(gl.RENDERBUFFER,depth)
      gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,size,size)
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0)
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth)
      if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Shadow target unavailable')
      this.size=size
    }
    gl.viewport(0,0,size,size)
    gl.enable(gl.DEPTH_TEST)
    gl.depthMask(true)
    gl.clearColor(1,1,1,1)
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  }
}
