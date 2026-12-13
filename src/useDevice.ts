import {useEffect,useRef,useState} from 'react'
import {initial,transition,type Device,type Event,type Mode,type Preset} from './machine'
import {speaker} from './audio/AudioEngine'
import {AudioRecorder,permissionMessage} from './audio/AudioRecorder'
import {analyze,type Analysis,type Clip} from './audio/AudioAnalyzer'
import {classify} from './audio/SoundClassifier'
import type {Match} from './audio/identify'
import {demo,simulate} from './audio/Synth'
import {respond} from './ResponseLibrary'
import {cards} from './ui/GestureGuide'
import {fresh,cues,store,preference,defaults,historyDB,type Settings,type Session} from './session/SessionManager'

export type Panel='settings'|'history'|'help'|'info'|'receipt'|'details'|null
type Preview={original?:Clip; output?:Clip; saved?:boolean; heard?:boolean; analysis?:Analysis}
type Result={analysis:Analysis; match:Match; quote:string}
type Issue={message:string; demo?:boolean}
type Example={origin:'Talk'|'Listen'; session:Session}
const delay=(ms:number)=>new Promise(resolve=>setTimeout(resolve,ms))
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const motion=()=>reduced.matches
const recordingLimit=10

export function useDevice(){
  const [reduce,setReduce]=useState(motion)
  const [device,setDevice]=useState<Device>(()=>preference('booted',false)||reduce?initial:{...initial,phase:'boot'})
  const state=useRef(device)
  const {mode,phase,preset}=device
  const [settings,setSettings]=useState<Settings>(()=>({...defaults,...preference('settings',defaults)}))
  const [panel,setPanel]=useState<Panel>(null)
  const [issue,setIssue]=useState<Issue>()
  const [notice,setNotice]=useState('')
  const [preview,setPreview]=useState<Preview>()
  const [result,setResult]=useState<Result>()
  const [saved,setSaved]=useState<Preset[]>([])
  const [guide,setGuide]=useState(0)
  const [reaction,setReaction]=useState(0)
  const [sleeping,sleep]=useState(false)
  const [waking,wake]=useState(false)
  const [playingOriginal,setPlayingOriginal]=useState(false)
  const [live,setLive]=useState(fresh)
  const [example,setExample]=useState<Example>()
  const session=example?.session??live
  const [receipt,setReceipt]=useState<Session>()
  const [archived,setArchived]=useState(false)
  const [seconds,setSeconds]=useState(0)
  const [elapsed,setElapsed]=useState(0)
  const [separated,setSeparated]=useState(true)
  const recorder=useRef<AudioRecorder|null>(null)
  const began=useRef(performance.now())
  const paused=useRef(0)
  const generation=useRef(new AbortController())
  const counter=useRef(0)
  const startedRecording=useRef(0)
  const notification=useRef<number>(0)
  const releaseTimer=useRef<number>(0)
  const reactTimer=useRef<number>(0)
  const lastActivity=useRef(Date.now())
  const level=useRef(0)
  const busy=phase==='requesting'||phase==='recording'||phase==='listening'||phase==='analysing'
  const locked=phase==='off'||phase==='ending'
  const tick=()=>Math.max(0,Math.floor((performance.now()-began.current)/1000))
  const demoSeconds=()=>Math.max(0,Math.floor((Date.now()-session.started)/1000))
  function updateSession(change:(s:Session)=>Session,isDemo=!!example){
    if(isDemo)setExample(e=>e&&{...e,session:change(e.session)})
    else setLive(change)
  }
  function send(event:Event){
    state.current=transition(state.current,event)
    setDevice(state.current)
  }
  function notify(message:string){
    setNotice(message);clearTimeout(notification.current)
    if(message)notification.current=window.setTimeout(()=>setNotice(''),2900)
  }
  function feedback(type:Parameters<typeof speaker.fx>[0]='click'){
    if(settings.haptics&&state.current.mode!=='Guide'&&typeof navigator.vibrate==='function'){
      try{navigator.vibrate(8)}catch{/* Optional on supported hardware. */}
    }
    speaker.fx(type)
  }
  function changeSettings(update:Partial<Settings>){
    const next={...settings,...update}
    if(next.mute&&state.current.phase==='playing')stop()
    setSettings(next)
    speaker.configure(next.mute,mode==='Guide',next.volume)
    if(!store('settings',next))notify('Settings apply until reload.')
    if(!next.mute&&!settings.mute)speaker.fx('click')
  }
  function activity(){
    lastActivity.current=Date.now()
    if(sleeping){sleep(false);wake(true)}
    if(state.current.phase==='boot')send({type:'wake'})
  }
  function react(){
    activity();feedback()
    setReaction(n=>n+1)
    clearTimeout(reactTimer.current)
    reactTimer.current=window.setTimeout(()=>setReaction(0),1450)
  }
  function separation(){
    const wait=550-(performance.now()-speaker.lastOutput)
    if(wait>0){
      setSeparated(false)
      clearTimeout(releaseTimer.current)
      releaseTimer.current=window.setTimeout(()=>setSeparated(true),wait+10)
    }
  }
  function cancel(){
    generation.current.abort();generation.current=new AbortController()
    recorder.current?.cancel();recorder.current=null
    speaker.stop(); separation()
    level.current=0
  }
  function reset(){
    cancel()
    setExample(undefined);setPreview(undefined);setResult(undefined);setIssue(undefined)
    send({type:'reset'})
    activity()
  }
  function selectMode(next:Mode){
    setExample(undefined)
    switchMode(next)
  }
  function switchMode(next:Mode){
    cancel();setPreview(undefined);setResult(undefined);setIssue(undefined);notify('')
    setGuide(0)
    send({type:'mode',mode:next})
    speaker.configure(settings.mute,next==='Guide',settings.volume)
    feedback('switch')
  }
  function move(n:number){setGuide(i=>(i+n+cards.length)%cards.length)}
  function power(){
    const off=phase==='off'
    cancel(); setPanel(null);setExample(undefined);setPreview(undefined);setResult(undefined);setIssue(undefined);notify('')
    if(off){
      began.current+=performance.now()-paused.current
      wake(true)
    }else paused.current=performance.now()
    send({type:'power'})
    feedback(off?'boot':'sleep')
  }

  function stop(){
    speaker.stop();separation()
    send({type:'stop'})
  }
  function fail(message:string,offerDemo=false){
    reset();setIssue({message,demo:offerDemo})
  }
  function interrupt(){
    if(['recording','listening','requesting','analysing'].includes(state.current.phase))
      fail('Recording interrupted. Try again.',true)
    else if(state.current.phase==='playing'){stop();notify('Playback stopped.')}
  }
  function open(panel:Panel){
    if(state.current.phase==='playing')stop()
    if(['requesting','recording','listening','analysing'].includes(state.current.phase))reset()
    feedback()
    setPanel(panel)
  }
  function select(key:Preset){
    reset()
    if(state.current.mode!=='Talk'){
      speaker.configure(settings.mute,false,settings.volume)
      send({type:'mode',mode:'Talk'})
    }
    feedback()
    send({type:'select',preset:key})
    if(key!=='Custom'){
      setPreview({output:simulate(key)})
      send({type:'preview'})
    }
    if(saved.includes(key)){
      const signal=generation.current.signal
      cues.get(key).then(original=>{
        if(!original||signal.aborted||!['ready','preview'].includes(state.current.phase))return
        const analysis=analyze(original)
        setPreview({original,output:simulate(key,analysis),saved:true,analysis})
        send({type:'preview'})
      }).catch(()=>notify('Saved cue unavailable. Record again.'))
    }
  }
  async function saveCue(){
    const clip=preview?.original
    if(!clip||preview?.saved)return
    const signal=generation.current.signal
    try{
      await cues.save(preset,clip)
      setSaved(xs=>[...new Set([...xs,preset])])
      if(!signal.aborted)setPreview(p=>({...p,saved:true}))
      notify(preset+' saved on this device.')
    }catch{notify('Cue could not be saved. Check storage.')}
  }
  async function removeCue(key:Preset){
    try{
      await cues.remove(key)
      setSaved(xs=>xs.filter(x=>x!==key))
      if(preset===key&&preview?.saved)reset()
      notify(key+' cue removed.')
    }catch{notify('Unable to delete this cue.')}
  }
  async function play(original:boolean){
    const clip=original?preview?.original:preview?.output
    if(!clip||state.current.phase!=='preview'||state.current.mode!=='Talk')return
    if(settings.mute){notify('Muted. Press the speaker key to unmute.');return}
    setPlayingOriginal(original)
    send({type:'play'})
    const signal=generation.current.signal
    try{
      await speaker.play(clip,()=>{
        if(signal.aborted)return
        updateSession(s=>({...s,interactions:s.interactions+1}))
        if(!original)setPreview(p=>({...p,heard:true}))
        send({type:'stop'});separation()
      })
    }catch(e){if(!signal.aborted){stop();notify(permissionMessage(e))}}
  }
  async function process(clip:Clip,signal:AbortSignal,isDemo=false){
    if(signal.aborted)return
    if(clip.samples.length<clip.rate*.22)return fail('Hold a little longer to record.',true)
    if(!isDemo&&state.current.mode==='Listen')speaker.fx('process')
    const analysis=analyze(clip)
    const talk=state.current.mode==='Talk'
    if(talk&&(analysis.silent||!analysis.pulses.length))return fail('No clear cue. Try speaking closer.',true)
    const task:Promise<Match>|Match=isDemo?{status:'demo'}:talk||!settings.classifier?{status:'off'}:
        analysis.silent?{status:'quiet'}:classify(clip,signal)
    const [match]=await Promise.all([task,delay(isDemo?720:320)])
    if(signal.aborted)return
    if(talk){
      setPreview({original:clip,analysis,output:simulate(state.current.preset,analysis)})
      send({type:'preview'})
    }else{
      const quote=respond(analysis)
      setResult({analysis,match,quote})
      updateSession(s=>({...s,interactions:s.interactions+1,events:s.events+analysis.pulses.length,quote:s.quote||quote}),isDemo)
      send({type:'result'})
    }
  }
  function startDemo(){
    if(mode==='Guide'||locked)return
    setPanel(null)
    switchMode('Talk')
    // Use the built-in greeting even if the user has saved a personal Hello cue.
    setExample({origin:'Talk',session:{...fresh(),demo:true}})
    send({type:'select',preset:'Hello'})
    setPreview({output:simulate('Hello')})
    send({type:'preview'})
  }
  function demonstrate(){
    if(mode==='Guide'||locked)return
    setPanel(null)
    switchMode('Listen')
    if(!example)setExample({origin:'Listen',session:{...fresh(),demo:true}})
    send({type:'sample'})
    void process(demo(counter.current++),generation.current.signal,true)
  }
  async function start(){
    const current=state.current
    if(current.phase==='playing'){stop();return}
    if(current.mode==='Guide'){move(1);return}
    if(example)return
    if(current.phase==='listening'||current.phase==='recording'){void finish();return}
    if(!['ready','result','preview','boot'].includes(current.phase))return
    if(performance.now()-speaker.lastOutput<550){notify('Let the speaker settle. Try again.');return}
    reset();notify('');setElapsed(0)
    send({type:'request'})
    const signal=generation.current.signal
    const mic=new AudioRecorder()
    recorder.current=mic
    try{
      const ctx=speaker.open()
      feedback('start')
      await Promise.all([mic.start(ctx,interrupt),delay(125)])
      if(signal.aborted)return
      startedRecording.current=performance.now()
      send({type:'capture'})
    }catch(e){if(!signal.aborted)fail(permissionMessage(e),true)}
  }
  async function finish(){
    const p=state.current.phase
    if(p==='requesting'){fail('Allow mic access if asked, then hold the orange mic to record.',true);return}
    if(!recorder.current||!(p==='recording'||p==='listening'))return
    send({type:'release'})
    const signal=generation.current.signal
    const rec=recorder.current
    recorder.current=null
    try{
      const clip=await rec.finish()
      if(signal.aborted)return
      feedback('stop')
      await process(clip,signal)
    }catch(e){if(!signal.aborted)fail(permissionMessage(e),true)}
  }
  function star(){
    if(result)updateSession(s=>({...s,quote:s.quote===result.quote?'':result.quote}))
  }
  async function end(){
    if(state.current.phase==='ending')return
    cancel();setPreview(undefined);setIssue(undefined);notify('');setResult(undefined)
    const item={...session,seconds:example?demoSeconds():tick()}
    if(!example)setSeconds(item.seconds)
    setReceipt(item);setArchived(false)
    send({type:'end'})
    feedback()
    const saved=historyDB.save(item).then(()=>true,()=>false)
    await delay(reduce?0:790)
    if((state.current as Device).phase!=='ending')return
    setPanel('receipt');speaker.fx('print')
    if(!await saved)notify('History unavailable. Save the PNG now.')
  }
  function view(item:Session){setReceipt(item);setArchived(true);setPanel('receipt')}
  function close(){
    if(panel==='receipt'){
      if(archived){setPanel('history');return}
      if(example)setExample(undefined)
      else {setLive(fresh());setSeconds(0);began.current=performance.now()}
      send({type:'new'})
      if(example?.origin==='Listen')send({type:'mode',mode:'Listen'})
      setGuide(0);wake(true);setIssue(undefined)
    }
    setPanel(null);activity()
  }
  useEffect(()=>{
    const update=()=>setReduce(motion())
    const hidden=()=>{if(document.hidden)interrupt()}
    const onPageHide=()=>{interrupt();cancel()}
    reduced.addEventListener('change',update)
    document.addEventListener('visibilitychange',hidden)
    window.addEventListener('pagehide',onPageHide)
    speaker.interrupted=interrupt
    speaker.configure(settings.mute,false,settings.volume)
    cues.keys().then(setSaved).catch(()=>{})
    store('booted',true)
    const timer=window.setTimeout(()=>{if(state.current.phase==='boot'){send({type:'wake'});wake(true)}},1480)
    const clock=setInterval(()=>{
      if(!['ending','off'].includes(state.current.phase)){
        setSeconds(tick())
        if(Date.now()-lastActivity.current>55000)sleep(true)
      }
    },400)
    return()=>{
      clearTimeout(timer);clearInterval(clock)
      clearTimeout(notification.current);clearTimeout(reactTimer.current);clearTimeout(releaseTimer.current)
      document.removeEventListener('visibilitychange',hidden)
      window.removeEventListener('pagehide',onPageHide)
      reduced.removeEventListener('change',update)
      speaker.interrupted=undefined
      cancel()
    }
  },[])
  useEffect(()=>{
    if(!waking)return
    const id=setTimeout(()=>wake(false),530)
    return()=>clearTimeout(id)
  },[waking])
  useEffect(()=>{
    if(phase!=='recording'&&phase!=='listening')return
    const timer=setInterval(()=>{
      const t=(performance.now()-startedRecording.current)/1000
      setElapsed(t)
      if(t>=recordingLimit)void finish()
    },85)
    return()=>clearInterval(timer)
  },[phase])

  const displayTime=phase==='ending'&&receipt?receipt.seconds:example?demoSeconds():seconds
  return {device,phase,mode,preset,settings,guide,move,notice,issue,notify,level,recorder,archived,
    saved,saveCue,removeCue,preview,playingOriginal,result,star,busy,locked,elapsed,recordingLimit,separated,
    reaction,sleeping,waking,reduce,activity,react,changeSettings,session,seconds:displayTime,panel,receipt,
    demoOrigin:example?.origin,startDemo,open,close,end,view,reset,start,finish,interrupt,stop,play,power,select,selectMode,demonstrate}
}
export type Controls=ReturnType<typeof useDevice>
