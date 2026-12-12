import type {Analysis} from './audio/AudioAnalyzer'

export const library={
  quiet:[
    'I have put my thoughts on airplane mode.',
    'The silence is legally binding.',
    'My ears are in. The rest of me is out.',
    'I plead the fifth biscuit.',
    'Please leave a smell after the tone.',
    'This is my indoor bark.',
    'I am observing a minute of snacks.',
    'The witness has become a cushion.',
    'My statement is in invisible drool.',
    'I refer you to my earlier blink.',
    'I have no memory of that slipper.',
    'On advice of my beagle, I decline.'
  ],
  brief:[
    'That was a full sentence in my district.',
    'Objection. The floor had cheese.',
    'I said park. Check the transcript.',
    'One bark. No footnotes.',
    'The postman knows what he did.',
    'I request a second breakfast.',
    'Please stamp my tennis ball.',
    'That squirrel is out on bail.',
    'I just heard a crisp change hands.',
    'I declare this rug a bed.',
    'The sock was already like that.',
    'A crumb has entered the chat.'
  ],
  repeated:[
    'The doorbell started it.',
    'I sent three memos. You said sit.',
    'To recap, ball. In summary, ball.',
    'The bin has changed its story twice.',
    'I am both the alarm and the snooze.',
    'These are separate biscuit claims.',
    'I would like to repeat myself for a living.',
    'The minutes will show I said walk.',
    'I have called an emergency zoomie.',
    'One for the record. One for the echo.',
    'The neighbour is recycling again.',
    'Every footstep gets a case number.'
  ],
  sustained:[
    'I need the whole street on this call.',
    'The vacuum is exceeding its authority.',
    'My tail has requested a union.',
    'This is a very small room for my opinion.',
    'Please turn down the planet.',
    'The washing machine has a podcast.',
    'I cannot hear myself sniff.',
    'The committee is mostly pigeons.',
    'This call may be monitored by cats.',
    'Who gave the blender a microphone?',
    'I have raised this with the ceiling.',
    'The fan is spreading rumours.'
  ],
  long:[
    'The lease says nothing about mud.',
    'My legal name is much longer than Sit.',
    'Chapter one. The gate was open.',
    'I have prepared a slideshow of smells.',
    'Before we begin, are you holding ham?',
    'There is a loophole in the leash.',
    'I kept the receipt for that stick.',
    'We need to discuss the word bath.',
    'The sofa and I have an arrangement.',
    'I was promised a walk in writing.',
    'My autobiography begins at the fridge.',
    'Please attach the gravy as a PDF.'
  ],
  bright:[
    'I can hear you thinking about toast.',
    'The squeaker has retained a lawyer.',
    'A very small whistleblower has called.',
    'My ears just filed separate reports.',
    'That pitch needs a garden.',
    'I believe the kettle is mocking me.',
    'Somebody opened a packet in 2009.',
    'Is that the sound of tax-free chicken?',
    'My left ear would like a word.',
    'I have located the source. Upstairs.',
    'The toy is making excellent points.',
    'Please forward that to both ears.'
  ]
}
const recent:string[]=[]
export function respond(a:Analysis){
  const group=a.silent?'quiet':a.sustained?'sustained':a.pulses.length>1?'repeated':
    a.centroid>1700?'bright':(a.pulses[0]?.end??0)-(a.pulses[0]?.start??0)<.45?'brief':'long'
  const options=library[group].filter(line=>!recent.includes(line))
  const line=options[Math.floor(Math.random()*options.length)]
  recent.push(line)
  if(recent.length>8)recent.shift()
  return line
}
