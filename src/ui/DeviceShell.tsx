import {useEffect,useRef} from 'react'
import {modes,presets} from '../machine'
import {useDevice,type Controls} from '../useDevice'
import {LCDDisplay} from './LCDDisplay'
import {Icon,Emblem,type IconName} from './Icon'
import {Panels} from './Panels'

function ModeSelector({d}:{d:Controls}){
  return <div className="switch" role="group" aria-label="Operating mode">
    <div className="slider" style={{transform:'translateX('+100*modes.indexOf(d.mode)+'%)'}}/>
    {modes.map(mode=><button key={mode} aria-pressed={d.mode===mode} onClick={()=>d.selectMode(mode)}>
      <Icon name={mode}/>{mode}
    </button>)}
  </div>
}
type Key=[IconName,string,()=>void]
function demoControl(d:Controls):Key|undefined{
  const origin=d.demoOrigin
  if(!origin)return
  if(d.phase==='result')return origin==='Talk'?['forward','Try your voice',d.tryVoice]:['forward','Finish demo',()=>d.selectMode(origin)]
  if(d.phase==='preview')return ['play','Restart',d.startDemo]
}
function PushToTalk({d}:{d:Controls}){
  const down=useRef<number|string|null>(null)
  const mic=useRef<HTMLButtonElement>(null)
  useEffect(()=>{if(d.practice)mic.current?.focus({preventScroll:true})},[d.practice])
  const active=['recording','listening','requesting'].includes(d.phase)
  const play=d.phase==='playing',guide=d.mode==='Guide'
  const demo=demoControl(d)
  const welcome=guide&&d.guide===-1
  const label=demo?.[1]??(welcome?'Start guide':guide?'Next step':play?'Stop sound':d.phase==='analysing'?'Cancel':active?'Release':d.mode==='Talk'?'Hold to talk':'Hold to listen')
  function press(id:number|string){
    if(down.current!==null)return
    if(d.phase==='analysing'){d.reset();return}
    if(!play&&!guide&&!active)down.current=id
    void d.start()
  }
  function release(id:number|string,cancel=false){
    if(down.current!==id)return
    down.current=null
    if(cancel)d.interrupt()
    else void d.finish()
  }
  return <div className="ptt-column">
    <strong className="hold">{label}</strong>
    <div className={'dial '+(active?'capturing':d.practice?'show-mic':'')}>
      {demo?<button key="demo" className="ptt" aria-label={label} onClick={demo[2]}>
        <Icon name={demo[0]}/>
      </button>:<button key="mic" ref={mic} className="ptt" aria-label={label} aria-pressed={active} disabled={!guide&&!play&&!d.separated}
        onContextMenu={e=>e.preventDefault()}
        onPointerDown={e=>{
          if(!e.isPrimary||e.button!==0)return
          e.currentTarget.setPointerCapture(e.pointerId);press(e.pointerId)
        }}
        onPointerCancel={e=>release(e.pointerId,true)}
        onLostPointerCapture={e=>release(e.pointerId,true)}
        onPointerUp={e=>release(e.pointerId)}
        onClick={e=>{if(e.detail===0&&down.current===null)pressAccessible()}}
        onKeyDown={e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();if(!e.repeat)press(e.key)}}}
        onKeyUp={e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();release(e.key)}}}
        onBlur={()=>{if(typeof down.current==='string')release(down.current,true)}}>
        <Icon name={welcome?'Guide':guide?'forward':play||active||d.phase==='analysing'?'stop':'mic'}/>
      </button>}
    </div>
    {guide?<a className="simulation" href="/faq/" aria-disabled={d.locked} tabIndex={d.locked?-1:0}
      onClick={e=>{if(d.locked)e.preventDefault()}}>What is Dog Pass?</a>:
      <button className="simulation" onClick={()=>d.open('info')}>{d.demoOrigin?'Demo · No mic':d.phase==='ready'?'Familiar pets only':d.mode==='Listen'?'On-device audio':'Playful simulation'}</button>}
  </div>
  function pressAccessible(){
    if(d.phase==='analysing'||d.phase==='requesting')d.reset()
    else void d.start()
  }
}
function PresetControls({d,side}:{d:Controls;side:number}){
  const {mode}=d
  const keys:Key[]=mode==='Guide'?[
    ['distance','In my way',()=>d.topic(3)],['pause','Close by',()=>d.topic(0)],['Talk','Barking',()=>d.topic(5)],
    ['friend','Friend',()=>d.topic(10)],['aid','Bitten',()=>d.topic(11)],['list','Topics',()=>d.open('details')]
  ]:mode==='Listen'?[
    ['Custom','Demo',d.demonstrate],['list','Details',()=>d.open('details')],['info','Info',()=>d.open('info')],
    ['Talk','Talk',()=>d.selectMode('Talk')],['Guide','Guide',()=>d.selectMode('Guide')],['cross','Clear',d.reset]
  ]:presets.map(p=>[p,p,()=>d.select(p)])
  return <div className="keys">{keys.slice(side*3,side*3+3).map(([icon,label,click])=>
    <button key={label} className="key" onClick={click}
      aria-pressed={mode==='Talk'?d.preset===label:undefined}>
      <Icon name={icon}/>{label}
      {mode==='Talk'&&<i className={d.saved.some(p=>p===label)?'memory':''}/>}
    </button>)}</div>
}
function Brand({d}:{d:Controls}){
  return <header className="hardware">
    <h1><Emblem/>Dog Pass</h1>
    <span className="model">DP-01</span>
    <div className="grille" aria-hidden="true">{Array.from({length:40},(_,i)=><i key={i}/>)}</div>
    <span className="led" aria-hidden="true"/>
    <button className="power" disabled={d.phase==='ending'} aria-label={d.phase==='off'?'Power on':'Power off'} onClick={d.power}><Icon name="power"/></button>
  </header>
}
export function DeviceShell(){
  const d=useDevice()
  const silent=d.mode==='Guide'
  const muted=silent||d.settings.mute
  return <main onPointerDownCapture={d.activity} onKeyDownCapture={d.activity}>
    <section className="device" data-phase={d.phase} aria-label="Dog Pass DP-01">
      <Brand d={d}/>
      <LCDDisplay d={d}/>
      <fieldset className="controls" disabled={d.locked}>
        <ModeSelector d={d}/>
        <div className="primary-controls">
          <PresetControls d={d} side={0}/><PushToTalk d={d}/><PresetControls d={d} side={1}/>
        </div>
        {silent&&d.guide===-1?<a className="shortcut" href="/guide/" aria-disabled={d.locked} tabIndex={d.locked?-1:0}
          onClick={e=>{if(d.locked)e.preventDefault()}}><Icon name="Guide"/>Read the full street dog guide<Icon name="right"/></a>:
        <button className="shortcut" onClick={()=>silent?d.topic(-1):d.selectMode('Guide')}>
          <Icon name={silent?'home':'shield'}/>{silent?'Back to guide home':'Unfamiliar dog? Use silent guide'}<Icon name="right"/>
        </button>}
        <div className="utility">
          <button aria-label="Session history" onClick={()=>d.open('history')}><Icon name="history"/></button>
          <button aria-label={silent?'Silent guide information':muted?'Unmute sound':'Mute sound'} onClick={()=>silent?d.open('info'):d.changeSettings({mute:!muted})}><Icon name={muted?'mute':'volume'}/></button>
          <button aria-label="Settings" onClick={()=>d.open('settings')}><Icon name="settings"/></button>
          {silent?<button className="end" onClick={d.shareGuide}><Icon name="share"/>Share guide</button>:
            <button className="end" onClick={d.end} aria-label="End and save session"><Icon name="receipt"/>End session</button>}
        </div>
      </fieldset>
      <footer><i className="screw"/><span>Department of Canine Affairs</span><span>S/N 01-042</span><i className="screw"/></footer>
      {d.notice&&!d.panel&&<div role="status" className="notice">{d.notice}</div>}
    </section>
    <Panels d={d}/>
  </main>
}
