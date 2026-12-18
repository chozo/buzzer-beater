// 告知動画の台本。「ブザーが鳴る、ボールはまだ空中」で切り、最後に同じ瞬間を決着させる。
import {CUES} from './cues.mjs'

export const config={
 slug:'buzzer-beater',url:'https://game.chozo.net/buzzer-beater/',
 game:{width:390,height:693},
 serveDir:'dist',gamePath:'/buzzer-beater/',
 music:{file:'tools/promo/bgm.wav',volume:.036} // このゲームの効果音は小さいので、既定より下げて 12〜13 dB 差にする
}

const GOLD='#ffdb4a',CYAN='#7df3ff',RED='#ff4a5e'

export default async function scenario(p){
 await p.seed(7)
 const cue=name=>{
  const off=p.time-CUES[name]
  console.log(`\n  合図 ${name}: ${p.time.toFixed(2)}秒${Math.abs(off)>.04?'（cues.mjs とずれています）':''}`)
 }
 // 指を置き直して、その方向へドリブルする
 const steer=async(x,y)=>{
  await p.call('touchUp');await p.call('touchDown',195,500);await p.call('touchMove',195+45*x,500+45*y)
 }
 const stop=()=>p.call('touchUp')
 const open=s=>s.phase==='play'&&s.zone.points===3&&s.zone.chance===1&&s.zone.blocker<0
 const until=(cond,record=true,max=8)=>p.until(cond,{record,max})
 const slow=x=>p.speed(x,{badge:false})
 // 3Pライン際まで進み、残り left 秒まで待つ（撮らない）
 const bringUp=async left=>{
  await p.call('start');await steer(0,-1);await p.skip(1.6);await stop()
  await until(s=>s.remaining<=left,false,10)
 }

 // つかみ: 切り返して放ち、ブザー。入る直前で切る
 await bringUp(2.6);await steer(-1,0);await until(s=>s.remaining<=1.6,false)
 await steer(1,0);await until(s=>s.remaining<=1.05,false)
 p.zoom(1.12,.01,{x:.5,y:.5});slow(.6)
 p.caption('残り1秒。',{y:.2,dur:1,size:62})
 await until(s=>s.remaining<=.36&&open(s))
 await p.call('shoot');p.flash({strength:.55,dur:.2});p.zoom(1.3,.5,{x:.5,y:.42});slow(.5)
 await until((s,e)=>e.some(x=>x.type==='horn'))
 p.flash({color:RED,strength:.6,dur:.35});p.shake(14,.5)
 p.fx('ブーーッ！',{x:.5,y:.3,dur:1.1,size:72,color:RED,rot:-6});slow(.4)
 await until(s=>s.phaseTime>=s.shot.flight-.3)

 // タイトル（ボールは空中で止めたまま）
 cue('title');p.flash({strength:1,dur:.35})
 p.title({title:'ブザービーター\nを狙え',sub:'残り10秒、2点差。\n逆転は、この一投。',dur:2.5})
 slow(0);await p.wait(2.5);slow(1);p.zoom(1,.01);p.flash({strength:.8,dur:.25})

 // ブロックされる
 await p.call('start');await steer(0,-1);await p.skip(.1)
 p.caption('正面から打つと…',{y:.2,dur:1.3,size:48})
 await p.wait(1.2);await until(s=>s.zone.blocker>=0);await p.call('shoot')
 await until((s,e)=>e.some(x=>x.type==='block'))
 p.fx('ブロック！',{x:.5,y:.36,dur:1,size:74,color:RED,rot:-7});p.shake(16,.4);p.flash({dur:.15,strength:.5})
 await p.wait(1)

 // 早く決めると、残り時間で逆転される
 await bringUp(6);await steer(1,0);await p.skip(1);await p.call('touchUp');await steer(-1,0);p.flash({dur:.18,strength:.6})
 p.caption('早く決めると…',{y:.2,dur:2,size:50})
 await p.wait(.4);await until(open);await p.call('shoot')
 await until(s=>s.phase==='counter')
 slow(1.6);await until((s,e)=>s.phase==='counter'&&e.some(x=>x.type==='release'))
 p.zoom(1.15,.4,{x:.5,y:.45})
 await until((s,e)=>e.some(x=>x.type==='net'))
 slow(1);p.fx('逆転負け…',{x:.5,y:.34,dur:1,size:70,color:RED,rot:-5});p.shake(12,.4)
 await p.wait(1)

 // クライマックス
 await bringUp(4.2);cue('build');p.zoom(1,.01);p.flash({dur:.2,strength:.7})
 p.caption('狙うは、\nラスト1秒。',{y:.17,dur:1.9,size:52,color:GOLD})
 await until(s=>s.remaining<=2.6);await steer(1,0)
 await until(s=>s.remaining<=1.6);await steer(-1,0)
 p.zoom(1.15,.6,{x:.5,y:.5})
 await until(s=>s.remaining<=1);slow(.55)
 await until(s=>s.remaining<=.32&&open(s))
 await p.call('shoot');p.flash({strength:.5,dur:.2});p.zoom(1.32,.9,{x:.5,y:.42});slow(.4)
 await until((s,e)=>e.some(x=>x.type==='horn'))
 p.flash({color:RED,strength:.6,dur:.35});p.shake(12,.5)
 p.fx('ブーーッ！',{x:.5,y:.3,dur:.9,size:72,color:RED,rot:-6})
 await until(s=>s.phaseTime>=.62)
 p.caption('まだ、終わってない。',{y:.2,dur:1.6,size:40,color:CYAN});slow(.35)
 await until(s=>s.phaseTime>=s.shot.flight-.22);slow(.2)
 await until((s,e)=>e.some(x=>x.type==='net'))
 cue('net');slow(.8);p.flash({strength:1,dur:.45});p.shake(20,.6)
 p.fx('逆転!!',{x:.5,y:.34,dur:1.3,size:104,color:GOLD,rot:-6})
 await until(s=>s.phase==='replay')
 await p.call('skipReplay');slow(1);p.zoom(1,.4)
 await p.wait(3)

 // エンドカード（最後のコマが表紙になる）
 p.flash({strength:.8,dur:.3})
 p.endCard({title:'ブザービーター\nを狙え',sub:'ラスト1秒を、決めろ。',cta:'今すぐ遊べる！',dur:3.8})
 await p.wait(3.8);cue('end')
}
