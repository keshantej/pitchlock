// Each stimulus is a list of [frequency, relative onset, duration, amplitude].
export const modes = {
  pure: ['Odd one out', 'Four pure tones. Build sensitivity to small pitch differences.', 'wave'],
  rich: ['Harmonic tones', 'Listen past a warm, layered timbre to hear the shifted note.', 'layers'],
  pair: ['Melodic intervals', 'Four rising pairs. Find the interval whose upper note is out of tune.', 'notes'],
  chord: ['Chord tuning', 'Four major chords. Find the one with a shifted middle note.', 'piano'],
  test: ['Threshold test', 'Measure pure-tone sensitivity with a single listen per round. Up to 48 rounds.', 'activity']
}
export const testLimit = 48
export function staircase(gap = 50) {
  return {gap, run:0, direction:0, turns:[], boundary:0}
}

// Transformed up-down (two consecutive hits down, one miss up).
// Equal log-frequency-distance steps target roughly 70.7% correct.
export function advance(s, correct) {
  if (correct && ++s.run < 2) return
  s.run = 0
  const direction = correct ? -1 : 1
  if ((direction < 0 && s.gap === 1) || (direction > 0 && s.gap === 200)) {
    s.boundary++
    return
  }
  if (s.direction === -direction) s.turns.push(s.gap)
  s.direction = direction
  const step = s.turns.length < 2 ? .5 : .25
  s.gap = Math.max(1, Math.min(200, s.gap * 2 ** (direction * step)))
}
export function threshold(s) {
  if (s.turns.length < 8 || s.boundary) return null
  const logs = s.turns.slice(2).map(x=>Math.log(x))
  return Math.exp(logs.reduce((a,b)=>a+b)/logs.length)
}

export function trial(mode, gap) {
  const base = 220 * 2 ** (Math.random() * 1.5)
  const index = Math.floor(Math.random()*4)
  const delta = Math.random()<.5 ? gap : -gap
  const note = base * 2 ** ((mode==='pair'?7:mode==='chord'?4:0)/12)
  const odd = note * 2 ** (delta/1200)
  function voice(f) {
    switch(mode) {
      case 'rich': return [1,.38,.19,.1,.06].map((v,i)=>[f*(i+1),0,.48,v*.8])
      case 'pair': return [[base,0,.32,.95],[f,.38,.38,.95]]
      case 'chord': return [[base,0,.72,.55],[f,0,.72,.6],[base*2**(7/12),0,.72,.46]]
      default: return [[f,0,.48,1]]
    }
  }
  return {index, delta, note, odd, period:mode==='pair'||mode==='chord'?1.02:.68,
    sounds:Array.from({length:4},(_,i)=>voice(i===index?odd:note))}
}

export function schedule(context, output, voices, time) {
  for (const [hz, offset, duration, amplitude] of voices) {
    const tone = context.createOscillator()
    const gain = context.createGain()
    const start = time+offset, end = start+duration
    tone.frequency.value = hz
    gain.gain.setValueAtTime(0,start)
    gain.gain.linearRampToValueAtTime(amplitude,start+.025)
    gain.gain.setValueAtTime(amplitude,end-.04)
    gain.gain.linearRampToValueAtTime(0,end)
    tone.connect(gain).connect(output)
    tone.start(start)
    tone.stop(end)
  }
}

export class Player {
  setVolume(value) {
    this.level = .22 * (value/100)**1.6
    if(this.master) this.master.gain.setTargetAtTime(this.level,this.ctx.currentTime,.012)
  }
  stop() {
    this.token = null
    this.bus?.disconnect()
    cancelAnimationFrame(this.frame)
  }
  async play(item, order, onLight, onEnd) {
    this.stop()
    const token = this.token = {}
    // Recreate interrupted contexts in the tap gesture. On iOS a stale
    // context may never resolve resume() after a call or app switch.
    if (this.ctx?.state !== 'running') {
      this.ctx?.close().catch(()=>{})
      try { if(navigator.audioSession) navigator.audioSession.type='playback' } catch {}
      this.ctx = new (window.AudioContext || window.webkitAudioContext)()
      this.master = this.ctx.createGain()
      this.master.gain.value = this.level
      this.master.connect(this.ctx.destination)
    }
    const ctx = this.ctx
    if(ctx.state !== 'running') {
      await Promise.race([ctx.resume(), new Promise(resolve=>setTimeout(resolve,1500))])
    }
    if(this.token !== token) return
    if(ctx.state !== 'running') throw new Error('Audio could not start')
    this.bus = ctx.createGain()
    this.bus.connect(this.master)
    const start = ctx.currentTime + .065
    order.forEach((i,k)=>schedule(ctx,this.bus,item.sounds[i],start+k*item.period))
    let last = -1
    const tick = ()=>{
      if(this.token !== token) return
      const t = ctx.currentTime - start - (ctx.outputLatency || 0)
      const pos = Math.floor(t/item.period)
      if(pos>=order.length) {this.stop(); onEnd(); return}
      const key = t>=0 && t%item.period < item.period-.18 ? order[pos] : -1
      if(key!==last) onLight(last=key)
      this.frame=requestAnimationFrame(tick)
    }
    tick()
  }
}
