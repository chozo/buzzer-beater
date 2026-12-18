import {Game,axes,screenVector,INBOUND_PASS,INBOUND_CATCH,COUNTER_RELEASE,COUNTER_HIT,clamp} from './logic.mjs'
import {attachRenderer} from './engine.mjs'
import {scene} from './scene.mjs'
import {confetti} from './ending.mjs'
import {replayFrame} from './replay.mjs'
const $=id=>document.getElementById(id)
const court=$('court'),glow=$('glow'),ctx=glow.getContext('2d')
const renderer=attachRenderer(court),g=new Game(),keys=new Set()
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
let endingTime=0,replayTime=0,replay=null
let audio,muted=false,help=false,r,stick=null,flick=null,w,h,last=performance.now(),drawn=0,pose=null
// 告知動画の撮影用（?promo=1 のときだけ使う）。manual の間は step() が渡す時刻だけで進む。
let manual=false,virtual=0,capture=false,outbox=[],tones=[]
const clock=()=>manual?virtual:performance.now()
try{muted=localStorage.getItem('buzz-sound')==='off'}catch{}
function resize(){
 w=court.clientWidth;h=court.clientHeight
 r=renderer.resize(w,h)
 const scale=Math.min(2,devicePixelRatio||1)
 glow.width=Math.round(w*scale);glow.height=Math.round(h*scale);ctx.setTransform(scale,0,0,scale,0,0)
 drawn=0
}
resize()
addEventListener('resize',resize)
function unlock(){
 if(muted||capture)return
 try{audio??=new(window.AudioContext||window.webkitAudioContext)();audio.resume().catch(()=>{})}catch{}
}
function renderTone(ctx,start,freq,end,len,volume,type){
 const osc=ctx.createOscillator(),v=ctx.createGain()
 osc.type=type;osc.frequency.setValueAtTime(freq,start);osc.frequency.exponentialRampToValueAtTime(end,start+len)
 v.gain.setValueAtTime(.0001,start);v.gain.exponentialRampToValueAtTime(volume,start+.007)
 v.gain.exponentialRampToValueAtTime(.0001,start+len)
 osc.connect(v);v.connect(ctx.destination);osc.start(start);osc.stop(start+len+.014)
}
function tone(freq,end,len,volume=.084,wait=0,type='sine'){
 if(capture){tones.push({name:'tone',args:[wait,freq,end,len,volume,type]});return}
 if(muted||!audio)return
 renderTone(audio,audio.currentTime+wait,freq,end,len,volume,type)
}
function event(name){
 if(capture)outbox.push({type:name})
 if(name==='bounce'){tone(151,56,.132,.142);tone(459,110,.042,.058)}
 if(name==='horn')for(const n of [172,181])tone(n,n,.82,.087,0,'sawtooth')
 if(name==='inbound')tone(250,490,.14,.06)
 if(name==='catch')tone(133,70,.09,.078)
 if(name==='release')tone(279,1010,.154,.059)
 if(name==='net')for(let i=0;i<6;i++)tone(530+281*i,167,.12,.043,i*.019,'triangle')
 if(name==='rim'||name==='block'){tone(229,77,.23,.12,0,'triangle');tone(751,301,.13,.076)}
 if(name==='win')[493,659,784,988,1319].forEach((v,i)=>tone(v,v,.38,.142,i*.109,'triangle'))
 if(['late','miss','early','blocked'].includes(name))tone(259,87,.69,.097,0,'triangle')
 if(name==='tie'){tone(440,440,.36);tone(659,659,.42,.11,.157)}
}
function mute(){
 $('sound').setAttribute('aria-label',muted?'音を出す':'音を消す')
 $('sound').classList.toggle('off',muted)
}
mute()
$('sound').onclick=()=>{muted=!muted;mute();unlock();tone(740,870,.18);try{localStorage.setItem('buzz-sound',muted?'off':'on')}catch{}}
function text(id,value){if($(id).textContent!==String(value))$(id).textContent=value}
function show(id,on){if($(id).hidden===!!on)$(id).hidden=!on}
function toggle(id,cl,on){$(id).classList.toggle(cl,!!on)}
function resetInput(){
 stick=null;flick=null;keys.clear();show('stick',false)
}
const reasons={
 win:['BUZZER BEATER','逆転勝利！','ブザーのあとに、逆転の3ポイント。'],
 tie:['DRAW','引き分け','ブザーとともに同点の2ポイント。'],
 late:['TIME UP','時間切れ','0秒になる前にシュートを放とう。'],
 early:['FULL COURT SHOT','逆転負け','決めるのが早かった！ 相手の超ロング3Pが決まった。'],
 miss:['OFF THE RIM','リングに弾かれた','もう少し白線に近づけば、成功率は上がる。'],
 blocked:['BLOCKED','ブロックされた','相手を横に誘って、逆へ切り返そう。']
}
function change(allowReplay=false){
 replay=allowReplay&&!reduce?replayFrame(g,0):null
 replayTime=0
 const phase=replay?'replay':g.phase,end=phase==='result',paused=phase==='pause',menu=phase==='title'
 $('game').dataset.scene=phase
 $('game').dataset.outcome=g.phase==='result'?g.result.kind:''
 endingTime=0
 show('intro',menu&&!help);show('tools',!end&&!paused&&!help&&!replay)
 show('replayTag',!!replay);show('skipReplay',!!replay)
 show('pause',!menu&&!paused&&!end);show('play',phase==='play')
 show('board',!help&&!end&&!paused);show('hint',phase==='play')
 show('caption',!!replay||phase==='flight'||phase==='counter')
 show('modal',paused||help||end);show('summary',end);show('tips',!end)
 text('go',help?'試合開始':paused?'再開':'もう一度')
 if(end){
  const [tag,title,reason]=reasons[g.result.kind],shot=g.shot
  text('tag',tag);text('heading',title);text('why',reason)
  $('final').innerHTML='<span>'+g.score[0]+'</span> : <em>'+g.score[1]+'</em>'
  const rem=shot?.remaining
  text('detail',shot?shot.points+'P　'+shot.distance.toFixed(1)+'m　残り '+(rem<.01?'0.01秒未満':rem.toFixed(2)+'秒')+' でリリース':'シュートなし')
 }else if(paused||help){
  text('heading',help?'遊び方':'一時停止')
  text('tag',help?'LAST POSSESSION':'4Q　'+Math.max(0,g.remaining).toFixed(1)+' SEC')
 }
 drawn=0
}
function start(){resetInput();help=false;unlock();g.start();last=clock();change();hud();tone(870,1354,.167)}
function menu(){resetInput();help=false;g.start();g.phase='title';change();hud()}
function pause(){resetInput();g.pause();last=clock();change()}
function celebrate(){
 if(!replay)return
 event('win');change();hud()
}
$('skipReplay').onclick=celebrate
$('start').onclick=start
$('guide').onclick=()=>{help=true;change()}
$('go').onclick=()=>g.phase==='pause'?pause():start()
$('back').onclick=menu
$('pause').onclick=pause
function sleep(){
 if(manual)return
 if(['play','flight','counter'].includes(g.phase))pause()
 else resetInput()
}
addEventListener('blur',sleep)
document.addEventListener('visibilitychange',()=>{if(document.hidden)sleep()})
function fire(){
 if(g.phase!=='play')return
 // Synchronize the release with real input time, not the previous frame.
 update(clock())
 if(!g.shoot())return
 resetInput();unlock();change();hud()
 for(const e of g.events.splice(0))event(e)
}
$('shoot').onpointerdown=e=>{if(e.button===0){e.preventDefault();fire()}}
$('shoot').onclick=e=>{if(e.detail===0)fire()}
function touchDown(x,y,id=0){
 if(stick||g.phase!=='play')return false
 update(clock());if(g.phase!=='play')return false
 stick={id,x,y,dx:0,dz:0,when:g.time}
 flick=null;return true
}
function touchMove(x,y,id=0){
 const a=stick
 if(!a||id!==a.id||g.phase!=='play')return
 const dx=x-a.x,dy=y-a.y,d=Math.hypot(dx,dy),dir=axes(dx,dy)
 a.dx=dir.x;a.dz=dir.z
 // A floating origin avoids a long dead trip when crossing over.
 if(d>47){a.x+=dx*(1-47/d);a.y+=dy*(1-47/d)}
 const el=$('stick')
 show('stick',d>6)
 el.style.left=a.x+'px';el.style.top=a.y+'px'
 el.firstElementChild.style.transform='translate('+a.dx*29+'px,'+a.dz*29+'px)'
}
function touchUp(id=0,type='pointerup'){
 if(!stick||id!==stick.id)return
 const a=stick
 update(clock())
 if(g.phase==='play'&&type==='pointerup'&&Math.hypot(a.dx,a.dz)>.49&&g.time-a.when<.17)
  flick={dx:a.dx,dz:a.dz,until:a.when+.235}
 stick=null;show('stick',false)
}
court.onpointerdown=e=>{
 if(e.button===0&&touchDown(e.clientX,e.clientY,e.pointerId))court.setPointerCapture(e.pointerId)
}
court.onpointermove=e=>touchMove(e.clientX,e.clientY,e.pointerId)
const release=e=>touchUp(e.pointerId,e.type)
court.onpointerup=court.onpointercancel=court.onlostpointercapture=release
const codes=new Set(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyW','KeyA','KeyS','KeyD'])
addEventListener('keydown',e=>{
 if(e.metaKey||e.altKey||e.ctrlKey)return
 const c=e.code
 if(g.phase==='play'&&codes.has(c)){e.preventDefault();keys.add(c);flick=null}
 if(e.repeat)return
 if(replay){
  if(c==='Escape'){e.preventDefault();celebrate()}
  return
 }
 if(c==='Escape'||c==='KeyP'){if(help)menu();else pause()}
 if(c==='Space'&&g.phase==='play'){e.preventDefault();fire()}
 else if((c==='Space'||c==='Enter')&&e.target.tagName!=='BUTTON'&&['result','title','pause'].includes(g.phase)){
  e.preventDefault();if(g.phase==='pause')pause();else start()
 }
})
addEventListener('keyup',e=>keys.delete(e.code))
function hud(){
 if(replay){
  text('home',replay.view.score[0]);text('away',replay.view.score[1])
  text('time',replay.time);toggle('clock','last',replay.atBuzzer)
  text('caption',replay.caption)
  return
 }
 text('home',g.score[0]);text('away',g.score[1])
 const left=Math.ceil(g.remaining*10-1e-9)/10
 text('time',Math.max(0,left).toFixed(1));toggle('clock','last',g.remaining<=2)
 if(g.phase==='play'){
  const covered=g.zone.blocker>=0
  const intro=w<660?'スワイプでドリブル':'ドラッグ・矢印キーでドリブル'
  text('hint',g.time<1.85?intro:g.time<3.95&&covered?'切り返してマークを外せ':'')
 }
 if(g.phase==='flight'){
  const s=g.shot,t=g.phaseTime
  text('caption',s.blocked&&t>.18?'ブロック！':t<s.flight?(g.horn?'ブザー！':s.points+'P シュート'):s.scored?'＋'+s.points+' POINTS':'リングに弾かれた！')
 }
 if(g.phase==='counter')text('caption',g.phaseTime<INBOUND_PASS?'まだ時間が！ 相手のスローイン':g.phaseTime<INBOUND_CATCH?'エンドラインからパス！':g.phaseTime<COUNTER_RELEASE?'ブロックに入る！':g.phaseTime<COUNTER_RELEASE+.48?'ブロックが間に合わない！':g.phaseTime<COUNTER_HIT?'相手の超ロング3P！':'相手の3Pが決まった！')
}
function update(now){
 if(now<=last)return
 const dt=(now-last)*.001;last=now
 if(replay){
  if(document.hidden)return
  replayTime+=Math.min(dt,.10)
  const next=replayFrame(g,replayTime)
  if(!replay.atBuzzer&&next.atBuzzer)
   for(const n of [172,181])tone(n,n,.41,.046,0,'sawtooth')
  if(!replay.scored&&next.scored)event('net')
  if(next.done)celebrate()
  else{replay=next;hud()}
  return
 }
 if(g.phase==='result'){
  // The display clock cannot change a ruling or restart a possession.
  if(!document.hidden)endingTime+=Math.min(dt,.11)
  return
 }
 if(!['play','flight','counter'].includes(g.phase))return
 const old=g.phase
 if(flick&&flick.until<=g.time)flick=null
 const a=stick||flick,key=(a,b)=>Number(keys.has(a)||keys.has(b))
 const v=screenVector(g.player,key('KeyD','ArrowRight')-key('KeyA','ArrowLeft')+(a?.dx||0),key('KeyS','ArrowDown')-key('KeyW','ArrowUp')+(a?.dz||0))
 g.advance(dt,v.x,v.z)
 for(const e of g.events.splice(0))if(e!=='win'||reduce)event(e)
 if(old!==g.phase){resetInput();change(true)}
 hud()
}
function effects(s){
 ctx.clearRect(0,0,w,h)
 const k=r.width/w
 for(const [x,y,z,rad,red] of s.lamps){
  const [u,v,b]=r.project(x,y,z).map(n=>n/k)
  if(b<=0||u< -50||u>w+50||v< -60||v>h+80)continue
  const a=clamp(b*rad,3,185)
  const paint=ctx.createRadialGradient(u,v,0,u,v,a)
  paint.addColorStop(0,red?'#ff102259':'#bfe9ff7a')
  paint.addColorStop(.28,red?'#ff18252b':'#489eff31')
  paint.addColorStop(1,'#357cff00')
  ctx.fillStyle=paint;ctx.fillRect(u-a,v-a,a*2,a*2)
 }
 if(s.confetti)confetti(ctx,reduce?2.65:endingTime,w,h)
 if(s.phase!=='result'&&(s.zero||s.cheer>0)){
  ctx.lineWidth=10;ctx.strokeStyle=s.cheer>0?'#fbec76':'#ff1c3a'
  ctx.strokeRect(0,0,w,h)
 }
}
function paint(t){
 update(t)
 const live=['play','flight','counter'].includes(g.phase)
 const ending=g.phase==='result'
 if(!drawn||live||replay||ending&&!reduce&&t-drawn>=30||g.phase==='title'&&!reduce&&!help&&t-drawn>38){
  const at=ending?(reduce?2.65:endingTime):reduce?0:t*.001
  pose=scene(r,replay?.view??g,at);effects(pose);drawn=t
 }
}
function frame(t){
 if(!manual)paint(t)
 requestAnimationFrame(frame)
}
change();hud();requestAnimationFrame(frame)
if(new URLSearchParams(globalThis.location?.search).has('promo'))window.__game={
 manual(on){virtual=last=performance.now();manual=on},
 step(dt){virtual+=dt*1000;drawn=0;paint(virtual)},
 state(){
  const {x,z}=g.player
  return {phase:replay?'replay':g.phase,remaining:g.remaining,time:g.time,phaseTime:g.phaseTime,
   replayTime,kind:g.result?.kind??null,zone:g.zone,shot:g.shot,player:{x,z},
   defenders:g.defenders.map(({x,z})=>({x,z}))}
 },
 start,menu,shoot:fire,skipReplay:celebrate,touchDown,touchMove,touchUp:()=>touchUp(),
 drainEvents:()=>outbox.splice(0),
 audio:{capture(on){capture=on},drain:()=>tones.splice(0),
  render:(ctx,_name,[wait,...rest],when)=>renderTone(ctx,when+wait,...rest)}
}
