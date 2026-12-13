import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync} from 'node:fs'
import {build} from 'esbuild'
import {length,clamp,unit,cue,walkIn} from './motion.mjs'
import {lines} from './lines.mjs'

// The Guide sequence has a quiet instrumental bed and narration. All
// interface effects and the actual Talk example are confined to home.
export async function soundtrack() {
  const {outputFiles:[app]}=await build({stdin:{contents:`
    export {analyze} from '../src/audio/AudioAnalyzer'
    export {simulate,demo} from '../src/audio/Synth'
  `,resolveDir:process.cwd()},bundle:true,format:'esm',write:false})
  const {analyze,simulate,demo}=await import('data:text/javascript;base64,'+Buffer.from(app.contents).toString('base64'))
  const rate=48000, size=length*rate, tau=2*Math.PI
  const sin=t=>Math.sin(tau*t), freq=n=>440*2**((n-69)/12)
  const woof=simulate('Walk'),barks=demo(0)
  if(Math.abs(woof.samples.length/woof.rate-(cue.listen-cue.play))>.001)throw Error('Check Walk demo length')
  const wave=c=>{
    let a=analyze(c)
    return a.envelope.map(x=>Math.round(100*x/a.peak))
  }
  writeFileSync('build/levels.json',JSON.stringify({playing:wave(woof),listening:wave(barks)}))
  const stereo=()=>[new Float32Array(size),new Float32Array(size)]
  const music=stereo(),spoken=stereo(),fx=stereo(),bus=stereo(),wet=stereo()
  let seed=4201
  const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/2147483648-1}
  function sound(track,start,duration,gain,pan,fn,send=0) {
    const s=Math.round((walkIn+start)*rate),n=Math.min(size-s,Math.round(duration*rate))
    const l=Math.sqrt(1-pan),r=Math.sqrt(1+pan)
    for (let i=0;i<n;i++){
      const a=gain*fn(i/rate,i/duration/rate)*clamp((n-i)/100)
      const k=s+i
      if(k<0)continue
      track[0][k]+=l*a; track[1][k]+=r*a
      wet[0][k]+=l*a*send;wet[1][k]+=r*a*send
    }
  }
  function clip(c,start,gain,track=fx,send=.08) {
    sound(track,start,c.samples.length/c.rate,gain,0,t=>{
      const pos=t*c.rate,i=Math.min(c.samples.length-1,Math.floor(pos))
      return c.samples[i]+((c.samples[i+1]??0)-c.samples[i])*(pos-i)
    },send)
  }
  function pluck(start,n,gain,len=.4,pan=0,wood=1) {
    const f=freq(n)
    sound(music,start,len,gain,pan,(t,u)=>{
      const p=f*t+.00037*f*(1-Math.exp(-t*155))
      const a=sin(p+.17*wood*Math.exp(-35*t)*sin(2.005*p))
        +.22*sin(2*p)*Math.exp(-9*t)+.075*sin(3.015*p)*Math.exp(-8*t)
      return a*clamp(t*400)*Math.exp(-4.4*u)
    },.22)
  }
  function bass(start,n,len,accent=1) {
    const f=freq(n)
    sound(music,start,len,.205*accent,0,(t,u)=>{
      const p=f*t+.095*(1-Math.exp(-t*83))
      const body=sin(p)+.35*sin(p*2)+.15*Math.exp(-19*t)*sin(3*p)
      return Math.tanh(1.26*body)*clamp(370*t)*Math.exp(-1.45*u)*clamp((1-u)*6)
    })
  }
  function kick(start,gain=1) {
    sound(music,start,.325,.36*gain,0,t=>clamp(t*1100)*(
      sin(52*t+2.36*(1-Math.exp(-74*t)))*Math.exp(-14*t)+.16*rand()*Math.exp(-600*t)))
  }
  function pop(start,gain=1) {
    let last=0
    sound(music,start,.21,.21*gain,-.04,t=>{
      const y=rand(),z=y-last*.57;last=y
      const snap=[0,.009,.021].reduce((a,p)=>a+(t<p?0:Math.exp(-(t-p)*118)),0)
      return (z*(.4*snap+.19*Math.exp(-15*t))+sin(176*t+.65*(1-Math.exp(-t*85)))*Math.exp(-34*t))*.88
    },.17)
  }
  function hat(start,gain,pan,long=false) {
    let last=0
    sound(music,start,long?.18:.07,.047*gain,pan,(t,u)=>{
      const y=rand(),h=y-last;last=y
      return h*Math.exp(-4.5*u)*clamp(t*1300)
    },.07)
  }
  function chord(start,notes,strength) {
    notes.forEach((n,i)=>{
      const f=freq(n)
      sound(music,start+.006*i,.49,.042*strength,(i-1.5)*.19,(t,u)=>{
        const p=t*f
        return (sin(p+.06*sin(3*p)*Math.exp(-t*20))+.42*sin(p*1.005)+.14*sin(2*p))*clamp(t*190)*Math.exp(-3.9*u)
      },.25)
    })
  }
  function tick(t,g=.125,f=950) {
    sound(fx,t,.07,g,0,t=>clamp(1600*t)*(sin(.24*f*t+.01*f*(1-Math.exp(-t*99)))*Math.exp(-92*t)+rand()*.46*Math.exp(-192*t)),.06)
  }
  function key(t,volume=1){
    tick(t,.25*volume,1370);tick(t+.018,.15*volume,1080)
    sound(fx,t,.14,.21*volume,-.08,t=>sin(108*t+1.33*(1-Math.exp(-t*86)))*Math.exp(-33*t),.15)
  }
  function sweep(t,len,gain,pan){
    let low=0,smooth=0
    sound(fx,t,len,gain,pan,(_,u)=>{
      low+=(rand()-low)*(.041+.082*u);smooth+=(low-smooth)*.015
      return (low-smooth)*Math.sin(Math.PI*u)**2
    },.25)
  }

  // A soft electric piano and a four-note figure. The same figure comes
  // back with a rhythm section after the cut to the room.
  function piano(start,n,length,gain,pan=0){
    const f=freq(n)
    sound(music,start,length,gain,pan,(t,u)=>{
      const p=f*t
      const attack=1-Math.exp(-t*122)
      const decay=Math.exp(-3.54*u)
      return (sin(p+.106*Math.exp(-5*t)*sin(2.001*p))+.42*sin(1.003*p)+
        .12*sin(2.004*p)*Math.exp(-2*t)+.042*sin(4.001*p)*Math.exp(-6*t))*attack*decay
    },.32)
  }
  const harmony=[
    [38,54,57,61,64],[45,55,59,61,64],[47,57,62,66,69],[43,54,59,62,69],
    [40,55,59,62,66],[45,55,59,61,64],[38,54,57,61,64],[43,55,59,62,66],
    [38,54,57,61,64],[42,57,61,64,66],[43,55,59,62,66],[45,55,59,61,64],
    [47,57,62,66,69],[43,55,59,62,66],[45,55,59,61,64],[38,54,57,61,64]
  ]
  // Pick up the opening question with the chord that leads into the reveal.
  piano(-walkIn+.04,43,2.52,.072)
  for(const [i,n] of [55,59,62,66].entries())piano(-walkIn+.05+i*.033,n,2.32,.036,(i-1.5)*.21)
  for(let i=0;i<16;i++){
    const t=i*2, [root,...voicing]=harmony[i]
    if(i<8){
      piano(t+.04,root+12,2.4,.058,-.12)
      piano(t+.09,root,2.78,.069)
      for(const [j,n] of voicing.entries()){
        piano(t+.1+j*.021,n,2.69,.028,(j-1.5)*.29)
        if(i<7)pluck(t+.75+.22*j,n+12,.026,.71,(1.5-j)*.31,.46)
      }
      if(i>0)pluck(t+.52,root+24,.039,.57,-.15,.6)
      if(i>3)pluck(t+1.25,root+12,.046,.65,.24,.8)
    }else{
      const space=i===11||i===13
      bass(t,root,.47,.78);kick(t,.81)
      chord(t+.25,voicing,.94)
      if(i===15)break
      if(!space){
        pop(t+.51,.59)
        bass(t+.635,root+12,.23,.67)
        kick(t+.749,.55)
        pop(t+1.51,.62)
        if(i!==12)chord(t+1.25,voicing,.9)
      }
      if(i!==11){
        bass(t+1,root+7,.33,.68);kick(t+1,.75)
        for(let j=0;j<8;j++)hat(t+j*.25+(j%2?.012:0),j%2?.59:.24,j%2?.27:-.3,j===7&&i%2===1)
      }
    }
  }
  for (const [at,n] of [[-1.93,74],[-1.54,78],[-.65,76],[.02,78],[.31,81],[1.79,76],[2.04,81],[2.27,85],[2.54,83],[3.54,81],
    [5.98,79],[6.15,78],[6.32,74],[8.34,71],[8.61,74],[10.59,76],[11,73],
    [12.46,78],[12.76,81],[13.49,76],[15.52,74],[15.76,78]]){
    piano(at,n,.94,.045,.18*Math.sin(at*5))
  }
  const tune=[[0,78],[.26,81],[.65,83],[.89,81],[1.26,76],[1.75,74]]
  for(const [i,n] of tune){
    pluck(16.02+i,n,.068,.48,i%1-.38)
    pluck(28.02+i,n+2,.04,.48,i%1-.37)
  }
  for(const [t,n] of [[18.01,76],[18.32,73],[18.67,69],[19,74],[20.77,79],[21.03,78],[21.28,76],
    [24.12,74],[24.38,78],[25.25,81],[25.59,85],[27.88,79]])pluck(t,n,.052,.36,.12)
  for(const [i,n] of [74,78,81,86].entries())pluck(31.1+i*.12,n,.078,1.64-i*.08,(i-1.5)*.17)
  chord(31.08,harmony[0].slice(1),.9)
  piano(31.09,50,1.86,.073)
  // Low air movement supports camera changes. No clicks, notifications,
  // simulated animal calls or microphone sounds play on the street.
  sweep(2.29,.76,.135,-.16)
  sweep(5.94,.45,.052,.12)
  sweep(10.96,.57,.078,.14)
  sweep(12.01,.54,.10,-.21)
  sweep(15.83,.44,.16,.21)
  sweep(18.26,.51,.154,-.22)
  key(18.92,.59);tick(19.07,.1)
  sweep(19.16,.42,.18,.17)
  sweep(21.11,.35,.15,.11)
  key(21.68,.48)
  clip(woof,cue.play,.69)
  sweep(23.68,.38,.18,-.18)
  key(24.09,.68);tick(24.28,.12)
  sweep(24.39,.38,.13,.14)
  for(let i=0;i<15;i++)tick(25.62+i*.045,.041,970+(i%5)*186)
  sweep(27.78,.38,.17,-.17)
  for(const [i,f] of [440,660,880].entries())sound(fx,28.15+i*.072,.2,.089,0,t=>clamp(t*333)*Math.exp(-32*t)*sin(f*t),.14)

  // Soft footfalls follow the four alternating heel strikes in the tracking shot.
  for(let i=0;i<4;i++){
    const at=.12+i*.5-walkIn
    let grain=0,low=0
    sound(fx,at-.033,.215,i===3?.096:.077,-.27+.06*i,t=>{
      grain+=.23*(rand()-grain)
      low+=.048*(grain-low)
      const hit=Math.max(t-.033,0)
      const sole=Math.sin(Math.PI*clamp(t/.156))**2
      const weight=clamp(hit*250)*Math.exp(-hit*30)
      return sole*(grain-low)*.78+weight*(sin(102*hit+.47*(1-Math.exp(-87*hit)))+.35*low)
    },.11)
  }

  // Match the short, locally synthesized reads before mixing. A small
  // pitch shift gives the joke its own character.
  const captions=[]
  const duck=[]
  for(const [key,start,words] of lines){
    const wave=readFileSync('src/voice/'+key+'.wav')
    const offset=wave.indexOf('data')+8
    if(wave.readUInt32LE(24)!==24000||wave.readUInt16LE(22)!==1||wave.readUInt16LE(34)!==16)throw Error('Bad voice format')
    const input=new Int16Array(wave.buffer,wave.byteOffset+offset,wave.readUInt32LE(offset-4)/2)
    const samples=Float32Array.from(input,v=>v/32768)
    const rms=Math.sqrt(samples.reduce((n,v)=>n+v*v,0)/samples.length)
    const hz=24000*(key==='reply'?1.075:key==='walk'?1.028:1)
    const end=start+samples.length/hz
    // Keep the complete take and a quiet beat before the camera or fade.
    if(key==='mic'&&end>walkIn+5.83)throw Error('Give the mic line more time before leaving the title')
    if(key==='end'&&end>length-1.5)throw Error('Leave room for the closing cadence')
    clip({samples,rate:hz},start-walkIn,.107/rms,spoken,key==='reply'?.088:.031)
    captions.push([Math.max(0,start-.035),end+.10,words])
    duck.push([start,end])
  }
  duck.push([walkIn+cue.play,walkIn+cue.listen])
  captions.push([walkIn+cue.play,walkIn+cue.listen-.045,'[Four playful synthetic woofs]'])
  captions.sort(([a],[b])=>a-b)
  const stamp=t=>new Date(Math.round(t*1000)).toISOString().slice(11,23).replace('.',',')
  const srt=captions.map(([start,end,text],i)=>{
    const limit=(captions[i+1]?.[0]??length)-.05
    const finish=Math.min(Math.max(end,start+1.3),limit)
    if(finish-start<.8)throw Error('Caption is too short for '+text)
    return (i+1)+'\n'+stamp(start)+' --> '+stamp(finish)+'\n'+text
  }).join('\n\n')
  writeFileSync('build/Dog-Pass.en.srt',srt+'\n')

  // Modest sidechain gain reduction keeps narration intelligible on phones.
  const gain=new Float32Array(size)
  for(const [a,b] of duck)for(let i=Math.max(0,Math.floor((a-.14)*rate));i<Math.min(size,(b+.29)*rate);i++){
    const t=i/rate
    gain[i]=Math.max(gain[i],Math.min(unit(t,a-.14,a),1-unit(t,b,b+.29)))
  }
  const taps=[[.042,.53],[.097,.4],[.143,.32],[.216,.29],[.374,.18],[.52,.096]]
  for(let i=0;i<size;i++){
    const t=i/rate
    for(let c=0;c<2;c++){
      const echoes=taps.reduce((s,[d,g],j)=>s+(wet[(c+j)%2][i-Math.round((d+.006*c)*rate)]||0)*g,0)
      const bed=music[c][i]*(t<walkIn+16?.83:.78)*(1-.64*gain[i])
      const value=bed+fx[c][i]+echoes*.78+spoken[c][i]
      bus[c][i]=Math.tanh(value*1.51)*clamp((length-t)/.52)
    }
  }
  const out=new Float32Array(size*2)
  for(let i=0;i<size;i++){out[i*2]=bus[0][i];out[i*2+1]=bus[1][i]}
  if(!out.every(Number.isFinite))throw Error('Non-finite sample in mix')
  execFileSync('ffmpeg',['-loglevel','error','-y','-f','f32le','-ar',String(rate),'-ac','2','-i','pipe:0',
    '-af','highpass=f=31,alimiter=limit=0.78:attack=4:release=60:level=0:latency=1','-c:a','pcm_s16le','build/assets/score.wav'],{input:Buffer.from(out.buffer)})
}
