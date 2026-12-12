// Imported first in the dedicated classifier worker. The runtime includes a
// metrics client. Only permit GETs for the packaged files on this origin.
const read=globalThis.fetch.bind(globalThis)
const allowed=new Set(['/model/audio_wasm_module_internal.js','/model/audio_wasm_module_internal.wasm','/model/yamnet.tflite'])
globalThis.fetch=async(input,init)=>{
  const request=new Request(input,init)
  const url=new URL(request.url)
  if(request.method!=='GET'||url.origin!==location.origin||url.search||!allowed.has(url.pathname)){
    return Response.error()
  }
  return read(request,{redirect:'error',credentials:'omit'})
}
export {}
