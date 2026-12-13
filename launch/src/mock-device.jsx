// These are the actual React views. Supply reproducible demo data instead
// of starting the recorder, speaker, user storage or local classifier.
import {renderToStaticMarkup as render} from 'react-dom/server'
import {DeviceShell} from '../../src/ui/DeviceShell'
import {Emblem, Icon} from '../../src/ui/Icon'
import {library} from '../../src/ResponseLibrary'
import {analyze} from '../../src/audio/AudioAnalyzer'
import {demo} from '../../src/audio/Synth'

const reply = library.repeated[0]
const bark = demo(0)
const analysis = analyze(bark)
const receipt = {
  id: 'DP01000004', started: Date.UTC(2026, 11, 14, 10, 0), seconds: 14,
  interactions: 2, events: analysis.pulses.length, demo: true, quote: reply
}
const normal = {mode: 'Talk', phase: 'ready', settings: {}, session: receipt, preset: 'Hello',
  saved: [], seconds: 0, separated: true, recordingLimit: 10, reduce: true}
function view(state) {
  globalThis.__shot = {...normal, ...state}
  return render(<DeviceShell/>)
}
const listen = { mode: 'Listen', seconds: 9 }
export const states = {
  ready: view({}),
  recording: view({phase:'recording',seconds:4,elapsed:0.8, busy:true}),
  preview: view({phase:'preview',seconds:5,preview:{original:true,analysis:{duration:1.1}}}),
  playing: view({phase:'playing',seconds:6}),
  listen: view(listen),
  listening: view({...listen,phase:'listening',elapsed:1.5,busy:true}),
  scan: view({...listen,phase:'analysing',inDemo:true,busy:true}),
  result: view({...listen,phase:'result',seconds:11,result:{analysis,quote:reply,match:{status:'demo'}}})
}
export const artwork = {reply, receipt, emblem:render(<Emblem/>), mic:render(<Icon name="mic"/>)}
