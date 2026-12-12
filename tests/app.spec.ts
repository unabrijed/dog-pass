import {test,expect,type Page} from '@playwright/test'
import sharp from 'sharp'

const button=(p:Page,name:string)=>p.getByRole('button',{name,exact:true})
const mode=(p:Page,name:string)=>p.locator('.switch').getByText(name,{exact:true}).click()
const status=(p:Page)=>p.locator('.device')
const phase=(p:Page,phase:string)=>expect(status(p)).toHaveAttribute('data-phase',phase)
const errors=new WeakMap<Page,string[]>()
test.beforeEach(async({page})=>{
  const logs:string[]=[]
  errors.set(page,logs)
  page.context().on('request',request=>{
    if(request.method()!=='GET'||!request.url().startsWith('http://127.0.0.1:4173/'))
      logs.push('Unexpected network request '+request.method()+' '+request.url())
  })
  page.on('pageerror',e=>logs.push(e.message))
  page.on('console',m=>{if(m.type()==='error')logs.push(m.text())})
  await page.goto('/')
  await page.locator('.scope').waitFor()
})
test.afterEach(async({page})=>{expect(errors.get(page)).toEqual([])})

async function fakeInput(page:Page,frequency=540,blocked=false){
  await page.evaluate(({frequency,blocked})=>{
    const tracks:MediaStreamTrack[]=[]
    Object.assign(window,{tracks})
    // Retain a stable provider across WebKit wrapper garbage collection.
    const getUserMedia=async()=>{
      if(blocked)throw new DOMException('denied','NotAllowedError')
      const ctx=new AudioContext()
      const dest=ctx.createMediaStreamDestination()
      const wave=ctx.createOscillator()
      const gain=ctx.createGain()
      wave.frequency.value=frequency
      wave.connect(gain);gain.connect(dest)
      gain.gain.value=0
      for(const t of [.15,.55,1.02,1.4,1.82]){
        gain.gain.setValueAtTime(.35,t)
        gain.gain.setValueAtTime(0,t+.22)
      }
      wave.start();wave.stop(2.3)
      tracks.push(...dest.stream.getTracks())
      return dest.stream
    }
    Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia}})
  },{frequency,blocked})
}
async function released(p:Page){
  expect(await p.evaluate(()=>(window as unknown as {tracks:MediaStreamTrack[]}).tracks.every(t=>t.readyState==='ended'))).toBe(true)
}
async function hold(p:Page){
  const point=await p.locator('.ptt').boundingBox()
  await p.mouse.move(point!.x+35,point!.y+35)
  await p.mouse.down()
}

test('startup completes and controls keep their position in all modes',async({page})=>{
  for(const [width,height] of [[360,800],[390,844],[430,932],[768,1024],[1440,900],[375,667],[320,640]]){
    await page.setViewportSize({width,height})
    await mode(page,'Talk')
    const origin=await page.locator('.ptt').boundingBox()
    const check=async()=>{
      const led=await page.locator('.led').boundingBox()
      expect(led!.height).toBeCloseTo(led!.width,0)
      const b=await page.locator('.ptt').boundingBox()
      expect(b?.width).toBeCloseTo(origin!.width,0)
      expect(b?.y).toBeCloseTo(origin!.y,0)
      expect(await page.evaluate(()=>[document.documentElement.scrollWidth-innerWidth,document.documentElement.scrollHeight-innerHeight])).toEqual([0,0])
      expect(await page.locator('.terminal').evaluate(el=>el.scrollHeight-el.clientHeight)).toBeLessThanOrEqual(2)
    }
    await check()
    await button(page,'Hello').click()
    await phase(page,'preview')
    await check()
    await mode(page,'Listen')
    await check()
    await button(page,'Demo').click()
    await phase(page,'result')
    await check()
    await mode(page,'Guide')
    await check()
    await button(page,'Topics').click()
    await page.getByText('10 / Familiar pets only').click()
    await check()
  }
})

test('all presets, explicit playback, immediate stop and silent guide',async({page})=>{
  await page.evaluate(()=>{
    const playing=new Set<AudioBufferSourceNode>()
    const start=AudioBufferSourceNode.prototype.start
    const stop=AudioBufferSourceNode.prototype.stop
    AudioBufferSourceNode.prototype.start=function(...args){playing.add(this);return start.apply(this,args)}
    AudioBufferSourceNode.prototype.stop=function(...args){playing.delete(this);return stop.apply(this,args)}
    Object.assign(window,{playing})
  })
  const sources=()=>page.evaluate(()=>(window as unknown as {playing:Set<unknown>}).playing.size)
  for(const key of ['Hello','Play','Praise','Walk','Bye']){
    await button(page,key).click()
    await phase(page,'preview')
    expect(await sources()).toBe(0)
  }
  await button(page,'Custom').click()
  await expect(page.getByText('Record a familiar phrase.')).toBeVisible()
  await button(page,'Play').click()
  await button(page,'Play sim').click()
  await phase(page,'playing')
  expect(await sources()).toBe(1)
  await button(page,'Stop playback').click()
  await phase(page,'preview')
  expect(await sources()).toBe(0)
  await button(page,'Play sim').click()
  await button(page,'Unfamiliar dog? Use silent guide').click()
  expect(await sources()).toBe(0)
  await expect(page.getByText('Stand still',{exact:true})).toBeVisible()
  for(let i=0;i<10;i++)await page.locator('.ptt').click()
  await expect(page.getByText('Stand still',{exact:true})).toBeVisible()
  expect(await sources()).toBe(0)
  await button(page,'Power off').click()
  await phase(page,'off')
  await expect(page.locator('.key').first()).toBeDisabled()
  await button(page,'Power on').click()
  await phase(page,'ready')
})

