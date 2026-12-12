import {defineConfig,type ViteDevServer} from 'vite'
import react from '@vitejs/plugin-react'
import {readFileSync} from 'node:fs'
import sharp from 'sharp'

async function assets(){
  const icon=readFileSync('public/dog.svg')
  const files:Record<string,Uint8Array>={}
  files['licenses/mediapipe-notice.txt']=readFileSync('node_modules/@mediapipe/tasks-audio/NOTICE')
  for(const size of [192,512]){
    files['icon-'+size+'.png']=await sharp(icon).resize(size).png().toBuffer()
  }
  files['maskable.png']=await sharp(icon).resize(384).extend({top:64,left:64,right:64,bottom:64,background:'#ff571d'}).png().toBuffer()
  for(const ext of ['js','wasm']){
    const name='audio_wasm_module_internal.'+ext
    files['model/'+name]=readFileSync('node_modules/@mediapipe/tasks-audio/wasm/'+name)
  }
  for(const pkg of ['@mediapipe/tasks-audio','@fontsource/jersey-10','@fontsource/ibm-plex-mono','@fontsource-variable/space-grotesk']){
    files['licenses/'+pkg.split('/')[1]+'.txt']=readFileSync('node_modules/'+pkg+'/LICENSE')
  }
  return files
}
export default defineConfig(async()=>{
  const files=await assets()
  return {
    define: { 'import.meta.env.DP_ANALYTICS': JSON.stringify(process.env.VERCEL_ENV === 'production') },
    plugins:[react(),{
    name:'dp-hardware-resources',
    configureServer(server:ViteDevServer){
      server.middlewares.use((req,res,next)=>{
        const name=req.url?.slice(1)??''
        if(!Object.hasOwn(files,name))return next()
        res.setHeader('Content-Type',name.endsWith('.png')?'image/png':name.endsWith('.js')?'application/javascript':name.endsWith('.wasm')?'application/wasm':'text/plain')
        res.end(files[name])
      })
    },
    generateBundle(){
      for(const [fileName,source] of Object.entries(files))this.emitFile({type:'asset',fileName,source})
    }
  }],worker:{format:'es' as const},build:{reportCompressedSize:false}}
})
