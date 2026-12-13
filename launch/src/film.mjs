import {device} from './device.mjs'
import {drawDog} from '../../src/ui/dogArt.ts'
import {length,out,slide,smooth,walkIn} from './motion.mjs'
import {scenery} from './scenery.mjs'

const el=q=>document.querySelector(q)
const all=q=>[...document.querySelectorAll(q)]
const vertical=document.body.classList.contains('portrait')
const ink=['#23241f','#a73413','#ff6729','#f6f2e8','#fffdf6']

function cast() {
  const room=el('#room canvas'),street=el('#street canvas')
  const walk=scenery(el('#journey canvas'),'journey',vertical)
  const outside=scenery(street,'street',vertical)
  const inside=scenery(room,'room',vertical)
  const captionDog=el('.pet canvas').getContext('2d')
  const brandDog=el('.endPet canvas').getContext('2d',{willReadFrequently:true})
  function draw(t) {
    if(t<0)walk(t+walkIn)
    else if(t<3.2)outside(t)
    if(t>=15.9&&t<19.35)inside(t-16)
    if(t>=25.33&&t<28.1){
      const time=t-25.4
      drawDog(captionDog,{frame:Math.floor(time*10),
        pose:time<.66?'think':time<1.32?'listen':'play',look:time<.73?1:0,blink:time>1.05&&time<1.18})
      el('.panelHeader strong').textContent='00:0'+Math.floor(t-21.7)
    }
    if(t>=27.95){
      // Land the little heart on the last note, then settle to a still
      // end frame while the chord decays.
      const time=Math.min(t-28,4.4)
      const frame=Math.floor(time<1.36?time*9:60+(time-3.46)*9)
      drawDog(brandDog,{pose:time<.32?'wake':time<1.36?'play':'idle',
        frame,twitch:time>2.07&&time<2.23,
        look:time>1.8&&time<2.4?-1:0,blink:(time>2.51&&time<2.66)||(time>3.23&&time<3.36)},ink)
      // The little floating heart matches the orange hardware.
      const pixels=brandDog.getImageData(47,2,8,11)
      for(let i=0;i<pixels.data.length;i+=4)if(pixels.data[i+3]){
        pixels.data[i]=255;pixels.data[i+1]=83;pixels.data[i+2]=25
      }
      brandDog.putImageData(pixels,47,2)
    }
  }
  return {draw,room,street}
}

export function mount(timeline){
  let product,now=0
  const scenes=cast()
  const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches
  // Capture workers can seek directly to any frame, in either direction.
  const playhead={
    get seconds(){return now},
    set seconds(t){
      now=t
      scenes.draw(t-walkIn)
      if(product)product(t-walkIn)
    }
  }
  const from=(target,start,duration,values,ease=out)=>{
    const end={duration,ease,immediateRender:true}
    const beginning={}
    for(const [key,pair] of Object.entries(values)) {
      if(reduce&&key!=='opacity')continue
      beginning[key]=pair[0];end[key]=pair[1]
    }
    timeline.fromTo(target,beginning,end,start+walkIn)
  }
  const move=(target,start,duration,values,ease=smooth)=>{
    if(reduce)values={opacity:values.opacity??1}
    timeline.to(target,{...values,ease,duration},start+walkIn)
  }
  const v=vertical
  move('#street .question',2.11,.26,{opacity:0,y:-30})
  move('#street',2.34,.115,{opacity:0})
  from('.hero',2.98,.56,{opacity:[0,1],x:[v?0:-64,0],y:[v?52:0,0]})
  move('.hero',5.83,.24,{opacity:0,x:v?0:-115,y:v?-5:0})

  // Let the message follow the shared link. The thumbnail stays readable.
  from('#send',12.10,.355,{clipPath:['inset(100% 0% 0% 0%)','inset(0% 0% 0% 0%)'],opacity:[.5,1]},slide)
  from('.message',13.61,.41,{opacity:[0,1],y:[50,0],scale:[.93,1]})
  timeline.set('#orange',{opacity:1},15.3+walkIn)
  move('#room .question',17.92,.26,{opacity:0,y:-30})
  move('#room',18.18,.11,{opacity:0})
  from('.demoTitle',19.29,.39,{opacity:[0,1],x:[v?0:-80,0],y:[v?48:0,0]})
  move('.demoTitle',v?21.035:21.13,v?.18:.22,{opacity:0,x:v?0:-104,y:v?-24:0})

  // The result is marked as fiction before the two halves of the joke.
  from('#reply',25.43,.19,{opacity:[0,1]},smooth)
  const [first,second]=all('.quote .line span')
  from(first,25.67,.39,{clipPath:['inset(0% 100% 0% 0%)','inset(0% 0% 0% 0%)']},'steps(12)')
  from(second,26.16,.46,{clipPath:['inset(0% 100% 0% 0%)','inset(0% 0% 0% 0%)']},'steps(15)')
  from('.endCopy',28,.48,{opacity:[.85,1],y:[54,0]})
  from('.endPet',28,.48,{opacity:[.86,1],y:[33,0],scale:[.965,1]})
  from('.site svg',28.41,.32,{x:[-12,0],y:[12,0],opacity:[0,1]})
  timeline.to(playhead,{seconds:length,duration:length,ease:'none'},0)
  scenes.draw(-walkIn)
  const sources=all('#resources img')
  const images=Object.fromEntries(sources.map(img=>[img.dataset.asset,img]))
  window.dogPassReady=Promise.all([document.fonts.ready, ...all('img').map(img=>img.decode())])
    .then(()=>{
      const render=device(el('#device'),images,el('#shadow'),scenes)
      product=t=>{
        if(!reduce)return render(t)
        const stops=[3.92,6.49,7.34,9.15,11.79,15,20.28,21.51,23.32,24.91,25.6]
        render(stops[[6.08,6.70,8.79,11.2,12.46,18.7,21.3,21.72,24.1,25.4,26].findIndex(end=>t<end)]??t)
      }
      product(now-walkIn)
    })
  timeline.seek(0)
}
