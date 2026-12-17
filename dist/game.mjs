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
 if(muted)return
 try{audio??=new(window.AudioContext||window.webkitAudioContext)();audio.resume().catch(()=>{})}catch{}
}
function tone(freq,end,len,volume=.084,wait=0,type='sine'){
 if(muted||!audio)return
 const osc=audio.createOscillator(),v=audio.createGain(),start=audio.currentTime+wait
 osc.type=type;osc.frequency.setValueAtTime(freq,start);osc.frequency.exponentialRampToValueAtTime(end,start+len)
 v.gain.setValueAtTime(.0001,start);v.gain.exponentialRampToValueAtTime(volume,start+.007)
 v.gain.exponentialRampToValueAtTime(.0001,start+len)
 osc.connect(v);v.connect(audio.destination);osc.start(start);osc.stop(start+len+.014)
}
function event(name){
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
function start(){resetInput();help=false;unlock();g.start();last=performance.now();change();hud();tone(870,1354,.167)}
function menu(){resetInput();help=false;g.start();g.phase='title';change();hud()}
function pause(){resetInput();g.pause();last=performance.now();change()}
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
 if(['play','flight','counter'].includes(g.phase))pause()
 else resetInput()
}
addEventListener('blur',sleep)
document.addEventListener('visibilitychange',()=>{if(document.hidden)sleep()})
function fire(){
 if(g.phase!=='play')return
 // Synchronize the release with real input time, not the previous frame.
 update(performance.now())
 if(!g.shoot())return
 resetInput();unlock();change();hud()
 for(const e of g.events.splice(0))event(e)
}
$('shoot').onpointerdown=e=>{if(e.button===0){e.preventDefault();fire()}}
$('shoot').onclick=e=>{if(e.detail===0)fire()}
court.onpointerdown=e=>{
 if(stick||g.phase!=='play'||e.button!==0)return
 update(performance.now());if(g.phase!=='play')return
 stick={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dz:0,when:g.time}
 flick=null;court.setPointerCapture(e.pointerId)
}
court.onpointermove=e=>{
 const a=stick
 if(!a||e.pointerId!==a.id||g.phase!=='play')return
 const dx=e.clientX-a.x,dy=e.clientY-a.y,d=Math.hypot(dx,dy),dir=axes(dx,dy)
 a.dx=dir.x;a.dz=dir.z
 // A floating origin avoids a long dead trip when crossing over.
 if(d>47){a.x+=dx*(1-47/d);a.y+=dy*(1-47/d)}
 const el=$('stick')
 show('stick',d>6)
 el.style.left=a.x+'px';el.style.top=a.y+'px'
 el.firstElementChild.style.transform='translate('+a.dx*29+'px,'+a.dz*29+'px)'
}
function release(e){
 if(!stick||e.pointerId!==stick.id)return
 const a=stick
 update(performance.now())
 if(g.phase==='play'&&e.type==='pointerup'&&Math.hypot(a.dx,a.dz)>.49&&g.time-a.when<.17)
  flick={dx:a.dx,dz:a.dz,until:a.when+.235}
 stick=null;show('stick',false)
}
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
  const q=g.zone,covered=q.blocker>=0,near=q.near>=0,hot=g.remaining<=q.flight+1e-11
  text('points',q.points+'P')
  text('zone',q.points===2?(q.gap>-.34?'ライン上':'内側'):q.chance===1?'確実圏':'ロング')
  text('odds',covered?'0%':Math.round(q.chance*100)+'%')
  text('mark',covered?'ブロック圏':near?'接近中':'フリー')
  toggle('stat','ideal',q.points===3&&q.chance===1);toggle('stat','block',covered);toggle('stat','close',near&&!covered)
  toggle('play','block',covered);toggle('play','hot',hot&&!covered);toggle('hint','hot',hot&&!covered)
  const intro=w<660?'スワイプでドリブル':'ドラッグ・矢印キーでドリブル'
  const timing='残り '+(Math.floor(q.flight*10)/10).toFixed(1)+' 秒から狙え'
  text('hint',hot?(covered?'横にかわしてシュート！':q.points===3?'今だ！ 逆転の3P':'今なら同点の2P'):
   g.time<1.85?intro:g.time<3.95&&covered?'切り返してマークを外せ':timing)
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
 for(const item of s.markers){
  const [x,y]=r.project(item.x,item.y,item.z).map(n=>n/k)
  const size=clamp(w*.023,11,18)
  ctx.strokeStyle='#fff';ctx.lineWidth=1.8;ctx.fillStyle='#ff1733'
  ctx.beginPath();ctx.moveTo(x-size,y-size);ctx.lineTo(x,y+size*.07);ctx.lineTo(x+size,y-size);ctx.lineTo(x,y-size*.69);ctx.closePath();ctx.fill();ctx.stroke()
 }
 if(s.confetti)confetti(ctx,reduce?2.65:endingTime,w,h)
 if(s.phase!=='result'&&(s.zero||s.cheer>0)){
  ctx.lineWidth=10;ctx.strokeStyle=s.cheer>0?'#fbec76':'#ff1c3a'
  ctx.strokeRect(0,0,w,h)
 }
}
function frame(t){
 update(t)
 const live=['play','flight','counter'].includes(g.phase)
 const ending=g.phase==='result'
 if(!drawn||live||replay||ending&&!reduce&&t-drawn>=30||g.phase==='title'&&!reduce&&!help&&t-drawn>38){
  const clock=ending?(reduce?2.65:endingTime):reduce?0:t*.001
  pose=scene(r,replay?.view??g,clock);effects(pose);drawn=t
 }
 requestAnimationFrame(frame)
}
change();hud();requestAnimationFrame(frame)
