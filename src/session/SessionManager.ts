import type {Clip} from '../audio/AudioAnalyzer'
import type {Preset} from '../machine'

export type Session={
  id:string; started:number; seconds:number; interactions:number; events:number; quote:string; demo:boolean
}
export type Settings={volume:number; mute:boolean; haptics:boolean; classifier:boolean}
export const defaults:Settings={volume:.28,mute:false,haptics:true,classifier:true}
export function preference<T>(key:string,fallback:T):T{
  try{
    return JSON.parse(localStorage.getItem('dp01.'+key)??'null')??fallback
  }catch{return fallback}
}
export function store(key:string,value:unknown){
  try{localStorage.setItem('dp01.'+key,JSON.stringify(value));return true}catch{return false}
}
export function fresh():Session{
  const words=crypto.getRandomValues(new Uint32Array(2))
  const id=Array.from(words,w=>w.toString(36).toUpperCase().padStart(7,'0').slice(-5)).join('')
  return {id,started:Date.now(),seconds:0,interactions:0,events:0,quote:'',demo:false}
}
type Space='receipts'|'cues'
function request<T>(space:Space,write:boolean,run:(store:IDBObjectStore)=>IDBRequest<T>){
  return new Promise<T>((resolve,reject)=>{
    const open=indexedDB.open('dog-pass',1)
    open.onupgradeneeded=()=>{
      open.result.createObjectStore('receipts')
      open.result.createObjectStore('cues')
    }
    open.onblocked=open.onerror=()=>reject(Error('Storage unavailable'))
    open.onsuccess=()=>{
      const db=open.result
      try{
        const txn=db.transaction(space,write?'readwrite':'readonly')
        const req=run(txn.objectStore(space))
        txn.oncomplete=()=>resolve(req.result)
        txn.onabort=txn.onerror=()=>reject(txn.error)
      }catch(error){reject(error)}finally{db.close()}
    }
  })
}
export const historyDB={
  read:async()=>((await request<Session[]>('receipts',false,s=>s.getAll())).sort((a,b)=>b.started-a.started)),
  save:(receipt:Session)=>request('receipts',true,s=>s.put(receipt,receipt.id)),
  remove:(id:string)=>request('receipts',true,s=>s.delete(id))
}
export const cues={
  get:(key:Preset)=>request<Clip|undefined>('cues',false,s=>s.get(key)),
  save:(key:Preset,clip:Clip)=>request('cues',true,s=>s.put(clip,key)),
  remove:(key:Preset)=>request('cues',true,s=>s.delete(key)),
  keys:async()=>await request('cues',false,s=>s.getAllKeys()) as Preset[]
}
