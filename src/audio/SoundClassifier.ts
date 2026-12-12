import type {Clip} from './AudioAnalyzer'

import type {Match} from './identify'

export async function classify(clip:Clip,signal:AbortSignal):Promise<Match>{
  // Avoid even starting the WASM loader on a cold offline device.
  if(!navigator.onLine){
    try{
      const files=['audio_wasm_module_internal.js','audio_wasm_module_internal.wasm','yamnet.tflite']
      if(!navigator.serviceWorker?.controller)return {status:'unavailable'}
      for(const file of files)if(!await caches.match('/model/'+file))return {status:'unavailable'}
    }catch{return {status:'unavailable'}}
  }
  return new Promise(resolve=>{
    let worker:Worker|undefined
    const fail=()=>finish({status:'unavailable'})
    const timer=setTimeout(fail,10000)
    function finish(result:Match){
      clearTimeout(timer)
      signal.removeEventListener('abort',fail)
      worker?.terminate()
      resolve(result)
    }
    try{
      if(signal.aborted)return fail()
      signal.addEventListener('abort',fail,{once:true})
      worker=new Worker(new URL('./classify.worker.ts',import.meta.url),{type:'module'})
      worker.onmessage=e=>finish(e.data)
      worker.onerror=e=>{e.preventDefault();fail()}
      worker.postMessage(clip)
    }catch{fail()}
  })
}
