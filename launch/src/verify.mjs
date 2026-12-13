// Inspect the files as a viewer would receive them. No browser is needed.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {existsSync,readFileSync} from 'node:fs'
import {dirname,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {length,rate,coverAt,guideCut} from './motion.mjs'
import {lines} from './lines.mjs'

process.chdir(resolve(dirname(fileURLToPath(import.meta.url)),'..'))
const ffmpeg=(...args)=>execFileSync('ffmpeg',['-v','error','-xerror',...args],{maxBuffer:24*1024*1024})
const probe=(file,...args)=>JSON.parse(execFileSync('ffprobe',['-v','error',...args,'-of','json',file]))
const pcm=file=>{
  const buffer=ffmpeg('-i',file,'-vn','-ar','16000','-ac','1','-f','f32le','pipe:1')
  return new Float32Array(buffer.buffer,buffer.byteOffset,buffer.byteLength/4)
}
const similarity=(a,b)=>{
  let dot=0,aa=0,bb=0
  for(let i=0;i<Math.min(a.length,b.length);i++){
    dot+=a[i]*b[i]
    aa+=a[i]**2
    bb+=b[i]**2
  }
  return dot/Math.sqrt(aa*bb)
}
// A short lost syllable can pass whole-film correlation. Compare the end
// of each key line to its isolated take, including in a fresh checkout
// with no build/score. Ignore the silent padding after the consonant.
const endings=lines.filter(([name])=>['street','reveal','mic','end'].includes(name)).map(([name,start,words])=>{
  const voice=pcm('src/voice/'+name+'.wav')
  const end=voice.findLastIndex(s=>Math.abs(s)>.01)+1
  const span=Math.round(.14*16000)
  assert(end>=span,'Empty voice take for '+words)
  return {words,until:Math.round(start*16000)+end,sample:voice.subarray(end-span,end)}
})
function checkEndings(encoded){
  for(const {words,until,sample} of endings){
    const measured=encoded.subarray(until-sample.length,until)
    assert(similarity(sample,measured)>.75,'Check the final syllable of '+words)
  }
  assert(encoded.subarray(-1600).every(s=>Math.abs(s)<.01),'Closing chord cut off before fading')
}
const frames=(file,portrait=true)=>ffmpeg('-i',file,'-an','-vf',
  'scale='+(portrait?'36:64':'64:36')+',format=gray','-fps_mode','passthrough','-f','rawvideo','pipe:1')
const pixels=64*36
const excerpt=length-guideCut.last+guideCut.first
const targets=[['widescreen',1920,1080,length],['vertical',1080,1920,length],['guide',1080,1920,excerpt]]
const requested=process.argv[2]
if(requested)assert(targets.some(([k])=>requested===k),'Choose widescreen, vertical or guide')
let reference=existsSync('build/assets/score.wav')?pcm('build/assets/score.wav'):null
let portraitFrames
for (const [name,w,h,seconds] of targets) {
  if(requested&&name!==requested)continue
  const base='output/Dog-Pass-'+name
  const file=base+'.mp4'
  const info=probe(file,'-show_streams','-show_format')
  const video=info.streams.find(s=>s.codec_type==='video')
  const audio=info.streams.find(s=>s.codec_type==='audio')
  const guide=name==='guide'
  assert.deepEqual([video.codec_name,video.width,video.height,video.pix_fmt,video.r_frame_rate,+video.nb_frames],
    ['h264',w,h,'yuv420p',rate+'/1',seconds*rate])
  if(guide)assert(!audio,'The street-only cut must contain no audio track')
  else assert.deepEqual([audio.codec_name,audio.channels,+audio.sample_rate],['aac',2,48000])
  for(const stream of info.streams){
    assert(Math.abs(+stream.start_time)<.025,'Unexpected stream offset')
    assert(Math.abs(+stream.duration-seconds)<.026,'Unexpected stream duration')
  }
  const small=frames(file,w<h)
  assert.equal(small.length,pixels*seconds*rate)
  if(name==='vertical')portraitFrames=small
  if(guide)portraitFrames??=frames('output/Dog-Pass-vertical.mp4')
  let lowest=Infinity,worstDifference=0
  for(let i=0;i<seconds*rate;i++){
    const values=small.subarray(i*pixels,(i+1)*pixels)
    const range=Math.max(...values)-Math.min(...values)
    assert(range>30,'Blank frame at '+(i/rate).toFixed(3))
    lowest=Math.min(range,lowest)
    if(guide){
      // Compare every street frame and the entire end card to their exact
      // positions in the vertical film, allowing for separate encodes.
      const source=i+(i<guideCut.first*rate?0:(guideCut.last-guideCut.first)*rate)
      let difference=0
      for(let j=0;j<pixels;j++)difference+=Math.abs(values[j]-portraitFrames[source*pixels+j])
      worstDifference=Math.max(worstDifference,difference/pixels)
      assert(difference/pixels<4,'Unexpected frame in the guide at '+(i/rate).toFixed(3))
    }
  }
  let correlation=null
  if(!guide){
    const encoded=pcm(file)
    assert(Math.abs(encoded.length-16000*seconds)<500)
    assert(encoded.every(Number.isFinite))
    checkEndings(encoded)
    if(reference){
      correlation=similarity(reference,encoded)
      assert(correlation>.97,'Audio timing mismatch, correlation '+correlation)
    }else reference=encoded
  }
  const bytes=readFileSync(file)
  const atom=bytes.indexOf('moov')
  assert(atom>=0&&atom<bytes.indexOf('mdat'),'Move MP4 metadata to the front for streaming')
  assert(bytes.length<10_000_000,'Share export is over 10 MB')
  ffmpeg('-y','-ss',String(guide?9.65:coverAt),'-i',file,'-frames:v','1','-q:v','2',
    '-pix_fmt','yuvj444p','-update','1',base+'.jpg')
  console.log(name,{width:w,height:h,frames:+video.nb_frames,seconds:+video.duration,
    minFrameRange:lowest,...(guide?{worstDifference}:{correlation}),megabytes:Math.round(bytes.length/1e5)/10})
}

if(requested!=='guide'){
  const srt='output/Dog-Pass.en.srt'
  const text=readFileSync(srt,'utf8')
  const {packets}=probe(srt,'-show_entries','packet=pts_time,duration_time')
  assert.equal(packets.length,lines.length+1,'Include all narration and the demo sound')
  let previous=0
  for(const part of packets){
    const start=+part.pts_time,end=start+Number(part.duration_time)
    assert(start>=previous&&end<=length&&end>start,'Caption overlaps or ends outside video')
    previous=end
  }
  for(const [,start,quote] of lines){
    assert(text.includes(quote),'Missing caption '+quote)
    assert(packets.some(p=>Math.abs(+p.pts_time-start)<.05),'Caption cue drift at '+start)
  }
  console.log(packets.length,'English captions verified.')
}
