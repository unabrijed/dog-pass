// Render the actual DP-01 views without opening a microphone or a saved session.
import {renderToStaticMarkup as render} from 'react-dom/server'
import {DeviceShell} from '../../src/ui/DeviceShell'
import {Emblem, Icon} from '../../src/ui/Icon'
import {analyze, observation} from '../../src/audio/AudioAnalyzer'
import {demo} from '../../src/audio/Synth'
import {site, guideLink, streetTitle, sampleChat} from '../../src/content'

const analysis = analyze(demo(0))
const normal = {mode:'Guide', guide:-1, phase:'ready', settings:{}, session:{}, preset:'Hello',
  saved:[], seconds:0, separated:true, recordingLimit:10, reduce:true}
function view(state) {
  globalThis.__shot = {...normal, ...state}
  return render(<DeviceShell/>)
}
const example = {mode:'Talk', preset:'Walk', demoOrigin:'Talk', session:{demo:true}}
export const states = {
  street: view({}),
  stand: view({guide:0}),
  aside: view({guide:1}),
  ready: view({mode:'Talk'}),
  talking: view({...example, phase:'playing'}),
  scan: view({...example, mode:'Listen', phase:'analysing', busy:true}),
  result: view({...example, mode:'Listen', phase:'result', result:{
    analysis, quote:sampleChat.reply, match:{status:'demo'}
  }})
}
export const artwork = {
  site, guideLink, streetTitle, ...sampleChat, observation:observation(analysis),
  emblem:render(<Emblem/>), share:render(<Icon name="share"/>),
  mute:render(<Icon name="mute"/>), guide:render(<Icon name="Guide"/>),
  mic:render(<Icon name="mic"/>)
}
