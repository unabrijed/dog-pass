import {device} from './device.mjs'
import {drawDog} from '../../src/ui/dogArt.ts'
import {length,clamp,unit,out,slide,smooth} from './motion.mjs'
import levels from '../build/levels.json'

const el=q=>document.querySelector(q)
const all=q=>[...document.querySelectorAll(q)]
const vertical=document.body.classList.contains('portrait')
const ink=['#23241f','#a73413','#ff6729','#f6f2e8','#fffdf6']
function dog(q,t,options,palette) {
  const ctx=el(q+' canvas').getContext('2d')
  drawDog(ctx,{frame:Math.floor(12*t),...options},palette)
}
function meter(canvas,time,{color='#26381e',strength=0,count=99,amount=1,profile,position=0,thickness=.62}={}){
  const {width:w,height:h}=canvas,c=canvas.getContext('2d')
  c.clearRect(0,0,w,h)
  const dx=w/count
  for(let i=0;i<count;i++){
    const u=i/count,phase=Math.floor(time*24)/24
    const pattern=.42+.58*Math.abs(Math.sin(i*2.09+phase*10))
    const bell=(x,d)=>Math.exp(-(((u-x)/d)**2))
    let amp=.57*(bell(.5,.082)+.48*bell(.236,.052)+.48*bell(.764,.052))
    if(profile)amp=Math.sqrt(profile[Math.floor(u*profile.length)]/100)*.94
    const ripple=bell(.5+.14*Math.sin(phase*5),.225)
    const motion=.7+.22*Math.sin(phase*9+i*.36)
    const n=Math.round(Math.max(5,(h*.045+h*(amp*motion+strength*(.28+.66*ripple))*pattern)*amount))
    c.fillStyle=profile&&u>position?'#c9c5ba':color
    c.fillRect(Math.round(dx*(i+.14)),Math.round((h-n)/2),Math.round(dx*thickness),n)
  }
}

function illustrations(t) {
  if(t<2.15){
    const bark=levels.listening[Math.floor((t-1.08)*50)]||0
    const pose=t<.17?'idle':t<.73?'listen':t<1.16?'confused':t<1.8?'speak':'idle'
    dog('#intro .pet',t,{pose,look:t<.61?-1:0,blink:t>.71&&t<.84,twitch:t>.14&&t<.31,level:1})
    meter(el('#intro .meter'),t,{strength:.38*bark/100+.23*Math.max(0,1-Math.abs(t-.55)*6)})
    el('#intro .panelHeader strong').textContent=t<1?'00:00':'00:01'
  }
  if(t>=5.43&&t<6.94){
    const energy=levels.recording[Math.floor((t-5.56)*50)]||0
    meter(el('.bubble canvas'),t,{count:9,color:'#ff6327',strength:.58+energy*.004,amount:1.08})
  }
  if(t>=10&&t<12.58){
    meter(el('#listen .meter'),t,{profile:levels.listening,count:69,color:'#f45920',
      amount:1,position:unit(t,10.4,12.2),thickness:.68})
  }
  if(t>=12.7&&t<15.8){
    const ring=Math.max(0,1-Math.abs(t-13.76)*5,1-Math.abs(t-14.21)*5)
    dog('#reply .pet',t,{pose:t<13.6?'think':t<14.58?'confused':'play',
      level:ring,look:t>13.7&&t<14.32?1:0,blink:t>14.39&&t<14.51})
    meter(el('#reply .meter'),t,{strength:.64*ring})
  }
  if(t>18.2){
    const time=t-18.23
    dog('.endPet',time,{pose:time<.37?'wake':time<1.38?'play':'idle',
      frame:Math.floor((time<1.38?time:time-1.38)*9),twitch:time>2.05&&time<2.23,
      look:time>1.78&&time<2.37?-1:0,blink:time>2.51&&time<2.66},ink)
    const c=el('.endPet canvas').getContext('2d')
    // Give the floating pixel heart the orange ink of the mic key.
    const pixels=c.getImageData(47,2,8,11)
    for(let i=0;i<pixels.data.length;i+=4)if(pixels.data[i+3]){
      pixels.data[i]=255;pixels.data[i+1]=83;pixels.data[i+2]=25
    }
    c.putImageData(pixels,47,2)
  }
}

