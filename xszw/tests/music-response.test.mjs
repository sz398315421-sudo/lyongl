import test from 'node:test'
import assert from 'node:assert/strict'
import {defaultMusicSettings, musicModes, musicBands, musicMotionAt, smoothMusicLevel, spectrumLevel} from '../src/wave/music-response.ts'

const pulse={bass:.65,mid:.4,treble:.25,beat:.8,time:1.3}
const response=(settings={},input=pulse,x=.35)=>musicMotionAt({...input,settings:{...defaultMusicSettings,...settings}},x)
const neutral={height:1,light:1,shift:0,spread:1,phaseShift:0}
const assertNeutral=result=>{for(const [key,value] of Object.entries(neutral))assert.ok(result[key]===value,`${key} should stay neutral`)}

test('silence and a disabled response leave geometry and light untouched in every mode',()=>{
  for(const mode of musicModes){
    assertNeutral(response({mode},{bass:0,mid:0,treble:0,beat:0,time:2}))
    assertNeutral(response({mode,strength:0}))
  }
})

test('loud and quiet sections remain distinguishable, and silence is gated',()=>{
  assert.equal(spectrumLevel(-Infinity,110),0)
  assert.ok(spectrumLevel(-36,110)<spectrumLevel(-24,110))
  assert.ok(spectrumLevel(-24,110)<spectrumLevel(-12,110))
  assert.ok(spectrumLevel(-24,110)<1)
  assert.ok(spectrumLevel(-36,160)>spectrumLevel(-36,80))
})

test('each animation mode yields a distinct response to the same music',()=>{
  const results=musicModes.map(mode=>JSON.stringify(response({mode})))
  assert.equal(new Set(results).size,musicModes.length)
  assert.ok(response({mode:'节拍脉冲'}).height>response({mode:'节拍脉冲'},{...pulse,beat:0}).height)
  assert.notDeepEqual(response({mode:'频谱波浪'},pulse,.15),response({mode:'频谱波浪'},pulse,.5))
  assert.notDeepEqual(response({mode:'流动律动'},pulse),response({mode:'流动律动'},{...pulse,time:2.4}))
})

test('selected frequency bands reject energy in an unrelated band',()=>{
  const bassOnly={bass:.8,mid:0,treble:0,beat:0}
  assert.ok(response({band:'低音'},bassOnly).height>1)
  assertNeutral(response({band:'高音'},bassOnly))
})

test('amplitude, brightness and displacement can each be disabled independently',()=>{
  assert.equal(response({amplitude:0}).height,1)
  assert.ok(response({amplitude:0}).light>1)
  assert.equal(response({brightness:0}).light,1)
  const noMovement=response({displacement:0})
  assert.ok(noMovement.shift===0)
  assert.ok(noMovement.phaseShift===0)
  assert.equal(noMovement.spread,1)
  assert.ok(response({strength:220}).height>response({strength:80}).height)
})

test('smoothing reduces sudden attacks and extends their release without overshooting',()=>{
  const fast=smoothMusicLevel(0,1,.04,0),slow=smoothMusicLevel(0,1,.04,100)
  assert.ok(fast>slow&&fast<=1&&slow>=0)
  assert.ok(smoothMusicLevel(1,0,.04,100)>smoothMusicLevel(1,0,.04,0))
})

test('all modes and bands stay finite at maximum settings and strong transients',()=>{
  for(const mode of musicModes)for(const band of musicBands){
    const result=response({mode,band,strength:300,amplitude:200,brightness:200,displacement:200},
      {bass:2,mid:2,treble:2,beat:1,time:300})
    assert.ok(Object.values(result).every(Number.isFinite))
    assert.ok(result.height>=1&&result.height<=4)
    assert.ok(result.light>=1&&result.light<=5)
    assert.ok(Math.abs(result.shift)<=.2)
  }
})
