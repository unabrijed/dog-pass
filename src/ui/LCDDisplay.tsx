import {useEffect,useRef} from 'react'
import {clock} from '../machine'
import {speaker} from '../audio/AudioEngine'
import {observation} from '../audio/AudioAnalyzer'
import type {Controls} from '../useDevice'
import {cards,sampleChat,streetTitle,streetIntro} from '../content'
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
  if(d.result?.match.status==='demo')return 'play'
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
    case 'analysing':return d.demoOrigin?'Measuring a sample bark…':'Examining evidence…'
    case 'playing':return d.playingOriginal?'Your recording':d.demoOrigin?'Demo · Simulated woof':'Simulated woof'
    default:
      if(d.reaction)return 'Biscuit requested.'
      if(d.mode==='Listen')return 'Give a bark a funny caption'
      if(d.practice)return 'Your turn. Say “Want a walk?”'
      if(d.preset==='Custom')return 'Record a familiar phrase.'
      return 'A pretend dog translator'
  }
}
function ExampleKey({d}:{d:Controls}){
  return <button className="primary example-key" onClick={d.startDemo}>
    <Icon name={d.settings.mute?'mute':'play'}/>{d.settings.mute?'Silent example':'Play example'}
    <span className="no-mic">No mic</span>
  </button>
}
function StreetHome({d}:{d:Controls}){
  return <div className="transmission ready street">
    <div className="scope"><i/><i/><i/><i/>
      {d.phase==='boot'?<button className="boot street-boot" aria-label="Skip startup" onClick={d.activity}>
        <PixelDog pose="sit" reduce={d.reduce}/><b>DP-01</b><span>CANINE LINK</span>
      </button>:<Dog d={d}/>}
    </div>
    <strong>{streetTitle}</strong>
    <p>{streetIntro}</p>
    <div className="lcd-actions">
      <button className="primary" onClick={()=>d.topic(0)}>What to do<Icon name="right"/></button>
      <button onClick={()=>d.selectMode('Talk')}><Icon name="Talk"/>Talk to my dog</button>
    </div>
  </div>
}
function Introduction({d}:{d:Controls}){
  return <div className="transmission ready intro">
    <strong className="purpose">A pretend dog translator</strong>
    <p>Hold the mic and speak to make a bark.<br/>Use <b>Listen</b> for a made-up reply to a bark.</p>
    <div className="scope exchange">
      <Dog d={d}/>
      <div className="dialogue">
        <small>You say</small>
        <span>“{sampleChat.question}”</span>
        <small>Pretend reply</small>
        <span>“{sampleChat.reply}”</span>
      </div>
    </div>
    <div className="lcd-actions">
      <ExampleKey d={d}/>
      <button onClick={()=>d.open('help')}><Icon name="info"/>How to play</button>
    </div>
  </div>
}
function Ready({d}:{d:Controls}){
  const listen=d.mode==='Listen'
  if(!listen&&!d.practice&&d.preset!=='Custom')return <Introduction d={d}/>
  return <div className="transmission ready">
    <div className="scope">
      <i/><i/><i/><i/>
      <svg className="signal" viewBox="0 0 60 24" aria-hidden="true">
        <path d="M1 11v2m4-3v4m4-5v6m4-9v12m4-8v4m4-6v8m4-14v20m4-15v10m4-12v14m4-10v6m4-5v4m4-7v10m4-7v4m4-3v2m4-2v2"/>
      </svg>
      <Dog d={d}/>
      <svg className="signal" viewBox="0 0 60 24" aria-hidden="true">
        <path d="M1 11v2m4-2v2m4-3v4m4-7v10m4-7v4m4-6v8m4-13v18m4-12v6m4-14v22m4-18v14m4-10v6m4-8v10m4-7v4m4-3v2m4-2v2"/>
      </svg>
    </div>
    <strong>{terminalText(d)}</strong>
    <p>{listen?'Hold the orange mic while your dog barks. Release for a made-up reply.':'Hold the orange mic while you speak. Let go, then tap Play woof.'}</p>
    <div className="lcd-actions">
      {listen?<button className="primary" onClick={d.demonstrate}>Try demo <span className="no-mic">No mic</span></button>:
        <button onClick={()=>d.select('Play')}><Icon name="Play"/>Try a preset</button>}
      <button onClick={()=>d.open('help')}><Icon name="info"/>How to play</button>
    </div>
  </div>
}
function Result({d}:{d:Controls}){
  const {analysis,match,quote}=d.result!
  const sample=match.status==='demo'
  const walkthrough=d.demoOrigin==='Talk'
  return <div className="result">
    <div className="observations"><Dog d={d}/><div>
      <small>{walkthrough?'DEMO 2/2 · LISTEN':sample?'DEMO · SIMULATED':'OBSERVATIONS'}</small>
      <strong>{observation(analysis)}</strong>
      <span>{sample?'From a simulated bark':match.label?'Possible '+match.label:analysis.silent?'Below threshold':'Unable to identify sound'}</span>
    </div></div>
    <div className="pov"><small>{sample?'MADE-UP REPLY':'DOG POV · FICTION'}</small>
      <strong>“{quote}”</strong>
      <button onClick={d.star} aria-label="Favourite quote" aria-pressed={d.session.quote===quote}><Icon name="star"/></button>
    </div>
    <div className="lcd-actions">
      {walkthrough?<><button onClick={d.end}><Icon name="receipt"/>Print receipt</button>
        <button className="primary" autoFocus onClick={d.tryVoice}>Try my voice<Icon name="right"/></button></>:
        <><button onClick={()=>d.open('details')}><Icon name="list"/>Details</button>
          <button onClick={d.reset}>Done<Icon name="right"/></button></>}
    </div>
  </div>
}
function Preview({d}:{d:Controls}){
  const {original,saved,heard}=d.preview!
  const mem=d.saved.includes(d.preset)
  if(d.demoOrigin)return <div className="preview">
    <div className="sample"><Dog d={d}/><div>
      <small>DEMO 1/2 · NO MIC</small>
      <strong>Example paused</strong>
      <span>“{sampleChat.question}”</span>
    </div></div>
    <Wave d={d}/>
    <div className="lcd-actions">
      <button autoFocus className="primary" onClick={d.startDemo}><Icon name="repeat"/>Restart</button>
      <button onClick={d.demoReply}>See reply<Icon name="forward"/></button>
    </div>
    <div className="lcd-actions minor"><button onClick={d.reset}><Icon name="cross"/>Exit example</button></div>
  </div>
  return <div className="preview">
    <div className="sample"><Dog d={d}/><div>
      <small>{original?(saved?'SAVED CUE':'YOUR RECORDING'):'SIMULATED'}</small>
      <strong>{heard?'Did your dog bark?':original?'Your woof is ready':d.preset}</strong>
      <span>{heard?'Tap Listen to record it.':original?d.preview?.analysis?.duration.toFixed(1)+'s · Tap Play woof below.':d.preset==='Walk'?'Record “Walk time!”':d.preset==='Praise'?'Record “Good dog!”':'Familiar pets only'}</span>
    </div></div>
    <Wave d={d}/>
    <div className="lcd-actions">
      {original&&<button onClick={()=>d.play(true)}><Icon name="play"/>Original</button>}
      <button className={heard?'':'primary'} onClick={()=>d.play(false)}><Icon name={heard?'repeat':'play'}/>{heard?'Repeat':'Play'} woof</button>
    </div>
    <div className="lcd-actions minor">
      {original&&!saved?<button onClick={d.saveCue}><Icon name="save"/>{mem?'Replace':'Save'} cue</button>:<button onClick={d.reset}><Icon name="cross"/>Clear</button>}
      <button className={heard?'primary':''} onClick={()=>d.selectMode('Listen')}>Listen<Icon name="forward"/></button>
    </div>
  </div>
}
function PlayingExample({d}:{d:Controls}){
  const bark=d.phase==='playing'
  return <div className="transmission compact example-step">
    <div className="scope"><i/><i/><i/><i/><Dog d={d}/></div>
    <small>{bark?'DEMO 1/2 · YOU SAY':'DEMO 2/2 · SIMULATED BARK'}</small>
    <strong>{bark?'“'+sampleChat.question+'”':'Imagine a bark back…'}</strong>
    <p>{bark?'Your words become a playful bark.':'Dog Pass makes up a reply.'}</p>
    <Wave d={d}/>
    <div className="lcd-actions">
      {bark&&<button onClick={d.stop} autoFocus><Icon name="stop"/>Stop playback</button>}
      <button onClick={d.reset} autoFocus={!bark}><Icon name="cross"/>Exit example</button>
    </div>
  </div>
}
function Screen({d}:{d:Controls}){
  if(d.issue)return <div className="error">
    <Dog d={d}/><p role="alert">{d.issue.message}</p>
    <div className="lcd-actions">
      {d.issue.demo&&<button onClick={d.mode==='Listen'?d.demonstrate:d.startDemo}>{d.mode==='Listen'?'Try demo':d.settings.mute?'Silent example':'Play example'}</button>}
      <button onClick={d.reset}>Dismiss</button>
    </div>
  </div>
  if(d.mode==='Guide'&&d.phase!=='ending')return d.guide===-1?<StreetHome d={d}/>:<GestureGuide index={d.guide} move={d.move}/>
  if(d.phase==='result'&&d.result)return <Result d={d}/>
  if(d.phase==='preview'&&d.preview)return <Preview d={d}/>
  if(d.phase==='ready')return <Ready d={d}/>
  if(d.demoOrigin==='Talk'&&(d.phase==='playing'||d.phase==='analysing'))return <PlayingExample d={d}/>
  const capture=d.phase==='recording'||d.phase==='listening'
  const playable=d.phase==='playing'
  return <div className={'transmission '+(d.busy||playable||d.mode==='Listen'?'compact':'')}>
    <div className="scope"><i/><i/><i/><i/><Dog d={d}/></div>
    <strong>{terminalText(d)}</strong>
    <Wave d={d}/>
    {capture&&<div className="limit"><span className="timebar"><i style={{transform:'scaleX('+Math.min(1,d.elapsed/d.recordingLimit)+')'}}/></span>{d.elapsed.toFixed(1)} / {d.recordingLimit}s · Release to finish</div>}
    {playable&&<div className="lcd-actions"><button className="primary" onClick={d.stop}><Icon name="stop"/>Stop playback</button></div>}
    {['requesting','analysing'].includes(d.phase)&&<div className="lcd-actions"><button onClick={d.reset}>Cancel</button></div>}
  </div>
}

