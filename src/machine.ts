export const modes = ['Talk','Listen','Guide'] as const
export const presets = ['Hello','Play','Praise','Walk','Bye','Custom'] as const
export type Mode = typeof modes[number]
export type Preset = typeof presets[number]
export type Phase = 'boot'|'off'|'ready'|'requesting'|'recording'|'listening'|'analysing'|'preview'|'playing'|'result'|'ending'
export type Device = {mode:Mode; preset:Preset; phase:Phase}
export type Event =
  | {type:'mode'; mode:Mode}
  | {type:'select'; preset:Preset}
  | {type:'power'|'wake'|'request'|'capture'|'release'|'sample'|'preview'|'play'|'stop'|'result'|'reset'|'end'|'new'}
export const initial:Device = {mode:'Talk',preset:'Hello',phase:'ready'}

export function transition(state:Device, action:Event):Device {
  const {phase,mode}=state
  const set=(phase:Phase)=>({...state,phase})
  if(action.type==='power') return set(phase==='off'?'ready':'off')
  if(phase==='off') return state
  if(action.type==='new') return {...initial, mode:mode==='Guide'?'Guide':'Talk'}
  if(phase==='ending') return state
  if(action.type==='end') return set('ending')
  if(action.type==='mode') return {...set('ready'),mode:action.mode}
  if(action.type==='reset'||(action.type==='wake'&&phase==='boot')) return set('ready')
  if(mode==='Guide') return state
  switch(action.type){
    case 'select': return {...set('ready'),preset:action.preset}
    case 'request': if(['ready','preview','result','boot'].includes(phase)) return set('requesting'); break
    case 'capture': if(phase==='requesting') return set(mode==='Talk'?'recording':'listening'); break
    case 'release': if(phase==='listening'||phase==='recording') return set('analysing'); break
    case 'sample': if(mode==='Listen'&&phase==='ready')return set('analysing'); break
    case 'result': if(mode==='Listen'&&phase==='analysing') return set('result'); break
    case 'preview': if(mode==='Talk'&&['analysing','ready','boot'].includes(phase)) return set('preview'); break
    case 'play': if(mode==='Talk'&&phase==='preview') return set('playing'); break
    case 'stop': if(phase==='playing') return set('preview'); break
  }
  return state
}
export function clock(seconds:number){
  return [Math.floor(seconds/60),Math.floor(seconds%60)].map(n=>String(n).padStart(2,'0')).join(':')
}
