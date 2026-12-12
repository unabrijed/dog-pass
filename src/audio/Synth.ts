import type {Preset} from '../machine'
import type {Analysis, Clip, Pulse} from './AudioAnalyzer'
const rate=16000
const tunes:Record<Preset,number[]>={
  Hello:[245,310], Play:[285,352,310], Praise:[242,285,318],
  Walk:[280,270,324,300], Bye:[310,220], Custom:[274,310,250]
}

// Each syllable has a rounded attack, a moving vowel resonance and a soft
// downward pitch bend. All six harmonics are well within the audible range.
function voice(pulses:Pulse[],notes:number[],duration:number,envelope?:number[],peak=1):Clip{
  const samples=new Float32Array(Math.ceil(rate*duration))
  pulses.forEach((p,j)=>{
    let phase=0
    const length=p.end-p.start
    for(let i=Math.round(p.start*rate);i<Math.min(samples.length,p.end*rate);i++){
      const t=i/rate-p.start,u=Math.max(0,t/length)
      const vowel=Math.sin(Math.PI*u)**.72
      const note=notes[j%notes.length]*(.83+.46*vowel-.08*u+.016*Math.sin(40*t))
      phase+=note*2*Math.PI/rate
      const amp=envelope ? .42+.58*(envelope[Math.floor(i/rate/.02)]??0)/peak : 1
      const sound=Math.sin(phase)+(.32+vowel*.26)*Math.sin(2*phase)+
        (.4-.28*vowel)*Math.sin(3*phase)+.13*vowel*Math.sin(4*phase)+.06*Math.sin(6*phase)
      samples[i]=.38*sound*amp*(.6+.4*p.level/peak)*vowel*Math.exp(-u*.5)
    }
  })
  return {samples,rate}
}

export function simulate(preset:Preset,a?:Analysis):Clip{
  const notes=tunes[preset]
  if(a){
    const syllables:Pulse[]=[]
    for(const p of a.pulses){
      const count=Math.ceil((p.end-p.start)/.45)
      const len=(p.end-p.start)/count
      for(let i=0;i<count;i++){
        const start=p.start+len*i
        syllables.push({...p,start,end:start+Math.max(.085,len*.96)})
      }
    }
    return voice(syllables,notes,a.duration+.08,a.envelope,a.peak||1)
  }
  const pulses=notes.map((_,i)=>({start:.06+i*.34,end:.06+i*.34+(i===notes.length-1?.34:.215),level:1}))
  return voice(pulses,notes,pulses.at(-1)!.end+.12)
}

export function demo(index:number){
  const sets=[[0,.44,1.15],[0,.72],[0,.31,.69,1.24],[0]]
  const starts=sets[index%sets.length]
  return voice(starts.map((t,i)=>({start:.14+t,end:.14+t+(i%2?.27:.21),level:i%2?.64:1})),[268,216,300,277],starts.at(-1)!+.65)
}
