const THREE=window.THREE
import geo from '../build/geometry.json'
import levels from '../build/levels.json'
import {drawDog} from '../../src/ui/dogArt.ts'
import {cameraMoves,unit,pulse,slide,out,clamp,cue,smooth} from './motion.mjs'

const frame = geo.ready.body
const radians = Math.PI/180
const {w:W,h:H}=frame
const keyBy = (name,state='ready')=>geo[state].keys.find(k=>k.name===name)
const surface = (w,h)=>{
  const canvas=document.createElement('canvas')
  canvas.width=w; canvas.height=h
  return canvas.getContext('2d')
}
const texture = source=>{
  const tx=new THREE.Texture(source)
  tx.anisotropy=4
  tx.needsUpdate=true
  return tx
}

// Sweep the profile (inset, depth, brightness) around a rounded rectangle.
// The cap samples the app's exact printed surface using viewport coordinates.
function solid(rect,radius,profile,uvRect=frame) {
  const {x,y,w,h}=rect
  const positions=[],colors=[],uv=[],index=[],normals=[]
  const push=(px,py,z,shade,nx,ny,nz)=>{
    positions.push(px-W/2,H/2-py,z); colors.push(shade);normals.push(nx,ny,nz)
    uv.push((px-uvRect.x)/uvRect.w,1-(py-uvRect.y)/uvRect.h)
    return colors.length-1
  }
  const r=Math.min(radius,w/2,h/2),n=radius>25?24:10
  function ring(inset,z,shade,tilt=0){
    let ids=[]
    for(let j=0;j<4;j++){
      const cx=x+([0,3].includes(j)?w-r:r),cy=y+(j<2?r:h-r)
      for(let i=0;i<=n;i++){
        const a=(j+i/n)*Math.PI*.5,dx=Math.cos(a),dy=Math.sin(a)
        const rad=Math.max(r-inset,.02)
        ids.push(push(cx+rad*dx,cy-rad*dy,z,shade,dx*Math.cos(tilt),dy*Math.cos(tilt),Math.sin(tilt)))
      }
    }
    return ids
  }
  let last
  for (const [inset,z,shade,tilt] of profile) {
    const ids=ring(inset,z,shade,tilt)
    if (last) ids.forEach((id,i)=>{
      const j=(i+1)%ids.length
      index.push(last[i],last[j],id,id,last[j],ids[j])
    })
    last=ids
  }
  const [inset,z]=profile.at(-1)
  const cap=ring(inset,z,-1,Math.PI/2)
  const mid=push(x+w/2,y+h/2,z,-1,0,0,1)
  cap.forEach((id,i)=>index.push(mid,id,cap[(i+1)%cap.length]))
  const g=new THREE.BufferGeometry()
  for(const [name,values,dim] of [['position',positions,3],['normal',normals,3],['uv',uv,2],['tone',colors,1]]){
    g.setAttribute(name,new THREE.Float32BufferAttribute(values,dim))
  }
  g.setIndex(index)
  return g
}
const vertexShader=`
  attribute float tone;
  varying vec2 coord;
  varying vec3 norm;
  varying vec3 eye;
  varying float strength;
  void main(){
    coord=uv;
    strength=tone;
    norm=normalize(normalMatrix*normal);
    vec4 pos=modelViewMatrix*vec4(position,1.);
    eye=-pos.xyz;
    gl_Position=projectionMatrix*pos;
  }`
const fragmentShader=`
  uniform sampler2D paper;
  uniform vec3 color;
  uniform float gloss,glass;
  varying vec2 coord;
  varying vec3 norm;
  varying vec3 eye;
  varying float strength;
  void main(){
    vec3 n=normalize(norm), v=normalize(eye);
    vec3 light=normalize(vec3(-.50,.76,.76));
    float key=max(dot(n,light),0.);
    float rim=pow(1.-clamp(dot(n,v),0.,1.),2.);
    vec3 h=normalize(v+light);
    float spec=pow(max(0.,dot(n,h)),28.)*.105;
    vec3 ref=reflect(-v,n);
    float band=smoothstep(.1,.32,ref.x+.45*ref.y)*(1.-smoothstep(.32,.52,ref.x+.45*ref.y));
    vec3 c;
    if(strength<0.){
      vec3 tex=texture2D(paper,coord).rgb;
      c=tex*(.902+.125*key);
      c+=gloss*(spec+rim*.16);
      c+=glass*(.059*band+.026*rim);
    } else {
      c=color*strength*(.68+.44*key)+vec3(.09)*rim+spec*.85;
    }
    gl_FragColor=vec4(c,1.);
  }`
