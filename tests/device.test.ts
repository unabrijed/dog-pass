import test from 'node:test'
import assert from 'node:assert/strict'
import {transition,initial,clock,type Device,type Event} from '../src/machine'
import {analyze,observation,type Clip} from '../src/audio/AudioAnalyzer'
import {demo,simulate} from '../src/audio/Synth'
import {identify} from '../src/audio/identify'
import {respond,library} from '../src/ResponseLibrary'
import {textReceipt} from '../src/session/ReceiptGenerator'
import {fresh} from '../src/session/SessionManager'
import {pageViewOnly} from '../src/analytics'

test('web analytics allows only an anonymous root page view',()=>{
  const url='https://dog-pass.example/receipt/ABC?cue=private#secret'
  assert.deepEqual(pageViewOnly({type:'pageview',url}),{type:'pageview',url:'https://dog-pass.example/'})
  assert.equal(pageViewOnly({type:'event',url}),null)
  assert.equal(pageViewOnly({type:'pageview',url:'invalid'}),null)
})

function run(start:Device,...events:Event[]){
  return events.reduce(transition,start)
}
test('manual sequence separates play from capture',()=>{
  const state=run(initial,{type:'request'},{type:'capture'})
  assert.equal(state.phase,'recording')
  const preview=run(state,{type:'release'},{type:'preview'})
  assert.equal(preview.phase,'preview')
  const playing=transition(preview,{type:'play'})
  assert.equal(playing.phase,'playing')
  assert.equal(transition(playing,{type:'request'}),playing)
  assert.deepEqual(transition(playing,{type:'stop'}),preview)
  const listen=run(preview,{type:'mode',mode:'Listen'},{type:'request'},{type:'capture'})
  assert.equal(listen.phase,'listening')
  assert.equal(transition(listen,{type:'release'}).phase,'analysing')
  const result=run(listen,{type:'release'},{type:'result'})
  assert.equal(result.phase,'result')
  assert.equal(transition(result,{type:'reset'}).phase,'ready')
})
test('a sample goes straight to analysis in idle Listen mode',()=>{
  const ready=transition(initial,{type:'mode',mode:'Listen'})
  assert.equal(transition(initial,{type:'sample'}),initial)
  const sample=transition(ready,{type:'sample'})
  assert.equal(sample.phase,'analysing')
  assert.equal(transition(sample,{type:'result'}).phase,'result')
  const listening=run(ready,{type:'request'},{type:'capture'})
  assert.equal(transition(listening,{type:'sample'}),listening)
})
test('guide, off and closing block asynchronous audio events',()=>{
  const guide=transition({...initial,phase:'playing'},{type:'mode',mode:'Guide'})
  const off=transition(initial,{type:'power'})
  const ended=transition(initial,{type:'end'})
  for(const s of [guide,off,ended]){
    for(const type of ['play','request','capture','release','sample','result','preview'] as const)
      assert.equal(transition(s,{type}),s)
  }
  assert.deepEqual(transition(ended,{type:'new'}),initial)
  assert.deepEqual(transition(off,{type:'power'}),initial)
  assert.equal(transition(guide,{type:'new'}).mode,'Guide')
})
test('clock includes minutes beyond an hour',()=>assert.equal(clock(3603),'60:03'))
const sine=(hz:number,amplitude:number):Clip=>({rate:16000,samples:Float32Array.from({length:16000},(_,i)=>amplitude*Math.sin(hz*2*Math.PI*i/16000))})
test('silence, loudness, bands and frequency reliability',()=>{
  const empty=analyze(sine(0,0))
  assert.equal(empty.dominant,null)
  assert.equal(empty.pulses.length,0)
  assert.equal(observation(empty),'No clear sound')
  const tone=analyze(sine(1000,.5))
  assert.equal(tone.dominant,1000)
  assert.equal(tone.bands[1],100)
  assert.ok(Math.abs(tone.loudness+9.03)<.1)
  assert.equal(tone.sustained,true)
  assert.equal(tone.duration,1)
  assert.equal(analyze(sine(1000,.0001)).silent,true)
  assert.equal(analyze(sine(3100,.3)).bands[2],100)
})
test('distinct event intervals and output rhythm',()=>{
  const a=analyze(demo(0)), b=analyze(demo(1))
  assert.equal(a.pulses.length,3)
  assert.equal(b.pulses.length,2)
  assert.ok(Math.abs(a.intervals[0]-.44)<.04)
  assert.ok(Math.abs(b.interval-.72)<.04)
  const out=simulate('Hello',a)
  assert.equal(analyze(out).pulses.length,3)
  assert.equal(analyze(simulate('Hello',b)).pulses.length,2)
  assert.ok(out.samples.every(x=>Math.abs(x)<1))
  assert.ok(out.samples.slice(6500,8300).every(x=>x===0))
})
test('only actual supported class names above threshold are returned',()=>{
  assert.deepEqual(identify([[{categoryName:'Bark',score:.03}]]),{status:'uncertain'})
  assert.deepEqual(identify([[{categoryName:'Speech',score:.8},{categoryName:'Bark',score:.13}]]),{status:'matched',label:'Speech'})
  assert.equal(identify([[{categoryName:'Silence',score:.97}]]).status,'uncertain')
  assert.equal(identify([[{categoryName:'Bark',score:.88}]]).label,'Bark')
})
test('fiction rotates without repeats and receipts exclude audio',()=>{
  assert.ok(new Set(Object.values(library).flat()).size>=60)
  const a=analyze(demo(0))
  assert.equal(new Set(Array.from({length:9},()=>respond(a))).size,9)
  const s={...fresh(),quote:respond(a),demo:true,secret:'do-not-include'}
  assert.ok(textReceipt(s).includes(s.quote))
  assert.ok(textReceipt(s).includes('demo'))
  assert.ok(!textReceipt(s).includes(s.secret))
})
