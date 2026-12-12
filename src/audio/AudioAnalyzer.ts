export type Clip = { samples:Float32Array; rate:number }
export type Pulse = {start:number; end:number; level:number}
export type Analysis = ReturnType<typeof analyze>
const db=(n:number)=>Math.max(-96,20*Math.log10(n))
const mean=(a:number[])=>a.reduce((s,x)=>s+x,0)/Math.max(1,a.length)

// In-place radix-2 FFT. Accumulate power across Hann-windowed frames.
function spectrum({samples,rate}:Clip){
  const N=1024, bins=new Float64Array(N/2), re=new Float64Array(N), im=new Float64Array(N)
  const win=Float64Array.from(re,(_,i)=>.5-.5*Math.cos(2*Math.PI*i/(N-1)))
  const rev=Uint16Array.from(re,(_,i)=>{
    let n=0
    for(let bit=N;bit>1;bit>>=1){n=2*n+(i&1); i>>=1}
    return n
  })
  for(let start=0;start<samples.length;start+=Math.max(N,Math.floor(rate*.04))){
    for(let i=0;i<N;i++)re[rev[i]]=(samples[start+i]??0)*win[i]
    im.fill(0)
    for(let len=2;len<=N;len*=2){
      const dx=Math.cos(2*Math.PI/len),dy=-Math.sin(2*Math.PI/len)
      for(let j=0;j<N;j+=len){
        let x=1,y=0
        for(let i=j;i<j+len/2;i++){
          const k=i+len/2,r=x*re[k]-y*im[k],s=x*im[k]+y*re[k]
          re[k]=re[i]-r; im[k]=im[i]-s; re[i]+=r; im[i]+=s
          const nx=x*dx-y*dy; y=x*dy+y*dx; x=nx
        }
      }
    }
    for(let k=1;k<bins.length;k++) bins[k]+=re[k]**2+im[k]**2
  }
  let total=0, weighted=0, peak=0
  const bands=[0,0,0]
  bins.forEach((power,i)=>{
    const f=i*rate/N
    total+=power
    weighted+=power*f
    if(power>bins[peak])peak=i
    bands[f<400?0:f<2000?1:2]+=power
  })
  const dominant=total>0&&bins[peak]/total>.16&&peak>1?Math.round(peak*rate/N):null
  return {dominant,centroid:Math.round(weighted/(total||1)),bands:bands.map(b=>Math.round(100*b/(total||1)))}
}

export function analyze(clip:Clip) {
  const {samples,rate}=clip
  const frame=Math.round(rate*.02), duration=samples.length/rate
  const envelope:number[]=[]
  let sum=0
  for(let i=0;i<samples.length;i+=frame){
    let energy=0
    const end=Math.min(i+frame,samples.length)
    for(let j=i;j<end;j++)energy+=samples[j]**2
    sum+=energy
    envelope.push(Math.sqrt(energy/(end-i)))
  }
  const sorted=[...envelope].sort((a,b)=>a-b)
  const floor=sorted[Math.floor(.15*sorted.length)]??0, peak=sorted.at(-1)??0
  const threshold=Math.max(.004,Math.min(peak*.6,Math.max(floor*2.5,peak*.12)))
  const events:Pulse[]=[]
  let active:Pulse|undefined
  envelope.forEach((rms,i)=>{
    if(rms<threshold)return
    const start=i*frame/rate
    if(!active||start-active.end>.1){
      active={start,end:start,level:0}
      events.push(active)
    }
    active.end=Math.min(duration,start+frame/rate)
    active.level=Math.max(active.level,rms)
  })
  const pulses=events.filter(e=>e.end-e.start>=.038)
  const levels=spectrum(clip)
  const silent=peak<.004
  const intervals=pulses.slice(1).map((p,i)=>p.start-pulses[i].start)
  return {
    duration,envelope,peak,pulses,intervals,interval:mean(intervals),silent,
    noise:db(floor),sustained:floor>.018&&floor>peak*.33,
    loudness:db(Math.sqrt(sum/Math.max(1,samples.length))),
    ...levels,dominant:silent?null:levels.dominant
  }
}
export function observation(a:Analysis){
  if(a.silent)return 'No clear sound'
  if(a.sustained)return 'High sustained level'
  const n=a.pulses.length
  if(!n)return 'Sound detected'
  return n+(a.pulses.every(e=>e.end-e.start<.45)?' short':'')+' sound event'+(n>1?'s':'')
}
