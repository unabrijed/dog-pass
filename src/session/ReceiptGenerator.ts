import {clock} from '../machine'
import {drawDog,ink} from '../ui/dogArt'
import type {Session} from './SessionManager'

const stamps=['CASE FILED','NO COMMENT','PAWPRINT PENDING','WITNESS INTERVIEWED','OFFICIAL BARK RECORD']
const serial=(s:Session)=>parseInt(s.id.slice(-5),36)
const stamp=(s:Session)=>stamps[serial(s)%stamps.length]
const date=(s:Session)=>new Date(s.started).toLocaleString('en-GB',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})
export function textReceipt(s:Session){
  return ['DOG PASS / DEPARTMENT OF CANINE AFFAIRS','Session #'+s.id,date(s),
    clock(s.seconds)+' · '+s.interactions+(s.interactions===1?' interaction':' interactions')+' · '+s.events+(s.events===1?' sound event':' sound events'),
    s.demo?'Includes simulated demo data':'',s.quote?'Dog POV (fiction) “'+s.quote+'”':'No quote selected',stamp(s),'DP-01 · Communicate and win.'].filter(Boolean).join('\n')
}
export function print(canvas:HTMLCanvasElement,s:Session){
  canvas.width=1080;canvas.height=1920
  const c=canvas.getContext('2d')!
  const black='#25251f',red='#d7461c'
  let seed=serial(s)
  const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
  function label(text:string,x:number,y:number,size:number,align:CanvasTextAlign='center',face='mono',width=940){
    c.font=(face==='sans'?'700 ':face==='mono'?'500 ':'400 ')+size+'px "'+(face==='sans'?'Space Grotesk Variable':face==='mono'?'IBM Plex Mono':'Jersey 10')+'"'
    c.textAlign=align
    c.fillText(text,x,y,width)
  }
  function dash(y:number){
    c.fillStyle=black
    for(let x=76;x<1004;x+=28)c.fillRect(x,y,17,4)
  }
  c.fillStyle='#e4dfd2';c.fillRect(0,0,1080,1920)
  c.beginPath()
  for(let x=22;x<=1058;x+=14)c.lineTo(x,x%28===22?15:27)
  for(let x=1058;x>=22;x-=14)c.lineTo(x,x%28===22?1893:1905)
  c.closePath();c.fillStyle='#f8f5eb';c.fill()
  c.fillStyle=black
  label('DEPARTMENT OF CANINE AFFAIRS',540,117,47)
  label('DOG PASS',540,304,190,'center','sans')
  dash(350)
  const dog=document.createElement('canvas')
  dog.width=64;dog.height=48
  drawDog(dog.getContext('2d')!,{pose:'play',frame:serial(s)%8},ink)
  c.imageSmoothingEnabled=false;c.drawImage(dog,170,392,512,384)
  c.save()
  c.translate(763,576);c.rotate(-.19)
  c.strokeStyle=red;c.fillStyle=red
  for(const r of [155,142,96]){
    c.lineWidth=r===155?8:4
    c.beginPath();c.arc(0,0,r,0,2*Math.PI);c.stroke()
  }
  for(const [x,y,r] of [[-56,-22,18],[-20,-50,19],[22,-50,19],[56,-22,18],[0,22,36],[-26,40,23],[26,40,23]]){
    c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill()
  }
  const phrase='DP-01  •  '+stamp(s)+'  •  '
  for(let i=0;i<phrase.length;i++){
    c.save();c.rotate(2*Math.PI*i/phrase.length-.7)
    label(phrase[i],0,-107,32);c.restore()
  }
  c.restore()
  c.fillStyle=black
  label(s.demo?'FIELD REPORT / INCLUDES DEMO':'FIELD REPORT / '+stamp(s),540,841,41)
  dash(880)
  const lines=[['SESSION','#'+s.id],['DATE',date(s).toUpperCase()],['DURATION',clock(s.seconds)],['INTERACTIONS',String(s.interactions)],['SOUND EVENTS',String(s.events)]]
  lines.forEach(([key,value],i)=>{
    label(key,80,955+i*72,41,'left')
    label(value,1000,955+i*72,43,'right')
  })
  dash(1296)
  label('DOG POV  /  FICTION',540,1370,39)
  const words=(s.quote?'“'+s.quote+'”':'No statement on file.').split(' ')
  const rows:string[]=['']
  for(const word of words){
    if((rows.at(-1)!+' '+word).length>28)rows.push(word)
    else rows[rows.length-1]=(rows.at(-1)!+' '+word).trim()
  }
  rows.forEach((row,i)=>label(row,540,1510-(rows.length-1)*38+i*76,78,'center','pixel'))
  for(let i=0;i<158;i++){
    const code=s.id.charCodeAt(i%s.id.length)
    if(i%2===0||code>>(i%6)&1)c.fillRect(146+i*5,1632,3+code%3,98)
  }
  label('DP-01   /   '+s.id+'   /   DCA',540,1781,36)
  label('Communicate and win.',540,1855,44,'center','sans')
  for(let i=0;i<57000;i++){
    c.fillStyle=random()>.5?'#352c1610':'#fffefa3c'
    c.fillRect(Math.floor(random()*1080),Math.floor(random()*1920),random()*3+1,2)
  }
}
export function png(canvas:HTMLCanvasElement,s:Session){
  return new Promise<File>((resolve,reject)=>canvas.toBlob(blob=>{
    if(blob)resolve(new File([blob],'dog-pass-'+s.id+'.png',{type:'image/png'}))
    else reject(Error('PNG unavailable'))
  },'image/png'))
}
