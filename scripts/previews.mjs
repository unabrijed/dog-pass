// Render the same device and local fonts as the live app. No microphone or
// user data is involved. Only the final small JPEGs ship with the site.
import {mkdir,writeFile} from 'node:fs/promises'
import {chromium} from '@playwright/test'
import {createServer} from 'vite'

const layouts={
  home:['Nervous around\nstreet dogs?', 'A silent guide on the street. Playful chats with your own dog at home.'],
  guide:['If a dog comes\nclose, stay still.', 'Give it space. Don’t run or stare.\nA silent guide to share with a friend.'],
  faq:['How Dog Pass\nworks', 'Street dog tips, pretend conversations and what happens to your recordings.']
}
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0,hmr:false}})
await server.listen()
const url='http://127.0.0.1:'+server.httpServer.address().port
const images=new Map()
let browser
try{
  browser=await chromium.launch()
  async function open(width,height,scale=1){
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:scale,reducedMotion:'reduce',colorScheme:'light'})
    page.setDefaultTimeout(12000)
    page.on('pageerror',error=>{throw error})
    await page.goto(url)
    await page.locator('.device[data-phase=ready] .street').waitFor()
    await page.waitForFunction(()=>document.querySelector('.dog')?.getContext('2d').getImageData(0,0,64,48).data.some(Boolean))
    await page.evaluate(()=>document.fonts.ready)
    return page
  }
  for(const [name,width,height,scale] of [['mobile',390,844,2],['desktop',1440,900,1]]){
    const page=await open(width,height,scale)
    images.set(name,await page.screenshot({type:'jpeg',quality:90}))
    await page.close()
  }
  for(const [name,copy] of Object.entries(layouts)){
    const page=await open(1200,630)
    if(name==='guide')await page.getByRole('button',{name:'Close by',exact:true}).click()
    if(name==='faq')await page.getByRole('button',{name:'Talk to my dog',exact:true}).click()
    await page.addStyleTag({content:`
      main{height:630px;display:block;background:var(--grain),radial-gradient(circle at 20% 14%,#f8f6ef,#e3dfd4 65%,#c7c2b6)}
      .device{--height:852px;--width:448px;position:absolute;left:688px;top:39px;transform-origin:50% 45%;transform:rotate(6deg)}
      .cover{position:absolute;left:66px;top:56px;color:var(--ink);width:589px}
      .cover h1{display:flex;align-items:center;gap:11px;font-size:47px;letter-spacing:-.07em;line-height:1.2}
      .cover h1 svg{height:53px;width:53px}
      .cover h1:after{content:"DP-01";border:1px solid #89897e;color:#56564c;border-radius:6px;letter-spacing:-.03em;margin-left:7px;font:500 18px var(--mono);padding:5px 9px}
      .cover h2{margin:72px 0 26px;white-space:pre-line;font-size:78px;letter-spacing:-.068em;line-height:.99}
      .cover p{font-size:28px;line-height:1.26;letter-spacing:-.024em;white-space:pre-line;max-width:540px}
      .cover aside{position:absolute;top:490px;display:flex;align-items:center;gap:14px;font:500 17px var(--mono);letter-spacing:.055em;text-transform:uppercase}
      .cover aside:before{content:"";width:50px;height:13px;background:repeating-linear-gradient(-55deg,#ed4c15 0 6px,transparent 6px 9px)}
    `})
    await page.evaluate(([heading,tagline])=>{
      const cover=document.createElement('section')
      cover.className='cover'
      cover.append(document.querySelector('.hardware h1').cloneNode(true))
      for(const [tag,text] of [['h2',heading],['p',tagline],['aside','Department of Canine Affairs']]){
        const element=document.createElement(tag)
        element.textContent=text
        cover.append(element)
      }
      document.querySelector('main').append(cover)
    },copy)
    await page.evaluate(()=>document.fonts.ready)
    images.set(name,await page.screenshot({type:'jpeg',quality:91}))
    await page.close()
  }
}finally{
  await browser?.close()
  await server.close()
}
await mkdir('public/previews',{recursive:true})
for(const [name,bytes] of images){
  await writeFile('public/previews/'+name+'.jpg',bytes)
  console.log(name,Math.round(bytes.length/1024)+' KiB')
}
