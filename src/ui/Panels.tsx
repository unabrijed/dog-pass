import {Dialog} from '@base-ui/react/dialog'
import type {Controls} from '../useDevice'
import {observation} from '../audio/AudioAnalyzer'
import {SessionHistory} from './SessionHistory'
import {Receipt} from './Receipt'
import {Icon} from './Icon'
import {cards,guideLink,references} from '../content'
import {modes} from '../machine'

function Help({d}:{d:Controls}){
  const instructions={
    Talk:'Hold the orange mic and say “Want a walk?” Let go, then tap Play woof. You can also try a preset like Hello.',
    Listen:'If your dog barks, hold the mic to record it. Let go to see a funny, made-up reply.',
    Guide:'Keep your distance and read silent tips for unfamiliar dogs.'
  }
  return <>
    <p>Have a pretend conversation with your dog. Dog Pass turns your words into barks and invents your dog’s side of the chat. It can’t translate what dogs mean.</p>
    <div className="directions">
      {modes.map(mode=><button key={mode} onClick={()=>{if(mode==='Talk')d.tryVoice();else {d.close();d.selectMode(mode)}}}>
        <Icon name={mode}/><span><strong>{mode}</strong>{instructions[mode]}</span><Icon name="right"/>
      </button>)}
    </div>
    <p className="print-tip"><Icon name="receipt"/><span><b>End session</b> prints a shareable receipt.</span></p>
    <button className="dark" onClick={d.startDemo}><Icon name={d.settings.mute?'mute':'play'}/>{d.settings.mute?'Silent example':'Play example'} without a mic</button>
    <button className="more" onClick={()=>d.open('info')}><Icon name="info"/>Field manual &amp; sources<Icon name="right"/></button>
  </>
}

function Info(){
  return <article>
    <h3>Around street dogs</h3>
    <p>Give unfamiliar dogs space. If one approaches, stand still, avoid staring and don’t run. Wait or slowly back away. Keep the app silent.</p>
    <a href="/guide/">Read the street dog guide ↗</a>
    <a href="/faq/">How Dog Pass works · Questions &amp; answers ↗</a>
    <h3>With your own dog</h3>
    <p>DP-01 is a playful simulation for familiar pets in a controlled setting. Keep volume low. Stop if your pet moves away or seems uneasy.</p>
    <p>It can’t translate intentions, predict bites, establish consent or guarantee safe passage. The pixel dog only reflects device activity. Never approach a dog to test the device.</p>
    <h3>Talk</h3>
    <p>Choose a key to preview its simulated sound. For Praise and Walk, hold the orange button to record a familiar cue, like “Good dog” or “Walk time”. Release, then tap Original to use your voice. Save cue stores it on this device.</p>
    <p>Play woof uses the rhythm, pauses and volume of your cue to shape a synthetic voice. All generated sounds are original. No animal recordings are used.</p>
    <h3>Listen</h3>
    <p>Hold the button for up to ten seconds. The scope shows microphone input. Loudness is relative to the recording’s digital maximum, not a calibrated sound pressure level.</p>
    <p>We count bursts above a noise threshold and measure their spectrum. Optional YAMNet classification runs locally. Labels may be wrong. Dog POV draws jokes from a local library.</p>
    <h3>Privacy &amp; controls</h3>
    <p>Microphone audio stays in memory unless you save a cue. End session saves a receipt locally. Delete receipts from History and cues from Settings.</p>
    <p>On the live site, Vercel Web Analytics counts page views. Audio, acoustic measurements, quotes and receipts stay on your device unless you choose to share a receipt.</p>
    <p>Use Tab to move, Space or Enter to press and hold, and Escape to close panels. The guide is silent and available offline after the first successful load.</p>
    <h3>Field references</h3>
    {references.map(([name,url])=><a key={url} href={url} target="_blank" rel="noopener noreferrer">{name} ↗</a>)}
  </article>
}
function Settings({d}:{d:Controls}){
  const {settings:s,changeSettings:update}=d
  return <>
    <div className="setting"><label htmlFor="volume">Output volume</label><output>{Math.round(s.volume*100)}%</output></div>
    <input aria-label="Output volume" id="volume" type="range" value={s.volume} min=".05" max=".65" step=".01" onChange={e=>update({volume:Number(e.target.value)})}/>
    {(['mute','haptics','classifier'] as const).map((key,i)=>
      <label key={key} className="setting">{['Master mute','Haptics where available','Classify sounds locally'][i]}
        <input type="checkbox" role="switch" checked={s[key]} onChange={()=>update({[key]:!s[key]})}/>
      </label>)}
    <p className="hint">Optional YAMNet files load on first use. If unavailable, Listen still measures the audio.</p>
    {d.mode==='Guide'?<p>Guide stays silent regardless of these settings.</p>:<button className="dark" onClick={()=>d.open('help')}><Icon name="info"/>How to play</button>}
    <h3>Saved voice cues</h3>
    {d.saved.length?d.saved.map(key=><div className="setting" key={key}>{key}
      <button className="delete" aria-label={'Remove '+key+' cue'} onClick={()=>d.removeCue(key)}><Icon name="trash"/></button>
    </div>):<p>No saved cues. Record in Talk and choose Save cue to keep one.</p>}
    <button className="more" onClick={()=>d.open('info')}><Icon name="info"/>Field manual &amp; sources<Icon name="right"/></button>
  </>
}

