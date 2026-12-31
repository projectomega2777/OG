// Original nonmusical Web Audio SFX + subtle cliff ambience + asset-ready music & bilingual voice system.
// Missing creator music/voice files fall back silently with zero errors and never block gameplay.
import {musicUrl,voiceUrl,type MusicCue} from './assets.ts'
import {audioEffects as effects,audioCueList,audioSurfaceFor} from './audioCues.ts'
import type {Lang} from './save.ts'
export {audioCueList,audioSurfaceFor}

export class Audio {
  ctx?:AudioContext
  gain=.4
  musicVol=.55
  voiceVol=.85
  muted=false
  ducked=false
  currentCue?:MusicCue
  private musicEl?:HTMLAudioElement
  private musicFade?:number
  private voiceEl?:HTMLAudioElement
  private windGain?:GainNode
  private drive?:{motor:OscillatorNode,level:GainNode}
  engine(speed:number,boost:boolean){
    const c=this.ctx
    if(!c)return
    if(!this.drive){
      if(!speed||this.muted)return
      const motor=c.createOscillator(),level=c.createGain(),filter=c.createBiquadFilter()
      motor.type='sawtooth';filter.frequency.value=145
      level.gain.value=0;motor.connect(filter);filter.connect(level);level.connect(c.destination)
      motor.start();this.drive={motor,level}
    }
    const {motor,level}=this.drive
    motor.frequency.setTargetAtTime(36+speed*.19,c.currentTime,.13)
    level.gain.setTargetAtTime(!this.muted&&speed?this.gain*(boost?.20:.115):0,c.currentTime,.075)
  }
  private unlocked=false
  unlock(){
    this.unlocked=true
    if(typeof window==='undefined'||!window.AudioContext)return
    this.ctx??=new AudioContext()
    if(this.ctx.state==='suspended')void this.ctx.resume().catch(()=>{})
    if(!this.windGain&&this.ctx){
      try{
        // Subtle procedural mountain wind noise bed (strictly nonmusical ambience).
        const len=this.ctx.sampleRate*2
        const buf=this.ctx.createBuffer(1,len,this.ctx.sampleRate)
        const data=buf.getChannelData(0)
        let last=0
        for(let i=0;i<len;i++){
          const white=Math.random()*2-1
          last=(last+0.02*white)/1.02
          data[i]=last*2.5
        }
        const src=this.ctx.createBufferSource()
        src.buffer=buf;src.loop=true
        const filter=this.ctx.createBiquadFilter()
        filter.type='lowpass';filter.frequency.value=320
        const g=this.ctx.createGain();g.gain.value=0
        src.connect(filter);filter.connect(g);g.connect(this.ctx.destination)
        src.start()
        this.windGain=g
      }catch{}
    }
    this.syncLevels()
  }
  syncLevels(){
    const m=this.muted?0:this.musicVol*(this.ducked?.35:1)
    if(this.musicEl)this.musicEl.volume=Math.max(0,Math.min(1,m))
    if(this.voiceEl)this.voiceEl.volume=Math.max(0,Math.min(1,this.muted?0:this.voiceVol))
    if(this.windGain&&this.ctx){
      const level=this.muted?0:this.gain*.09
      this.windGain.gain.setTargetAtTime(level,this.ctx.currentTime,.25)
    }
  }
  setDuck(on:boolean){
    if(this.ducked===on)return
    this.ducked=on
    this.syncLevels()
  }
  setAmbience(outdoor:boolean){
    if(!this.windGain||!this.ctx)return
    const level=this.muted?0:this.gain*(outdoor?.09:.02)
    this.windGain.gain.setTargetAtTime(level,this.ctx.currentTime,.35)
  }
  setMusic(cue:MusicCue){
    if(this.currentCue===cue)return
    this.currentCue=cue
    const url=musicUrl(cue)
    if(!url||!this.unlocked){
      if(this.musicEl){this.musicEl.pause();this.musicEl=undefined}
      return
    }
    // Smooth fade-out previous cue before starting new seamless loop.
    if(this.musicFade)clearInterval(this.musicFade)
    const old=this.musicEl
    const next=new window.Audio(url)
    next.loop=true;next.volume=0
    this.musicEl=next
    void next.play().catch(()=>{})
    let step=0
    this.musicFade=window.setInterval(()=>{
      step++
      const k=Math.min(1,step/12)
      const target=this.muted?0:this.musicVol*(this.ducked?.35:1)
      next.volume=Math.max(0,Math.min(1,target*k))
      if(old)old.volume=Math.max(0,old.volume*(1-k))
      if(k>=1){
        if(old){old.pause();old.removeAttribute('src')}
        clearInterval(this.musicFade);this.musicFade=undefined
      }
    },60)
  }
  stopVoice(){
    if(!this.voiceEl)return
    this.voiceEl.onended=this.voiceEl.onerror=null
    this.voiceEl.pause();this.voiceEl.removeAttribute('src')
    this.voiceEl=undefined
    this.setDuck(false)
  }
  playVoice(lang:Lang,lineId:string){
    this.stopVoice()
    const url=voiceUrl(lang,lineId)
    if(!url||!this.unlocked){this.setDuck(true);return}
    try{
      const el=new window.Audio(url)
      el.volume=Math.max(0,Math.min(1,this.muted?0:this.voiceVol))
      this.voiceEl=el
      this.setDuck(true)
      el.onended=el.onerror=()=>{if(this.voiceEl===el)this.stopVoice()}
      void el.play().catch(()=>{if(this.voiceEl===el)this.stopVoice()})
    }catch{
      this.setDuck(true)
    }
  }
  play=(id:string)=>{
    const c=this.ctx
    if(!c||this.muted||!this.gain)return
    const [a,b,len,level,wave]=effects[id]||effects.ui
    const o=c.createOscillator(),g=c.createGain(),t=c.currentTime
    o.type=wave||'triangle'
    o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+len)
    g.gain.setValueAtTime(level*this.gain,t);g.gain.exponentialRampToValueAtTime(.0001,t+len)
    o.connect(g);g.connect(c.destination);o.start();o.stop(t+len)
  }
  dispose(){
    this.stopVoice()
    if(this.musicFade)clearInterval(this.musicFade)
    if(this.musicEl){this.musicEl.pause();this.musicEl=undefined}
  }
}
