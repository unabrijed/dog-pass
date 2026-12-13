import {drawDog} from '../../src/ui/dogArt.ts'
import {unit,smooth} from './motion.mjs'

// The wide cut has 320 × 180 cells. Recompose for 180 × 320 instead of cropping.
// All shapes, including round and sloping edges, snap to the sprite lattice.
function pixels(c) {
  let seed=2008
  const random=n=>(seed=Math.imul(1664525,seed)+1013904223>>>0, Math.floor(seed/4294967296*n))
  const box=(col,x,y,w=1,h=1)=>{
    c.fillStyle=col
    c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))
  }
  const oval=(col,x,y,rx,ry=rx)=>{
    for(let j=-ry;j<=ry;j++){
      const r=Math.round(rx*Math.sqrt(1-j*j/((ry+.25)**2)))
      box(col,x-r,y+j,1+2*r)
    }
  }
  const line=(col,x,y,ex,ey,d=1)=>{
    const n=Math.max(Math.abs(ex-x),Math.abs(ey-y),1)
    for(let i=0;i<=n;i++)box(col,x+(ex-x)*i/n,y+(ey-y)*i/n,d,d)
  }
  const poly=(col,...p)=>{
    const ys=p.filter((_,i)=>i%2)
    for(let y=Math.ceil(Math.min(...ys));y<Math.max(...ys);y++){
      const xs=[]
      for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
        const a=p[i+1],b=p[j+1]
        if((a<=y&&b>y)||(a>y&&b<=y))xs.push(p[i]+(y+.5-a)*(p[j]-p[i])/(b-a))
      }
      xs.sort((a,b)=>a-b)
      for(let i=1;i<xs.length;i+=2)box(col,Math.round(xs[i-1]),y,Math.round(xs[i])-Math.round(xs[i-1]))
    }
  }
  return {box,line,oval,poly,random}
}

const ink='#222e32',blue='#345563',peach='#e59d70',paper='#fff0cd',sun='#ff6828'

