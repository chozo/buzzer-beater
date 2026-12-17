// The only inputs are the completed possession and a separate display clock.
// Playback never calls Game.advance(), Game.shoot() or random.
export const REPLAY_RATE=.30
const LEAD=.38,TAIL=.48
export function replayFrame(game,clock){
 const s=game.shot
 if(game.phase!=='result'||game.result?.kind!=='win'||!s)return null
 const elapsed=Math.max(0,(clock-LEAD)*REPLAY_RATE)
 const t=Math.min(s.flight+TAIL,elapsed)
 const atBuzzer=t>=s.remaining-1e-11
 const scored=t>=s.flight
 const remaining=atBuzzer?0:s.remaining-t
 const time=(Math.ceil(remaining*100-1e-9)/100).toFixed(2)
 return {done:elapsed>=s.flight+TAIL,atBuzzer,scored,time,
  caption:scored?'決まった！ 逆転の3P':atBuzzer?'ブザー！ ボールはまだ空中':'3Pシュート',
  view:{phase:'flight',phaseTime:t,age:s.releaseAge+t,horn:atBuzzer,shot:s,
   hand:s.hand,player:game.player,defenders:game.defenders,remaining,
   score:[game.score[0]-(scored?0:s.points),game.score[1]]}}
}
