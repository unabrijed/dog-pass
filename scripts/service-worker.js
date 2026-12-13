self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(files)).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith('dp01-')&&key!==cacheName)await caches.delete(key)
  await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
  const url=new URL(e.request.url)
  if(e.request.method!=='GET'||url.origin!==self.location.origin)return
  const navigation=e.request.mode==='navigate'
  const file=navigation&&url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname
  if(!files.includes(file)&&!file.startsWith('/model/'))return
  e.respondWith((async()=>{
    const cache=await caches.open(cacheName)
    const hit=await cache.match(file)
    if(navigation&&file.endsWith('/index.html')&&navigator.onLine!==false){
      try{
        const response=await fetch(e.request,{signal:AbortSignal.timeout(3000)})
        if(response.ok)return response
      }catch{/* Fall through to the matching offline document. */}
    }
    if(hit)return hit
    const response=await fetch(e.request)
    if(response.ok){
      try{await cache.put(file,response.clone())}catch{/* Storage quota is optional. */}
    }
    return response
  })())
})