function shellMaterial(map,color,gloss=.28,glass=0) {
  return new THREE.ShaderMaterial({vertexShader,fragmentShader,uniforms:{
    paper:{value:map},color:{value:new THREE.Vector3(...color)},
    gloss:{value:gloss},glass:{value:glass}
  }})
}

const phase = t=>t<6.48?'street':t<8.79?'stand':t<16?'aside':t<18.94?'street':
  t<21.72?'ready':t<cue.listen?'talking':t<cue.result?'scan':'result'

function display(images,scenes,vertical) {
  const c=surface(1518,1173),pet=surface(64,48)
  const tex=texture(c.canvas)
  const {x,y,w,h}=geo.ready.screen
  let previous=''
  function draw(state,t) {
    const {dog,time,wave,primary,next}=geo[state]
    const active=state==='talking'||state==='scan'
    const tap=state==='street'?6.42:state==='stand'?8.73:state==='ready'?21.66:Infinity
    const press=unit(t,tap-.21,tap+.06)
    const street=t<3,home=t>18&&t<19.24
    const frame=Math.floor(t*(active?30:12))
    const mark=state+(street||home||press>0&&press<1?t:frame)
    if(mark===previous)return
    previous=mark
    c.setTransform(1,0,0,1,0,0)
    c.drawImage(images[state+'-lcd'],0,0,c.canvas.width,c.canvas.height)
    c.setTransform(c.canvas.width/w,0,0,c.canvas.height/h,-x*c.canvas.width/w,-y*c.canvas.height/h)
    const env=state==='scan'?levels.listening:levels.playing
    const elapsed=state==='scan'?(t-cue.listen)*1.8/1.3:t-cue.play
    const k=Math.floor(elapsed*50)
    const level=(env[k]||0)/100
    const sec=Math.floor(Math.max(0,t-(t>=21.72?21.72:2.4)))
    c.font='23px "Jersey 10"'
    c.textAlign='center';c.textBaseline='middle';c.fillStyle='#273522'
    c.fillText('00:'+String(sec).padStart(2,'0'),time.x+time.w/2,time.y+time.h/2+1,time.w)
    if(dog) {
      const pose=state==='scan'?'think':state==='result'?'play':
        state==='talking'?(t<cue.play?'listen':'speak'):t>4.37&&t<4.95?'sit':'idle'
      drawDog(pet,{pose,frame:Math.max(0,Math.floor((t-2.42)*12)),level,
        blink:t>3.75&&t<3.91||t>20.19&&t<20.33,twitch:t>4.12&&t<4.32})
      const scale=Math.min(dog.w/64,dog.h/48)
      c.imageSmoothingEnabled=false
      c.drawImage(pet.canvas,dog.x+(dog.w-64*scale)/2,dog.y+(dog.h-48*scale)/2,64*scale,48*scale)
      c.imageSmoothingEnabled=true
    }
    if(wave) {
      const count=100,step=wave.w/count
      for(let i=0;i<count;i++){
        const a=Math.max(level*.65,(env[k-7+Math.floor(i*14/count)]||0)/100)
        const v=a*(.36+.64*Math.abs(Math.cos(i*1.71+frame)))*wave.h*.86
        c.fillRect(wave.x+i*step,wave.y+wave.h/2-Math.max(1,v/2),step*.67,Math.max(2,v))
      }
    }
    // Keep the gesture tips still so there is time to read them. The focus
    // ring and a brief LCD inversion identify only the key being activated.
    const button=primary||next
    if(button&&press>0&&press<1){
      const {x:a,y:b,w:width,h:height}=button
      const r=6-out(press)*4
      c.globalAlpha=Math.min(1,press*4)
      c.strokeStyle='#2a3921';c.lineWidth=1.7
      c.strokeRect(a-r,b-r,width+2*r,height+2*r)
      if(t>=tap-.04){
        c.globalAlpha=.5
        c.fillStyle=next?'#23351f':'#bdcc9d'
        c.fillRect(a,b,width,height)
      }
      c.globalAlpha=1
    }
    // Full-frame pixel scenery and the texture have identical projections
    // at the handoff. The physical screen then carries the camera move.
    if(street||home){
      const z=vertical?6.62:5.12
      const m=1/z-2/2550
      const dw=(vertical?1080:1920)*m,dh=(vertical?1920:1080)*m
      const left=224-dw/2,top=242.8-dh/2
      const scene=home?scenes.room:scenes.street
      c.imageSmoothingEnabled=false
      c.globalAlpha=1-smooth(home?unit(t,18.27,18.61):unit(t,2.44,2.89))
      if(vertical){
        c.drawImage(scene,0,0,1,scene.height,x,top,left-x+.5,dh)
        c.drawImage(scene,scene.width-1,0,1,scene.height,left+dw-.5,top,x+w-left-dw+1,dh)
      }else{
        c.drawImage(scene,0,0,scene.width,1,left,y,dw,top-y+.5)
        c.drawImage(scene,0,scene.height-1,scene.width,1,left,top+dh-.5,dw,y+h-top-dh+1)
      }
      c.drawImage(scene,left,top,dw,dh)
      c.globalAlpha=1;c.imageSmoothingEnabled=true
    }
    tex.needsUpdate=true
  }
  return {draw,tex}
}