// A traveller in trainers with an orange backpack. The upper body settles
// on its planted foot, then the face turns away. The gap never gets smaller.
function walker(p,x,y,t){
  const {box:b,oval:o,poly:f,line:l}=p
  const pause=1-smooth(unit(t,0,.48))
  const step=Math.round(7*pause)
  const lift=Math.round(3*Math.sin(pause*Math.PI))
  x+=step
  const rise=Math.round(.75*Math.sin(t*3.5)+pause)
  const look=t>.63?-1:1
  o('#947864',x,y+1,15,2)
  o('#584c46',x,y,10,1)
  // Far trouser leg and shoe
  f(ink,x-4,y-26,x+6,y-27,x+6+step,y-4-lift,x+1+step,y-3-lift,x-3,y-16)
  b(ink,x+step,y-5-lift,6,5);b(ink,x+step+2,y-3-lift,8,3)
  b(paper,x+step+1,y-4-lift,4,2);b('#dae1c8',x+step+2,y-2-lift,7)
  f(ink,x-6,y-29,x+5,y-29,x+2,y-15,x-4-step,y-3,x-10-step,y-3,x-7,y-16)
  f(blue,x-5,y-26,x+2,y-26,x,y-15,x-5-step,y-5,x-8-step,y-6,x-6,y-14)
  b(ink,x-10-step,y-5,6,5);b(ink,x-9-step,y-3,9,3)
  b(paper,x-9-step,y-5,4,3);b(paper,x-9-step,y-2,8)
  b('#b2cfbc',x-8-step,y-1,5)
  y+=rise
  // Back, shoulder, arm and straps
  o(ink,x-9,y-36,8,11);b(ink,x-17,y-36,11,12)
  o('#bb411f',x-10,y-36,6,9);b('#b8411d',x-15,y-35,8,9)
  b(sun,x-14,y-43,6,15);b('#ffae46',x-14,y-43,4,2)
  b(ink,x-17,y-35,8,9);b('#ec5623',x-16,y-33,6,6)
  b('#ffe594',x-16,y-34,6);b('#962f23',x-13,y-31,3)
  f(ink,x-5,y-47,x+2,y-47,x+8,y-42,x+9,y-24,x-7,y-24,x-8,y-40)
  f(paper,x-4,y-45,x+3,y-45,x+6,y-40,x+7,y-26,x-6,y-26,x-6,y-39)
  b('#cbbf98',x-6,y-32,10,6);b('#e4d5aa',x-5,y-34,7,7)
  b(ink,x-1,y-49,6,6);b(peach,x,y-49,4,5)
  l(ink,x-7,y-30,x-5,y-44,2);l(ink,x-5,y-44,x-1,y-46,2)
  l(ink,x,y-38,x-1,y-24,5);l(peach,x+1,y-36,x,y-23,3)
  b('#fff6d9',x-2,y-41,7,8);b(ink,x-3,y-34,8);b('#b3c6b5',x-3,y-39,2,5)
  b('#964932',x,y-25,3,2)
  // Face and dark hair tied up, turned slightly to the side.
  const a=x+(look>0?2:-1)
  o(ink,a,y-54,8,9);o(ink,a-6,y-59,5)
  if(look<0){
    // A three-quarter turn towards the camera, with eyes averted.
    b('#d68d62',a-5,y-56,11,8);b(peach,a-4,y-55,10,8)
    b('#f9b581',a-4,y-55,8,6);b(ink,a-4,y-54,1,2);b(ink,a+1,y-54,1,2)
    b('#d38656',a-2,y-52,1,2);b('#95533a',a-3,y-49,3)
    b(peach,a+6,y-52,2,3);b(ink,a+4,y-56,3,3)
    b(ink,a-1,y-57,5,2);b(ink,a+3,y-55,2,2)
    l('#455254',a-4,y-60,a+1,y-61);b(sun,a-7,y-59,1,3)
    return
  }
  b(ink,a+3,y-55,5,8)
  b(peach,a+1,y-55,6,7)
  b('#f7bb88',a+4,y-55,3,5)
  b(ink,a+5,y-54,1,2)
  b(peach,a-1,y-53,3,3);b('#9e593b',a,y-52)
  l('#435153',a-4,y-60,a+2,y-61);b('#435153',a-7,y-58,3)
  b(sun,a-6,y-59,1,3)
}

// A separate, uncollared dog resting at the other end of the pavement.
function streetDog(p,x,y,t) {
  const {box:b,oval:o,poly:f,line:l}=p
  const h=Math.round(.68*Math.sin(t*3.9))
  const dark='#422f28',coat='#c66a30',light='#fdaf4e',cream='#fff2cc'
  o('#997764',x+3,y+1,22,2);o('#574b42',x,y,14,1)
  // Tail, haunch and paws
  const wag=Math.round(Math.sin(t*5)*1.2)
  l(dark,x+8,y-4,x+16,y-4,4);l(dark,x+16,y-4,x+21,y-7+wag,3)
  l(coat,x+9,y-3,x+16,y-3,2);l(light,x+16,y-3,x+21,y-6+wag)
  f(dark,x-13,y-17,x-10,y-25,x-2,y-23,x+10,y-12,x+14,y-5,x+12,y,x-10,y)
  f(light,x-12,y-18,x-9,y-23,x-3,y-21,x+10,y-9,x+11,y-3,x-8,y-3)
  o(dark,x+5,y-7,8,7);o(coat,x+5,y-7,7,6)
  o(light,x+6,y-8,5,4);b(coat,x+4,y-7,7,5)
  b(dark,x-16,y-3,22,3);b(cream,x-15,y-2,6);b(cream,x-6,y-2,6)
  l(dark,x-10,y-13,x-12,y-4,4);l(cream,x-9,y-14,x-11,y-3,2)
  l(dark,x-6,y-11,x-5,y-4,4);l(cream,x-5,y-12,x-4,y-3,2)
  f(cream,x-12,y-19,x-4,y-19,x-8,y-8,x-10,y-10)
  y+=h
  f(dark,x-15,y-23,x-16,y-34,x-9,y-29,x-6,y-29,x,y-35,x,y-24,x-5,y-18,x-14,y-16,x-20,y-18,x-21,y-23)
  f(light,x-14,y-23,x-14,y-31,x-9,y-27,x-5,y-27,x-2,y-31,x-2,y-23,x-7,y-19,x-15,y-18)
  f(coat,x-6,y-25,x-2,y-30,x-2,y-25,x-4,y-23)
  b(cream,x-18,y-22,8,3);b(cream,x-15,y-19,8)
  b(dark,x-20,y-23,3,2);b(dark,x-13,y-25,3,t>1.7&&t<1.85?1:2)
  b(dark,x-18,y-20,5);b(cream,x-12,y-27,2)
}

