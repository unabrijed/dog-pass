import {chromium} from '@playwright/test'
import {mkdir} from 'node:fs/promises'
import {resolve,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import sharp from 'sharp'
import {rate} from './motion.mjs'
import {deliver} from './export.mjs'

process.chdir(resolve(dirname(fileURLToPath(import.meta.url)),'..'))
const [job,format=job==='preview'?'landscape':'both',arg]=process.argv.slice(2)
const formats=format==='both'?['landscape','portrait']:[format]
if(!formats.every(view=>['landscape','portrait'].includes(view)))throw Error('Use landscape, portrait or both')
if(!['frames','check','preview','render','proof','snapshot'].includes(job))throw Error('Missing launch command')
const standardTimes=[0,1.45,2.76,4.12,6.32,7.57,9.59,11.89,12.84,14.48,16.35,17.79,18.94,20.48,21.56,22.91,24.15,25.19,25.9,26.92,30.22]
if(job==='render')await mkdir('output/masters',{recursive:true})
const cli=resolve('node_modules/hyperframes/bin/hyperframes.mjs')
const env={...process.env,CI:'1',DO_NOT_TRACK:'1',HYPERFRAMES_NO_TELEMETRY:'1'}
async function snapshots(folder,v,times,browser) {
  const page=await browser.newPage({viewport:v?{width:1080,height:1920}:{width:1920,height:1080},reducedMotion:'no-preference'})
  const errors=[]
  page.on('pageerror',e=>{errors.push(e);console.error(e)})
  page.on('console',msg=>{if(msg.type()==='error'){errors.push(msg.text());console.error(msg.text())}})
  // Route locally so textures share one origin without opening a server.
  await page.route('https://dog-pass.test/**',route=>{
    const file=new URL(route.request().url()).pathname.slice(1)
    return route.fulfill({path:resolve('build',folder,file)})
  })
  await page.goto('https://dog-pass.test/index.html')
  await page.evaluate(()=>window.dogPassReady)
  await mkdir('build/stills/'+folder,{recursive:true})
  const slots=[],cols=v?7:3,w=v?252:512,h=v?448:288
  for (let i=0;i<times.length;i++){
    const t=times[i]
    await page.evaluate(t=>{
      window.__timelines['dog-pass'].seek(t,false)
      for(const item of document.querySelectorAll('.clip')){
        const start=+item.dataset.start
        item.style.display=t>=start&&t<start+Number(item.dataset.duration)?'block':'none'
      }
    },t)
    const file=`build/stills/${folder}/${t}.png`
    const picture=await page.screenshot({path:file})
    slots.push({input:await sharp(picture).resize(w,h).png().toBuffer(),left:i%cols*w,top:Math.floor(i/cols)*h})
  }
  await sharp({create:{width:w*cols,height:h*Math.ceil(times.length/cols),channels:3,background:'#21231f'}})
    .composite(slots).jpeg({quality:94,chromaSubsampling:'4:4:4'}).toFile('build/'+folder+'.jpg')
  if(errors.length)throw Error('Browser errors occurred while taking frames.')
  await page.close()
}
const browser=job==='frames'?await chromium.launch():null
try{
  for(const view of formats){
    const v=view==='portrait'
    console.log(job,view)
    const name=v?'vertical':'widescreen'
    const dest='output/masters/Dog-Pass-'+name
    if(job==='frames') {
      await snapshots(view,v,arg?arg.split(',').map(Number):standardTimes,browser)
      continue
    }
    let params
    if(job==='check')params=['check','build/'+view,'--samples','32','--no-cache','--max-issues','50']
    if(job==='snapshot')params=['snapshot','build/'+view,'--at',arg||'1.28,4.1,7.3,9.5,12.85,14.55,17.65,20.5,22.99,26.8,30.2']
    if(job==='preview')params=['preview','build/'+view,'--foreground']
    if(job==='proof'||job==='render'){
      const final=job==='render'
      params=['render','build/'+view,'--fps',String(final?rate:15),'--quality',final?'high':'draft',
        '--workers','3','--no-browser-gpu','--output',final?dest+'.mp4':'build/'+view+'-proof.mp4']
      if(final)params.push('--crf','15','--keyframe-interval','2')
      if(arg&&!final){const [a,b]=arg.split(',').map(Number);params.push('--start',String(a),'--end',String(b))}
    }
    const result=spawnSync(process.execPath,[cli,...params],{env,stdio:'inherit'})
    if(result.error)throw result.error
    if(result.status!==0)process.exitCode=result.status||1
    else if(job==='render')await deliver(name)
  }
} finally {
  if(browser?.isConnected())await browser.close()
}
