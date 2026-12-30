import {clipUrl} from './assets.ts'
export class Cinema {
  layer=document.querySelector<HTMLElement>('#cinema')!
  video=this.layer.querySelector('video')!
  finish?:()=>void
  private timer?:ReturnType<typeof setTimeout>
  skip=()=>this.finish?.()
  constructor(){
    this.layer.querySelector('button')!.onclick=this.skip
  }
  show(id:string|undefined,then:()=>void){
    const url=id&&clipUrl(id)
    if(!url){then();return}
    clearTimeout(this.timer)
    const v=this.video
    this.layer.hidden=false
    this.timer=setTimeout(this.skip,3000)
    const done=()=>{
      if(this.finish!==done)return
      this.finish=undefined
      clearTimeout(this.timer);this.timer=undefined
      v.onerror=v.onended=v.onplaying=null
      this.layer.hidden=true
      v.pause();v.removeAttribute('src');v.load()
      then()
    }
    this.finish=done;v.onerror=v.onended=done
    v.onplaying=()=>{clearTimeout(this.timer);this.timer=setTimeout(done,10000)}
    v.src=url;v.play().catch(done)
  }
}
