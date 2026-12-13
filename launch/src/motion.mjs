export const length = 22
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
  const marks=[
    [1.94, smooth, v?.464:.749,v?.575:.495, v?5.2:4.6, 0, 0, 0,224,211],
    [2.63, slide, v?.484:.738, v?.607:.502,v?1.20:1.045, -10,-21,-10,224,426],
    [4.56, smooth, v?.484:.735, v?.605:.493,v?1.18:1.02, -5,-10,-5,224,426],
    [5.23, slide, v?.5:.61, v?.606:.557, v?3.08:4.65, -23,14,10,224,580],
    [6.74, smooth,v?.5:.635,v?.62:.56,v?3.25:4.92,-14,6,6,224,580],
    [7.39, slide, .5,v?.49:.502,v?2.37:3.28, 3,-4,-3,224,243],
    [8.97, smooth, .5,v?.49:.50,v?2.45:3.49, 0,1,0,224,243],
    [9.45, slide, v?.49:.57,v?.51:.5,v?3.79:4.96, -20,-8,-5,180,435],
    [9.88, smooth,v?.445:.52,v?.51:.50,v?3.85:5.11, -16,0,-4,193,435],
    [10.54,slide,v?.478:.264,v?.605:.502,v?1.2:1.035,-8,18,8,224,426],
    [12.12,smooth,v?.478:.27,v?.605:.497,v?1.205:1.05,-3,9,5,224,426],
    [12.89,slide,.5,.5,v?3.15:4.3,0,0,0,222,260],
    [13.27,smooth,.5,.5,v?4.9:6.35,0,0,0,221,286],
  ]
  return t=>{
    let i=1
    while(i<marks.length-1&&t>marks[i][0]) i++
    const a=marks[i-1],b=marks[i],u=b[1](unit(t,a[0],b[0]))
    const [x,y,zoom,rx,ry,rz,focusX,focusY]=a.slice(2).map((val,j)=>j===2?
      Math.exp(lerp(Math.log(val),Math.log(b[j+2]),u)):lerp(val,b[j+2],u))
    return {x,y,zoom,rx,ry,rz,focusX,focusY}
  }
}
