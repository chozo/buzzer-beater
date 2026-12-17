// Distances are in metres, time in seconds. Home attacks toward (0,0).
export const LIMIT=10, ARC=6.75, FOOT=.16, BAND=.80, CORNER=6.60, SPEED=4.35
export const HALF=12.425, FAR=HALF*2, COUNTER_FLIGHT=1.82
export const INBOUND_PASS=.34, INBOUND_CATCH=.89, COUNTER_RELEASE=1.32
export const COUNTER_HIT=COUNTER_RELEASE+COUNTER_FLIGHT, COUNTER_END=COUNTER_HIT+.56
export const clamp=(x,min,max)=>Math.max(min,Math.min(x,max))
export const mix=(a,b,t)=>a+(b-a)*t
export const length=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const heading=p=>Math.atan2(p.x,p.z)*.84
export function screenVector(p,x,z){
 const yaw=heading(p),c=Math.cos(yaw),s=Math.sin(yaw),n=Math.max(1,Math.hypot(x,z))
 return {x:(x*c+z*s)/n,z:(z*c-x*s)/n}
}
export function axes(dx,dy){
 const d=Math.hypot(dx,dy)
 if(d<=6)return {x:0,z:0}
 const force=clamp((d-6)/25,0,1)
 return {x:dx*force/d,z:dy*force/d}
}
// Geometric release snapshot. White line is painted INWARD. A foot touching
// either the arc or the straight corner section still counts as two.
export function measure(p,defenders=[]){
 const distance=Math.hypot(p.x,p.z)
 const gap=Math.max(distance-ARC,Math.abs(p.x)-CORNER)-FOOT
 const points=gap>1e-9?3:2
 const excess=Math.max(0,gap-BAND)
 const chance=excess<1e-9?1:Math.min(.99,Math.max(.01,Math.round(100*Math.exp(-.69*excess))/100))
 const flight=Math.round((.55+.078*distance)*1000)/1000
 let blocker=-1,near=-1,closest=Infinity,threat=Infinity
 const dx=-p.x/(distance||1),dz=-p.z/(distance||1)
 defenders.forEach((d,index)=>{
  const ax=d.x-p.x,az=d.z-p.z,along=ax*dx+az*dz,side=Math.abs(ax*dz-az*dx),r=Math.hypot(ax,az)
  if(along>-.05&&r<=1.6&&side<=.844&&r<closest){blocker=index;closest=r}
  if(along>-.23&&r<=2.32&&side<1.34&&r<threat){near=index;threat=r}
 })
 return {points,chance,distance,gap,flight,blocker,near}
}
export function resolve(s){
 if(!(s.remaining>0))return 'late'
 if(s.blocked)return 'blocked'
 if(!s.scored)return 'miss'
 if(s.remaining-s.flight>1e-11)return 'early'
 return s.points===3?'win':'tie'
}
function athlete(x,z,id){
 return {x,z,id,vx:0,vz:0,step:0,speed:0,tx:x,tz:z,read:0}
}
function move(a,vx,vz,h,rate){
 const amount=Math.min(1,h*rate)
 a.vx=mix(a.vx,vx,amount);a.vz=mix(a.vz,vz,amount)
 a.x+=a.vx*h;a.z+=a.vz*h
}
function bound(a){
 a.x=clamp(a.x,-7.15,7.15);a.z=clamp(a.z,.78,HALF)
}
function separate(a,b,minimum){
 const r=length(a,b)
 if(r>=minimum)return
 if(!r){a.x+=minimum;return}
 a.x+=(a.x-b.x)*(minimum-r)/r;a.z+=(a.z-b.z)*(minimum-r)/r
}
function step(a,ox,oz,h){
 const walked=Math.hypot(a.x-ox,a.z-oz)
 a.step+=walked*3.75;a.speed=Math.min(1,walked/(h*SPEED))
}
export class Game{
 constructor(rng=Math.random){this.rng=rng;this.start();this.phase='title'}
 start(){
  this.phase='play';this.time=0;this.score=[78,80];this.result=null;this.shot=null
  this.player=athlete(0,12,14)
  this.defenders=[athlete(0,9.54,11),athlete(-4.42,5.09,24),athlete(4.42,5.09,32)]
  this.age=0;this.phaseTime=0;this.events=[];this.hand=1;this.dribble=0;this.horn=false
  this.ballHand=1;this.wasPaused=null
 }
 get remaining(){return Math.max(0,LIMIT-this.time)}
 get zone(){return measure(this.player,this.defenders)}
 pause(){
  if(this.phase==='pause'){this.phase=this.wasPaused;this.wasPaused=null}
  else if(['play','flight','counter'].includes(this.phase)){this.wasPaused=this.phase;this.phase='pause'}
 }
 now(value){
  this.time=LIMIT-value<=1e-11?LIMIT:value
  if(this.time===LIMIT&&!this.horn){this.events.push('horn');this.horn=true}
 }
 shoot(){
  if(this.phase!=='play')return false
  if(this.remaining<=0){this.finish('late');return false}
  const q=this.zone,blocked=q.blocker>=0
  const scored=!blocked&&(q.chance===1||this.rng()<q.chance)
  // No future player/AI movement can change this call.
  this.shot={...q,remaining:this.remaining,released:this.time,releaseAge:this.age,scored,blocked,
    x:this.player.x,z:this.player.z,hand:this.ballHand}
  this.phase='flight';this.phaseTime=0;this.events.push('release')
  return true
 }
 finish(kind){
  this.result={kind};this.phase='result';this.phaseTime=0;this.events.push(kind)
 }
 advance(dt,ix=0,iz=0){
  if(!(dt>0&&Number.isFinite(dt))||this.phase==='pause'||this.phase==='title'||this.phase==='result')return
  if(this.phase==='play'){
   const use=Math.min(this.remaining,dt),n=Math.max(1,Math.hypot(ix,iz))
   const count=Math.ceil(use*120)
   for(let i=0;i<count;i++)this.drive(use/count,ix/n,iz/n)
   this.age+=use;this.now(this.time+use)
   if(this.remaining<=0)this.finish('late')
   return
  }
  const s=this.shot
  if(this.phase==='flight'){
   const end=s.blocked?.91:s.flight+.68
   const h=Math.min(dt,end-this.phaseTime),prev=this.phaseTime
   this.phaseTime+=h;this.age+=h
   const t=this.phaseTime
   this.now(s.released+Math.min(t,s.blocked?end:s.flight))
   if(s.blocked){
    if(prev<.18&&t>=.18)this.events.push('block')
   }else if(prev<s.flight&&t>=s.flight){
    if(s.scored)this.score[0]+=s.points
    this.events.push(s.scored?'net':'rim')
   }
   if(t>=end-1e-10){
    const outcome=resolve(s)
    if(outcome==='early'){this.phase='counter';this.phaseTime=0;this.events.push('counter-start')}
    else this.finish(outcome)
    if(dt>h)this.advance(dt-h)
   }
  }else if(this.phase==='counter'){
   // The special counter always fits: stretch the inbound, catch and
   // full-court shot on screen, while the game clock runs down to zero.
   const prev=this.phaseTime,h=Math.min(dt,COUNTER_END-prev)
   this.phaseTime+=h;this.age+=h
   const t=this.phaseTime,spare=s.remaining-s.flight
   if(t>=COUNTER_HIT)this.now(LIMIT)
   else this.time=Math.min(LIMIT-Number.EPSILON*8,LIMIT-spare*(1-t/COUNTER_HIT))
   if(prev<INBOUND_PASS&&t>=INBOUND_PASS)this.events.push('inbound')
   if(prev<INBOUND_CATCH&&t>=INBOUND_CATCH)this.events.push('catch')
   if(prev<COUNTER_RELEASE&&t>=COUNTER_RELEASE)this.events.push('release')
   if(prev<COUNTER_HIT&&t>=COUNTER_HIT){this.score[1]=83;this.events.push('net')}
   if(t>=COUNTER_END-1e-10)this.finish('early')
  }
 }
 drive(h,ix,iz){
  const p=this.player,ox=p.x,oz=p.z
  move(p,ix*SPEED,iz*SPEED,h,21)
  bound(p)
  const d=this.defenders
  for(const a of d)separate(p,a,.70)
  bound(p);step(p,ox,oz,h)
  this.hand=ix<-.15?-1:ix>.15?1:this.hand
  this.ballHand=mix(this.ballHand,this.hand,Math.min(1,h*10))
  const old=this.dribble
  this.dribble+=h*(1.76+.73*p.speed)
  if(Math.floor(old+.5)!==Math.floor(this.dribble+.5))this.events.push('bounce')
  for(let i=0;i<d.length;i++){
   const a=d[i],x=a.x,z=a.z,flank=i===1?-1:1
   // One defender shadows the drive; the two wings protect their own
   // side. A visible committed slide opens a lane for a change of direction.
   const rush=i===0||p.x*flank>1.75
   a.read-=h
   if(a.read<=0){
    const r=Math.hypot(p.x,p.z)
    const lead=i===0?.13:.19
    a.tx=rush?p.x*(1-.91/r)+p.vx*lead:flank*4.42
    a.tz=rush?p.z*(1-.91/r)+p.vz*lead:clamp(p.z-.9,3.53,6.74)
    a.read+=i===0?.138:.21
   }
   const velocity=i===0?3.62:3.36,dx=a.tx-x,dz=a.tz-z
   const scale=Math.min(5.6,velocity/(Math.hypot(dx,dz)||1))
   move(a,dx*scale,dz*scale,h,i===0?7.6:6.8)
   separate(a,p,.70)
   for(let j=0;j<i;j++)separate(a,d[j],.73)
   bound(a);step(a,x,z,h)
  }
 }
}
