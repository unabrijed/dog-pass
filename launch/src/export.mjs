import {copyFile,mkdir,rename} from 'node:fs/promises'
import {spawnSync} from 'node:child_process'
import {dirname,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {guideCut,rate} from './motion.mjs'

// The silent vertical cut joins the street sequence directly to the end
// card, using the original frames. Do not include a silent audio stream.
async function encode(name,output,silent=false) {
  const filename='Dog-Pass-'+(silent?'guide':name)+'.mp4'
  const src='output/masters/Dog-Pass-'+name+'.mp4'
  const temp='build/delivery-'+filename
  const title=silent?'The silent street guide':'On your street, at home'
  for(const pass of [1,2]){
    console.log('Encoding',filename,'pass',pass)
    const args=['-nostdin','-v','error','-xerror','-y','-i',src,'-map','0:v:0']
    if(silent){
      args.push('-vf',`select='lt(n,${guideCut.first*rate})+gte(n,${guideCut.last*rate})',setpts=N/${rate}/TB`)
    }
    args.push('-c:v','libx264','-preset','slow','-threads','5','-profile:v','high','-level:v','4.2',
      '-pix_fmt','yuv420p','-g',String(2*rate),'-b:v',silent?'2580k':'2010k',
      '-maxrate','11000k','-bufsize','16000k','-passlogfile','build/'+filename,'-pass',String(pass))
    if(pass===1)args.push('-an','-f','null','-')
    else {
      if(!silent)args.push('-map','0:a:0','-c:a','copy')
      else args.push('-an')
      args.push('-movflags','+faststart','-metadata','title=Dog Pass · '+title,
        '-metadata','comment=Made locally with HyperFrames',temp)
    }
    const result=spawnSync('ffmpeg',args,{stdio:'inherit'})
    if(result.error)throw result.error
    if(result.status!==0)throw Error('FFmpeg failed during pass '+pass)
  }
  await rename(temp,output+'/'+filename)
}

export async function deliver(name,output='output') {
  if(!['widescreen','vertical'].includes(name))throw Error('Unknown film format')
  await mkdir('build',{recursive:true})
  await mkdir(output,{recursive:true})
  await encode(name,output)
  await copyFile('build/Dog-Pass.en.srt',output+'/Dog-Pass.en.srt')
  if(name==='vertical')await encode(name,output,true)
}
if(import.meta.main){
  process.chdir(resolve(dirname(fileURLToPath(import.meta.url)),'..'))
  for(const name of ['widescreen','vertical'])await deliver(name)
}
