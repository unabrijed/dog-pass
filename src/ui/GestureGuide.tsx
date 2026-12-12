import {Icon} from './Icon'
export const cards=[
  ['Stand still','If an unfamiliar dog approaches, pause. Stay calm and still.'],
  ['Look aside','Avoid staring into the dog’s eyes. Stand slightly side-on.'],
  ['Relax your hands','Keep hands relaxed and close to you. Don’t reach out.'],
  ['Leave space','Give the dog a wide berth. Keep its path clear.'],
  ['Move slowly','Avoid sudden gestures. Back away slowly if you need to move.'],
  ['Do not run','Stay still. Don’t run, shout or wave your arms.'],
  ['Keep your distance','Do not approach an unfamiliar dog, even if it looks friendly.'],
  ['Let them leave','If a dog turns away, let it go. Don’t follow or corner it.'],
  ['Leave them alone','Never disturb a dog eating, sleeping or caring for puppies.'],
  ['Familiar pets only','If your pet seeks contact, pet briefly. Pause. Stop unless they seek more.']
]
export function GestureGuide({index,move}:{index:number;move:(delta:number)=>void}){
  const [title,text]=cards[index]
  return <div className="guide-card" key={index}>
    <svg aria-hidden="true" className={'gesture g'+index} viewBox="0 0 116 44" fill="currentColor" shapeRendering="crispEdges">
      <g className="person">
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
        {index===0||index===9?<path d="M49 12h5v18h-5zm10 0h5v18h-5z"/>:
          index===1?<path d="M1 6h11v2H1zm0 0 5-5v12z"/>:
          index===2?<path d="M34 23h9l-5 7zM5 23h6l-3 7z"/>:
          index===5||index===6?<path d="m47 12 18 18m0-18L47 30" stroke="currentColor" strokeWidth="4"/>:
          index===8?<path d="M46 13h10v3l-7 7h7v3H45v-3l7-7h-6zm12-8h9v3l-5 5h5v2h-9v-3l5-5h-5z"/>:
          <path d={index===7?'M43 22h18l-5-5h5l7 7-7 7h-5l5-5H43z':'M45 20h22v3H45l5 5h-5l-7-7 7-7h5z'}/>}
      </g>
      <path d="M5 42h106v1H5z"/>
    </svg>
    <strong>{title}</strong><p aria-live="polite">{text}</p>
    <div className="lcd-actions">
      <button onClick={()=>move(-1)}><Icon name="left"/>Back</button>
      <span>{index+1} / {cards.length}</span>
      <button onClick={()=>move(1)}>{index===cards.length-1?'First':'Next'}<Icon name="right"/></button>
    </div>
  </div>
}

export const references=[
  ['CDC · Preventing dog bites','https://www.cdc.gov/healthy-pets/about/dogs.html'],
  ['CDC · Staying safe around dogs','https://www.cdc.gov/natural-disasters/psa-toolkit/staying-safe-around-dogs.html'],
  ['CDC · Avoiding animal exposures','https://www.cdc.gov/yellow-book/hcp/travel-associated-infections-diseases/rabies.html'],
  ['Dogs Trust · Giving dogs a choice','https://www.dogstrust.org.uk/dog-advice/life-with-your-dog/at-home/settle-rescue-dog'],
  ['Google · YAMNet audio classifier','https://ai.google.dev/edge/mediapipe/solutions/audio/audio_classifier']
]
