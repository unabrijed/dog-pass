import {useEffect,useRef,useState} from 'react'
import {print,png,textReceipt} from '../session/ReceiptGenerator'
import {historyDB} from '../session/SessionManager'
import type {Controls} from '../useDevice'
import {Icon} from './Icon'

export function Receipt({d}:{d:Controls}){
  const s=d.receipt!
  const canvas=useRef<HTMLCanvasElement>(null)
  const [file,setFile]=useState<File>()
  const [confirm,setConfirm]=useState(false)
  const [copy,setCopy]=useState(false)
  const [failed,setFailed]=useState(false)
  useEffect(()=>{
    let disposed=false
    async function draw(){
      try{
        await document.fonts.ready
        if(disposed)return
        print(canvas.current!,s)
        const result=await png(canvas.current!,s)
        if(!disposed)setFile(result)
      }catch{if(!disposed)setFailed(true)}
    }
    void draw()
    return()=>{disposed=true}
  },[s])
  async function share(){
    if(!file)return
    try{await navigator.share({files:[file],title:'Dog Pass · '+s.id})}
    catch(e){if(!(e instanceof DOMException&&e.name==='AbortError'))d.notify('Share unavailable. Save the PNG instead.')}
  }
  function save(){
    if(!file)return
    const a=document.createElement('a')
    a.href=URL.createObjectURL(file)
    a.download=file.name
    document.body.append(a);a.click();a.remove()
    setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  }
  async function clipboard(){
    try{await navigator.clipboard.writeText(textReceipt(s));d.notify('Receipt copied.')}
    catch{setCopy(true)}
  }
  async function remove(){
    try{await historyDB.remove(s.id);d.close();d.notify('Session deleted.')}
    catch{d.notify('Storage unavailable. Cannot delete.')}
  }
  const shareable=file&&navigator.canShare?.({files:[file]})
  return <>
    <div className="slot"/>
    <figure className="paper">
      <canvas ref={canvas} aria-label={textReceipt(s)} className={d.archived?'':'emerge'}/>
    </figure>
    {failed&&<p role="alert">PNG export failed. You can still copy the text.</p>}
    {copy&&<textarea aria-label="Receipt text" readOnly value={textReceipt(s)} onFocus={e=>e.target.select()}/>}
    {confirm?<div className="confirm">
      <p>Delete this receipt from this device?</p>
      <div className="row"><button onClick={()=>setConfirm(false)}>Cancel</button><button className="danger" onClick={remove}>Delete receipt</button></div>
    </div>:<>
      <div className="row">
        <button disabled={!file} onClick={save}><Icon name="save"/>Save PNG</button>
        {shareable&&<button onClick={share}><Icon name="share"/>Share</button>}
        <button onClick={clipboard}><Icon name="copy"/>Copy text</button>
      </div>
      <div className="row">
        <button className="dark" onClick={d.close}>{d.archived?'Back to history':d.demoOrigin?'Finish demo':'Start another session'}</button>
        <button className="delete" aria-label="Delete session" onClick={()=>setConfirm(true)}><Icon name="trash"/></button>
      </div>
    </>}
  </>
}