export function mount(timeline){
  let product,now=0
  // The property setter also runs on seek(..., true), so capture workers
  // can jump directly to any frame, including the middle of a key press.
  const playhead={
    get seconds(){return now},
    set seconds(t){
      now=t
      if(product)product(t)
      illustrations(t)
    }
  }
  const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches
  const from=(target,start,duration,values,ease=out)=>{
    const end={duration,ease,immediateRender:true}
    const beginning={}
    for(const [key,pair] of Object.entries(values)) {
      if(reduce&&!['opacity','clipPath'].includes(key))continue
      beginning[key]=pair[0];end[key]=pair[1]
    }
    timeline.fromTo(target,beginning,end,start)
  }
  function enter(q,time,dy=72){
    from(q,time,.53,{opacity:[0,1],y:[dy,0]})
  }
  function lines(q,time,gap=.075) {
    all(q).forEach((line,i)=>enter(line,time+i*gap))
  }
  const v=vertical
  // The cold open is already illustrated on frame zero.
  const headline=all('#intro .pixelTitle span')
  from(headline[2],.34,.26,{
    clipPath:['inset(0% 100% 0% 0%)','inset(0% 0% 0% 0%)'],opacity:[.08,1]
  },'steps(6)')
  timeline.to('#intro',{clipPath:'inset(0% 0% 100% 0%)',duration:.22,ease:smooth},1.84)
  enter('.hero .brand',2.39,78)
  lines('.tagline > div',2.48,.08)
  timeline.to('.hero',{x:v?0:-128,y:v?-135:0,opacity:0,duration:.28,ease:smooth},4.6)
  // Talk, then the switch moves to Listen under the same camera.
  if(v)timeline.set('.bubble',{xPercent:-50},0)
  from('.bubble',5.57,.31,{opacity:[0,1],scale:[.91,1],rotation:[4,-5],y:[32,0]})
  timeline.to('.bubble',{rotation:-3,duration:.72,ease:smooth},5.89)
  timeline.to('.bubble',{opacity:0,scale:.95,y:-44,duration:.18,ease:smooth},6.62)
  timeline.to('#orange',{opacity:0,duration:.27,ease:smooth},9.68)
  from('.listening .meter',10.19,.41,{opacity:[0,1],clipPath:['inset(0% 100% 0% 0%)','inset(0% 0% 0% 0%)']})
  lines('.listening > div',10.27)
  timeline.to('.listening',{x:v?0:122,y:v?-93:0,opacity:0,duration:.28,ease:smooth},12.19)
  from('#reply',12.76,.23,{clipPath:['inset(50% 0% 50% 0%)','inset(0% 0% 0% 0%)']},smooth)
  enter('#reply small',12.88,26)
  all('.quote .line span').forEach((line,i)=>from(line,12.96+i*.405,.42,{
    clipPath:['inset(0% 100% 0% 0%)','inset(0% 0% 0% 0%)']
  },'steps(12)'))
  // Pull the receipt into frame from below, land, then hit it with the stamp.
  from('#report',15.25,.44,{clipPath:['inset(100% 0% 0% 0%)','inset(0% 0% 0% 0%)']},slide)
  lines('.reportText > div',15.51)
  from('.paper',15.39,.93,{y:[v?1590:1180,0],rotation:[2,-5.6]},'power3.out')
  timeline.to('.paper',{y:10,rotation:-5.25,duration:.36,ease:smooth},16.33)
  from('.stamp',16.58,.17,{opacity:[0,1],scale:[1.96,1],rotation:[9,0]},'power3.in')
  timeline.to('.paper',{y:21,rotation:-6.05,scale:.981,duration:.055,ease:smooth},16.75)
  timeline.to('.paper',{y:6,rotation:-5.4,scale:1,duration:.29,ease:out},16.805)
  timeline.to('.paper',{y:-11,rotation:-4.7,duration:1.28,ease:'none'},17.1)
  from('#end',18.25,.455,{clipPath:['inset(0% 100% 0% 0%)','inset(0% 0% 0% 0%)']},slide)
  enter('#end .brand',18.52,77)
  from('.endPet',18.51,.49,{opacity:[0,1],y:[65,0],scale:[.93,1]})
  enter('.action',18.69,45)
  enter('.destination',18.9,36)
  from('.site svg',19.13,.34,{x:[-12,0],y:[12,0],opacity:[0,1]})
  timeline.to(playhead,{seconds:length,duration:length,ease:'none'},0)
  illustrations(0)
  const sources=all('#resources img')
  const images=Object.fromEntries(sources.map(img=>[img.dataset.asset,img]))
  window.dogPassReady=Promise.all([document.fonts.ready,...sources.map(img=>img.decode())])
    .then(()=>{
      const render=device(el('#device'),images,el('#shadow'))
      product=t=>render(reduce?[2.94,5.87,8.01,9.84,11.52,12.68][[5.2,6.95,9.16,10.1,12.5,22].findIndex(s=>t<s)]||t:t)
      product(now)
    })
  timeline.seek(0)
}
