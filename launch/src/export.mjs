import {mkdir,rename} from 'node:fs/promises'
import {spawnSync} from 'node:child_process'
import {dirname,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'

// Two-pass H.264 keeps the share files around 9.5 MB while preserving the
// frame rate and the original stereo mix. Keep the masters out of Git.
export async function deliver(name,output='output') {
  if(!['widescreen','vertical'].includes(name))throw Error('Unknown film format')
  const filename='Dog-Pass-'+name+'.mp4'
  const src='output/masters/'+filename
  const temp='build/delivery-'+filename
  await mkdir('build',{recursive:true})
  await mkdir(output,{recursive:true})
  for (const pass of [1,2]) {
    console.log('Encoding',name,'pass',pass)
    const args=['-nostdin','-v','error','-xerror','-y','-i',src,'-map','0:v:0',
      '-c:v','libx264','-preset','slow','-threads','5','-profile:v','high','-level:v','4.2',
      '-pix_fmt','yuv420p','-g','120','-b:v','3200k','-maxrate','11000k','-bufsize','16000k',
      '-passlogfile','build/'+name,'-pass',String(pass)]
    if(pass===1)args.push('-an','-f','null','-')
    else args.push('-map','0:a:0','-c:a','copy','-movflags','+faststart',
      '-metadata','title=Dog Pass · The doorbell started it','-metadata','comment=Made locally with HyperFrames',temp)
    const result=spawnSync('ffmpeg',args,{stdio:'inherit'})
    if(result.error)throw result.error
    if(result.status!==0)throw Error('FFmpeg failed during pass '+pass)
  }
  await rename(temp,output+'/'+filename)
}
if(import.meta.main){
  process.chdir(resolve(dirname(fileURLToPath(import.meta.url)),'..'))
  for(const name of ['widescreen','vertical'])await deliver(name)
}
