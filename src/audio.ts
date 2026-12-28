// Short envelopes of filtered noise and isolated frequency sweeps. No music.
const effects:Record<string,[number,number,number,number]>={
  fire:[680,111,.085,.12],jump:[180,533,.12,.095],dash:[450,50,.18,.2],blade:[920,80,.16,.18],
  get:[640,1130,.1,.12],hurt:[158,31,.22,.32],break:[220,33,.21,.28],burst:[345,23,.55,.47],ui:[500,702,.055,.1]
}
export class Audio {
  ctx?:AudioContext
  gain=.4
  unlock(){
    if(!window.AudioContext)return
    this.ctx??=new AudioContext()
    if(this.ctx.state==='suspended')void this.ctx.resume()
  }
  play=(id:string)=>{
    const c=this.ctx
    if(!c||!this.gain)return
    const [a,b,len,level]=effects[id]||effects.ui
    const o=c.createOscillator(),g=c.createGain(),t=c.currentTime
    o.type=id==='fire'?'square':'triangle'
    o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+len)
    g.gain.setValueAtTime(level*this.gain,t);g.gain.exponentialRampToValueAtTime(.0001,t+len)
    o.connect(g);g.connect(c.destination);o.start();o.stop(t+len)
  }
}
