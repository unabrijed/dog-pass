// Check the encoded files as a viewer would receive them. No browser needed.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {existsSync,readFileSync} from 'node:fs'
import {dirname,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {length,rate} from './motion.mjs'

process.chdir(resolve(dirname(fileURLToPath(import.meta.url)),'..'))
const ffmpeg=(...args)=>execFileSync('ffmpeg',['-v','error','-xerror',...args],{maxBuffer:24*1024*1024})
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
let reference=existsSync('build/assets/score.wav')?pcm('build/assets/score.wav'):null
const targets=[['widescreen',1920,1080],['vertical',1080,1920]]
const requested=process.argv[2]
if(requested)assert(targets.some(([k])=>requested===k),'Choose widescreen or vertical')
for (const [name,w,h] of targets) {
  if(requested&&name!==requested)continue
  const base='output/Dog-Pass-'+name
  const file=base+'.mp4'
  const info=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-show_format','-of','json',file]))
  const video=info.streams.find(s=>s.codec_type==='video')
  const audio=info.streams.find(s=>s.codec_type==='audio')
  assert.deepEqual([video.codec_name,video.width,video.height,video.pix_fmt,video.r_frame_rate,+video.nb_frames],
    ['h264',w,h,'yuv420p',rate+'/1',length*rate])
  assert.deepEqual([audio.codec_name,audio.channels,+audio.sample_rate],['aac',2,48000])
  for (const stream of [video,audio]) {
    assert(Math.abs(+stream.start_time)<.025,'Unexpected stream offset')
    assert(Math.abs(+stream.duration-length)<.026,'Unexpected stream duration')
  }
  // Decode every frame and reject blank or fully covered shots, including at cuts.
  const small=ffmpeg('-i',file,'-an','-vf','scale=64:36,format=gray','-fps_mode','passthrough','-f','rawvideo','pipe:1')
  const pixels=64*36
  assert.equal(small.length,pixels*length*rate)
  let lowest=Infinity
  for(let i=0;i<length*rate;i++){
    const values=small.subarray(i*pixels,(i+1)*pixels)
    const range=Math.max(...values)-Math.min(...values)
    assert(range>30,'Blank frame at '+(i/rate).toFixed(3))
    lowest=Math.min(range,lowest)
  }
  const encoded=pcm(file)
  assert(Math.abs(encoded.length-16000*length)<500)
  assert(encoded.every(Number.isFinite))
  const correlation=reference?similarity(reference,encoded):null
  if(correlation!==null)assert(correlation>.97,'Audio does not match the film at time zero, correlation '+correlation)
  if(!reference)reference=encoded
  const bytes=readFileSync(file)
  const atom=bytes.indexOf('moov')
  assert(atom>=0&&atom<bytes.indexOf('mdat'),'Move MP4 metadata to the front for streaming')
  // Use the actual encoded hero shot as the upload cover.
  ffmpeg('-y','-ss','3.25','-i',file,'-frames:v','1','-q:v','2','-pix_fmt','yuvj444p','-update','1',base+'.jpg')
  console.log(name,{width:w,height:h,frames:+video.nb_frames,seconds:+video.duration,
    minFrameRange:lowest,correlation,megabytes:Math.round(bytes.length/1e5)/10})
}
