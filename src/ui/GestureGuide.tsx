import {Fragment,useEffect,useRef} from 'react'
import {Icon} from './Icon'
import {cards} from '../content'
export function Illustration({index}:{index:number}){
  return <svg aria-hidden="true" className={'gesture g'+index} viewBox="0 0 116 44" fill="currentColor" shapeRendering="crispEdges">
      {index===10&&<g transform="translate(-8 4)"><path d="M13 2h8v9h-8zM11 13h12v15h-2v10h-3V28h-3v10h-3V28h-1z"/></g>}
      <g className="person" transform={index===10?'translate(8 0)':undefined}>
        <path d="M18 2h8v2h2v7h-2v2h-8v-2h-2V4h2zM17 15h10v14h-1v12h-4V30h-2v11h-4V29h-1V15z"/>
        <rect x={index===1?17:24} y="6" width="2" height="2" fill="var(--lcd)"/>
        <path className="arms" d="M12 16h3v12h-3zm15 0h3v12h-3z"/>
      </g>
      {index===8?<g>
        <path d="M74 39v-8h4v-4h6l4 3h4l3-4h10l5 4v3h2v6h-3v2H75z"/>
        <path d="M77 34h6v2h-6zm13 0h2v4h-2zm6 4h11v1H96z" fill="var(--lcd)"/>
      </g>:<g className="small-dog">
        <g transform={index===7?'translate(188 0) scale(-1 1)':undefined}>
          <path d="M79 18v-5l5 4h4l5-4v9h13l4-4h3v4l-5 4v15h-4v-9H91v9h-4V29h-6v-3h-6v-5h4z"/>
          <path d="M82 20h3v3h-3z" fill="var(--lcd)"/>
        </g>
      </g>}
      <g className="sign">
        {index===11?<path d="M53 8h8v9h9v8h-9v9h-8v-9h-9v-8h9z"/>:
          index===0||index===9||index===10?<path d="M49 12h5v18h-5zm10 0h5v18h-5z"/>:
          index===1?<path d="M1 6h11v2H1zm0 0 5-5v12z"/>:
          index===2?<path d="M34 23h9l-5 7zM5 23h6l-3 7z"/>:
          index===5||index===6?<path d="m47 12 18 18m0-18L47 30" stroke="currentColor" strokeWidth="4"/>:
          index===8?<path d="M46 13h10v3l-7 7h7v3H45v-3l7-7h-6zm12-8h9v3l-5 5h5v2h-9v-3l5-5h-5z"/>:
          <path d={index===7?'M43 22h18l-5-5h5l7 7-7 7h-5l5-5H43z':'M45 20h22v3H45l5 5h-5l-7-7 7-7h5z'}/>}
      </g>
      <path d="M5 42h106v1H5z"/>
    </svg>
}
export function GestureGuide({index,move}:{index:number;move:(delta:number)=>void}){
  const [title,text]=cards[index]
  const next=useRef<HTMLButtonElement>(null)
  useEffect(()=>{
    // The welcome button disappears. Keep focus on any hardware key still in use.
    if(document.activeElement===document.body)next.current?.focus({preventScroll:true})
  },[])
  return <div className="guide-card">
    <Fragment key={index}>
      <Illustration index={index}/>
      <strong>{title}</strong><p>{text}</p>
    </Fragment>
    <div className="lcd-actions">
      <button onClick={()=>move(-1)}><Icon name="left"/>Back</button>
      <span>{index+1} / {cards.length}</span>
      <button ref={next} onClick={()=>move(1)}>{index===cards.length-1?'First':'Next'}<Icon name="right"/></button>
    </div>
  </div>
}
