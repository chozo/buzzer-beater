import test from 'node:test'
import assert from 'node:assert/strict'
import {Game,COUNTER_END} from '../dist/logic.mjs'
import {projector} from '../dist/engine.mjs'
import {scene} from '../dist/scene.mjs'
import {finale,confetti} from '../dist/ending.mjs'

const noop=()=>{}
const renderer=(w,h)=>projector(w,h,{tri:noop,begin:noop,end:noop})
const world=(actor,[a,b,c])=>{
 const {role,x,z,jump,yaw}=actor,k=role?1.034:1
 return [x+k*(a*Math.cos(yaw)+c*Math.sin(yaw)),jump+k*b,z+k*(c*Math.cos(yaw)-a*Math.sin(yaw))]
}
function finish(kind){
 const g=new Game(()=>.99);g.start()
 if(kind==='late')g.advance(10)
 else{
  const z=kind==='tie'?5:kind==='miss'?12:7.21
  g.player.z=z
  g.defenders=kind==='blocked'?[{x:0,z:z-.9}]:[]
  g.now(kind==='early'?3:9.61);g.shoot()
  g.advance(g.shot.blocked?.91:g.shot.flight+.68)
  if(kind==='early'){
   assert.equal(g.phase,'counter');assert.deepEqual(g.score,[81,80])
   g.advance(COUNTER_END)
   assert.deepEqual(g.events.filter(e=>['inbound','catch','release'].includes(e)),['release','inbound','catch','release'])
  }
 }
 assert.equal(g.phase,'result');assert.equal(g.result.kind,kind)
 return g
}

test('3P victory throws paper and jumps repeatedly with both fists above the head',()=>{
 const r=renderer(390,740),g=finish('win')
 const poses=[0,.46,.82,1.24,2.01,2.65].map(t=>scene(r,g,t))
 assert.deepEqual(poses.map(p=>p.cast[0].jump>.2),[false,true,false,true,true,false])
 for(const frame of poses.slice(1)){
  const {pose}=frame.cast[0]
  assert.equal(frame.confetti,true)
  for(const side of [-1,1]){
   const {gesture,wrist}=pose.limbs(side)
   assert.equal(gesture,'fist')
   assert.ok(wrist[1]>pose.hip+.96)
  }
 }
 const palette=new Set(),ink=[]
 const ctx={moveTo(x,y){ink.push([x,y])},fill(){palette.add(this.fillStyle)},beginPath:noop,lineTo:noop,closePath:noop}
 confetti(ctx,.8,390,740)
 assert.equal(palette.size,6);assert.ok(ink.length>=100)
 const first=ink.shift();confetti(ctx,4,390,740)
 assert.notDeepEqual(ink[122],first)
 assert.deepEqual(g.score,[81,80])
})

test('the two right hands meet and rise and fall together without separating',()=>{
 const g=finish('tie'),r=renderer(667,375),heights=[]
 for(const t of [.80,.92,1.15,1.45,1.72,2.65]){
  const s=scene(r,g,t)
  assert.equal(s.confetti,false);assert.deepEqual(s.cast.map(a=>a.role),[0,1])
  const [home,away]=s.cast.map(a=>{
   const {gesture, wrist:[x,y,z]}=a.pose.limbs(-1)
   assert.equal(gesture,'grip')
   return world(a,[x+.004,y,z+.059])
  })
  const distance=Math.hypot(...home.map((n,i)=>n-away[i]))
  assert.ok(distance<.075,'clasped palms must touch throughout the handshake')
  heights.push(home[1])
 }
 assert.ok(Math.max(...heights)-Math.min(...heights)>.09)
 assert.deepEqual(g.score,[80,80])
})

test('all losses put both knees and palms on the floor, lower the head, and leave the result immutable',()=>{
 for(const kind of ['late','miss','early','blocked']){
  const r=renderer(320,568),g=finish(kind),result=JSON.stringify(g)
  const before=scene(r,g,0).cast[0].pose
  const s=scene(r,g,1.65),pose=s.cast[0].pose
  assert.equal(s.confetti,false);assert.equal(s.cast.length,1)
  assert.ok(before.hip>pose.hip+.35)
  assert.ok(pose.head+pose.tilt>2,'head should hang below the shoulder line')
  for(const side of [-1,1]){
   const {gesture,knee,wrist}=pose.limbs(side)
   assert.equal(gesture,'plant')
   assert.ok(Math.abs(knee[1]-.1)<.01)
   assert.ok(Math.abs(wrist[1]-.072)<.01)
   assert.ok(wrist[2]>knee[2]+.48)
  }
  scene(r,g,5)
  assert.equal(JSON.stringify(g),result)
  assert.deepEqual(g.score,kind==='early'?[81,83]:[78,80])
  g.start()
  assert.equal(scene(r,g).phase,'play');assert.equal(g.result,null)
 }
})

test('heads, hands and feet remain clear of the final score panel in portrait and landscape',()=>{
 for(const [w,h] of [[320,490],[390,844],[428,520],[667,375],[960,768],[1440,900]]){
  const r=renderer(w,h),portrait=w/h<=.87
  for(const kind of ['win','tie','late']){
   for(const t of [0,.24,.46,.64,.81,1.22,1.59,2.65]){
    const {cam,cast}=finale(kind,t,w,h)
    r.camera(cam)
    for(const actor of cast){
     const {pose}=actor
     const points=[[0,pose.hip+.76*Math.cos(pose.tilt)+.202,.76*Math.sin(pose.tilt)]]
     for(const side of [-1,1]){
      const {wrist,elbow,knee,toe}=pose.limbs(side)
      points.push([wrist[0],wrist[1]+.119,wrist[2]],wrist,elbow,knee,[toe[0],toe[1]-.104,toe[2]+.16])
     }
     for(const p of points){
      const [x,y,k]=r.project(...world(actor,p))
      const right=w*(portrait?1:.50),bottom=h*(portrait?.552:1)
      assert.ok(k>0&&x>2&&x<right-2&&y>2&&y<bottom-2,
       kind+' t='+t+' '+w+'x'+h+' projected at '+x+','+y)
     }
    }
   }
  }
 }
})
