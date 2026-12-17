import {finale} from './ending.mjs'
import {athlete,ball,bounce} from './cast.mjs'
import {court,circle} from './arena.mjs'
import {clamp,heading,COUNTER_FLIGHT,INBOUND_PASS,INBOUND_CATCH,COUNTER_RELEASE,COUNTER_HIT,FAR,mix} from './logic.mjs'
export const pct=t=>clamp(t,0,1)
const ease=t=>pct(t)**2*(3-2*pct(t))
const toss=(from,to,u,lift)=>({
 x:mix(from.x,to.x,pct(u)),z:mix(from.z,to.z,pct(u)),
 y:u<1?mix(from.y,3.05,pct(u))+4*pct(u)*(1-pct(u))*lift:Math.max(.13,3.05-(u-1)*6.6)
})
export const inbounder={x:-2.27,z:-2.12,id:11,speed:0,step:0}
export const thrower={x:.96,z:.52,id:24,speed:0,step:0}
const passOrigin={x:-1.91,y:1.44,z:-1.82}
const caught={x:.67,y:1.64,z:.31}
const releaseOrigin={x:1.03,y:2.28,z:.77}
// Presentation only. #14 closes out from the court side after the inbound.
// His feet leave the floor just after the scripted legal release.
export function counterBlock(t){
 const cut=COUNTER_RELEASE
 const approach=ease((t-(INBOUND_PASS+.10))/(cut-INBOUND_PASS-.10))
 const run=pct((t-(INBOUND_PASS+.10))/(cut-INBOUND_PASS-.10))
 const x=mix(3.52,2.02,approach),z=mix(2.32,1.38,approach)
 const airtime=pct((t-cut-.026)/.40),up=airtime>0&&airtime<1?Math.sin(Math.PI*airtime):0
 const reach=ease((t-cut+.19)/.37)*(1-ease((t-cut-.46)/.26))
 return {x,z,speed:.94*Math.sin(Math.PI*run),step:run*12.2,jump:.54*up,reach,
  yaw:Math.atan2(thrower.x-x,thrower.z-z)}
}

