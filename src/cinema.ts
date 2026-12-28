import {clipUrl} from './assets.ts'
export class Cinema {
  layer=document.querySelector<HTMLElement>('#cinema')!
  video=this.layer.querySelector('video')!
  finish?:()=>void
  skip=()=>this.finish?.()
  constructor(){
    this.layer.querySelector('button')!.onclick=this.skip
  }
  show(id:string|undefined,then:()=>void){
    const url=id&&clipUrl(id)
    if(!url){then();return}
    const v=this.video
    this.layer.hidden=false
    let timer=setTimeout(this.skip,3000)
    const done=()=>{
      if(this.finish!==done)return
      this.finish=undefined
      clearTimeout(timer);v.onerror=v.onended=v.onplaying=null
      v.pause();v.removeAttribute('src');v.load();this.layer.hidden=true
      then()
    }
    this.finish=done;v.onerror=v.onended=done
    v.onplaying=()=>{clearTimeout(timer);timer=setTimeout(done,10000)}
    v.src=url;v.play().catch(done)
  }
}
