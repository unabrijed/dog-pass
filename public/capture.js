// Mono PCM keeps recording independent of the browser's container codecs.
class Capture extends AudioWorkletProcessor {
  constructor(){
    super()
    this.block=new Float32Array(1024)
    this.at=0
  }
  process(inputs){
    const mono=inputs[0]?.[0]
    if(mono)for(const sample of mono){
      this.block[this.at++]=sample
      if(this.at===this.block.length){
        this.port.postMessage(this.block,[this.block.buffer])
        this.at=0
        this.block=new Float32Array(1024)
      }
    }
    return true
  }
}
registerProcessor('dp-capture',Capture)
