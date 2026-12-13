import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync} from 'node:fs'
import {build} from 'esbuild'
import {length,clamp} from './motion.mjs'

// Mix a 120 bpm instrumental around the actual app sounds, leaving gaps
// for the greeting, the two woofs, the doorbell and the printer ratchet.
export async function soundtrack() {
  const {outputFiles:[app]}=await build({stdin:{contents:`
    export {analyze} from '../src/audio/AudioAnalyzer'
    export {simulate,demo} from '../src/audio/Synth'
  `,resolveDir:process.cwd()},bundle:true,format:'esm',write:false})
  const {analyze,simulate,demo}=await import('data:text/javascript;base64,'+Buffer.from(app.contents).toString('base64'))
  const rate=48000, size=length*rate, tau=2*Math.PI
  const sin=t=>Math.sin(tau*t), freq=n=>440*2**((n-69)/12)
  const recorded=new Float32Array(26400)
  const buf=readFileSync('src/hello.wav')
  recorded.set(Float32Array.from(new Int16Array(buf.buffer,buf.byteOffset+44,(buf.length-44)/2),v=>v/32768),3600)
  const voice={samples:recorded,rate:24000}
  const woof=simulate('Hello',analyze(voice)),barks=demo(0)
  const wave=c=>{
    let a=analyze(c)
    return a.envelope.map(x=>Math.round(100*x/a.peak))
  }
  writeFileSync('build/levels.json',JSON.stringify({recording:wave(voice),playing:wave(woof),listening:wave(barks)}))
  const stereo=()=>[new Float32Array(size),new Float32Array(size)]
  const music=stereo(),fx=stereo(),bus=stereo(),wet=stereo()
  let seed=4201
  const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/2147483648-1}
  function sound(track,start,duration,gain,pan,fn,send=0) {
    const s=Math.round(start*rate),n=Math.min(size-s,Math.round(duration*rate))
    const l=Math.sqrt(1-pan),r=Math.sqrt(1+pan)
    for (let i=0;i<n;i++){
      const a=gain*fn(i/rate,i/duration/rate)*clamp((n-i)/100)
      const k=s+i
      if(k<0)continue
      track[0][k]+=l*a; track[1][k]+=r*a
      wet[0][k]+=l*a*send;wet[1][k]+=r*a*send
    }
  }
  function clip(c,start,gain) {
    sound(fx,start,c.samples.length/c.rate,gain,0,t=>{
      const pos=t*c.rate,i=Math.min(c.samples.length-1,Math.floor(pos))
      return c.samples[i]+((c.samples[i+1]??0)-c.samples[i])*(pos-i)
    },.08)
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
  const harmony=[
    [38, [54,57,61,64]], [42,[57,61,64,66]], [43,[55,59,62,66]], [45,[55,59,61,64]],
    [38,[54,57,61,64]], [47,[57,62,66,69]], [43,[55,59,62,66]], [45,[55,59,61,64]],
    [43,[55,59,62,66]], [45,[55,59,61,64]], [38,[54,57,61,64]]]
  for(let bar=1;bar<=10;bar++){
    const t=bar*2,[root,notes]=harmony[bar]
    const sparse=[3,4,6,7].includes(bar)
    if(bar!==7){
      bass(t,root,.43);kick(t)
      chord(t+.246,notes,.97)
      if(bar!==10){
        pop(t+.5,.89)
        if(!sparse){bass(t+.626,root+12,.19,.74);kick(t+.755,.65)}
        bass(t+1,root+(bar===1?7:0),.32,.93)
        kick(t+1,.82)
        if(!sparse){chord(t+1.25,notes,.88);bass(t+1.39,root+7,.25,.8)}
        pop(t+1.5,.86)
        if(bar===2||bar===5||bar===8)bass(t+1.75,root+12,.18,.74)
        for(let i=0;i<8;i++){
          if(sparse&&i%2===0)continue
          hat(t+i*.25+(i%2?.012:0),i%2?.89:.43,i%2?.26:-.3,i===7&&bar%2===1)
        }
      }
    }
  }
  // A four-note motif returns on the receipt and resolves on the logo.
  const tune=[[0,78],[.26,81],[.65,83],[.89,81],[1.26,76],[1.75,74]]
  for(const [i,n] of tune){
    pluck(2.02+i,n,.084,.43,i%1-.38)
    pluck(16.02+i,n-5,.072,.37,.31-i%1)
    pluck(18.02+i,n+2,.074,.48,i%1-.37)
  }
  for (const [t,n] of [[4,76],[4.39,73],[4.75,69],[5,74],[6.79,79],[7.03,78],[7.28,76],
    [9.03,69],[9.29,73],[9.52,76],[9.76,78],[12.14,79],[12.32,81],[12.51,86],[15.5,69],[15.75,73]])pluck(t,n,.065,.39,.12)
  for(const [i,n] of [74,78,81,86].entries())pluck(20.02+i*.12,n,.093,1.55-i*.08,(i-1.5)*.15)
  chord(20.0,harmony[0][1],1.08)
  function chime(t){
    for(const [i,f] of [739.99,587.33].entries()){
      sound(fx,t+i*.45,1.72,.128,i?.13:-.12,t=>
        clamp(t*620)*(sin(f*t)+.32*sin(2.002*f*t)*Math.exp(-5*t)+.16*sin(4.26*f*t)*Math.exp(-10*t))*Math.exp(-3.9*t),.4)
    }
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
  chime(.075); chime(13.68)
  tick(.03,.12);tick(.425,.079);tick(.757,.086);tick(1.125,.14)
  clip(barks,1.08,.27)
  sweep(1.67,.7,.24,-.14)
  key(2.43,.75)
  sweep(4.65,.62,.22,.12)
  key(5.5);clip(voice,5.56,.57);key(6.66,.71)
  sweep(6.72,.59,.18,-.18)
  tick(7.78,.21);clip(woof,7.82,.82)
  sweep(9.03,.48,.24,.14)
  key(9.49,.76);key(9.71,.58)
  sweep(9.81,.63,.18,-.32)
  clip(barks,10.4,.54)
  for(const i of [0,.085])tick(12.19+i,.17,1190+i*2500)
  sweep(12.13,.66,.17,.32)
  for(let i=0;i<18;i++)tick(12.94+i*.047,.052,970+(i%5)*186)
  // Thermal printer, sheet release and rubber-stamp thud.
  sweep(15.16,.46,.23,-.1)
  for(let i=0;i<18;i++){
    const t=15.39+i*.048
    tick(t,.107,510+i%3*95)
    sound(fx,t,.052,.052,-.07,t=>(sin((222+i%4*10)*t)+.38*rand())*Math.exp(-39*t))
  }
  key(16.29,.61)
  sweep(16.44,.33,.29,.08)
  key(16.75,1.24)
  sound(fx,16.75,.31,.34,.07,t=>clamp(1700*t)*(sin(65*t+1.3*(1-Math.exp(-t*119)))*Math.exp(-18*t)+rand()*.57*Math.exp(-80*t)),.26)
  sweep(18.1,.57,.32,.12)
  key(18.56,.84)
  for(const [i,f] of [440,660,880].entries())sound(fx,18.67+i*.064,.18,.097,0,t=>clamp(t*333)*Math.exp(-37*t)*sin(f*t),.12)
  tick(19.16,.103)
  // Small early reflections. The music ducks under each demonstration.
  for(let i=0;i<size;i++){
    const t=i/rate
    const focus=[[5.56,6.45],[7.74,8.86],[10.43,12],[13.3,15.38]]
      .reduce((f,[a,b])=>Math.max(f,Math.min(clamp((t-a+.1)/.1),clamp((b+.21-t)/.21))),0)
    for(let c=0;c<2;c++){
      const echoes=[[.042,.53],[.097,.4],[.143,.32],[.216,.29],[.374,.18],[.52,.096]]
        .reduce((s,[d,g],j)=>s+(wet[(c+j)%2][i-Math.round((d+.006*c)*rate)]||0)*g,0)
      const value=music[c][i]*(1-.63*focus)+fx[c][i]+echoes
      bus[c][i]=Math.tanh(value*1.55)*clamp((length-t)/.39)
    }
  }
  const out=new Float32Array(size*2)
  for(let i=0;i<size;i++){out[i*2]=bus[0][i];out[i*2+1]=bus[1][i]}
  if(!out.every(Number.isFinite))throw Error('Non-finite sample in mix')
  execFileSync('ffmpeg',['-loglevel','error','-y','-f','f32le','-ar',String(rate),'-ac','2','-i','pipe:0',
    '-af','highpass=f=31,alimiter=limit=0.78:attack=4:release=60:level=0:latency=1','-c:a','pcm_s16le','build/assets/score.wav'],{input:Buffer.from(out.buffer)})
}
