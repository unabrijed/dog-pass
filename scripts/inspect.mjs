import {chromium} from '@playwright/test'
import {mkdir} from 'node:fs/promises'
const browser=await chromium.launch()
const dir='test-results/pass-'+(process.argv[2]||'1')
await mkdir(dir,{recursive:true})
const page=await browser.newPage({deviceScaleFactor:1})
page.on('pageerror',err=>console.error('Page error',err))
page.on('console',msg=>{if(['error','warning'].includes(msg.type()))console.log(msg.type(),msg.text())})
page.on('response',r=>{if(!r.ok()&&r.status()>=400)console.error('failed resource',r.url(),r.status())})
async function snap(name){
  await page.waitForTimeout(360)
  console.log(name,await page.evaluate(()=>{
    const el=document.querySelector('.device')
    const b=el.getBoundingClientRect()
    const sizes=[...document.querySelectorAll('.lcd, .ptt, .key, .switch, .utility, .terminal, .dog')].map(e=>[e.className,e.clientWidth,e.clientHeight,e.scrollHeight-e.clientHeight])
    return JSON.stringify({size:[b.width,b.height],scroll:[document.body.scrollWidth-innerWidth,document.body.scrollHeight-innerHeight],sizes})
  }))
  await page.screenshot({path:dir+'/'+name+'.png',fullPage:true})
}
try{
  await page.goto(process.env.APP_URL||'http://127.0.0.1:5173/')
  await page.locator('.scope').waitFor()
  await page.evaluate(()=>document.fonts.ready)
  for(const [width,height] of [[390,844],[1440,900],[768,1024],[430,932],[360,800]]){
    await page.setViewportSize({width,height})
    await snap('ready-'+width)
  }
  const button=name=>page.getByRole('button',{name,exact:true})
  await button('Play').click()
  await snap('preview')
  await button('Listen').first().click()
  await snap('listen')
  await button('Try simulated demo').click()
  await page.locator('.pov').waitFor()
  await snap('result')
  await page.locator('.switch').getByText('Guide').click()
  await snap('guide')
  await button('Settings').click()
  await snap('settings')
  await button('Close panel').click()
  await page.locator('.switch').getByText('Talk').click()
  await button('End and save session').click()
  await page.locator('.paper canvas').waitFor()
  await page.waitForTimeout(1600)
  await snap('receipt')
}finally{await browser.close()}
