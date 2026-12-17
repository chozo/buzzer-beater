import test from 'node:test'
import assert from 'node:assert/strict'
import {Game, ARC, FOOT, BAND, CORNER, LIMIT, INBOUND_PASS, INBOUND_CATCH, COUNTER_RELEASE, COUNTER_HIT, measure, resolve, axes, heading, screenVector} from '../dist/logic.mjs'

test('the court line and clean-shot promise agree in arc and corner cases',()=>{
 const f=(z)=>measure({x:0,z})
 assert.equal(f(ARC-.25).points,2)
 assert.equal(f(ARC+.01).points,2)
 assert.equal(f(ARC+FOOT).points,2)
 assert.equal(f(ARC+FOOT+.001).points,3)
 assert.equal(f(ARC+FOOT+BAND*.55).chance,1)
 for(const sign of [-1,1]){
  assert.equal(measure({x:sign*(CORNER+FOOT-.02),z:1}).points,2)
  const corner=measure({x:sign*(CORNER+FOOT+.02),z:1})
  assert.equal(corner.points,3)
  assert.equal(corner.chance,1)
 }
 let previous=1
 for(const distance of [ARC+FOOT+BAND+.25,ARC+FOOT+BAND+1.25,ARC+FOOT+BAND+2.4,ARC+FOOT+BAND+4.2,ARC+FOOT+BAND+6.4]){
  const m=f(distance)
  assert.equal(m.points,3)
  assert.ok(m.chance<previous,`chance plateau too close at ${distance}m`)
  assert.ok(m.chance>=0)
  previous=m.chance
 }
 const a=measure({x:-3,z:8}),b=measure({x:3,z:8})
 for(const prop of ['points','chance','distance','flight'])assert.equal(a[prop],b[prop])
})

test('pure timing: prior release only, shot crossing exactly at the buzzer counts',()=>{
 const decision=(remaining,points,flight,scored=true,blocked=false)=>resolve({remaining,points,flight,scored,blocked})
 for(const points of [2,3]){
  assert.equal(decision(0,points,.8),'late')
  assert.equal(decision(-.001,points,.8),'late')
  assert.equal(decision(.801,points,.8),'early')
  assert.equal(decision(.800,points,.8),points===3?'win':'tie')
  assert.equal(decision(.799,points,.8),points===3?'win':'tie')
  assert.equal(decision(.001,points,.8),points===3?'win':'tie')
  assert.equal(decision(.50,points,.8,false,true),'blocked')
  assert.equal(decision(.50,points,.8,false),'miss')
 }
})

function shotAt(z,timing,rng=()=>.99999,defenders=[]){
 const g=new Game(rng)
 g.start()
 // Unit setup, making exact shot and clock cases controllable. The separate
 // user-flow tests below reach their shot through ordinary movement inputs.
 g.player.z=z
 g.defenders=defenders.slice()
 g.now(timing(g.zone.flight))
 return g
}
test('play clock and score cross the exact buzzer, including decimal reconstruction',()=>{
 for(const [z,points] of [[5,2],[7.16,3]]){
  for(const delta of [-.001,0,.001]){
   const g=shotAt(z,flight=>LIMIT-flight+delta)
   assert.equal(g.shoot(),true)
   g.advance(14)
   assert.equal(g.result.kind,delta<0?'early':points===2?'tie':'win')
   assert.deepEqual(g.score,[78+points,delta<0?83:80])
   assert.equal(g.events.filter(e=>e==='horn').length,1)
  }
  let g=shotAt(z,()=>LIMIT-.001)
  assert.equal(g.shoot(),true)
  g.advance(14)
  assert.equal(g.result.kind,points===2?'tie':'win')
  g=shotAt(z,()=>LIMIT)
  assert.equal(g.shoot(),false)
  assert.equal(g.result.kind,'late')
  assert.deepEqual(g.score,[78,80])
 }
})

test('early made shot shows separate home and opponent baskets, and pause holds the clock',()=>{
 const g=shotAt(7.16,()=>6)
 assert.equal(g.shoot(),true)
 g.advance(.25);g.pause()
 const frozen=[g.time,g.phaseTime,g.age,...g.score]
 g.advance(6)
 assert.deepEqual([g.time,g.phaseTime,g.age,...g.score],frozen)
 g.pause()
 g.advance(1.75)
 assert.equal(g.phase,'counter')
 assert.deepEqual(g.score,[81,80])
 assert.ok(g.events.includes('counter-start'))
 assert.equal(g.shoot(),false)
 g.advance(10)
 assert.equal(g.result.kind,'early')
 assert.deepEqual(g.score,[81,83])
 assert.equal(g.events.filter(e=>e==='net').length,2)
})

test('a defender prevents the clean shot even with guaranteed distance and winning RNG',()=>{
 const z=7.16
 const clean=shotAt(z,()=>9,()=>.9999,[{x:1.02,z:6.16}])
 assert.equal(clean.zone.chance,1)
 assert.equal(clean.zone.blocker,-1)
 assert.ok(clean.shoot())
 clean.advance(8)
 assert.equal(clean.result.kind,'win')
 const covered=shotAt(z,()=>9,()=>0,[{x:.40,z:6.16}])
 assert.equal(covered.zone.chance,1)
 assert.equal(covered.zone.blocker,0)
 assert.ok(covered.shoot())
 covered.advance(8)
 assert.equal(covered.result.kind,'blocked')
 assert.deepEqual(covered.score,[78,80])
 const distant=shotAt(11,()=>9,()=>.9999)
 assert.ok(distant.zone.chance<.2)
 distant.shoot();distant.advance(8)
 assert.equal(distant.result.kind,'miss')
 assert.deepEqual(distant.score,[78,80])
})

