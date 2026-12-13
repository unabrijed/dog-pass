import {test,expect,type Page} from '@playwright/test'
import {guideLink,site,streetIntro,streetTitle} from '../src/content'
import sharp from 'sharp'

const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true})
const errors=new WeakMap<Page,string[]>()
test.beforeEach(async({page})=>{
  const failures:string[]=[]
  errors.set(page,failures)
  page.on('pageerror',e=>failures.push(e.message))
  page.on('console',m=>{if(m.type()==='error')failures.push(m.text())})
  page.context().on('request',r=>{
    if(!r.url().startsWith('http://127.0.0.1:4173/')||r.method()!=='GET')failures.push(r.url())
  })
})
test.afterEach(async({page})=>{expect(errors.get(page)).toEqual([])})

async function street(page:Page){
  await page.goto('/')
  await expect(page.locator('.street strong')).toHaveText(streetTitle)
  await expect(page.locator('.street p')).toHaveText(streetIntro)
  await expect(page.locator('.device')).toHaveAttribute('data-phase','ready')
}

test('landing and all street shortcuts stay silent without mic, haptics or playback',async({page})=>{
  await page.addInitScript(()=>{
    const calls:string[]=[]
    Object.assign(window,{calls})
    Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia(){calls.push('mic');throw Error('mic')}}})
    Object.defineProperty(navigator,'vibrate',{value:()=>{calls.push('vibration');return true}})
    window.AudioContext=new Proxy(AudioContext,{construct(target,args){
      calls.push('audio')
      return Reflect.construct(target,args)
    }})
  })
  await street(page)
  await expect(button(page,'Guide')).toHaveAttribute('aria-pressed','true')
  await expect(page.locator('.status')).toContainText('Silent')
  await expect(button(page,'Play woof')).toHaveCount(0)
  await button(page,'Tap the pixel dog').click()
  for(const [key,heading] of [['In my way','Dog in your path?'],['Close by','Stand still'],['Barking','Dog barking?'],['Friend','With a friend?'],['Bitten','Bitten or scratched?']]){
    await button(page,key).click()
    await expect(page.locator('.guide-card strong')).toHaveText(heading)
  }
  await expect(page.locator('.guide-card p')).toContainText('15 minutes')
  await button(page,'Back to guide home').click()
  await button(page,'Start guide').click()
  await button(page,'Topics').click()
  await page.getByText('11 / With a friend?').click()
  await expect(page.locator('.guide-card p')).toContainText('another route')
  await button(page,'Power off').click()
  await button(page,'Power on').click()
  await button(page,'Guide').click()
  await button(page,'Talk to my dog').click()
  await expect(page.locator('.intro')).toBeVisible()
  await button(page,'Unfamiliar dog? Use silent guide').click()
  expect(await page.evaluate(()=>(window as unknown as {calls:string[]}).calls)).toEqual([])
})

test('the guide keeps keyboard focus through each step and announces the new advice',async({page})=>{
  await street(page)
  await button(page,'What to do').focus()
  await page.keyboard.press('Enter')
  const next=button(page,'Next')
  await expect(next).toBeFocused()
  const status=page.locator('.bezel [role=status]')
  for(const heading of ['Look aside','Relax your hands','Dog in your path?']){
    await page.keyboard.press('Enter')
    await expect(next).toBeFocused()
    await expect(page.locator('.guide-card strong')).toHaveText(heading)
    await expect(status).toContainText(heading)
    await expect(status).toContainText(await page.locator('.guide-card p').innerText())
  }
  await button(page,'Back').focus()
  await page.keyboard.press('Space')
  await expect(button(page,'Back')).toBeFocused()
  await expect(status).toContainText('Relax your hands')
  await button(page,'Back to guide home').click()
  await button(page,'Start guide').focus()
  await page.keyboard.press('Space')
  await expect(button(page,'Next step')).toBeFocused()
  await expect(status).toContainText('Stand still')
})

test('guide home, steps and both reading pages fit narrow and wide screens',async({page})=>{
  await street(page)
  const sizes=[[320,640],[360,800],[375,667],[390,844],[430,932],[768,1024],[1440,900]]
  for(const [width,height] of sizes){
    await page.setViewportSize({width,height})
    await button(page,'Guide').click()
    for(const key of ['', 'Friend','Bitten']){
      if(key)await button(page,key).click()
      const overflow=await page.locator('.terminal').evaluate(el=>[el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight,document.documentElement.scrollWidth-innerWidth,document.documentElement.scrollHeight-innerHeight])
      expect(Math.max(...overflow)).toBeLessThanOrEqual(1)
    }
  }
  for(const path of ['/guide/','/faq/']){
    await page.goto(path)
    for(const [width,height] of sizes){
      await page.setViewportSize({width,height})
      expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBe(0)
    }
  }
})

