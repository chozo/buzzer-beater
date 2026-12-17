import test from 'node:test'
import assert from 'node:assert/strict'
import {Game,LIMIT} from '../dist/logic.mjs'
import {path} from '../dist/scene.mjs'
import {REPLAY_RATE,replayFrame} from '../dist/replay.mjs'

function result(z,relative){
 const g=new Game(()=>{throw new Error('should not roll a guaranteed shot')})
 g.start();Object.assign(g.player,{x:0,z});g.defenders=[]
 g.now(LIMIT-g.zone.flight+relative)
 assert.ok(g.shoot());g.advance(15)
 return g
}
test('the same shot crosses the buzzer before the replay credits a basket, without altering the final score',()=>{
 const game=result(7.16,.20),s=game.shot
 const before=JSON.stringify(game)
 const at=t=>replayFrame(game,.38+t/REPLAY_RATE)
 assert.equal(at(0).view.shot,s)
 assert.equal(at(s.remaining-.05).time,'0.05')
 assert.equal(at(s.remaining+.01).time,'0.00')
 assert.equal(at(s.remaining+.01).atBuzzer,true)
 assert.deepEqual(at(s.remaining+.01).view.score,[78,80])
 for(const t of [.25,s.remaining+.01,s.flight+.05]){
  const {view}=at(t)
  const live=path(game,'flight',t)
  const playback=path(view,'flight',view.phaseTime)
  for(const a of ['x','y','z'])assert.ok(Math.abs(live[a]-playback[a])<1e-10)
 }
 assert.deepEqual(at(s.flight+.01).view.score,[81,80])
 assert.equal(at(s.flight+.5).done,true)
 assert.equal(JSON.stringify(game),before)
})
test('only wins replay; exact-zero winners still show the buzzer and basket together',()=>{
 assert.equal(replayFrame(result(5,.16),0),null)
 assert.equal(replayFrame(result(7.16,-.16),0),null)
 const g=result(7.16,0)
 const last=replayFrame(g,.38+(g.shot.flight+1e-8)/REPLAY_RATE)
 assert.equal(last.atBuzzer,true);assert.equal(last.scored,true);assert.equal(last.time,'0.00')
})
