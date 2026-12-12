import './localOnly'
import { AudioClassifier, FilesetResolver } from '@mediapipe/tasks-audio'
import type {Clip} from './AudioAnalyzer'
import {identify} from './identify'

self.onmessage=async({data}:MessageEvent<Clip>)=>{
  // LiteRT writes its delegate initialization information to stderr.
  const error=console.error
  console.error=(...args:unknown[])=>{
    if(String(args[0]).startsWith('INFO: Created TensorFlow Lite'))console.info(...args)
    else error(...args)
  }
  try{
    const files=await FilesetResolver.forAudioTasks(location.origin+'/model',true)
    const model=await AudioClassifier.createFromOptions(files,{
      baseOptions:{modelAssetPath:location.origin+'/model/yamnet.tflite'},maxResults:5
    })
    const result=model.classify(data.samples,data.rate)
    const frames=result.map(r=>r.classifications[0].categories)
    self.postMessage(identify(frames))
    model.close()
  }catch{self.postMessage({status:'unavailable'})}
  finally{console.error=error}
}