export function device(canvas,images,shadow,scenes) {
  const width=canvas.width,height=canvas.height,vertical=width<height
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:true})
  renderer.setSize(width,height,false)
  renderer.setClearColor(0x000000,0)
  const scene=new THREE.Scene(), root=new THREE.Group(), model=new THREE.Group()
  const view=new THREE.PerspectiveCamera(30,width/height,1,10000)
  const marks=cameraMoves(vertical)
  scene.add(root); root.add(model)
  const skins=Object.fromEntries(['street','stand','ready','talking','scan','result'].map(s=>[s,texture(images[s+'-shell'])]))
  const white=[.935,.916,.877],graphite=[.238,.233,.216],orange=[1,.333,.085]
  const base=shellMaterial(skins.ready,white)
  function add(geometry,material) {
    const obj=new THREE.Mesh(geometry,material)
    model.add(obj)
    return obj
  }
  add(solid(frame,42,[
    [14,-41,.68,-1.2],[6,-40,.77,-.7],[2,-36,.92,-.25],[.5,-29,.96],
    [.3,-25,1],[.4,-24,.54],[.9,-23.5,.34],[.9,-22.5,.45],
    [.2,-22,1.08],[.2,-20,1],[0,-10,1.02],[.3,-6,1.05,.18],
    [1,-3,1.05,.55],[2,-1,1.04,.8],[3,0,.98,1.42]
  ]),base)
  const keys=shellMaterial(skins.ready,white,.69)
  const power=shellMaterial(skins.ready,graphite,.65)
  const keyProfile=[[.3,-.4,.58],[.3,.6,.83],[.05,3.6,.98],[.3,4.55,1.1,.55],[1.07,5.25,1.06,1.41]]
  let shareButton
  for(const k of geo.ready.keys) {
    if(['key','power','end','utility'].includes(k.name)){
      const key=add(solid(k,k.radius,keyProfile),k.name==='power'?power:keys)
      if(k.name==='end')shareButton=key
    }
  }
  const bezel=shellMaterial(skins.ready,[.21,.219,.193],.38)
  add(solid(keyBy('bezel'),20,[[0,-.4,.74],[0,1.2,1],[.7,1.8,1]]),bezel)
  const lcd=display(images,scenes,vertical)
  add(solid(geo.ready.screen,10,[[0,2,1]],geo.ready.screen),shellMaterial(lcd.tex,graphite,0,1))
  const micMaterial=shellMaterial(skins.ready,orange,.92)
  const cap=keyBy('ptt')
  const micProfile=[[.8,-3,.45],[.3,.5,.56],[0,2,.82],[0,8,.89],[.25,9.2,.99,.55],[.92,10,1,1.29]]
  add(solid(cap,70,micProfile),micMaterial)
  // A stationary, unlit version of the three labels is revealed under the switch.
  const rail=geo.ready.rail
  add(solid(rail,13,[[0,.12,1]],rail),shellMaterial(texture(images.rail),white))
  const sliderShape=keyBy('slider')
  // Keep the printed labels fixed as the dark thumb travels over them.
  const labels=surface(images.rail.naturalWidth,images.rail.naturalHeight)
  labels.drawImage(images.rail,0,0)
  const {width:rw,height:rh}=labels.canvas
  const mask=labels.getImageData(0,0,rw,rh)
  for(let y=0;y<rh;y++)for(let x=0;x<rw;x++){
    const i=(y*rw+x)*4
    const inside=y>rh*.18&&y<rh*.82&&x>rw*.035&&x<rw*.965
    mask.data[i+3]=inside?Math.round(255*clamp((191-mask.data[i])/136)):0
    mask.data[i]=249;mask.data[i+1]=247;mask.data[i+2]=238
  }
  labels.putImageData(mask,0,0)
  const thumb=surface(images.thumb.naturalWidth,images.thumb.naturalHeight)
  const thumbTexture=texture(thumb.canvas)
  const selector=add(solid(sliderShape,9,[[0,0,.61],[0,3,.97],[.45,3.72,1]],sliderShape),shellMaterial(thumbTexture,graphite))
  let lastTravel=-1
  function switchTo(travel){
    if(lastTravel===travel)return
    lastTravel=travel
    selector.position.x=sliderShape.w*travel
    thumb.drawImage(images.thumb,0,0)
    const offsetX=(sliderShape.x+selector.position.x-rail.x)*rw/rail.w
    const offsetY=(sliderShape.y-rail.y)*rh/rail.h
    thumb.drawImage(labels.canvas,-offsetX,-offsetY)
    thumbTexture.needsUpdate=true
  }

  function setTime(t) {
    if(t<2.18||t>12.59&&t<17.98||t>25.91){
      shadow.style.opacity='0'
      return
    }
    const {x,y,zoom,rx,ry,rz,focusX,focusY}=marks(t)
    const travel=2-2*slide(unit(t,18.78,19.10))+slide(unit(t,23.96,24.30))
    const state=phase(t)
    const skin=skins[state==='aside'?'stand':state]
    for(const mat of [base,keys,bezel,micMaterial])mat.uniforms.paper.value=skin
    switchTo(travel)
    const press=pulse(t,11.92,12.10,.10)
    shareButton.position.z=-4.4*press
    shareButton.position.y=-2.7*press
    lcd.draw(state,t)
    // Set the lens before translating the orbit target. Three's vertical FOV
    // is derived from the fixed virtual focal length, in output pixels.
    const focal=2550
    view.fov=2*Math.atan(height/(2*focal))/radians
    view.position.z=focal/zoom
    view.setViewOffset(width,height,(.5-x)*width,(.5-y)*height,width,height)
    view.updateProjectionMatrix()
    model.position.set(W/2-focusX,focusY-H/2,0)
    root.rotation.set(rx*radians,ry*radians,rz*radians,'ZXY')
    const a=clamp((2.16-zoom)*1.56)
    shadow.style.opacity=String(.48*a)
    shadow.style.transform=`translate3d(${x*width+35*zoom}px,${y*height+57*zoom}px,0) rotate(${-rz}deg) scale(${zoom*.98},${zoom*.99})`
    renderer.render(scene,view)
  }
  return setTime
}