test('microphone pipeline, live scope, storage, playback, analysis and cancellation',async({page})=>{
  await fakeInput(page)
  await button(page,'Praise').click()
  await hold(page)
  await phase(page,'recording')
  const wave=()=>page.locator('.wave').evaluate(c=>(c as HTMLCanvasElement).toDataURL())
  const before=await wave()
  await page.waitForTimeout(300)
  const after=await wave()
  await page.waitForTimeout(610)
  const later=await wave()
  expect(new Set([before,after,later]).size).toBeGreaterThan(1)
  await page.mouse.up()
  await phase(page,'preview')
  await released(page)
  await button(page,'Save cue').click()
  await expect(page.getByText('SAVED CUE')).toBeVisible()
  await page.reload()
  await button(page,'Praise').click()
  await expect(page.getByText('SAVED CUE')).toBeVisible()
  await button(page,'Original').click()
  await phase(page,'playing')
  await phase(page,'preview')
  await button(page,'Repeat sim').click()
  await phase(page,'playing')
  await phase(page,'preview')
  await mode(page,'Listen')
  await fakeInput(page)
  await expect(page.locator('.ptt')).toBeEnabled()
  await hold(page)
  await phase(page,'listening')
  await page.waitForTimeout(1550)
  await page.mouse.up()
  await expect(page.locator('.pov')).toBeVisible({timeout:15000})
  await released(page)
  await expect(page.locator('.observations')).toContainText('sound event')
  await page.locator('.result').getByText('Details').click()
  console.log('Analysis:',await page.locator('.panel-body').innerText())
  await expect(page.locator('.panel-body')).not.toContainText('Model unavailable')
  await button(page,'Close panel').click()
  await expect(page.locator('.backdrop')).toHaveCount(0)
  await hold(page)
  await phase(page,'listening')
  await page.evaluate(()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))})
  await released(page)
  await page.mouse.up()
  await phase(page,'ready')
  await button(page,'Settings').click()
  await button(page,'Remove Praise cue').click()
  await expect(page.getByText(/No saved cues/)).toBeVisible()
})

test('denied microphone, demo, receipt PNG and persisted history',async({page})=>{
  await fakeInput(page,0,true)
  await hold(page)
  await expect(page.getByRole('alert')).toContainText('Microphone blocked')
  await page.mouse.up()
  await button(page,'Try demo').click()
  await expect(page.locator('.pov')).toBeVisible()
  await expect(page.locator('.observations')).toContainText('DEMO')
  await button(page,'End and save session').click()
  await expect(page.locator('.paper canvas')).toBeVisible()
  const download=page.waitForEvent('download')
  await button(page,'Save PNG').click()
  const png=await sharp(await (await download).path()).metadata()
  expect([png.width,png.height,png.format]).toEqual([1080,1920,'png'])
  await button(page,'Start another session').click()
  await page.reload()
  await button(page,'Session history').click()
  await page.locator('.records button').first().click()
  await button(page,'Delete session').click()
  await button(page,'Delete receipt').click()
  await expect(page.getByText('No statements on file.')).toBeVisible()
  await page.reload()
  await button(page,'Session history').click()
  await expect(page.getByText('No statements on file.')).toBeVisible()
})

test('offline guide, keyboard, reduced motion and mute',async({page,context})=>{
  await page.evaluate(async()=>{await navigator.serviceWorker.ready})
  await context.setOffline(true)
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.reload()
  await mode(page,'Guide')
  await page.locator('.ptt').focus()
  await page.keyboard.press('Space')
  await expect(page.getByText('Look aside')).toBeVisible()
  expect(await page.locator('.slider').evaluate(el=>getComputedStyle(el).transitionDuration)).toBe('0s')
  await mode(page,'Talk')
  await button(page,'Mute sound').click()
  await button(page,'Play').click()
  await button(page,'Play sim').click()
  await phase(page,'preview')
  await button(page,'Unmute sound').click()
  await button(page,'Play sim').click()
  await phase(page,'playing')
  await phase(page,'preview')
  await context.setOffline(false)
})