export function path(g,phase,t){
 if(phase==='counter'){
  if(t<INBOUND_PASS)return {...passOrigin,y:mix(1.19,passOrigin.y,ease(t/INBOUND_PASS))}
  if(t<INBOUND_CATCH){
   const u=pct((t-INBOUND_PASS)/(INBOUND_CATCH-INBOUND_PASS))
   return {x:mix(passOrigin.x,caught.x,u),z:mix(passOrigin.z,caught.z,u),y:mix(passOrigin.y,caught.y,u)+.37*4*u*(1-u)}
  }
  if(t<COUNTER_RELEASE){
   const u=ease((t-INBOUND_CATCH)/(COUNTER_RELEASE-INBOUND_CATCH))
   return {x:mix(caught.x,releaseOrigin.x,u),z:mix(caught.z,releaseOrigin.z,u),y:mix(caught.y,releaseOrigin.y,u)}
  }
  return toss(releaseOrigin,{x:0,z:FAR},(t-COUNTER_RELEASE)/COUNTER_FLIGHT,4.31)
 }
 if(phase!=='flight')return bounce(g)
 const s=g.shot,dist=s.distance
 const from={x:s.x*(1-.24/dist),y:2.259,z:s.z*(1-.24/dist)}
 if(s.blocked){
  const a=g.defenders[s.blocker],u=pct(t/.18)
  const x=mix(s.x,a.x,.84),z=mix(s.z,a.z,.84)
  const v=Math.max(0,t-.18)
  return {x:mix(from.x,x,u)+v*2.73,z:mix(from.z,z,u)+v*2.7,
    y:Math.max(.13,mix(from.y,2.87,u)-v*(2.1+6.5*v))}
 }
 const target={x:s.scored?0:.205,z:0},u=t/s.flight
 const point=toss(from,target,u,.673+dist*.131)
 if(!s.scored&&u>1){
  const v=t-s.flight
  point.x+=v*2.71;point.z+=v*1.35;point.y=3.05+v*(2.94-7.5*v)
 }
 return point
}
export function follow(w,h,p){
 const portrait=w/h<.87
 const wide=portrait?ease((p.z-8.7)/3.3):0
 return {cx:p.x,cy:1.04,cz:p.z,pitch:portrait?.361:.292,
   dist:portrait?4.78-.54*wide:5.33,focal:portrait?Math.min(h*.855,w*(1.354-.32*wide)):Math.min(h*1.055,w*.896),
   yaw:heading(p),center:h*(portrait?.641:.627)}
}
function lens(w,h,g,phase,t,b){
 const portrait=w/h<.87,p=g.player
 const normal=follow(w,h,p)
 if(phase==='title'){
  return {cx:portrait?0:-.947,cy:1.05,cz:11.37,dist:portrait?3.35:3.66,focal:portrait?Math.min(h*.89,w*1.685):h*1.28,yaw:.127+.035*Math.sin(t*.48),pitch:portrait?.103:.079,center:h*(portrait?.522:.563)}
 }
 if(phase==='play')return normal
 const counter=phase==='counter',s=g.shot
 if(!counter&&s.blocked)return {...normal,center:h*.614,dist:normal.dist-.646*ease(t/.62),cy:1.306}
 const u=counter?pct((t-COUNTER_RELEASE)/COUNTER_FLIGHT):pct(t/s.flight)
 const progress=counter?ease(u):ease((u-.081)/.919)
 const pan=counter?Math.PI+.34:normal.yaw
 const catchView=ease((t-INBOUND_CATCH)/(COUNTER_RELEASE-INBOUND_CATCH))
 const start=counter?{...normal,cx:mix(-.82,1.31,catchView),cz:mix(-.59,.94,catchView),
  cy:1.29,dist:mix(portrait?6.1:6.45,portrait?4.88:5.15,catchView),
  focal:portrait?Math.min(w*1.32,h*.79):Math.min(h*.93,w*.81),
  center:h*.57,pitch:.286,yaw:pan}:normal
 const arrive=ease((u-.57)/.43)
 const side=p.x>0?-.39:.39
 const rim=counter?FAR:0
 // A gentle dolly during the flight, then a three-quarter rim close-up.
 return {
  cx:mix(start.cx,0,progress),
  cz:mix(start.cz,rim,counter?u*ease(u/.43):progress),
  cy:mix(start.cy,mix(b.y-.48,2.685,arrive),ease(counter?(u-.055)/.255:u/.41)),
  yaw:pan+(counter?-.4:side)*progress,
  dist:mix(start.dist,portrait?3.57:3.94,progress),
  focal:mix(start.focal,portrait?Math.min(w*1.525,h*.865):h*.955,progress),
  pitch:mix(start.pitch,.119,Math.max(ease(u/.5),arrive)),
  center:mix(start.center,h*.51,progress)
 }
}
function shadow(r,x,z,amp){
 r.shadow(x,z,.91,.69,.64-amp*.26,.03)
 r.shadow(x+.11,z-.12,.71,.61,.36-amp*.19,.032)
}
export function scene(r,g,clock=0){
 const w=r.width,h=r.height
 if(g.phase==='result'){
  const {cast,cam,win}=finale(g.result.kind,clock,w,h)
  const s={r,g,age:g.age,t:g.age+clock,cam,far:false,zero:false,lamps:[],markers:[],
    phase:'result',cheer:win?1:0,cast,confetti:win}
  r.begin();r.camera(cam);court(s)
  for(const actor of cast){
   const {x,z,role,jump}=actor
   shadow(r,x,z,jump*2)
   if(actor.pose.mood==='sad')r.shadow(x,z+.394,.611,.739,.55,.034)
   athlete(r,{x,z,id:role?11:g.player.id,step:0,speed:0},{...actor,t:clock})
  }
  r.end();return s
 }
 const phase=g.phase==='pause'?g.wasPaused:g.phase
 const p=g.player,home=phase==='title',counter=phase==='counter'
 const t=home?clock:g.phaseTime
 const age=home?clock:g.age
 const b=path(g,phase,t),cam=lens(w,h,g,phase,t,b)
 const cheer=counter?t-COUNTER_HIT:phase==='flight'&&g.shot.scored?t-g.shot.flight:0
 const s={r,g,age,t:age,far:counter,cam,zero:g.horn,lamps:[],cheer,phase,markers:[],b}
 r.begin();r.camera(cam)
 court(s)
 const shoot=phase==='flight',q=g.shot||g.zone
 if(!counter&&!home){
  const color=q.blocker>=0?0xff2c49:q.points===3&&q.chance===1?0x2bffde:q.points===3?0xffd344:0xeeefff
  shadow(r,p.x,p.z,0)
  circle(r,p.x,.04,p.z,.612,.056,color)
  circle(r,p.x,.041,p.z,.643,.023,0x102339)
  circle(r,p.x,.038,p.z,.16,.036,color,0,Math.PI*2,19)
  const aim=shoot?1-ease((t-.42)/.39):0,jump=shoot?.334*Math.sin(Math.PI*pct((t+.024)/.54)):0
  athlete(r,{...p,speed:shoot?0:p.speed},{role:0,yaw:Math.atan2(-p.x,-p.z),t:age,aim,jump,
    dribble:b.y,hand:g.hand})
  for(let i=0;i<g.defenders.length;i++){
   const a=g.defenders[i],block=i===q.blocker
   const up=shoot&&block?Math.sin(Math.PI*pct(t/.45)):0
   shadow(r,a.x,a.z,up)
   if(block||q.near===i){
    circle(r,a.x,.043,a.z,.594,.057,block?0xff2947:0xffb119)
    if(block&&!shoot)s.markers.push({x:a.x,y:2.2,z:a.z})
   }
   athlete(r,{...a,speed:shoot?0:a.speed},{role:i+1,yaw:Math.atan2(p.x-a.x,p.z-a.z),t:age,
    guard:block?.91:.23,aim:up>0?Math.min(1,up*2):0,jump:up*.564})
  }
 }else if(counter){
  const contest=counterBlock(t)
  const wind=ease(t/INBOUND_PASS),pass=wind*(1-ease((t-INBOUND_PASS)/.58))
  const gather=ease((t-INBOUND_CATCH)/(COUNTER_RELEASE-INBOUND_CATCH))
  const transfer=ease((t-INBOUND_CATCH)/(COUNTER_RELEASE-INBOUND_CATCH)*1.7)
  const receiving=ease((t-INBOUND_PASS)/.34)*(1-transfer)
  const shooterYaw=-2.2*(1-transfer)
  const jump=.36*Math.sin(Math.PI*pct((t-COUNTER_RELEASE+.13)/.58))
  shadow(r,inbounder.x,inbounder.z,0)
  athlete(r,inbounder,{role:1,t:age,yaw:.89,pass})
  shadow(r,thrower.x,thrower.z,jump)
  athlete(r,thrower,{role:2,t:age,yaw:shooterYaw,reach:receiving,
    aim:gather*(1-ease((t-COUNTER_RELEASE-.18)/.36)),jump})
  if(t>=INBOUND_PASS){
   shadow(r,contest.x,contest.z,contest.jump*2)
   athlete(r,{...contest,id:p.id},{role:0,t:age,yaw:contest.yaw,jump:contest.jump,contest:contest.reach,hand:0})
  }
 }else{
  const side=w/h<.87?0:-.09,hero={...p,x:side,z:11.37,step:age*3.42,speed:.098}
  const q=.176+.867*Math.pow(Math.abs(Math.cos(Math.PI*age*1.12)),.77)
  const pose=-.439
  shadow(r,hero.x,hero.z,0)
  for(const [i,x,z] of [[1,-1.14,10.18],[2,1.02,9.56],[3,-.32,7.21]]){
   shadow(r,x,z,0)
   athlete(r,{x,z,id:[0,11,24,32][i],step:age*1.36,speed:.126},{role:i,yaw:-x*.455,t:age,guard:.74})
  }
  athlete(r,hero,{role:0,yaw:pose,t:age,hand:1,dribble:q})
  b.x=hero.x+.484*Math.cos(pose)+.37*Math.sin(pose)
  b.z=hero.z-.484*Math.sin(pose)+.37*Math.cos(pose);b.y=q
 }
 if(!shoot)r.shadow(b.x,b.z,.124+b.y*.095,.116+b.y*.079,.74-b.y*.35,.047)
 ball(r,b.x,b.y,b.z,age*1.53)
 r.end();return s
}
