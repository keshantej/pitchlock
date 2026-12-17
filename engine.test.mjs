import test from 'node:test'
import assert from 'node:assert/strict'
import {advance, staircase, threshold, trial} from './engine.js'

test('three identical stimuli and one shifted by the requested cents',()=>{
  for(const mode of ['pure','rich','pair','chord','test']){
    for(const gap of [1,3.1,50,200]){
      const t=trial(mode,gap)
      const refs=t.sounds.filter((_,i)=>i!==t.index)
      assert.equal(refs.length,3)
      assert.deepEqual(refs[0],refs[1])
      assert.deepEqual(refs[1],refs[2])
      const shifted=t.sounds[t.index]
      const noteIndex=['chord','pair'].includes(mode)?1:0
      assert.equal(shifted[noteIndex][0],t.odd)
      assert.equal(refs[0][noteIndex][0],t.note)
      assert.ok(Math.abs(1200*Math.log2(t.odd/t.note)-t.delta)<1e-8)
      assert.equal(Math.abs(t.delta),gap)
      assert.deepEqual(shifted.map(n=>n.slice(1)),refs[0].map(n=>n.slice(1)))
    }
  }
})
test('two-down one-up counts actual turns, not isolated correct answers',()=>{
  const s=staircase()
  advance(s,true)
  assert.equal(s.gap,50)
  advance(s,true)
  assert.ok(Math.abs(s.gap-50/Math.sqrt(2))<1e-8)
  advance(s,true)
  advance(s,false)
  assert.equal(s.turns.length,1)
  advance(s,true)
  assert.equal(s.turns.length,1)
  advance(s,true)
  assert.equal(s.turns.length,2)
  assert.ok(Math.abs(s.gap-50/2**.25)<1e-8)
  assert.equal(threshold(s),null)
})
test('geometric mean excludes two settling reversals and rejects censored runs',()=>{
  const s=staircase()
  s.turns=[100,80,2,8,2,8,2,8]
  assert.ok(Math.abs(threshold(s)-4)<1e-8)
  for(let i=0;i<60;i++)advance(s,true)
  assert.equal(s.gap,1)
  assert.equal(threshold(s),null)
  for(let i=0;i<60;i++)advance(s,false)
  assert.equal(s.gap,200)
})
