import test from 'node:test'
import assert from 'node:assert/strict'
import {projector} from '../dist/engine.mjs'
import {Game, FAR, COUNTER_FLIGHT, COUNTER_RELEASE, INBOUND_PASS, INBOUND_CATCH, screenVector} from '../dist/logic.mjs'
import {scene,path,inbounder,thrower,counterBlock} from '../dist/scene.mjs'

const noop=()=>{}
const renderer=(w,h)=>projector(w,h,{tri:noop,begin:noop,end:noop})
const within=(p,w,h,margin=0)=>p[0]>=margin&&p[0]<=w-margin&&p[1]>=margin&&p[1]<=h-margin&&p[2]>0
test('gameplay camera keeps player and hoop visible; horizontal and vertical swipes follow the actual projection',()=>{
 for(const [w,h] of [[320,490],[390,690],[667,360],[1000,665]]){
  const r=renderer(w,h),g=new Game();g.start()
  for(const [x,z] of [[0,12],[-4,7],[3.8,7]]){
   Object.assign(g.player,{x,z})
   scene(r,g)
   const center=r.project(x,.02,z),head=r.project(x,1.87,z)
   assert.ok(within(center,w,h,10))
   assert.ok(within(head,w,h,10))
   assert.ok(within(r.project(0,3.05,0),w,h,5),`hoop not visible ${w}×${h} at ${x},${z}`)
   assert.ok(center[1]-head[1]>65,'the player should not be too small to read')
   const right=screenVector(g.player,1,0),up=screenVector(g.player,0,-1)
   const a=r.project(x+.1*right.x,.02,z+.1*right.z)
   const b=r.project(x+.1*up.x,.02,z+.1*up.z)
   assert.ok(a[0]>center[0]+2,'right swipe does not move right on screen')
   assert.ok(Math.abs(a[1]-center[1])<.08,'right swipe causes unintended vertical slide')
   assert.ok(b[1]<center[1]-1,'up swipe does not move up on screen')
   assert.ok(Math.abs(b[0]-center[0])<.08,'up swipe causes unintended horizontal slide')
  }
 }
})

test('shot camera keeps the real ball in frame through hoop crossing at phone and desktop sizes',()=>{
 for(const [w,h] of [[320,490],[390,690],[1000,665]]){
  const r=renderer(w,h)
  for(const [x,z] of [[0,7.16],[6.95,1.11],[-4.25,3.86]]){
   const g=new Game(()=>0);g.start()
   Object.assign(g.player,{x,z});g.defenders=[]
   g.now(9);g.shoot()
   for(const t of [0,.2,.4,.6,.8,1]){
    g.phaseTime=g.shot.flight*t
    const s=scene(r,g)
    assert.ok(within(r.project(s.b.x,s.b.y,s.b.z),w,h,4),`ball lost at ${w}×${h}, ${x}/${z}, u=${t}`)
    if(t===1)assert.deepEqual([s.b.x,s.b.y,s.b.z],[0,3.05,0])
   }
  }
  const g=new Game(()=>0);g.start()
  Object.assign(g.player,{x:0,z:7.16});g.defenders=[]
  g.now(2.8);g.shoot();g.advance(g.shot.flight+.68)
  assert.equal(g.phase,'counter')
  for(const u of [0,.2,.4,.6,.8,1]){
   g.phaseTime=COUNTER_RELEASE+COUNTER_FLIGHT*u
   const s=scene(r,g)
   assert.ok(within(r.project(s.b.x,s.b.y,s.b.z),w,h,4),`opponent ball lost at ${w}×${h}, u=${u}`)
   if(u===1)assert.ok(Math.hypot(s.b.x,s.b.y-3.05,s.b.z-FAR)<1e-8)
  }
 }
})

test('both opponents and the ball are in frame during the pass across the end line',()=>{
 assert.ok(inbounder.z<-1.575&&thrower.z>-1.575)
 const g=new Game(()=>0);g.start();g.player.z=7.16;g.defenders=[];g.shoot();g.advance(g.shot.flight+.68)
 for(const [w,h] of [[320,490],[390,690],[1000,665]]){
  const r=renderer(w,h)
  for(const t of [0,INBOUND_PASS,(INBOUND_PASS+INBOUND_CATCH)/2,INBOUND_CATCH]){
   g.phaseTime=t
   const s=scene(r,g)
   assert.ok(within(r.project(s.b.x,s.b.y,s.b.z),w,h,4),`ball lost at ${w}×${h}, t=${t}`)
   assert.ok(within(r.project(inbounder.x,1.6,inbounder.z),w,h,4),`inbounder lost at ${w}×${h}, t=${t}`)
   assert.ok(within(r.project(thrower.x,1.6,thrower.z),w,h,4),`receiver lost at ${w}×${h}, t=${t}`)
  }
 }
 assert.ok(path(g,'counter',INBOUND_PASS).z < -1.575)
 assert.ok(path(g,'counter',INBOUND_CATCH).z > -1.575)
})

test('number 7 closes out, jumps after the release, and stays visible as the shot escapes',()=>{
 const at=(d)=>counterBlock(COUNTER_RELEASE+d)
 const gap=(a)=>Math.hypot(a.x-thrower.x,a.z-thrower.z)
 assert.ok(gap(at(0))<gap(at(-.75))-.9)
 assert.equal(at(0).jump,0)
 assert.ok(at(.22).jump>.48&&at(.22).reach>.95)
 assert.equal(at(.70).jump,0)
 const game=new Game(()=>0);game.start();game.player.z=7.16;game.defenders=[]
 assert.ok(game.shoot());game.advance(game.shot.flight+.68)
 for(const [w,h] of [[320,490],[390,690],[667,360],[1000,665]]){
  const r=renderer(w,h)
  for(const t of [-.12,0,.14,.22]){
   game.phaseTime=COUNTER_RELEASE+t
   const s=scene(r,game),q=at(t)
   const hero=r.project(q.x,q.jump+1.8,q.z),opp=r.project(thrower.x,1.8,thrower.z)
   assert.ok(within(hero,w,h,14)&&within(opp,w,h,14),`players obscured at ${w}×${h}, ${t}`)
   assert.ok(Math.abs(hero[0]-opp[0])>35,`silhouettes overlap at ${w}×${h}, ${t}`)
   assert.ok(within(r.project(s.b.x,s.b.y,s.b.z),w,h,8),`ball obscured at ${w}×${h}, ${t}`)
  }
 }
 game.advance(5);assert.equal(game.result.kind,'early');assert.deepEqual(game.score,[81,83])
})