test('sharing from the device or guide sends only static advice and a clean URL',async({page})=>{
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,'share',{value:async(data:ShareData)=>Object.assign(window,{lastShare:data})})
  })
  await street(page)
  for(const path of ['/', '/guide/']){
    if(path!=='/')await page.goto(path+'?source=private')
    await button(page,'Share guide').click()
    const share=await page.evaluate(()=>(window as unknown as {lastShare:ShareData}).lastShare)
    expect(share.url).toBe(guideLink)
    expect(share.text).toContain('stand still')
    expect(share.files).toBeUndefined()
    expect(JSON.stringify(share)).not.toContain('private')
  }
})

test('sharing works without native sharing or clipboard permission',async({page})=>{
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,'share',{value:undefined})
    Object.defineProperty(navigator,'clipboard',{value:undefined})
  })
  await street(page)
  await button(page,'Share guide').click()
  await expect(page.getByLabel('Street guide link')).toHaveValue(guideLink)
  await button(page,'Copy guide link').click()
  await expect(page.getByText('Select the link above and copy it.')).toBeVisible()
  await page.getByRole('link',{name:'Open the guide'}).click()
  await button(page,'Share guide').click()
  await expect(page.locator('#url')).toHaveValue(guideLink)
  await page.getByRole('link',{name:'Bite or scratch?'}).click()
  await expect(page.locator('#bite')).toBeInViewport()
})

test('first visit through a shared link makes all three pages available offline',async({page,context})=>{
  await page.goto('/guide/')
  await page.evaluate(async()=>{await navigator.serviceWorker.ready})
  await context.setOffline(true)
  await page.reload()
  await expect(page.locator('h1')).toHaveText('Street dog guide')
  await page.getByRole('link',{name:'Questions & answers →'}).click()
  await expect(page.locator('h1')).toHaveText('How Dog Pass works')
  await page.getByText('Can I use a sound to get past a dog?').click()
  await expect(page.getByText(/No. Keep Guide on/)).toBeVisible()
  await page.getByRole('link',{name:'Dog Pass home'}).click()
  await expect(page.locator('.street strong')).toHaveText(streetTitle)
  await button(page,'What to do').click()
  await expect(page.locator('.guide-card strong')).toHaveText('Stand still')
  await context.setOffline(false)
})

test('HTML, canonical links, structured answers and social images work without client JS',async({browser,request})=>{
  const ctx=await browser.newContext({javaScriptEnabled:false})
  const doc=await ctx.newPage()
  try{
    for(const path of ['/','/guide/','/faq/']){
      const res=await doc.goto('http://127.0.0.1:4173'+path)
      expect(res?.status()).toBe(200)
      await expect(doc.locator('link[rel=canonical]')).toHaveAttribute('href',site+path)
      await expect(doc.locator('meta[property="og:url"]')).toHaveAttribute('content',site+path)
      await expect(doc.locator('meta[name="twitter:card"]')).toHaveAttribute('content','summary_large_image')
      const title=await doc.title()
      expect(title).toContain('Dog Pass')
      expect(title.length).toBeLessThanOrEqual(65)
      const image=await doc.locator('meta[property="og:image"]').getAttribute('content')
      const jpeg=await request.get(new URL(image!).pathname)
      const {width,height,format}=await sharp(await jpeg.body()).metadata()
      expect([width,height,format]).toEqual([1200,630,'jpeg'])
      const json=JSON.parse((await doc.locator('script[type="application/ld+json"]').textContent())!)
      expect(json['@graph'][1].url).toBe(site+path)
      if(path==='/'){
        await expect(doc.getByRole('link',{name:'Read the silent street dog guide'})).toBeVisible()
        expect(await res?.text()).toContain(streetTitle)
      }else if(path==='/guide/'){
        await expect(doc.getByText('My friend feels scared')).toBeVisible()
        await expect(doc.locator('#bite')).toContainText('15 minutes')
      }else{
        const questions=json['@graph'][1].mainEntity
        expect(questions.length).toBe(await doc.locator('details').count())
        for(const [i,q] of questions.entries()){
          await expect(doc.locator('summary').nth(i)).toHaveText(q.name)
          await expect(doc.locator('details p').nth(i)).toHaveText(q.acceptedAnswer.text)
        }
      }
    }
  }finally{await ctx.close()}
})

test('public discovery files and install assets have real, fetchable contents',async({request})=>{
  const read=async(path:string)=>{
    const res=await request.get(path)
    expect(res.status(),path).toBe(200)
    return res.text()
  }
  expect(await read('/robots.txt')).toContain('Sitemap: '+site+'/sitemap.xml')
  const map=await read('/sitemap.xml')
  const llms=await read('/llms.txt')
  const full=await read('/llms-full.txt')
  for(const path of ['/','/guide/','/faq/']){
    expect(map).toContain('<loc>'+site+path+'</loc>')
    expect(llms).toContain(site+path+'index.md')
    expect(full).toContain((await read(path+'index.md')).trim())
  }
  const manifest=JSON.parse(await read('/manifest.webmanifest'))
  for(const asset of [...manifest.icons,...manifest.screenshots]){
    const res=await request.get(asset.src)
    const {width,height}=await sharp(await res.body()).metadata()
    expect(width+'x'+height).toEqual(asset.sizes)
  }
  expect((await request.get('/no-such-page/')).status()).toBe(404)
})
