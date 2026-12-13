import {defineConfig,type ViteDevServer} from 'vite'
import react from '@vitejs/plugin-react'
import {readFileSync} from 'node:fs'
import sharp from 'sharp'
import {tsImport} from 'tsx/esm/api'

const types:Record<string,string>={html:'text/html; charset=utf-8',md:'text/markdown; charset=utf-8',txt:'text/plain; charset=utf-8',js:'text/javascript',png:'image/png',ico:'image/x-icon',woff2:'font/woff2',wasm:'application/wasm'}
async function favicon(svg:Buffer){
  const icons=await Promise.all([16,32,48].map(size=>sharp(svg).resize(size).png().toBuffer()))
  const entries=Buffer.alloc(6+16*icons.length)
  entries.writeUInt16LE(1,2)
  entries.writeUInt16LE(icons.length,4)
  let offset=entries.length
  icons.forEach((data,i)=>{
    const at=6+i*16
    entries[at]=entries[at+1]=(i+1)*16
    entries.writeUInt16LE(1,at+4)
    entries.writeUInt16LE(32,at+6)
    entries.writeUInt32LE(data.length,at+8)
    entries.writeUInt32LE(offset,at+12)
    offset+=data.length
  })
  return Buffer.concat([entries,...icons])
}

async function assets(build:boolean,documents:typeof import('./scripts/site').documents){
  const icon=readFileSync('public/dog.svg')
  const files:Record<string,Uint8Array>={}
  for(const [name,source] of Object.entries(documents()))files[name]=Buffer.from(source+'\n')
  files['field.js']=Buffer.concat([files['field.js'],readFileSync('scripts/field.js'),Buffer.from(build?"\nif('serviceWorker' in navigator)void navigator.serviceWorker.register('/sw.js').catch(()=>{});":'')])
  files['fonts/space.woff2']=readFileSync('node_modules/@fontsource-variable/space-grotesk/files/space-grotesk-latin-wght-normal.woff2')
  files['fonts/plex.woff2']=readFileSync('node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff2')
  files['favicon.ico']=await favicon(icon)
  files['apple-touch-icon.png']=await sharp(icon).resize(180).flatten({background:'#ff571d'}).png().toBuffer()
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
export default defineConfig(async({command})=>{
  // Keep the TSX renderer separate from the Vite config and the client bundle.
  const {deviceMarkup,documents,head}:typeof import('./scripts/site')=await tsImport('./scripts/site.ts',import.meta.url)
  const files=await assets(command==='build',documents)
  return {
    appType:'mpa' as const,
    define: { 'import.meta.env.DP_ANALYTICS': JSON.stringify(process.env.VERCEL_ENV === 'production') },
    plugins:[react(),{
    name:'dp-hardware-resources',
    transformIndexHtml(html:string){
      return html.replace('<!--dp-head-->',()=>head('home')).replace('<!--dp-device-->',()=>deviceMarkup())
    },
    configureServer(server:ViteDevServer){
      server.middlewares.use((req,res,next)=>{
        const path=req.url?.slice(1).split('?')[0]??''
        const name=path.endsWith('/')?path+'index.html':path
        if(!Object.hasOwn(files,name))return next()
        res.setHeader('Content-Type',types[name.split('.').at(-1)!]??'application/octet-stream')
        res.end(files[name])
      })
    },
    generateBundle(){
      for(const [fileName,source] of Object.entries(files))this.emitFile({type:'asset',fileName,source})
    }
  }],worker:{format:'es' as const},build:{reportCompressedSize:false}}
})
