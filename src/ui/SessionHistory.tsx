import {useEffect,useState} from 'react'
import {historyDB,type Session} from '../session/SessionManager'
import type {Controls} from '../useDevice'
import {clock} from '../machine'
import {Icon} from './Icon'

export function SessionHistory({d}:{d:Controls}){
  const [items,setItems]=useState<Session[]>()
  const [failed,setFailed]=useState(false)
  useEffect(()=>{historyDB.read().then(setItems).catch(()=>setFailed(true))},[])
  if(failed)return <p role="alert">History unavailable. Check site storage settings.</p>
  if(!items)return <p>Opening records…</p>
  if(!items.length)return <><h3>No statements on file.</h3><p>End a session to print and save a receipt. Receipts stay in this browser and contain no audio.</p></>
  return <div className="records">{items.map(s=>
    <button key={s.id} onClick={()=>d.view(s)}>
      <Icon name="receipt"/><span>#{s.id} {s.demo?'· DEMO':''}<small>{new Date(s.started).toLocaleDateString()} · {clock(s.seconds)} · {s.interactions} {s.interactions===1?'interaction':'interactions'}</small></span><Icon name="right"/>
    </button>)}</div>
}