export function LCDDisplay({d}:{d:Controls}){
  const {mode,phase}=d
  const label=mode==='Guide'?'Silent':d.issue?'Notice':phase==='requesting'?'Mic':phase==='analysing'?'Scan':phase==='ending'?'End':phase
  return <section className={'bezel '+(phase==='off'?'asleep':'')} aria-label="LCD display">
    <div className="lcd">
      {phase!=='off'&&<>
        <header className="status">
          <b>{mode}</b><span className="state"><i/>{label}</span>
          <span className={'statusmic '+(phase==='recording'||phase==='listening'?'active':'')}><Icon name={mode==='Guide'?'mute':'mic'}/></span>
          <time>{clock(d.seconds)}</time><span className="battery" aria-hidden="true"/>
        </header>
        <div className="terminal" key={mode+(phase==='boot'?'ready':phase)+d.preset}><Screen d={d}/></div>
      </>}
    </div>
    <span role="status" aria-atomic="true" className="sr">
      {phase==='off'?'Power off.':mode==='Guide'?
        'Silent guide. '+(d.guide===-1?streetTitle+' '+streetIntro:cards[d.guide].join(' ')):
        <>{mode} {label}. {d.demoOrigin?'Demo. No microphone used. ':''}{phase==='result'&&d.result?observation(d.result.analysis)+'. Fictional dog POV. '+d.result.quote:''}</>}
    </span>
  </section>
}
