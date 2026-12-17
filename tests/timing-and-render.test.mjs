import test from 'node:test'
import assert from 'node:assert/strict'
import {Game,screenVector} from '../dist/logic.mjs'
import {projector,rasterizer,ROOT} from '../dist/engine.mjs'

test('a short crossover in either direction opens a human-sized guaranteed 3P release window',()=>{
 for (const side of [-1,1]) for(const fps of [30,60,120]){
  const g=new Game(()=>.999999);g.start()
  let open=0,longest=0
  for(let i=0;i<Math.round(9.8*fps);i++){
   const t=i/fps
   const v=screenVector(g.player,t<7.4?0:t<8.4?side:-side,t<1.6?-1:0)
   g.advance(1/fps,v.x,v.z)
   const q=g.zone
   const win=g.remaining>0&&g.remaining<=q.flight&&q.chance===1&&q.blocker<0&&q.points===3
   open=win?open+1/fps:0
   longest=Math.max(longest,open)
  }
  assert.ok(longest>.68,side+' at '+fps+'fps: '+longest)
  assert.ok(g.shoot());g.advance(10)
  assert.equal(g.result.kind,'win');assert.deepEqual(g.score,[81,80])
 }
})

test('software projection shades the jersey smoothly, with a transparent contact shadow over a floor',()=>{
 const w=180,h=180,pixels=new Uint32Array(w*h),sink=rasterizer(w,h,pixels)
 const r=projector(w,h,sink)
 r.camera({cx:0,cy:0,cz:0,dist:3,pitch:0,center:90,focal:210})
 r.begin();r.solid(ROOT,'chest',0x997755,0,0,0,1.6,2,.85)
 const row=pixels.slice(w*90+36,w*90+144)
 assert.ok(new Set(row).size>=50,'jersey shading should use smooth color gradients rather than 22 flat slices')
 r.camera({cx:0,cy:0,cz:0,dist:3,pitch:Math.PI/2,center:90,focal:210})
 r.begin()
 r.floor(-2,0,-2,2,-2,0,3,0xffffff)
 r.shadow(0,0,.9,.9)
 const red=x=>pixels[w*90+x]&255
 assert.ok(red(90)<red(118)&&red(118)<red(145)&&red(145)<255)
 assert.equal(red(160),255)
})

test('red number 14 wears a contrasting two-digit print; defenders wear white',async()=>{
 const {athlete}=await import('../dist/cast.mjs')
 const game=new Game(()=>0)
 assert.equal(game.player.id,14)
 const parts=(a,role)=>{
  const calls=[]
  athlete({shadow(){},solid(...args){calls.push(args)}},a,{yaw:0,role,t:0})
  return calls
 }
 const own=parts(game.player,0)
 const torso=calls=>calls.find(([,shape,,,y])=>shape==='chest'&&y===.289)
 assert.equal(torso(own)[2],0xe2223c)
 for(const d of game.defenders)
  assert.equal(torso(parts(d,1))[2],0xf3f8ff)
 for(const face of [.145,.157]){
  const print=own.filter(([,shape,color,,,z,,,depth])=>shape==='cube'&&color===0xf3f8ff&&z===face&&depth===.009)
  assert.equal(print.length,6,'both sides show the 2 segments of 1 plus the 4 segments of 4')
  assert.ok(print.some(p=>p[3]<0)&&print.some(p=>p[3]>0))
 }
})

test('only the home kit uses the cropped hairstyle, angular jaw and almond-eye mesh',async()=>{
 const {athlete}=await import('../dist/cast.mjs')
 const draw=role=>{
  const parts=[]
  athlete({shadow(){},solid(_m,shape,color,...dims){parts.push({shape,color,dims})}},
    {x:0,z:0,id:role?11:14,step:0,speed:0},{yaw:.3,role,t:0})
  return parts
 }
 const home=draw(0),away=draw(1),count=(parts,shape)=>parts.filter(p=>p.shape===shape).length
 assert.equal(count(home,'heroJaw'),1)
 assert.equal(count(home,'crop'),1)
 assert.ok(count(home,'fringe')>=11)
 assert.ok(count(home,'eyeLens')>=6)
 for(const shape of ['heroJaw','crop','fringe','eyeLens'])assert.equal(count(away,shape),0)
 const headband=({shape,dims})=>shape==='rounded'&&dims[4]===.035&&dims[5]===.284
 assert.equal(home.some(headband),false)
 assert.equal(away.some(headband),true)
})
