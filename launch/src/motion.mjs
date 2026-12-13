// Film time includes the walk to the corner. Product animation uses local
// time from the cut to the street so its camera and LCD share a clock.
export const walkIn = 2
export const length = 35
export const rate = 60
export const clamp = n => Math.max(0, Math.min(1,n))
export const unit = (t,a,b) => clamp((t-a)/(b-a))
export const lerp = (a,b,u) => a+(b-a)*u

// Invert the x axis, retaining the two motion curves from device.css.
function bezier(ax,ay,bx,by){
  const evalAt=(a,b,t)=>3*t*(1-t)*((1-t)*a+t*b)+t*t*t
  return x=>{
    if(x<=0||x>=1)return clamp(x)
    let a=0,b=1
    for(let i=0;i<14;i++){
      const mid=(a+b)/2
      if(evalAt(ax,bx,mid)<x)a=mid
      else b=mid
    }
    return evalAt(ay,by,(a+b)/2)
  }
}
export const out=bezier(.23,1,.32,1)
export const slide=bezier(.77,0,.175,1)
export const smooth=x=>x*x*(3-2*x)
export const pulse=(t,start,end,edge=.12)=>out(unit(t,start,start+edge))-out(unit(t,end,end+edge))

// Each mark fixes a focal point on the device in app CSS pixels to a point
// in the frame. Lens shifts keep the product straight off the optical axis.
export function cameraMoves(vertical) {
  const v=vertical
  // time, ease to mark, frame x/y, magnification, rotations x/y/z, device x/y
  const match=v?6.62:5.12
  const marks=[
    [2.38, smooth,.5,.5,match,0,0,0,224,242.8],
    [3.19, slide,v?.475:.724,v?.602:.508,v?1.215:1.07,-9,-20,-9,224,426],
    [5.91, smooth,v?.475:.726,v?.6:.493,v?1.22:1.043,-5,-7,-5,224,426],
    [6.38, slide, .50,v?.485:.525,v?4.08:5.76,-12,10,5,135,347],
    [6.67, smooth,.5,.51,v?4.14:5.9,-9,9,4,135,351],
    [7.12, slide,v?.481:.5,v?.48:.5,v?2.33:3.14,1,-4,-1.9,224,243],
    [8.71, smooth,v?.481:.5,v?.482:.5,v?2.35:3.20,0,0,0,224,243],
    [9.22, smooth,v?.481:.5,v?.48:.50,v?2.32:3.16,0,1,.7,224,243],
    [10.89,smooth,v?.481:.5,v?.48:.50,v?2.36:3.23,2,3,1.5,224,243],
    [11.58,slide,v?.47:.55,v?.51:.57,v?4.68:6.04,-18,-12,-7,338,776],
    [12.44,smooth,v?.476:.54,v?.51:.57,v?4.87:6.39,-14,-7,-4,338,779],
    [18.23,smooth,.5,.5,match,0,0,0,224,242.8],
    [18.81,slide,.5,v?.485:.53,v?2.46:4.27,-14,-7,-6,224,435],
    [19.12,smooth,.5,v?.485:.53,v?2.48:4.32,-13,0,-5,224,435],
    [19.63,slide,v?.475:.721,v?.603:.496,v?1.25:1.064,-9,-16,-10,224,426],
    [21.10,smooth,v?.475:.723,v?.602:.498,v?1.23:1.055,-5,-11,-6,224,426],
    [21.48,slide,.50,v?.482:.54,v?3.77:5.34,-18,8,6,154,351],
    [21.69,smooth,.50,v?.48:.55,v?3.81:5.4,-13,7,5,154,355],
    [22.10,slide,v?.48:.5,v?.483:.48,v?2.36:3.31,2,-5,-3,224,243],
    [23.65,smooth,v?.48:.5,v?.489:.47,v?2.38:3.36,-2,2,1,224,243],
    [24.02,slide,v?.486:.5,v?.52:.52,v?3.34:5.4,-16,-4,-3,186,435],
    [24.34,smooth,v?.457:.46,v?.515:.5,v?3.56:5.58,-12,0,-2,208,435],
    [24.86,slide,v?.48:.5,v?.48:.481,v?2.35:3.31,0,2,1.5,224,243],
    [25.31,smooth,v?.48:.5,v?.48:.481,v?2.38:3.36,0,0,0,224,243],
    [25.77,slide,.5,.5,v?4.08:5.74,0,0,0,224,272]
  ]
  return t=>{
    let i=1
    while(i<marks.length-1&&t>marks[i][0])i++
    const a=marks[i-1],b=marks[i],u=b[1](unit(t,a[0],b[0]))
    const [x,y,zoom,rx,ry,rz,focusX,focusY]=a.slice(2).map((val,j)=>j===2?
      Math.exp(lerp(Math.log(val),Math.log(b[j+2]),u)):lerp(val,b[j+2],u))
    return {x,y,zoom,rx,ry,rz,focusX,focusY}
  }
}

// The sample follows startDemo and demoReply in the app. Its four-note
// Walk cue lasts 1.54 s and analysis runs for a further 1.30 s.
export const cue={play:22.56, listen:24.10, result:25.40}
export const coverAt=6.12
export const guideCut={first:18,last:30}
