import {useEffect,useRef} from 'react'
import {clock} from '../machine'
import {speaker} from '../audio/AudioEngine'
import {observation} from '../audio/AudioAnalyzer'
import type {Controls} from '../useDevice'
import {PixelDog} from './PixelDog'
import type {Pose} from './dogArt'
import {GestureGuide} from './GestureGuide'
import {Icon} from './Icon'

function Wave({d}:{d:Controls}){
  const canvas=useRef<HTMLCanvasElement>(null)
  const {phase,reduce,recorder,level,preview}=d
  useEffect(()=>{
    const c=canvas.current!.getContext('2d')!
    const data=new Uint8Array(1024)
    const active=['listening','recording','playing'].includes(phase)
    const envelope=phase==='preview'?preview?.analysis?.envelope:null
    let frame=0,last=-1000
    function render(now:number){
      if(active&&!reduce)frame=requestAnimationFrame(render)
      if(now-last<33)return
      last=now
      data.fill(128)
      if(phase==='playing')speaker.wave(data)
      else recorder.current?.wave(data)
      c.clearRect(0,0,600,56)
      c.fillStyle='#324329'
      let peak=0
      for(let i=0;i<100;i++){
        const p=i/99
        const x=i*6+1
        let h=0
        if(active){
          let low=0,high=0
          for(let j=i*10;j<i*10+10;j++){
            low=Math.min(low,data[j]-128)
            high=Math.max(high,data[j]-128)
          }
          peak=Math.max(peak,high,-low)
          c.fillRect(x,28-Math.min(28,Math.round(high*.9)),4,Math.max(2,Math.min(28,Math.round(high*.9))+Math.min(28,Math.round(-low*.9))))
          continue
        }else if(envelope){
          const start=Math.floor(p*(envelope.length-1))
          h=24*Math.max(...envelope.slice(start,start+Math.ceil(envelope.length/100)))/(preview?.analysis?.peak||1)
        }else{
          const dist=Math.abs(i-49.5)
          const bell=(v:number,w:number)=>Math.exp(-(((dist-v)/w)**2))
          h=(21*bell(0,8)+12*bell(18,5)+6*bell(31,3))*(.28+.72*Math.cos(i*1.86)**2)
        }
        const v=Math.round(h)
        c.fillRect(x,26-v,4,4+v*2)
      }
      level.current=Math.min(1,peak/39)
    }
    render(0)
    if(active&&reduce){
      const id=setInterval(()=>render(performance.now()),180)
      return()=>clearInterval(id)
    }
    return()=>cancelAnimationFrame(frame)
  },[phase,reduce,recorder,level,preview])
  return <canvas width="600" height="56" className="wave" ref={canvas} aria-hidden="true"/>
}
function dogState(d:Controls):Pose{
  if(d.phase==='ending')return 'exit'
  if(d.phase==='analysing')return 'think'
  if(d.phase==='listening'||d.phase==='recording')return 'listen'
  if(d.phase==='playing')return 'speak'
  if(d.reaction)return 'play'
  if(d.waking)return 'wake'
  if(d.issue||d.result&&d.result.match.status!=='matched')return 'confused'
  if(d.sleeping)return 'sleep'
  if(d.preset==='Play'&&d.phase==='preview')return 'play'
  return d.phase==='boot'?'sit':'idle'
}
function Dog({d}:{d:Controls}){
  return <button className="mascot" disabled={d.phase==='ending'} onClick={d.react} aria-label="Tap the pixel dog">
    <PixelDog pose={dogState(d)} reduce={d.reduce} token={d.reaction} level={d.level}/>
  </button>
}
function terminalText(d:Controls){
  switch(d.phase){
    case 'ending':return 'Session concluded.'
    case 'requesting':return 'Waiting for microphone…'
    case 'recording':return 'Recording your cue…'
    case 'listening':return 'Listening…'
    case 'analysing':return 'Examining evidence…'
    case 'playing':return d.playingOriginal?'Your recording':'Simulated voice'
    default:
      if(d.reaction)return 'Biscuit requested.'
      if(d.sleeping)return 'Off duty.'
      if(d.mode==='Listen')return 'Awaiting a sound.'
      if(d.preset==='Custom')return 'Record a familiar phrase.'
      return 'Awaiting statement.'
  }
}
function Result({d}:{d:Controls}){
  const {analysis,match,quote}=d.result!
  return <div className="result">
    <div className="observations"><Dog d={d}/><div>
      <small>{match.status==='demo'?'DEMO · SIMULATED':'OBSERVATIONS'}</small>
      <strong>{observation(analysis)}</strong>
      <span>{match.label?'Possible '+match.label:analysis.silent?'Below threshold':'Unable to identify sound'}</span>
    </div></div>
    <div className="pov"><small>DOG POV · FICTION</small>
      <strong>“{quote}”</strong>
      <button onClick={d.star} aria-label="Favourite quote" aria-pressed={d.session.quote===quote}><Icon name="star"/></button>
    </div>
    <div className="lcd-actions">
      <button onClick={()=>d.open('details')}><Icon name="list"/>Details</button>
      <button onClick={d.reset}>Done<Icon name="right"/></button>
    </div>
  </div>
}
function Preview({d}:{d:Controls}){
  const {original,saved,heard}=d.preview!
  const mem=d.saved.includes(d.preset)
  return <div className="preview">
    <div className="sample"><Dog d={d}/><div>
      <small>{original?(saved?'SAVED CUE':'YOUR CUE'):'SIMULATED'}</small>
      <strong>{d.preset}{original?' · '+d.preview?.analysis?.duration.toFixed(1)+'s':''}</strong>
      <span>{original?'Hold to record again':d.preset==='Walk'?'Record “Walk time!”':d.preset==='Praise'?'Record “Good dog!”':'Familiar pets only'}</span>
    </div></div>
    <Wave d={d}/>
    <div className="lcd-actions">
      {original&&<button onClick={()=>d.play(true)}><Icon name="play"/>Original</button>}
      <button className="primary" onClick={()=>d.play(false)}><Icon name={heard?'repeat':'play'}/>{heard?'Repeat':'Play'} sim</button>
    </div>
    <div className="lcd-actions minor">
      {original&&!saved?<button onClick={d.saveCue}><Icon name="save"/>{mem?'Replace':'Save'} cue</button>:<button onClick={d.reset}><Icon name="cross"/>Clear</button>}
      <button onClick={()=>d.selectMode('Listen')}>Listen<Icon name="forward"/></button>
    </div>
  </div>
}
function Screen({d}:{d:Controls}){
  if(d.issue)return <div className="error">
    <Dog d={d}/><p role="alert">{d.issue.message}</p>
    <div className="lcd-actions">
      {d.issue.demo&&<button onClick={d.demonstrate}>Try demo</button>}
      <button onClick={d.reset}>Dismiss</button>
    </div>
  </div>
  if(d.mode==='Guide'&&d.phase!=='ending')return <GestureGuide index={d.guide} move={d.move}/>
  if(d.phase==='result'&&d.result)return <Result d={d}/>
  if(d.phase==='preview'&&d.preview)return <Preview d={d}/>
  const capture=d.phase==='recording'||d.phase==='listening'
  const playable=d.phase==='playing'
  return <div className={'transmission '+(d.busy||playable||d.mode==='Listen'?'compact':'')}>
    <div className="scope"><i/><i/><i/><i/><Dog d={d}/></div>
    <strong>{terminalText(d)}</strong>
    <Wave d={d}/>
    {capture&&<div className="limit"><span className="timebar"><i style={{transform:'scaleX('+Math.min(1,d.elapsed/d.recordingLimit)+')'}}/></span>{d.elapsed.toFixed(1)} / {d.recordingLimit}s · Release to finish</div>}
    {playable&&<div className="lcd-actions"><button className="primary" onClick={d.stop}><Icon name="stop"/>Stop playback</button></div>}
    {['requesting','analysing'].includes(d.phase)&&<div className="lcd-actions"><button onClick={d.reset}>Cancel</button></div>}
    {d.mode==='Listen'&&d.phase==='ready'&&<div className="lcd-actions"><button onClick={d.demonstrate}>Try simulated demo</button></div>}
  </div>
}

