import type {Clip} from './AudioAnalyzer'

export function permissionMessage(e:unknown){
  if(e instanceof DOMException){
    switch(e.name){
      case 'NotAllowedError': case 'SecurityError': return 'Microphone blocked. Allow access in site settings.'
      case 'NotFoundError': return 'No microphone found. Connect one and try again.'
      case 'NotReadableError':return 'Microphone busy. Close other audio apps.'
      case 'AbortError':return 'Recording interrupted. Please retry.'
      default:return 'Recording unavailable in this browser.'
    }
  }
  return e instanceof Error?e.message:'Microphone unavailable.'
}
const release=(stream?:MediaStream)=>stream?.getTracks().forEach(t=>{t.onended=null;t.stop()})
export class AudioRecorder {
  private stream?:MediaStream
  private input?:MediaStreamAudioSourceNode
  private meter?:AnalyserNode
  private node?:AudioWorkletNode
  private recorder?:MediaRecorder
  private pcm:Float32Array[]=[]
  private chunks:Blob[]=[]
  private cancelled=false
  private context?:AudioContext
  static loaded=new WeakSet<AudioContext>()
  wave(buffer:Uint8Array<ArrayBuffer>){this.meter?.getByteTimeDomainData(buffer)}
  async start(context:AudioContext,interrupt:()=>void){
    if(!window.isSecureContext)throw Error('The microphone requires HTTPS or localhost.')
    if(!navigator.mediaDevices?.getUserMedia)throw Error('Microphone capture is unavailable.')
    this.context=context
    const stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,autoGainControl:false,noiseSuppression:false,echoCancellation:true}})
    if(this.cancelled){release(stream);return}
    this.stream=stream
    stream.getAudioTracks().forEach(t=>t.onended=interrupt)
    if(context.state!=='running')await context.resume()
    if(this.cancelled)return
    this.input=context.createMediaStreamSource(stream)
    this.meter=context.createAnalyser()
    this.meter.fftSize=1024
    this.input.connect(this.meter)
    if(context.audioWorklet){
      try{
        if(!AudioRecorder.loaded.has(context)){
          await context.audioWorklet.addModule('/capture.js')
          AudioRecorder.loaded.add(context)
        }
        if(this.cancelled)return
        const node=new AudioWorkletNode(context,'dp-capture',{numberOfInputs:1,numberOfOutputs:1,channelCount:1})
        this.node=node
        // Ignore the switch sound and first frames while the status light changes.
        const startAt=performance.now()+110
        node.port.onmessage=e=>{if(performance.now()>=startAt)this.pcm.push(e.data)}
        node.onprocessorerror=interrupt
        this.input.connect(node)
        node.connect(context.destination) // Worklet output stays zero.
        return
      }catch{if(this.cancelled)return}
    }
    if(typeof MediaRecorder==='undefined')throw Error('Recording is unavailable in this browser.')
    const rec=new MediaRecorder(stream)
    rec.ondataavailable=e=>this.chunks.push(e.data)
    rec.onerror=interrupt
    rec.onstop=interrupt
    rec.start()
    this.recorder=rec
  }
  private disconnect(){
    release(this.stream)
    this.input?.disconnect()
    this.meter?.disconnect()
    if(this.node){
      this.node.port.close()
      this.node.disconnect()
      this.node.onprocessorerror=null
    }
  }
  cancel(){
    this.cancelled=true
    if(this.recorder){
      this.recorder.onstop=null;this.recorder.onerror=null
      if(this.recorder.state!=='inactive')this.recorder.stop()
    }
    this.disconnect()
    this.pcm=[]; this.chunks=[]
  }
  async finish():Promise<Clip>{
    const context=this.context!
    const rec=this.recorder
    if(rec){
      const data=new Promise<Blob>((resolve,reject)=>{
        rec.onstop=()=>resolve(new Blob(this.chunks,{type:rec.mimeType}))
        rec.onerror=()=>reject(Error('Recording interrupted.'))
        rec.stop()
      })
      this.disconnect()
      const buffer=await context.decodeAudioData(await (await data).arrayBuffer())
      return {samples:buffer.getChannelData(0),rate:buffer.sampleRate}
    }
    this.disconnect()
    const samples=new Float32Array(this.pcm.reduce((n,p)=>n+p.length,0))
    let offset=0
    for(const part of this.pcm){samples.set(part,offset);offset+=part.length}
    this.pcm=[]
    return {samples,rate:context.sampleRate}
  }
}
