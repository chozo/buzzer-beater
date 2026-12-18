// A separate presentation clock, never an extension of the game clock.
// Landmarks are in the athlete's local frame (+z forward, y up), in metres.
import {clamp,mix} from './logic.mjs'
const unit=t=>clamp(t,0,1)
const ease=t=>unit(t)**2*(3-2*unit(t))
const pulse=t=>Math.sin(Math.PI*unit(t))
const blend=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t))
const floorZ=8.69
const idleArm=s=>({elbow:[s*.327,1.19,.024],wrist:[s*.31,.921,.089]})
const idleLeg=s=>({knee:[s*.188,.501,.082],toe:[s*.201,.109,-.018],footTilt:0})

function victory(t){
 const raise=ease((t-.11)/.39)
 const beat=Math.max(0,t-.045),cycle=Math.floor(beat/.776),u=beat/.776-cycle
 const strength=[1,.88,.69][cycle]||0
 const jump=strength*.45*pulse((u-.207)/.659)
 const dip=(pulse(u/.235)+pulse((u-.82)/.18))*strength
 const sway=Math.sin(5.7*t)
 const hip=1-.19*dip-.043*(1-raise)+.011*sway
 const limbs=s=>{
  const a=idleArm(s)
  return {
   knee:[s*.199,.502-.091*dip,.098+.21*dip+.19*jump],
   toe:[s*(.21+.207*jump),.107+jump*(s===1?.405:.14),-.028-jump*(s===1?.48:.12)],footTilt:jump*.46,
   elbow:blend(a.elbow,[s*(.419+.044*sway),hip+.714,.065],raise),
   wrist:blend(a.wrist,[s*(.547+.078*sway),hip+1.012+.036*s*sway,.063],raise),
   gesture:raise>.51?'fist':'rest'
  }
 }
 return [{role:0,x:0,z:floorZ,yaw:-.17+.14*sway,jump,
  pose:{hip,tilt:.12*(1-raise)+.22*dip-.058*raise,head:-.089-.095*raise,mood:'smile',limbs}}]
}
function draw(t){
 // Players are staggered in depth so that it is their RIGHT hands that meet.
 // Both grips track one world contact point, compensating for #11's height.
 const approach=ease(t/.59),reach=ease((t-.236)/.555)
 const pump=pulse((t-.791)/1.24)*Math.sin((t-.791)*Math.PI*3.7)
 const height=1.147+.075*pump
 return [0,1].map(role=>{
  const dir=role?-1:1,size=role?1.034:1
  const gap=.596+.23*(1-approach)
  const nod=pulse((t-.85-.22*role)/.863)
  const limbs=s=>{
   const arm=idleArm(s),leg=idleLeg(s)
   leg.toe[2]+=.115*s
   leg.toe[1]+=.065*pulse(t/.6)
   if(s>0)return {...arm,...leg,gesture:'rest'}
   return {...leg,
    elbow:blend(arm.elbow,[-.264,1.133+.041*pump,.21],reach),
    wrist:blend(arm.wrist,[-.157/size,(height+.011*dir)/size,(gap-.074)/size],reach),
    gesture:'grip'}
  }
  return {x:-dir*gap,z:floorZ-dir*.177,yaw:dir*Math.PI/2,role,jump:0,
   pose:{hip:.988,tilt:.063+.052*nod,head:.035+.156*nod,mood:'calm',limbs}}
 })
}
function defeat(t){
 // First the knees hit the floor, then the palms catch the torso. Once
 // planted, the hands stay still even as the head and shoulders sink.
 const kneel=ease((t-.053)/.63),fall=ease((t-.379)/.696),bow=ease((t-.905)/.586)
 const breathe=.018*Math.sin(t*4.2)*bow
 const hip=.948-.427*kneel,tilt=.206+.295*kneel+.977*fall+.067*bow+breathe
 const limbs=s=>{
  const knee=[s*.185,.49-.39*kneel,.082+.126*pulse(kneel)]
  const toe=[s*.20,.108+.119*kneel,-.039-.344*kneel]
  const hand=ease((t-.354)/.709)
  const elbow=blend([s*.31,hip+.185,.114],[s*.354,.308-.041*bow,.446],fall)
  const wrist=blend([s*.31,hip-.079,.225],[s*.295,.072,.678],hand)
  return {knee,toe,footTilt:1.225*kneel,elbow,wrist,gesture:hand>.67?'plant':'rest'}
 }
 return [{role:0,x:0,z:floorZ,yaw:0,jump:0,pose:{hip,tilt,head:.104+.476*bow,mood:'sad',limbs}}]
}
export function finale(kind,t,w,h){
 const win=kind==='win',tie=kind==='tie',portrait=w/h<=.87
 const cast=win?victory(t):tie?draw(t):defeat(t)
 const push=ease(t/1.8)
 // The final composition leaves the bottom (portrait) or right (landscape)
 // clear even after the score and replay controls have entered the frame.
 const dist=3.77-.142*push
 const drop=ease((t-.116)/.924)
 const scale=win?.314:tie?.401:mix(.373,.535,drop)
 const widthLimit=win?.616:tie?.469:.548
 const pxPerMetre=Math.min(h*scale*(portrait?.538:1),w*widthLimit*(portrait?1:.476))
 const cam={cx:0,cz:floorZ+(win||tie?0:.17),cy:win?1.30:tie?1.004:mix(.96,.453,drop),
  pitch:win?.057:tie?.09:.318,yaw:win?.077-.132*push:tie?-.087:-1.115+.119*push,
  focal:pxPerMetre*dist,dist,center:h*(portrait?.29:.495),centerX:w*(portrait?.5:.262)}
 return {cam,cast,win}
}

// Two ribbons of paper bursting from the sides, then tumbling in front
// of the stands. No draws from the shot RNG, no DOM particles or timers.
const paper=['#ffd231','#ff506a','#22eafa','#fff7c2','#ff9624','#77f0a5']
const seed=i=>{const k=Math.sin(i*318.91+1.72)*42331;return k-Math.floor(k)}
export function confetti(ctx,t,w,h){
 const scale=clamp(Math.min(w,h)/450,.78,1.47)
 for(let i=0;i<123;i++){
  const u=t-.12-seed(4*i)*.34
  if(u<0)continue
  const speed=seed(4*i+1),angle=seed(4*i+2),phase=seed(4*i+3)
  const side=i%2?1:-1
  const dist=(.15+angle*.57)*u,arc=.667-u*(1.18+.93*speed)+1.175*u*u
  // As each piece clears the lower edge it wraps back above the audience.
  const flight=(1.18+.93*speed+Math.sqrt((1.18+.93*speed)**2+4*1.175*.383))/(2*1.175)
  const rain=i%3===0?u+phase*2.3:u-flight
  let x=rain>=0?angle:side===1?dist:1-dist
  const y=rain>=0?(rain*(.242+speed*.23))%1.13-.077:arc
  x+=.032*Math.sin(phase*15+u*3.54)
  const a=phase*13+u*(3.2+speed*3.1)
  const dx=Math.cos(a)*6.5*scale,dy=Math.sin(a)*6.5*scale
  const k=.16+.39*Math.abs(Math.cos(a*1.83)),px=x*w,py=y*h
  ctx.fillStyle=paper[i%paper.length]
  ctx.beginPath();ctx.moveTo(px-dx,py-dy);ctx.lineTo(px+dx,py+dy)
  ctx.lineTo(px+dx-dy*k,py+dy+dx*k);ctx.lineTo(px-dx-dy*k,py-dy+dx*k)
  ctx.closePath();ctx.fill()
 }
}