export function LCDDisplay({d}:{d:Controls}){
  const {mode,phase}=d
  const label=mode==='Guide'?'Silent':d.issue?'Notice':phase==='requesting'?'Mic':phase==='analysing'?'Scan':phase==='ending'?'End':phase
  return <section className={'bezel '+(phase==='off'?'asleep':'')} aria-label="LCD display">
    <div className="lcd">
      {phase==='boot'?<button className="boot" aria-label="Skip startup" onClick={d.activity}>
        <PixelDog pose="sit" reduce={d.reduce}/><b>DP-01</b><span>CANINE LINK</span>
      </button>:phase!=='off'&&<>
        <header className="status">
          <b>{mode}</b><span className="state"><i/>{label}</span>
          <span className={'statusmic '+(phase==='recording'||phase==='listening'?'active':'')}><Icon name={mode==='Guide'?'mute':'mic'}/></span>
          <time>{clock(d.seconds)}</time><span className="battery" aria-hidden="true"/>
        </header>
        <div className="terminal" key={mode+phase+d.preset}><Screen d={d}/></div>
      </>}
    </div>
    <span role="status" className="sr">{mode} {label}. {phase==='result'&&d.result?observation(d.result.analysis)+'. Fictional dog POV. '+d.result.quote:''}</span>
  </section>
}
