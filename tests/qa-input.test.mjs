import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {Game, heading, LIMIT} from '../src/logic.mjs'

for(const reduced of [true,false])test('browser entry: touch, win, '+(reduced?'static ending':'automatic and skipped replay')+', retry',async()=>{
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8')
 const css=await readFile(new URL('../src/style.css',import.meta.url),'utf8')
 assert.match(css,/#glow,[^{]*#play[^{]*\{pointer-events:none\}/)
 assert.match(css,/#shoot\{pointer-events:auto/)
 const ids=new Map(), listeners=new Map(), attrs=new Map(), noop=()=>{}
 let rAF,now=0,pixels=0,game
 const ctx={
  createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}},
  putImageData(){pixels++},setTransform:noop,clearRect:noop,
  createRadialGradient(){return {addColorStop:noop}},fillRect:noop,strokeRect:noop,
  beginPath:noop,moveTo:noop,lineTo:noop,closePath:noop,fill:noop,stroke:noop
 }
 for(const m of html.matchAll(/<([a-z0-9]+)\b[^>]*\bid="([^"]+)"[^>]*>/gi)){
  const id=m[2],classes=new Set();let content=''
  ids.set(id,{
   tagName:m[1].toUpperCase(),hidden:/\bhidden\b/.test(m[0]),dataset:{},style:{},firstElementChild:{style:{}},
   get textContent(){return content},set textContent(v){content=String(v)},
   classList:{toggle(s,force){const on=force??!classes.has(s);if(on)classes.add(s);else classes.delete(s);return on},
    contains:s=>classes.has(s)},
   setAttribute(name,value){attrs.set(id+name,String(value))},
   getContext(kind){return kind==='2d'?ctx:null},clientWidth:320,clientHeight:490,
   setPointerCapture(id){this.capture=id}
  })
 }
 const global={
  window:{devicePixelRatio:1},performance:{now:()=>now},devicePixelRatio:1,
  document:{hidden:false,getElementById:id=>ids.get(id),addEventListener:(e,fn)=>listeners.set('doc:'+e,fn)},
  matchMedia:()=>({matches:reduced}),requestAnimationFrame:fn=>{rAF=fn},
  addEventListener:(e,fn)=>listeners.set(e,fn),localStorage:{getItem:()=> 'off'}
 }
 const prior=Object.fromEntries(Object.keys(global).map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]))
 const oldStart=Game.prototype.start
 Game.prototype.start=function(...args){game=this;return oldStart.apply(this,args)}
 try{
  for(const [k,v] of Object.entries(global))Object.defineProperty(globalThis,k,{value:v,writable:true,configurable:true})
  await import('../src/game.mjs?reduced='+reduced)
  const $=id=>ids.get(id),tick=()=>rAF(now+=1000/30)
  const touch=(id,x,y,type='pointerdown')=>({pointerId:id,clientX:x,clientY:y,pointerType:'touch',button:0,type,preventDefault:noop})
  assert.equal($('game').dataset.scene,'title');tick()
  $('start').onclick()
  assert.equal($('game').dataset.scene,'play')
  assert.equal($('play').hidden,false)
  assert.equal($('time').textContent,'10.0')
  assert.deepEqual([$('home').textContent,$('away').textContent],['78','80'])
  // Let coverage form, then reproduce the clean left-side shot with actual
  // stage pointer events, not direct calls to the simulation's movement API.
  for(let i=0;i<221&&LIMIT-game.remaining<7.3;i++)tick()
  assert.ok(game.zone.blocker>=0)
  for(const id of ['stat','points','zone','odds','mark','danger'])assert.equal($(id),undefined,id+' is not shown')
  assert.equal($('hint').textContent,'','shot timing is left to the player')
  const court=$('court'),goal=[-1.2,7.15],angle=.55
  court.onpointerdown(touch(12,155,290))
  assert.equal(court.capture,12)
  let released=false
  for(let i=0;i<120&&game.phase==='play';i++){
   const q=game.zone,left=game.remaining,t=LIMIT-left
   if(left>0&&left<q.flight-.04&&q.points===3&&q.chance===1&&q.blocker<0){
    assert.equal($('hint').textContent,'','no cue reveals the winning moment')
    $('shoot').onpointerdown(touch(13,258,408))
    assert.equal(game.phase,'flight')
    assert.equal($('stick').hidden,true)
    $('shoot').onclick({detail:1})
    released=true
    break
   }
   const p=game.player,yaw=heading(p)
   let dx,dz
   if(t<7.61){dx=-Math.cos(angle);dz=-Math.sin(angle)}
   else{
    dx=goal[0]-p.x;dz=goal[1]-p.z
    const d=Math.hypot(dx,dz)
    if(d>.08){dx/=d;dz/=d}else dx=dz=0
   }
   const u=dx*Math.cos(yaw)-dz*Math.sin(yaw),v=dx*Math.sin(yaw)+dz*Math.cos(yaw)
   court.onpointermove(touch(12,155+32*u,290+32*v,'pointermove'))
   tick()
  }
  assert.ok(released,'touch route must open a clean three-point shot')
  for(let i=0;i<150&&game.phase!=='result';i++)tick()
  assert.equal(game.phase,'result')
  assert.equal(game.result.kind,'win')
  assert.equal($('game').dataset.outcome,'win')
  if(reduced){
   assert.equal($('replayTag').hidden,true)
   const framesAtFinish=pixels
   for(let i=0;i<15;i++)tick()
   assert.equal(pixels,framesAtFinish,'reduced motion should hold a static end pose')
  }else{
   assert.equal($('game').dataset.scene,'replay')
   assert.equal($('modal').hidden,true)
   assert.equal($('replayTag').hidden,false)
   assert.equal($('skipReplay').hidden,false)
   assert.equal($('home').textContent,'78')
   const countdown=new Set()
   const scoreState=JSON.stringify(game.score),timeState=game.time
   for(let i=0;i<235&&$('game').dataset.scene==='replay';i++){
    countdown.add($('time').textContent);tick()
   }
   assert.ok(countdown.size>10&&countdown.has('0.00'))
   assert.equal($('game').dataset.scene,'result')
   assert.equal($('replayTag').hidden,true)
   assert.deepEqual([JSON.stringify(game.score),game.time],[scoreState,timeState])
  }
  assert.equal($('modal').hidden,false)
  assert.equal($('heading').textContent,'逆転勝利！')
  assert.match($('final').innerHTML,/81/);assert.match($('final').innerHTML,/80/)
  assert.ok(pixels>20,'the real scene was painted during play')
  $('go').onclick()
  assert.equal(game.phase,'play')
  assert.equal($('modal').hidden,true)
  assert.equal($('game').dataset.outcome,'')
  assert.deepEqual([$('home').textContent,$('away').textContent,$('time').textContent],['78','80','10.0'])
  if(!reduced){
   game.player.z=7.16;game.defenders=[]
   game.now(LIMIT-game.zone.flight+.16)
   $('shoot').onpointerdown(touch(13,258,408))
   for(let i=0;i<90&&game.phase!=='result';i++)tick()
   assert.equal($('game').dataset.scene,'replay')
   $('skipReplay').onclick()
   assert.equal($('game').dataset.scene,'result')
   assert.equal($('skipReplay').hidden,true)
  }
 }finally{
  Game.prototype.start=oldStart
  for(const [k,v] of Object.entries(prior))if(v)Object.defineProperty(globalThis,k,v);else delete globalThis[k]
 }
})
