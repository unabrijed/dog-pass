import type { Clip } from './AudioAnalyzer'

type Effect='click'|'switch'|'start'|'stop'|'process'|'print'|'boot'|'sleep'
export class AudioEngine {
  context?:AudioContext
  private gain?:GainNode
  private effects?:GainNode
  private source?:AudioBufferSourceNode
  private meter?:AnalyserNode
  private enabled=true
  private volume=.28
  private unlocked=false
  lastOutput=-Infinity
  get playing(){return !!this.source}

  open(){
    if(!this.context){
      if(!window.AudioContext)throw Error('Audio is unavailable in this browser.')
      const ctx=new AudioContext()
      const gain=ctx.createGain()
      const effects=ctx.createGain()
      const meter=ctx.createAnalyser()
      meter.fftSize=1024
      meter.connect(gain); effects.connect(gain); gain.connect(ctx.destination)
      this.context=ctx; this.gain=gain; this.meter=meter; this.effects=effects
      gain.gain.value=this.enabled?this.volume:0
      ctx.onstatechange=()=>{
        if(ctx.state!=='running'&&this.playing)this.interrupted?.()
      }
    }
    if(this.context.state!=='running')void this.context.resume().catch(()=>{})
    return this.context
  }
  interrupted?:()=>void
  configure(mute:boolean,guide:boolean,volume:number){
    const enabled=!mute&&!guide
    if(!enabled){
      this.stop()
      if(this.effects&&this.gain){
        this.effects.disconnect()
        this.effects=this.gain.context.createGain()
        this.effects.connect(this.gain)
      }
    }
    this.enabled=enabled
    this.volume=volume
    if(this.gain)this.gain.gain.value=enabled?volume:0
  }
  wave(buffer:Uint8Array<ArrayBuffer>){
    if(this.source)this.meter?.getByteTimeDomainData(buffer)
  }
  async play(clip:Clip,finished:()=>void){
    if(!this.enabled)throw Error('Sound is muted. Use the speaker key.')
    this.stop()
    const ctx=this.open()
    const source=ctx.createBufferSource()
    this.source=source
    const buffer=ctx.createBuffer(1,clip.samples.length,clip.rate)
    buffer.getChannelData(0).set(clip.samples)
    source.buffer=buffer
    source.connect(this.meter!)
    source.onended=()=>{
      if(this.source===source){
        source.disconnect(); this.source=undefined; this.lastOutput=performance.now()
        finished()
      }
    }
    if(ctx.state!=='running')await Promise.race([ctx.resume(),new Promise(resolve=>setTimeout(resolve,1200))])
    if(this.source!==source)return
    if(ctx.state!=='running')throw Error('Playback is paused. Tap to retry.')
    source.start()
  }
  stop(){
    if(!this.source)return
    this.source.onended=null
    try{this.source.stop()}catch{/* A suspended context may still be resuming before start(). */}
    this.source.disconnect()
    this.source=undefined
    this.lastOutput=performance.now()
  }
  fx(type:Effect){
    if(!this.enabled)return
    let ctx:AudioContext
    try{ctx=this.open()}catch{return}
    if(!this.unlocked){
      this.unlocked=true
      if(type==='switch'||type==='click')type='boot'
    }
    const note=(f:number,time:number,duration:number,level:number,end=f)=>{
      const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+time
      o.frequency.setValueAtTime(f,t); o.frequency.exponentialRampToValueAtTime(end,t+duration)
      g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(level,t+.003)
      g.gain.exponentialRampToValueAtTime(.0001,t+duration)
      o.connect(g);g.connect(this.effects!);o.start(t);o.stop(t+duration+.003)
    }
    const click=(t:number)=>{note(1020,t,.024,.14,170); note(180,t+.005,.042,.16,80)}
    switch(type){
      case 'click':click(0);break
      case 'switch':click(0); click(.07);break
      case 'boot': [440,660,880].forEach((f,i)=>note(f,i*.064,.17,.1));break
      case 'sleep':note(550,0,.18,.105,220);break
      case 'start':note(540,0,.076,.13,740);break
      case 'stop':note(620,0,.09,.1,390);break
      case 'process':note(680,0,.09,.065);note(810,.073,.08,.055);break
      case 'print':for(let i=0;i<24;i++)note(180+i%4*12,i*.054,.056,.08,75);click(1.39)
    }
  }
}
export const speaker=new AudioEngine()