function street(c,t,v){
  const {width:w,height:h}=c.canvas, m=w/2, y=v?234:143
  const p=pixels(c),{box:b,oval:o,line:l,poly:f,random:r}=p
  const drift=Math.round(3*smooth(unit(t,0,3)))
  b('#abd8cb',0,0,w,h)
  // Bands of sky and low clouds above the roofs.
  for(let i=0;i<12;i++){
    const k=(i+1)/12
    b('rgb('+Math.round(174+k*69)+','+Math.round(216+11*k)+','+Math.round(204-30*k)+')',0,Math.floor(i*(y-34)/12),w,Math.ceil((y-34)/12)+1)
  }
  const sx=m+(v?53:91),sy=y-(v?108:81)
  o('#fae1a4',sx,sy,17);o('#fff3bc',sx,sy,15)
  for(const [x1,y1,n] of [[m-93,y-84,34],[m+47,y-70,41],[m-38,y-55,40],[m+97,y-112,38],[m-12,y-(v?135:144),34]]){
    const x=x1+Math.floor(t*2)
    for(let i=0;i<n;i++)b('#fff2ce',x+i,y1+3-Math.floor(6*Math.sin(Math.PI*i/n)*(.7+.3*Math.cos(i*.43))),1,Math.ceil(6*Math.sin(Math.PI*i/n)*(.7+.3*Math.cos(i*.43)))+1)
    b('#fff4d4',x-7,y1+4,n+15);b('#fff0c9',x+4,y1+7,n/2)
  }
  // Water tanks, roof terraces and balconies, progressively nearer.
  for(let layer=0;layer<2;layer++){
    const color=layer?'#9cb4a3':'#bbcbb3'
    for(let x=-10-layer*drift;x<w+10-layer*drift;){
      const width=12+r(21),top=y-40-r(layer?15:28)
      b(color,x,top,width,y-top)
      b(color,x+4,top-2,width-10,2)
      if(r(4)===0){b(color,x+3,top-8,8,7);b(color,x+4,top-9,6)}
      if(r(3)===1){b(color,x+7,top-11,1,10);b(color,x+4,top-10,7)}
      if(layer)for(let j=0;j<4;j++)for(let i=2;i<width-2;i+=5)b('#839f94',x+i,top+3+j*7,2,4)
      x+=width-1
    }
  }
  function building(x,a,width,bright,shade){
    b(shade,x,a,width,y-a);b(bright,x+5,a+3,width-5,y-a)
    b('#7d7c67',x-2,a,width+4,3);b(paper,x-2,a-1,width+4)
    b(shade,x+7,a-9,2,8);b(shade,x+width-7,a-9,2,8);b(shade,x+7,a-10,width-12,2)
    for(let j=a+6;j<y-44;j+=20){
      for(let i=x+8;i<x+width-9;i+=13){
        b('#556e66',i,j,8,12);b('#334e4b',i+1,j+1,6,10)
        b('#9cb4a3',i+4,j+1,1,10);b('#e8cd98',i-1,j+10,10,2)
      }
      b('#c48a5e',x+1,j+12,width,4);b('#fff2c3',x+1,j+11,width,2)
      b('#5f6b54',x+2,j+6,width-2)
      for(let i=x+2;i<x+width;i+=4)b('#767662',i,j+6,1,6)
    }
  }
  building(-8-drift,y-(v?87:94),v?42:63,'#ebb380','#c58761')
  building(w-(v?34:60)-drift,y-(v?78:89),68,'#f5ce88','#c49e77')
  // Gate, stone wall, and shaded garden.
  const bush=['#356456','#517952','#85a555','#bcca66']
  for(let i=0;i<130;i++){
    const x=r(w),a=y-28-r(11)
    o(bush[0],x,a,4+r(5));o(bush[1],x,a-2,4);o(bush[2],x+1,a-5,3)
  }
  b('#ba825a',0,y-29,w,19);b('#fed59e',0,y-26,w,15);b('#eeae78',0,y-27,w,2)
  b('#ffe4af',0,y-30,w,2)
  for(let i=0;i<w;i+=26){b('#c18960',i,y-29,1,18);b('#cf9669',i-2,y-14,4)}
  for(let i=0;i<65;i++)b('#f1bf8d',r(w),y-23+r(10),1+r(4))
  const gate=m+(v?4:11)-drift
  b('#36514b',gate-16,y-38,32,28)
  for(let i=-15;i<16;i+=3)b('#57796b',gate+i,y-36,1,24)
  b('#789078',gate-16,y-37,32);b('#283c38',gate-16,y-25,32,2);b('#ffbf73',gate-3,y-24,2)
  for(const i of [-21,16]){
    b('#c18556',gate+i,y-41,6,31);b('#ffdaa0',gate+i+2,y-41,4,30)
    b('#906348',gate+i-1,y-40,8);b('#ffe4ae',gate+i-1,y-42,8,2)
  }
  // Paving, curb and dappled shadows.
  b('#cf9464',0,y-11,w,h-y+11);b('#ffdf9f',0,y-10,w,22)
  b('#f1c490',0,y+8,w,6);b('#966b54',0,y+13,w,4)
  b('#a37965',0,y+17,w,h);b('#b58a73',0,y+21,w,h)
  for(let i=0;i<w;i+=27){l('#d09e74',i,y-9,i+(i-m)*.11,y+12);b('#573e36',i,y+13,1,4)}
  b('#e4b681',0,y+2,w)
  for(let i=0;i<125;i++)b('#906953',r(w),y+19+r(h-y-19),2+r(4))
  for(let i=-20;i<w;i+=47)b('#f5d79c',i,y+30,27,3)
  // Overhead wires and a streetlight.
  const post=v?12:51
  for(let i=0;i<2;i++){
    const height=y-106+i*4
    for(let x=0;x<post;x++) b('#455647',x,height+Math.sin(Math.PI*x/post)*5)
  }
  b('#4a5851',post,y-106,3,95);b('#817b5d',post+2,y-103,1,91)
  l('#4a5851',post,y-93,post+8,y-100,2);b('#4a5851',post,y-101,15,2);b('#293e3c',post+11,y-101,9,3);b('#ffe4ad',post+12,y-98,7)
  b('#f9da92',post,y-28,3,8);b(ink,post,y-25,3,2)
  function tree(x,flip,top){
    const side=flip?-1:1
    o('#c29970',x,y-8,27,4)
    f('#493d31',x-10,y-8,x-5,y-16,x-6,y-86,x+4,top,x+6,y-17,x+9,y-8)
    b('#805338',x-1,y-86,4,72)
    l('#493d31',x-2,y-60,x+side*22,top+8,6)
    l('#785339',x,y-58,x+side*21,top+7,2)
    for(let i=0;i<64;i++){
      const a=x+(r(57)-21)*side,j=top+r(38)-17-Math.abs(a-x)*.22
      o(bush[0],a,j,6+r(6),7)
      o(bush[1],a+2,j-4,8,6);o(bush[2],a+3,j-7,5,3)
      for(let k=0;k<7;k++)b(bush[r(4)],a+r(14)-6,j+r(18)-10,r(3)+1,2)
    }
  }
  tree((v?-11:13)-drift*2,false,y-(v?101:80))
  tree(w-(v?-13:9)-drift*2,true,y-(v?100:87))
  for(let i=0;i<122;i++){
    const a=r(49),x=i%2?w-a:a,dy=r(32)
    const d=r(10)+2,e=r(2)+1
    if(x>post+3||x+d<post||dy>2)b(dy<20?'#c89e75':'#987261',x,y-8+dy,d,e)
  }
  walker(p,v?39:93,y,t)
  streetDog(p,v?139:231,y-1,t)
  // Near branches frame the negative space in the sky.
  for(let i=0;i<(v?115:85);i++){
    const x=r(v?73:86),yy=r(v?62:48)-12-x*.45
    const a=(i%2?w-x:x)-drift*2+Math.round(Math.cos(t*2+i))
    o('#275247',a,yy,6+r(7),6);o('#397253',a+1,yy-2,7,5)
    b('#86ab57',a+r(7),yy-4,4,2)
    b('#416b42',a-4,yy+8,3,2)
  }
  for(let i=0;i<14;i++){
    const x=(i*67+12*Math.sin(i+t*1.7)+t*8)%w
    const a=(i*27+t*12)%(h+20)
    if(a>y-64||x<30||x>w-33){b(i%2?'#c99b32':'#77954b',x,a,3);b('#95ad4e',x+1,a+1)}
  }
  const birds=v?y-95:y-74
  for(let i=0;i<3;i++){
    const x=m+(v?-34:-64)+t*12+i*8,j=birds-i*4+Math.sin(t*2+i)
    const dy=Math.round(Math.cos(t*9+i)*2)
    l('#617f6f',x,j,x-2,j+dy);l('#617f6f',x,j,x+2,j+dy)
  }
  for(let i=0;i<92;i++){
    const x=r(v?60:78),a=h+x*.42-r(v?39:30)-1
    const near=i%2?w-x:x
    o('#223d38',near,a,8,6);o('#345744',near-2,a-3,6,3);b('#638051',near-1,a-6,3)
  }
}