test('silent microphone and unavailable model have honest results',async({page,context})=>{
  await fakeInput(page,0)
  await mode(page,'Listen')
  await hold(page)
  await phase(page,'listening')
  await page.waitForTimeout(600)
  await page.mouse.up()
  await expect(page.locator('.observations')).toContainText('No clear sound')
  await released(page)
  await fakeInput(page)
  await context.setOffline(true)
  await hold(page)
  await phase(page,'listening')
  await page.waitForTimeout(1000)
  await page.mouse.up()
  await expect(page.locator('.pov')).toBeVisible({timeout:15000})
  await page.locator('.result').getByText('Details').click()
  await expect(page.locator('.panel-body')).toContainText('Model unavailable')
  await context.setOffline(false)
})

test('late permission is released even after cancellation',async({page})=>{
  await page.evaluate(()=>{
    const stream=new AudioContext().createMediaStreamDestination().stream
    Object.assign(window,{tracks:stream.getTracks()})
    const getUserMedia=()=>new Promise(resolve=>{
      Object.assign(window,{allowMic:()=>resolve(stream)})
    })
    Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia}})
  })
  await hold(page)
  await phase(page,'requesting')
  await page.mouse.up()
  await page.evaluate(()=>(window as unknown as {allowMic:()=>void}).allowMic())
  await released(page)
  await phase(page,'ready')
  await mode(page,'Guide')
  await expect(page.locator('.status')).toContainText('Silent')
})

test('switching or powering off cancels a keyboard recording',async({page})=>{
  await fakeInput(page)
  for(const control of ['.power','.shortcut']){
    await page.locator('.ptt').focus()
    await page.keyboard.down('Space')
    await phase(page,'recording')
    await page.locator(control).click()
    await page.keyboard.up('Space')
    await released(page)
    if(control==='.power'){
      await phase(page,'off')
      await button(page,'Power on').click()
    }
  }
  await expect(page.locator('.status')).toContainText('Silent')
})

test('receipts survive unavailable storage as images and text',async({page})=>{
  await page.addInitScript(()=>{
    for(const key of ['indexedDB','localStorage']){
      Object.defineProperty(window,key,{configurable:true,get(){throw new DOMException('Blocked','SecurityError')}})
    }
    Object.defineProperty(navigator,'clipboard',{value:undefined,configurable:true})
  })
  await page.reload()
  await page.locator('.scope').waitFor()
  await button(page,'Session history').click()
  await expect(page.getByRole('alert')).toContainText('History unavailable')
  await button(page,'Close panel').click()
  await button(page,'End and save session').click()
  await expect(button(page,'Save PNG')).toBeEnabled()
  await button(page,'Copy text').click()
  await expect(page.locator('textarea')).toHaveValue(/DOG PASS/)
  await button(page,'Start another session').click()
  await phase(page,'ready')
})

test('hold limit, saved voice cues and analysis are opt-in',async({page})=>{
  await button(page,'Settings').click()
  await page.getByRole('switch',{name:'Classify sounds locally'}).click()
  await button(page,'Close panel').click()
  await mode(page,'Listen')
  await fakeInput(page)
  const urls:string[]=[]
  page.on('request',r=>urls.push(r.url()))
  await hold(page)
  await phase(page,'listening')
  await expect(status(page)).toHaveAttribute('data-phase','result',{timeout:15000})
  await page.mouse.up()
  await released(page)
  expect(urls.some(u=>u.includes('/model/'))).toBe(false)
  await page.locator('.result').getByText('Details').click()
  await expect(page.getByText('Classifier disabled.')).toBeVisible()
  await button(page,'Close panel').click()
  await button(page,'Settings').click()
  await expect(page.getByText(/No saved cues/)).toBeVisible()
})

test('cached classifier runs offline and level measurements use the input',async({page,context})=>{
  await page.evaluate(async()=>{await navigator.serviceWorker.ready})
  await mode(page,'Listen')
  for(const frequency of [1000,2000]){
    if(frequency===2000)await context.setOffline(true)
    await fakeInput(page,frequency)
    await hold(page)
    await phase(page,'listening')
    await page.waitForTimeout(1200)
    await page.mouse.up()
    await expect(page.locator('.pov')).toBeVisible({timeout:15000})
    await page.locator('.result').getByText('Details').click()
    await expect(page.locator('.panel-body')).not.toContainText('Model unavailable')
    const band=await page.getByText('Dominant band').locator('..').locator('dd').innerText()
    expect(Math.abs(parseInt(band)-frequency)).toBeLessThan(50)
    await button(page,'Close panel').click()
    await expect(page.locator('.backdrop')).toHaveCount(0)
  }
  await context.setOffline(false)
})

test('physical and LCD guide controls advance one card per tap',async({page},info)=>{
  const tap=async(selector:string)=>{
    if(info.project.use.hasTouch)await page.locator(selector).tap()
    else await page.locator(selector).click()
  }
  await tap('.shortcut')
  await tap('.ptt')
  await expect(page.locator('.guide-card strong')).toHaveText('Look aside')
  await tap('.guide-card button:last-child')
  await expect(page.locator('.guide-card strong')).toHaveText('Relax your hands')
  await tap('.keys:first-child .key:first-child')
  await expect(page.locator('.guide-card strong')).toHaveText('Look aside')
})
