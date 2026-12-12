export type Pose='idle'|'listen'|'think'|'speak'|'play'|'sleep'|'wake'|'confused'|'exit'|'sit'
export type Frame={pose:Pose; frame:number; level?:number; look?:number; blink?:boolean; twitch?:boolean}
export const lcd=['#283522','#64764a','#97a971','#c2cf9f','#dce5b7']
export const ink=['#21231f','#66675e','#a4a196','#f6f2e8','#fffdf6']

// Integer scan conversion keeps diagonals and ear tips on the same 64 x 48 grid.
export function drawDog(c:CanvasRenderingContext2D,f:Frame,palette=lcd){
  c.clearRect(0,0,64,48)
  const {pose,frame:t}=f, sleep=pose==='sleep', walk=pose==='exit', play=pose==='play'
  const sit=pose==='sit'||sleep||pose==='wake'&&t<3
  const excited=play||pose==='speak'
  const curious=pose==='listen'||pose==='think'||pose==='confused'
  const beat=(t%8+8)%8, lift=play?[0,1,2,3,2,1,0,0][beat]:0
  const breath=sleep?+(t%24<10):+(t%26>=13)
  const tilt=curious?1:play?-1:0
  let head=false
  const rect=(x:number,y:number,w=1,h=1,color=0)=>{
    c.fillStyle=palette[color]
    c.fillRect(x,y,w,h)
  }
  const dot=(x:number,y:number,k:number)=>{
    if(tilt&&head)rect(x-Math.round((y-18)*tilt*.16),y+Math.round((x-27)*tilt*.16),1,1,k)
    else rect(x,y,1,1,k)
  }
  const poly=(k:number,...p:number[])=>{
    const ys=p.filter((_,i)=>i%2)
    for(let y=Math.min(...ys);y<Math.max(...ys);y++){
      const xs:number[]=[]
      for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
        const a=p[i+1],b=p[j+1]
        if((a<=y&&b>y)||(a>y&&b<=y))xs.push(p[i]+(p[j]-p[i])*(y+.5-a)/(b-a))
      }
      xs.sort((a,b)=>a-b)
      for(let i=0;i<xs.length;i+=2)
        for(let x=Math.round(xs[i]);x<Math.round(xs[i+1]);x++)dot(x,y,k)
    }
  }
  const stamp=(x:number,y:number,rows:string[])=>rows.forEach((row,j)=>[...row].forEach((ch,i)=>{if(ch!=='.')dot(x+i,y+j,Number(ch))}))
  const line=(a:number[],r:number,k:number)=>{
    for(let i=2;i<a.length;i+=2){
      const x=a[i-2],y=a[i-1],dx=a[i]-x,dy=a[i+1]-y
      const n=Math.max(Math.abs(dx),Math.abs(dy),1)
      for(let s=0;s<=n;s++)rect(x+Math.round(dx*s/n)-r,y+Math.round(dy*s/n)-r,1+r*2,1+r*2,k)
    }
  }
  c.save()
  if(walk)c.translate(-Math.max(0,t-1)*5,0)
  rect(15,44,33,2,1);rect(20,46,21,1,2);rect(10,44,3,1,2);rect(50,44,5,1,2)
  rect(17,44,27,1,0)
  if(sleep){
    poly(0,13,43,14,37,22,32,34,30-breath,44,31-breath,50,35,51,42,46,44,14,44)
    poly(2,26,42,27,34,39,32-breath,45,34,49,39,44,42)
    line([48,39,43,42,34,42],1,0)
    stamp(37,23-Math.floor(t/5)%3,['00000','...0.','..0..','.0...','00000'])
    if(t%20<12)stamp(46,16,['00000','...0.','..0..','.0...','00000'])
  }else{
    const wag=excited?[0,3,5,2,-2,-5,-3,-1][beat]:[0,1,2,1,0,-1,-2,-1][Math.floor(t/3)%8]
    const tail=[41,36,48,35+Math.round(wag/2),53,31+wag,54,27+wag,53,24+wag,51,23+wag]
    line(tail,1,0);line(tail.slice(0,8),0,2)
    if(excited) {rect(58,25+wag,2,1);rect(57,22+wag,1,1);rect(58,29+wag,1,1)}
    c.save()
    c.translate(0,-lift)
    // Hindquarters, back markings, white chest and paws.
    poly(0,20,25,33,23,39,27,44,30,47,36,46,41,44,44,19,44,19,39,18,34)
    poly(2,22,27,35,26,39,30,43,31,45,36,44,40,42,42,22,42,21,34)
    poly(1,32,26,36,26,42,31,38,31,35,35,33,33)
    poly(4,21,29,31,30,35,29,31,38,26,41,21,36)
    poly(0,36,42,36,37,39,34,42,34,38,37,38,41,43,41,43,44,34,44)
    const step=walk?Math.round(Math.sin(t*1.3)*3):0
    const foot=['.00000.','0444440','0404040','0000000']
    for(const [x,dx] of [[20,step],[30,-step]]){
      poly(0,x,35,x+2,36,x+3+dx,41,x+6+dx,41,x+6,35,x+8,36,x+7+dx,44,x+dx,44)
      poly(4,x+2,35,x+6,35,x+6+dx,42,x+2+dx,42)
      stamp(x+dx,41,foot)
    }
    if(!sit&&excited)stamp(39,41,foot)
    poly(0,19,25,36,25,36,30,30,32,22,31,19,29)
    rect(22,29,11,1,1)
    stamp(24,30,['.000.','04440','04040','04440','.000.'])
    c.restore()
  }
  c.save()
  c.translate((sleep?-6:0)+(f.look||0),sleep?15: (sit?2:0)-lift-breath+(walk?t%2:0))
  head=true
  const ear=f.twitch?4:pose==='listen'?4-Math.round((f.level??0)*4):0
  poly(0,13,16,13,4+ear,15,2+ear,18,3+ear,24,9,31,9,39,2,41,2,42,6,41,17,
    43,21,41,21,42,24,39,24,36,27,31,29,22,29,17,27,14,24,11,24,12,21,10,21)
  poly(2,15,15,15,5+ear,16,5+ear,23,12,31,12,39,5,40,6,39,16,37,17,18,17)
  poly(0,16,8+ear,21,13,16,17)
  poly(0,38,8,38,17,33,13)
  poly(2,14,20,18,14,23,11,31,11,36,15,39,21,35,25,29,27,21,26,16,24)
  poly(1,31,11,35,13,37,17,35,16,32,14)
  poly(4,14,21,18,22,21,20,24,17,25,13,27,12,28,18,32,21,36,22,39,20,38,23,34,26,30,27,23,27,17,24)
  const eye=['.000.','04400','04000','00000','.000.']
  const blink=sleep||f.blink||pose==='wake'&&t<2||play&&beat<3
  const dx=f.look??0
  stamp(17,16,blink?['.....','.....','.000.','0...0']:eye)
  stamp(30,16,blink?['.....','.....','.000.','0...0']:eye)
  if(!blink){
    stamp(17+dx,13,['.444.','4....'])
    stamp(30+dx,curious?11:13,['.444.','....4'])
  }
  stamp(22+dx,20,['.00000.','0040000','.00000.','...0...'])
  if(!sleep){
    stamp(21+dx,23,['0...0...0','.000.000.'])
    if(excited||(!curious&&t%46<33)){
      stamp(22+dx,25,pose==='speak'&&beat%3===0?['0000000','.00000.']:
        ['0000000','0022200','.02420.','.02420.','.02220.','..000..'])
    }
  }else stamp(22,24,['..000..'])
  head=false;c.restore()
  if(!walk&&!sleep){
    if(pose==='confused')stamp(48,6,['.0000.','00..00','....00','...00.','..00..','......','..00..'])
    else if(pose==='think')for(let i=0;i<=Math.floor(t/3)%3;i++)rect(47+4*i,10,2,2)
    else if(pose==='listen')stamp(47,6,['0....','.0..0','.0.0.','..0..','..0..','..0..'])
    else if(play||pose==='idle'&&t%60<22){
      stamp(47,6-(play?beat>>1:0),['.00..00.','00000000','00000000','.000000.','..0000..','...00...'])
    }
    if(play)stamp(4,13-lift,['..0..','..0..','00000','..0..','..0..'])
  }
  c.restore()
}