function room(c,t,v,pet){
  const {width:w,height:h}=c.canvas
  const y=v?210:126, x=v?84:232, foot=y+(v?31:28)
  const {box:b,line:l,oval:o,poly:f,random:r}=pixels(c)
  const brown='#703b2c',red='#bf4c26',wood='#cd7a43',tan='#edaf6e',shine='#ffdd9b'
  b('#ffcf86',0,0,w,h)
  b('#ffdb9a',0,v?10:3,w,y-8)
  b('#f3b86b',0,0,w,v?7:3)
  b(tan,0,y-11,w,14);b('#d68144',0,y-10,w,9)
  b('#f8ab62',0,y-8,w,7);b('#a15732',0,y-3,w,3)
  b('#c57341',0,y,w,h-y)
  for(let j=0;j<h-y;j+=9){
    b(j%2?'#d8854d':'#df9553',0,y+j,w,8)
    for(let i=j%4*26;i<w;i+=75)b('#c2723f',i,y+j,1,8)
    for(let i=0;i<24;i++)b('#e9a158',r(w),y+j+r(7),r(12)+3)
  }
  // Late daylight from a window on the right. The glazing bars cast shadows.
  const wx=v?124:201,wy=v?117:7,ww=v?64:103
  f('#ffe9ad',wx,wy+39,wx+ww,wy+4,wx+ww,y-11,wx-35,y-11)
  f('#f9ae5c',wx-36,y,wx+ww,y,wx+ww-111,h,wx-138,h)
  f('#bf6937',wx+14,y,wx+19,y,wx-86,h,wx-94,h)
  f('#b45d36',wx+63,y,wx+70,y,wx-25,h,wx-31,h)
  b('#d78344',wx-4,wy-3,ww+8,y-wy-21);b('#fff2c2',wx-1,wy,ww+2,y-wy-24)
  b('#8dc3bb',wx+2,wy+3,ww-4,y-wy-32)
  const wy2=y-30
  b('#badbc4',wx+2,wy+13,ww-4,wy2-wy-13)
  for(let i=0;i<12;i++){
    const x0=wx+8+r(ww-22),a=wy2-8-r(23)
    b('#93bda5',x0,a,12,wy2-a);b('#739989',x0+3,a-4,4,4)
    b('#dce8bd',x0+1,a+3,3,4);b('#dce8bd',x0+7,a+3,3,4)
  }
  for(let i=0;i<25;i++){
    const a=wx+4+r(ww-12),j=wy2-r(15)
    o('#689365',a,j,6,6);o('#a0b95a',a+1,j-4,5,4)
  }
  b('#bd7241',wx+ww/2-1,wy,5,y-wy-25);b('#ffeead',wx+ww/2,wy,3,y-wy-25)
  b('#ffe6a1',wx+1,wy+25,ww-2,4);b('#c88048',wx+1,wy+29,ww-2)
  b('#cf6b40',wx-6,wy2+6,ww+12,6);b(paper,wx-6,wy2+5,ww+12,3)
  // Curtains and a hem that lifts in the breeze.
  for(const side of [-1,1]){
    const st=wx+(side<0?-7:ww-7)
    const dx=Math.round(2.2*Math.sin(t*3+side))
    f(red,st-2,wy-3,st+16,wy-3,st+14+dx,wy2+18,st+dx-2,wy2+18)
    for(let i=0;i<4;i++) l(i%2?'#f7954e':'#ed592c',st+i*4,wy-2,st+i*4+dx,wy2+12,3)
    b('#ffd575',st-1+dx,wy2+8,16,2)
  }
  b(brown,wx-13,wy-4,ww+27,3)
  // Floating shelves and stacked books are kept out of the type area.
  const shelfX=v?-5:15,shelfY=v?125:17
  b('#d6924f',shelfX,shelfY,60,4);b(brown,shelfX,shelfY-2,61,3)
  for(let i=0;i<7;i++){
    const col=['#386358','#dc632f','#f4ae5d',brown,paper,'#43817c',red][i]
    const j=9+r(7)
    b(col,shelfX+5+i*4,shelfY-2-j,4,j);b('#7b563c',shelfX+5+i*4,shelfY-2-j,1,j)
    b('#ffce83',shelfX+6+i*4,shelfY-6,2)
  }
  function pot(a,j,d){
    for(let i=0;i<8;i++){
      const dx=Math.round(Math.sin(i*7.33)*d*1.24+Math.sin(t*3.2+i))
      const dy=8+r(d+2)+d
      l('#42644b',a,j-4,a+dx,j-dy,2)
      const color=['#456e53','#799547','#2f5f4b'][i%3]
      o(color,a+dx,j-dy,Math.floor(d*.44),Math.floor(d*.6))
      l('#96b655',a+dx,j-dy+3,a+dx+1,j-dy-3)
    }
    f('#994526',a-d,j-d,a+d,j-d,a+d*.78,j,a-d*.78,j)
    f('#f46429',a-d+1,j-d,a+d*.5,j-d,a+d*.4,j,a-d*.6,j)
    b('#ff9144',a-d-1,j-d-2,d*2+2,4);b('#b13a23',a-d-1,j-d+2,d*2+2)
  }
  pot(shelfX+47,shelfY-2,6)
  // A hanging orange leash by the door.
  const hook=v?21:167,hy=v?145:43
  b('#ba743c',hook-7,hy,15,4);b(brown,hook-7,hy+4,15)
  b('#45392f',hook-2,hy+1,4,5)
  l(brown,hook-1,hy+3,hook-6,hy+29,3);l(red,hook,hy+4,hook-5,hy+30,2)
  l(brown,hook,hy+4,hook+4,hy+27,3);l(sun,hook+1,hy+4,hook+5,hy+27,2)
  l(brown,hook+5,hy+27,hook,hy+35,3);l(brown,hook-5,hy+30,hook,hy+35,3)
  l(sun,hook+6,hy+27,hook,hy+35,2);l(red,hook-5,hy+29,hook,hy+35,2)
  l(ink,hook-2,hy+18,hook-5,hy+18,3);b(shine,hook-3,hy+19,2)
  // Cabinet, records, bowl and woven rug.
  const shelf=v?-88:7
  b(brown,shelf,y-24,116,24);b('#7a3620',shelf+3,y-18,110,15)
  for(let i=0;i<15;i++){
    const a=shelf+7+i*4,dy=11+r(5)
    b([tan,blue,paper,red,'#465247'][i%5],a,y-dy-2,3,dy)
    b('#e2954b',a,y-5,2)
  }
  b('#ab532e',shelf+71,y-20,43,17);b(tan,shelf+72,y-18,40,13)
  b(brown,shelf+90,y-13,6,2);b(wood,shelf,y-25,116,4);b(shine,shelf,y-25,115)
  b('#793b29',shelf+3,y-2,5,6);b('#793b29',shelf+106,y-2,5,6)
  if(!v)pot(shelf+15,y-25,10)
  pot(w-13,y+8,v?10:13)
  const rw=v?84:77
  o('#994b29',x,foot-1,rw,21);o('#ffbd71',x,foot-2,rw-1,20)
  o('#d9582b',x,foot-2,rw-5,18);o('#f88b47',x,foot-2,rw-11,14)
  for(let i=-10;i<=10;i++){
    const j=Math.round(17*Math.sqrt(1-i*i/115))
    b('#ffe091',x+6*i-1,foot-3+j,3,1)
  }
  o('#a74527',x-1,foot-2,40,6)
  // The actual 64 × 48 mascot sleeps, wakes, perks up and bounces.
  const pose=t<.68?'sleep':t<1.03?'wake':t<1.7?'listen':'play'
  drawDog(pet,{pose,frame:Math.floor((t-(pose==='play'?1.7:pose==='wake'?.68:0))*10),
    level:.6,look:t>1.06&&t<1.61?-1:0,blink:t>1.51&&t<1.63},
    ['#322c2a','#875034','#de7839','#ffe5b1','#fff8d7'])
  // A backing behind the tilted sprite keeps tiny gaps out of its forehead.
  if(t>=.68)o(brown,x-6,foot-56,18,11)
  c.imageSmoothingEnabled=false
  c.drawImage(pet.canvas,x-60,foot-90,128,96)
  // Ball rolls on the rug, coming to rest clear of the paws.
  const ball=x-63+Math.round(13*(1-(1-unit(t,.05,1.08))**3))
  o('#a54924',ball-1,foot+4,11,2);o('#33584a',ball,foot-3,8)
  o('#8ba946',ball,foot-4,7);o('#d3de62',ball+2,foot-6,5)
  const sp=unit(t,0,1)
  for(let i=-6;i<7;i++){
    const u=Math.round(Math.cos(i*.24)*4)-3
    b('#fff5bc',ball+Math.cos(sp*2)*u-Math.sin(sp*2)*i,foot-4+Math.cos(sp*2)*i+Math.sin(sp*2)*u,2,2)
  }
  // Sunlit dust in front of the window.
  for(let i=0;i<18;i++)b(paper,wx+8+r(ww)+Math.sin(t*1.3+i)*4,wy+8+r(68)-t*4)
}

export function scenery(canvas,kind,vertical) {
  const ctx=canvas.getContext('2d',{alpha:false})
  const pet=document.createElement('canvas')
  pet.width=64;pet.height=48
  const sprite=pet.getContext('2d')
  let mark=-1
  return time=>{
    const frame=Math.floor(Math.max(0,time)*15)
    if(mark===frame)return
    mark=frame
    if(kind==='street')street(ctx,frame/15,vertical)
    else room(ctx,frame/15,vertical,sprite)
  }
}