function Details({d}:{d:Controls}){
  if(d.mode==='Guide')return <div className="records">{cards.map(([title],i)=><button key={title} onClick={()=>d.topic(i)}>
    <span>{String(i+1).padStart(2,'0')} / {title}</span><Icon name="right"/></button>)}</div>
  if(!d.result)return <><p>Hold the orange button in Listen to measure sound events, loudness and frequency. No audio leaves your device.</p>
    <button className="dark" onClick={d.demonstrate}>Try a simulated sample</button></>
  const {analysis:a,match:m}=d.result
  const lines=[
    ['Duration',a.duration.toFixed(2)+' s'],['Events',a.pulses.length],['Mean interval',a.interval?a.interval.toFixed(2)+' s':'—'],
    ['RMS level',a.loudness.toFixed(1)+' dBFS'],['Noise estimate',a.noise.toFixed(1)+' dBFS'],
    ['Dominant band',a.dominant?a.dominant+' Hz':'Unclear'],['Spectral centroid',a.silent?'—':a.centroid+' Hz'],
    ['Low / mid / high',a.silent?'—':a.bands.join(' / ')+' %']
  ]
  const messages={matched:'Possible match: '+m.label,unavailable:'Model unavailable. Acoustic measurements only.',uncertain:'Unable to identify sound.',off:'Classifier disabled.',quiet:'Below the detection threshold.',demo:'Simulated demo sample. No microphone used.'}
  return <>
    <h3>{observation(a)}</h3><p>{messages[m.status]}</p>
    {a.sustained&&<p>A high continuous level can obscure short sounds. Try a quieter space.</p>}
    <dl>{lines.map(([name,value])=><div className="setting" key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
    <p className="hint">Events are bursts above threshold. Noise is estimated from the quietest frames. Frequency bands split at 400 and 2,000 Hz. Levels at or below −96 dBFS are shown as −96.</p>
    <p>These measurements don’t establish an animal’s intentions.</p>
  </>
}
function ShareGuide({d}:{d:Controls}){
  async function copy(){
    try{await navigator.clipboard.writeText(guideLink);d.notify('Guide link copied.')}
    catch{d.notify('Select the link above and copy it.')}
  }
  return <>
    <p>Send the silent guide to a friend. It opens without sound, microphone access or a sign-in.</p>
    <input type="url" aria-label="Street guide link" readOnly value={guideLink} onFocus={e=>e.target.select()}/>
    <button className="dark" onClick={copy}><Icon name="copy"/>Copy guide link</button>
    <a href="/guide/">Open the guide ↗</a>
  </>
}
export function Panels({d}:{d:Controls}){
  const titles={share:'Share the street guide',help:'How to play Dog Pass',info:'Field manual',settings:'Settings',history:'Session history',details:d.mode==='Guide'?'Guide topics':'Observations',receipt:'Dog passport'}
  const panel=d.panel
  return <Dialog.Root open={!!panel} onOpenChange={open=>{if(!open)d.close()}}>
    <Dialog.Portal>
      <Dialog.Backdrop className="backdrop"/>
      <Dialog.Popup className={'panel '+panel} aria-describedby={undefined}>
        <header><Dialog.Title>{panel&&titles[panel]}</Dialog.Title>
          <button aria-label="Close panel" onClick={d.close}><Icon name="cross"/></button>
        </header>
        <div key={panel} className="panel-body">
          {panel==='settings'?<Settings d={d}/>:panel==='share'?<ShareGuide d={d}/>:panel==='help'?<Help d={d}/>:panel==='info'?<Info/>:panel==='details'?<Details d={d}/>:
            panel==='history'?<SessionHistory d={d}/>:panel==='receipt'?<Receipt d={d}/>:null}
        </div>
        {d.notice&&<div className="notice" role="status">{d.notice}</div>}
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
}
