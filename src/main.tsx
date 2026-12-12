import {Component,type ReactNode} from 'react'
import {createRoot} from 'react-dom/client'
import {Analytics} from '@vercel/analytics/react'
import {pageViewOnly} from './analytics'
import '@fontsource-variable/space-grotesk'
import '@fontsource/ibm-plex-mono/latin-500.css'
import '@fontsource/jersey-10/latin-400.css'
import './device.css'
import './lcd.css'
import './panels.css'
import {DeviceShell} from './ui/DeviceShell'
import {speaker} from './audio/AudioEngine'

class Boundary extends Component<{children:ReactNode}>{
  state={failed:false}
  static getDerivedStateFromError(){return {failed:true}}
  componentDidCatch(){speaker.stop()}
  render(){
    return this.state.failed?<main><section className="failure"><h1>Dog Pass · DP-01</h1>
      <p>The device stopped unexpectedly. Reload to start a new session.</p>
      <button onClick={()=>location.reload()}>Reload device</button>
    </section></main>:this.props.children
  }
}
createRoot(document.getElementById('root')!).render(
  <>
    <Boundary><DeviceShell/></Boundary>
    {import.meta.env.PROD && import.meta.env.DP_ANALYTICS && navigator.onLine &&
      <Analytics mode="production" beforeSend={pageViewOnly} />}
  </>
)
if(import.meta.env.PROD&&'serviceWorker' in navigator){
  window.addEventListener('load',()=>{void navigator.serviceWorker.register('/sw.js').catch(()=>{})})
}
