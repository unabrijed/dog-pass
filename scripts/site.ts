import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {cards,guideLink,references,shareText,site,streetIntro,streetTitle} from '../src/content'
import {Illustration} from '../src/ui/GestureGuide'
import {Emblem,Icon,type IconName} from '../src/ui/Icon'
import {DeviceShell} from '../src/ui/DeviceShell'

const pages={
  home:{
    path:'/',name:'Dog Pass',
    title:'Dog Pass | Silent Street Dog Guide & Playful Dog Talk',
    description:'Nervous around street dogs? Read silent, illustrated tips or share them with a friend. At home, turn your voice into playful barks for your own dog.',
    alt:'Dog Pass handheld device showing silent advice for walking near street dogs.'
  },
  guide:{
    path:'/guide/',name:'Street dog guide',
    title:'What to Do Near Street Dogs | Silent Guide by Dog Pass',
    description:'A silent guide for walking near unfamiliar dogs. Learn what to do if a dog approaches, how to support a nervous friend and what to do after a bite.',
    alt:'Dog Pass street guide showing a person standing still with space between them and an unfamiliar dog.'
  },
  faq:{
    path:'/faq/',name:'Questions and answers',
    title:'How Dog Pass Works | Street Guide, Dog Sounds & Privacy',
    description:'Learn how to use the silent street guide, try a simulated conversation with a familiar dog and keep recordings and receipts on your device.',
    alt:'Dog Pass in Talk mode showing an example conversation with a pixel dog.'
  }
} as const
type Page=keyof typeof pages
const questions=[
  ['What is Dog Pass?', 'Dog Pass is a free pocket guide for people who feel nervous around street dogs. It opens silently. At home, you can also make playful barks and invent a conversation with your own dog.'],
  ['What should I do if a street dog approaches?', 'Stand still and stay calm. Turn slightly sideways, avoid staring and don’t run. Give the dog room to leave. Wait or back away slowly.'],
  ['Can I use a sound to get past a dog?', 'No. Keep Guide on and give the dog space. Avoid approaching it or playing sounds at it. Dog Pass cannot predict a bite or tell you when it is safe to pass.'],
  ['How do I help a friend who is afraid of dogs?', 'Offer to wait with them or take another route. Use Share guide to send a silent link they can read before a walk. Never push them to approach a dog.'],
  ['Does Dog Pass translate what dogs mean?', 'No. Dog Pass measures sounds and invents funny captions. A caption or a pixel dog reaction cannot reveal a dog’s feelings, establish consent or tell you to approach.'],
  ['How do I talk to my own dog?', 'Choose Talk. Hold the orange mic, say a familiar phrase and let go. Tap Original for your voice or Play woof for a synthetic bark shaped by your rhythm. Keep the volume low. Stop if your pet moves away or seems uneasy.'],
  ['How does Listen work?', 'Choose Listen and hold the mic during a bark. Release it to see measured sound events and a separate fictional reply. Optional YAMNet classification runs on your device and can be wrong.'],
  ['Can I try it without a dog or microphone?', 'Yes. In Talk, choose Play example. It uses a simulated bark and a scripted reply. The guide and example never request microphone access.'],
  ['Where do my recordings go?', 'Recordings stay on your device. They are temporary unless you save a cue. End session stores a local receipt without audio. Remove cues in Settings and receipts in History. The live device uses Vercel Web Analytics for page views.'],
  ['Can I use Dog Pass offline?', 'Open the site online once and let it finish loading. On browsers that support offline storage, the device, guide and FAQ remain available offline. The optional classifier needs a first online download.'],
  ['Who is the Department of Canine Affairs?', 'It is the fictional maker of the DP-01 device. Dog Pass is an independent educational and entertainment project. Its street tips draw on public health and veterinary sources linked below.']
] as const
const situations=[
  [3,'A dog is in my way','Stop well before you reach it. Wait at a distance or choose another route. Avoid squeezing past, stepping over a dog or moving into traffic.'],
  [0,'A dog is coming closer','Stand still. Turn slightly sideways and look away from its eyes. Keep your hands close. Don’t run, shout, reach out or make sudden movements.'],
  [4,'The dog is still nearby','Give it room to leave. Wait for it to move away or slowly back away while watching your footing. Don’t follow it or try to corner it.'],
  [5,'A dog is barking','Keep your distance. Don’t bark back or play sounds. A bark alone can’t tell you what a dog will do. If the dog approaches, stay still and avoid staring.'],
  [10,'My friend feels scared','Offer a choice. “We can wait here or go another way.” Stay calm together and give the dog space. Never pressure your friend to walk past.'],
  [8,'The dog is resting, eating or with puppies',cards[8][1]+' Keep away even if the dog seems friendly.']
] as const
const urgent='Wash the wound immediately with soap and water for at least 15 minutes. Seek urgent medical care now for a rabies assessment, even for a small scratch. If there is severe bleeding or immediate danger, call your local emergency service.'
const escape=(value:string)=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const icon=(name:IconName)=>renderToStaticMarkup(createElement(Icon,{name}))
const mark=renderToStaticMarkup(createElement(Emblem))
const absolute=(page:Page)=>site+pages[page].path
const preview=(page:Page)=>site+'/previews/'+page+'.jpg'
const sources=references.slice(0,3)
const orgId=site+'/#site'
function schema(page:Page){
  const {title,description}=pages[page],url=absolute(page)
  const base={'@id':url+'#page',name:title,description,url,inLanguage:'en',isPartOf:{'@id':orgId},image:preview(page)}
  const graph:unknown[]=[{'@type':'WebSite','@id':orgId,url:site+'/',name:'Dog Pass',inLanguage:'en'}]
  if(page==='home'){
    graph.push({'@type':'WebPage',...base,mainEntity:{'@id':url+'#app'}},{
      '@type':'WebApplication','@id':url+'#app',name:'Dog Pass',url,description,
      applicationCategory:'EducationalApplication',operatingSystem:'Any',browserRequirements:'JavaScript for interactive controls',
      isAccessibleForFree:true,offers:{'@type':'Offer',price:0,priceCurrency:'USD'},
      image:preview(page),featureList:['Silent street dog guide','Illustrated tips','Simulated sounds for familiar pets','On-device sound analysis','Shareable session receipts']
    })
  }else{
    const extra=page==='faq'?{'@type':'FAQPage',mainEntity:questions.map(([name,text])=>({
      '@type':'Question',name,acceptedAnswer:{'@type':'Answer',text}
    }))}:{'@type':'WebPage',citation:sources.map(([,link])=>link)}
    graph.push({...base,...extra,breadcrumb:{'@id':url+'#breadcrumb'}},{
      '@type':'BreadcrumbList','@id':url+'#breadcrumb',itemListElement:['home' as const,page].map((key,i)=>({
        '@type':'ListItem',position:i+1,name:pages[key].name,item:absolute(key)
      }))
    })
  }
  return JSON.stringify({'@context':'https://schema.org','@graph':graph}).replaceAll('<','\\u003c')
}
export function head(page:Page){
  const title=escape(pages[page].title),description=escape(pages[page].description)
  const url=absolute(page),image=preview(page),alt=escape(pages[page].alt)
  return [
    '<title>'+title+'</title>',
    '<meta name="description" content="'+description+'">',
    '<meta name="application-name" content="Dog Pass">',
    '<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1">',
    '<meta name="theme-color" content="#e8e4da">',
    '<meta name="apple-mobile-web-app-title" content="Dog Pass">',
    '<link rel="canonical" href="'+url+'">',
    '<link rel="alternate" type="text/markdown" href="'+url+'index.md">',
    '<link rel="describedby" type="text/plain" href="/llms.txt">',
    '<link rel="manifest" href="/manifest.webmanifest">',
    '<link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48">',
    '<link rel="icon" type="image/svg+xml" href="/dog.svg">',
    '<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">',
    ...Object.entries({'og:type':'website','og:site_name':'Dog Pass','og:title':title,'og:description':description,
      'og:url':url,'og:locale':'en_GB','og:image':image,'og:image:secure_url':image,'og:image:type':'image/jpeg',
      'og:image:width':'1200','og:image:height':'630','og:image:alt':alt}).map(([k,v])=>'<meta property="'+k+'" content="'+v+'">'),
    ...Object.entries({'twitter:card':'summary_large_image','twitter:title':title,'twitter:description':description,
      'twitter:image':image,'twitter:image:alt':alt}).map(([k,v])=>'<meta name="'+k+'" content="'+v+'">'),
    '<script type="application/ld+json">'+schema(page)+'</script>'
  ].join('\n  ')
}
export function deviceMarkup(){
  return renderToStaticMarkup(createElement(DeviceShell))
}
function guideBody(){
  const sections=situations.map(([index,title,text],i)=>
    '<section class="step" id="step-'+(i+1)+'"><div class="picture">'+
    renderToStaticMarkup(createElement(Illustration,{index}))+'</div><div><h2>'+escape(title)+'</h2><p>'+escape(text)+'</p></div></section>').join('')
  return '<h1>Street dog guide</h1><p class="lead">'+escape(streetIntro)+'</p>'+
    '<div class="actions"><button id="share" hidden>'+icon('share')+'Share guide</button><a href="#bite">'+icon('aid')+'Bite or scratch?</a></div>'+
    '<div id="copyBox" hidden><label for="url">Copy this link for a friend</label><input id="url" readonly value="'+guideLink+'"></div>'+
    '<p role="status" id="message"></p><div class="steps">'+sections+'</div>'+
    '<aside id="bite"><h2>'+icon('aid')+'Bitten or scratched?</h2><p>'+urgent+'</p>'+
    '<a href="'+sources[2][1]+'">WHO guidance on rabies ↗</a></aside>'+
    '<p class="limit">Dog Pass cannot predict a bite or tell you when it’s safe to pass. Don’t use sounds to move an unfamiliar dog.</p>'
}
function faqBody(){
  return '<h1>How Dog Pass works</h1><p class="lead">Silent help on the street. Playful conversations with your dog at home.</p>'+
    '<div class="actions"><a href="/guide/">'+icon('Guide')+'Street guide</a><a href="/#talk">'+icon('Talk')+'Talk to my dog</a></div>'+
    '<div class="questions">'+questions.map(([question,answer],i)=>'<details id="question-'+(i+1)+'"'+(i===0?' open':'')+'><summary>'+
      escape(question)+'</summary><p>'+escape(answer)+'</p></details>').join('')+'</div>'
}
function fieldPage(page:'guide'|'faq'){
  const guide=page==='guide'
  return '<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'+
    head(page)+'\n<link rel="stylesheet" href="/field.css"><script defer src="/field.js"></script></head><body>'+
    '<main><header><a href="/" aria-label="Dog Pass home">'+mark+'Dog Pass</a><span>'+icon('mute')+'Silent</span></header>'+
    '<div class="serial">DP-01 / '+(guide?'Field guide':'Field manual')+'</div>'+(guide?guideBody():faqBody())+
    '<footer><h2>Sources</h2>'+ (guide?sources:references).map(([name,url])=>'<a href="'+url+'">'+escape(name)+' ↗</a>').join('')+
    '<nav><a href="/">← Dog Pass</a><a href="'+(guide?'/faq/':'/guide/')+'">'+(guide?'Questions &amp; answers':'Street dog guide')+' →</a></nav></footer></main></body></html>'
}
export function documents(){
  const refs=sources.map(([name,url])=>'- ['+name+']('+url+')').join('\n')
  const home=['# Dog Pass',pages.home.description,streetTitle+' '+streetIntro,
    'Use Guide around unfamiliar dogs. Do not use sound to try to clear a path. Dog Pass cannot predict bites or guarantee safe passage.',
    'Talk and Listen are for familiar pets only. Sounds are simulations and captions are fictional. No microphone access is needed for the example.',
    '[Open the device]('+site+'/) · [Read the guide]('+guideLink+') · [Questions]('+absolute('faq')+')'].join('\n\n')
  const guide=['# Street dog guide',streetIntro,...situations.map(([,title,text])=>'## '+title+'\n\n'+text),
    '## Bitten or scratched?\n\n'+urgent,'Dog Pass cannot predict a bite or tell you when it’s safe to pass.',
    '## Sources\n\n'+refs,'[Guide]('+guideLink+')'].join('\n\n')
  const faq=['# How Dog Pass works',...questions.map(([q,a])=>'## '+q+'\n\n'+a),'[Questions and answers]('+absolute('faq')+')'].join('\n\n')
  return {
    'guide/index.html':fieldPage('guide'),'faq/index.html':fieldPage('faq'),
    'index.md':home,'guide/index.md':guide,'faq/index.md':faq,
    'llms-full.txt':[home,guide,faq].join('\n\n---\n\n'),
    'field.js':'const shareText='+JSON.stringify(shareText)+', guideLink='+JSON.stringify(guideLink)+';\n'
  }
}