test('swipe dead zone and perspective mapping stay symmetric and bounded',()=>{
 assert.deepEqual(axes(3,4),{x:0,z:0})
 assert.deepEqual(axes(40,0),{x:1,z:0})
 for(const p of [{x:-5,z:5},{x:0,z:8},{x:5,z:5}]){
  const phi=heading(p)
  for(const [x,z] of [[1,0],[0,-1],[-1,1],[.25,-.35]]){
   const w=screenVector(p,x,z),n=Math.max(1,Math.hypot(x,z)),c=Math.cos(phi),s=Math.sin(phi)
   assert.ok(Math.abs(w.x*c-w.z*s-x/n)<1e-9)
   assert.ok(Math.abs(w.x*s+w.z*c-z/n)<1e-9)
   assert.ok(Math.hypot(w.x,w.z)<=1+1e-9)
  }
 }
})

const plans=[
 {start:7.3,lead:.31,side:-1,angle:.55,goal:[-1.2,7.15],points:3,result:'win'},
 {start:8.05,lead:.92,side:1,angle:.86,goal:[2.2,6.9081473638],points:3,result:'win'},
 {start:6.1,lead:.92,side:-1,angle:0,goal:[-5.2,2.787471973],points:2,result:'tie'}
]
function steer(g,opt){
 const t=LIMIT-g.remaining
 if(t<opt.start)return [0,0]
 if(t<opt.start+opt.lead)return [opt.side*Math.cos(opt.angle),-Math.sin(opt.angle)]
 const x=opt.goal[0]-g.player.x,z=opt.goal[1]-g.player.z,n=Math.hypot(x,z)
 return n>.08?[x/n,z/n]:[0,0]
}
test('three reproducible paths earn either 3P win or 2P tie at 30, 60 and 120 fps',()=>{
 for(const fps of [30,60,120])for(const plan of plans){
  const g=new Game(()=>.999999),dt=1/fps;g.start()
  for(let frame=0;frame<20*fps&&g.phase!=='result';frame++){
   if(g.phase!=='play'){g.advance(dt);continue}
   const q=g.zone
   if(g.remaining>0&&g.remaining<q.flight-.04&&q.points===plan.points&&q.chance===1&&q.blocker<0){
    assert.equal(g.shoot(),true)
    assert.equal(g.shoot(),false)
    g.advance(dt);continue
   }
   g.advance(dt,...steer(g,plan))
  }
  assert.equal(g.result?.kind,plan.result,`fps=${fps}, goal=${plan.goal}`)
  assert.deepEqual(g.score,[78+plan.points,80])
 }
})

test('waiting, single-direction holds and shot spam do not beat coverage',()=>{
 for(const fps of [30,60,120])for(const [x,z] of [[0,0],[0,-1],[1,0],[1,-1]]){
  for(const remaining of [.1,.3,.7,1.5]){
   const g=new Game(()=>0);g.start()
   while(g.remaining-remaining>1e-7)g.advance(Math.min(1/fps,g.remaining-remaining),x,z)
   assert.equal(g.shoot(),true)
   g.advance(12)
   assert.equal(g.result.kind,'blocked')
   assert.deepEqual(g.score,[78,80])
  }
 }
 const g=new Game(()=>0);g.start()
 let shots=0
 for(let i=0;i<1200&&g.phase!=='result';i++){
  shots+=Number(g.shoot())
  g.advance(1/60,0,-1)
 }
 assert.equal(shots,1)
 assert.ok(!['win','tie'].includes(g.result.kind))
})

test('no shot expires once, and retry restores a fresh possession',()=>{
 const g=new Game(()=>0)
 assert.equal(g.phase,'title')
 g.start()
 g.advance(LIMIT-.001)
 assert.equal(g.phase,'play')
 assert.ok(g.remaining>0)
 g.advance(.001)
 assert.equal(g.phase,'result')
 assert.equal(g.result.kind,'late')
 assert.deepEqual(g.score,[78,80])
 g.advance(12,.3,-.7)
 assert.equal(g.shoot(),false)
 assert.equal(g.events.filter(x=>x==='horn').length,1)
 g.start()
 assert.equal(g.phase,'play')
 assert.equal(g.remaining,LIMIT)
 assert.deepEqual([g.player.x,g.player.z],[0,12])
 assert.deepEqual(g.score,[78,80])
 assert.equal(g.result,null)
 assert.equal(g.shot,null)
})

test('even a last-millisecond early make triggers pass, catch, legal release, then score',()=>{
 for(const spare of [.001,.4,3]){
  const g=new Game(()=>0);g.start();g.player.z=7.16;g.defenders=[]
  g.now(LIMIT-g.zone.flight-spare);assert.ok(g.shoot());g.advance(g.shot.flight+.68)
  assert.equal(g.phase,'counter');assert.deepEqual(g.score,[81,80]);g.events.length=0
  for(const [time,name] of [[INBOUND_PASS,'inbound'],[INBOUND_CATCH,'catch'],[COUNTER_RELEASE,'release'],[COUNTER_HIT,'net']]){
   g.advance(time-g.phaseTime+1e-8)
   if(name!=='net'){assert.ok(g.remaining>0);assert.deepEqual(g.score,[81,80])}
   else{assert.equal(g.remaining,0);assert.deepEqual(g.score,[81,83])}
   assert.ok(g.events.includes(name))
  }
  assert.deepEqual(g.events,['inbound','catch','release','horn','net'])
  g.advance(1);assert.equal(g.result.kind,'early')
 }
})
