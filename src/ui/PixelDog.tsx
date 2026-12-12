import {useEffect,useRef} from 'react'
import {drawDog,type Pose} from './dogArt'

export function PixelDog({pose,level,reduce,token=0}:{pose:Pose;level?:{current:number};reduce:boolean;token?:number}){
  const canvas=useRef<HTMLCanvasElement>(null)
  useEffect(()=>{
    const ctx=canvas.current!.getContext('2d')!
    let frame=0,blink=17,twitch=35
    function render(){
      const t=frame%190
      const state=pose==='idle'&&t>=124&&t<152?'sit':
        pose==='idle'&&t>=78&&t<86?'listen':pose
      if(frame>blink+1)blink=frame+20+Math.floor(Math.random()*46)
      if(frame>twitch+2)twitch=frame+44+Math.floor(Math.random()*68)
      drawDog(ctx,{pose:state,frame,blink:frame>=blink,twitch:frame>=twitch,level:level?.current,
        look:pose==='idle'?(t>=45&&t<57?-1:t>=60&&t<70?1:0):0})
      frame++
    }
    render()
    if(reduce)return
    const id=setInterval(render,pose==='exit'?56:pose==='play'?76:92)
    return()=>clearInterval(id)
  },[pose,level,reduce,token])
  return <canvas aria-hidden="true" className="dog" width="64" height="48" ref={canvas}/>
}
