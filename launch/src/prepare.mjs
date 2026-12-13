import {build} from 'esbuild'
import {chromium} from '@playwright/test'
import {copyFile, mkdir, readFile, writeFile} from 'node:fs/promises'
import sharp from 'sharp'
import QRCode from 'qrcode'

const out = 'build/assets'
await mkdir(out,{recursive:true})
await build({
  entryPoints:['src/mock-device.jsx'], bundle:true, platform:'node', format:'esm',
  packages:'external', jsx:'automatic', outfile:'build/mock.mjs',
  plugins:[{
    name:'film-fixtures',
    setup(b) {
      b.onResolve({filter:/\/(useDevice|Panels)$/},({path})=>({path,namespace:'stub'}))
      b.onLoad({filter:/.*/,namespace:'stub'},()=>({
        contents:'export const useDevice=()=>globalThis.__shot, Panels=()=>null'
      }))
    }
  }]
})
const {states,artwork} = await import('../build/mock.mjs')
const url = 'dog-pass.vercel.app'
const code = await QRCode.toString('https://'+url+'/',{type:'svg',errorCorrectionLevel:'M',margin:4,
  color:{dark:'#22231f',light:'#fcf9f0'}})
await writeFile('build/art.json',JSON.stringify({...artwork,url,code}))
const fonts=[
  ['@fontsource-variable/space-grotesk','space-grotesk-latin-wght-normal','Space Grotesk Variable','300 700'],
  ['@fontsource/ibm-plex-mono','ibm-plex-mono-latin-500-normal','IBM Plex Mono','500'],
  ['@fontsource/jersey-10','jersey-10-latin-400-normal','Jersey 10','400']
]
let fontCSS=''
for (const [pkg,id,family,weight] of fonts) {
  const base = '../node_modules/'+pkg
  const src=base+'/files/'+id+'.woff2'
  const data=(await readFile(src)).toString('base64')
  fontCSS+='@font-face{font-family:"'+family+'";font-weight:'+weight+';src:url(data:font/woff2;base64,'+data+') format("woff2")}\n'
  await copyFile(base+'/LICENSE',out+'/'+id+'-LICENSE.txt')
}
await writeFile('build/fonts.css',fontCSS)
const css=(await Promise.all(['device','lcd'].map(name=>readFile('../src/'+name+'.css','utf8')))).join('\n')
const {outputFiles:[printer]}=await build({stdin:{contents:`import {print} from '../src/session/ReceiptGenerator'; window.printSlip=print`,resolveDir:process.cwd()},bundle:true,write:false})
const browser = await chromium.launch()
try {
  const page = await browser.newPage({viewport:{width:600,height:940},deviceScaleFactor:4,timezoneId:'UTC', colorScheme:'light', reducedMotion:'reduce'})
  page.setDefaultTimeout(15000)
  await page.setContent('<!doctype html><style>'+fontCSS+css+`
    *,:after,:before{animation:none!important;transition:none!important}
    main{background:#ebe7dd;display:block;justify-items:start}main:before{display:none}
    .device{width:448px;height:852px;--width:448px;border-radius:42px}
    .ptt:enabled:hover{transform:translateY(-2%)}.device[data-phase] .led{opacity:1}
    .lcd time,.limit{visibility:hidden}
  </style><body></body>`)
  await page.addScriptTag({content:printer.text})
  await page.mouse.move(590,920)
  const sizes={}
  for(const [name,html] of Object.entries(states)) {
    sizes[name] = await page.evaluate(async html=>{
      document.body.innerHTML=html
      await document.fonts.ready
      const box=el=>{
        if(!el)return null
        const {x,y,width:w,height:h}=el.getBoundingClientRect()
        return {x,y,w,h}
      }
      const at=sel=>box(document.querySelector(sel))
      const keys=[...document.querySelectorAll('.key,.utility button,.power,.ptt,.slider,.bezel')]
        .map(el=>({...box(el),radius:parseFloat(getComputedStyle(el).borderRadius),name:el.classList[0]||'utility'}))
      return {keys,body:at('.device'),rail:at('.switch'),screen:at('.lcd'),dog:at('.dog'),wave:at('.wave'),
        time:at('.lcd time'),play:at('.lcd-actions .primary'),limit:at('.limit'),bar:at('.timebar')}
    },html)
    const {body,screen}=sizes[name]
    if(['ready','listen','recording','listening','playing'].includes(name)){
      await page.screenshot({path:out+'/'+name+'-shell.jpg',clip:{x:body.x,y:body.y,width:body.w,height:body.h}, type:'jpeg',quality:98})
    }
    const lcd=await page.screenshot({clip:{x:screen.x,y:screen.y,width:screen.w,height:screen.h}})
    await sharp(lcd).png({compressionLevel:9,adaptiveFiltering:true}).toFile(out+'/'+name+'-lcd.png')
    if(name==='ready') {
      await page.evaluate(()=>{
        document.querySelector('.slider').style.visibility='hidden'
        document.querySelector('.switch button').setAttribute('aria-pressed','false')
      })
      const rail=sizes[name].rail
      await page.screenshot({path:out+'/rail.png',clip:{x:rail.x,y:rail.y,width:rail.w,height:rail.h}})
      const thumb=sizes[name].keys.find(key=>key.name==='slider')
      await page.evaluate(()=>{
        document.querySelector('.slider').style.visibility='visible'
        document.querySelectorAll('.switch button').forEach(el=>el.style.opacity=0)
      })
      await page.screenshot({path:out+'/thumb.png',clip:{x:thumb.x,y:thumb.y,width:thumb.w,height:thumb.h}})
    }
  }
  await writeFile('build/geometry.json',JSON.stringify(sizes,null,2))
  // Keep the original ink and red stamp on separate layers for the impact.
  const paper=await page.evaluate(session=>{
    const png=canvas=>canvas.toDataURL('image/png').split(',')[1]
    const canvas=document.createElement('canvas')
    const stamp=document.createElement('canvas')
    stamp.width=1080;stamp.height=1920
    const ctx=canvas.getContext('2d'), sc=stamp.getContext('2d')
    // Mirror the receipt's vector paths into the stamp layer. All remaining
    // rendering, including the seeded paper texture, comes from the app.
    for (const key of ['beginPath','arc','translate','rotate','save','restore']) {
      const fn=ctx[key].bind(ctx)
      ctx[key]=(...args)=>{sc[key](...args);return fn(...args)}
    }
    for (const key of ['fill','stroke','fillText']) {
      const fn=ctx[key].bind(ctx)
      ctx[key]=(...args)=>{
        if(ctx[key==='stroke'?'strokeStyle':'fillStyle']!=='#d7461c')return fn(...args)
        for(const prop of ['lineWidth','strokeStyle','fillStyle','font','textAlign'])sc[prop]=ctx[prop]
        sc[key](...args)
      }
    }
    window.printSlip(canvas,session)
    return [png(canvas),png(stamp)]
  },artwork.receipt)
  for(const [index,name] of ['slip','seal'].entries())await writeFile(out+'/'+name+'.png',Buffer.from(paper[index],'base64'))
  console.log('Prepared',Object.keys(states).length,'DP-01 views, display geometry, type and receipt.')
} finally { await browser.close() }
