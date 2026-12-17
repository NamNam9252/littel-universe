// Tiny WebAudio engine: ambient music-box pad + sound effects. Starts only after a user click.
let ctx: AudioContext | null = null
let master: GainNode
let on = false
let pad: {stop: () => void} | null = null
let bgm: HTMLAudioElement | null = null
function ac() {
  if (!ctx) { ctx = new AudioContext(); master = ctx.createGain(); master.gain.value = 0.6; master.connect(ctx.destination) }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}
function note(f: number, v: number, d = 1.4, type: OscillatorType = 'triangle') {
  const c = ac(), o = c.createOscillator(), g = c.createGain()
  o.type = type; o.frequency.value = f
  g.gain.setValueAtTime(v, c.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + d)
  o.connect(g); g.connect(master); o.start(); o.stop(c.currentTime + d)
}
function sweep(f1: number, f2: number, d: number, v: number, type: OscillatorType = 'sine') {
  const c = ac(), o = c.createOscillator(), g = c.createGain()
  o.type = type; o.frequency.setValueAtTime(f1, c.currentTime); o.frequency.exponentialRampToValueAtTime(f2, c.currentTime + d)
  g.gain.setValueAtTime(v, c.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + d)
  o.connect(g); g.connect(master); o.start(); o.stop(c.currentTime + d)
}
function startPad() {
  const c = ac(), g = c.createGain()
  g.gain.value = 0; g.gain.linearRampToValueAtTime(0.05, c.currentTime + 3); g.connect(master)
  const oscs = [130.8, 196, 261.6, 329.6].map((f) => { const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f; o.connect(g); o.start(); return o })
  const scale = [523.25, 587.33, 659.25, 783.99, 880]
  const id = window.setInterval(() => note(scale[Math.floor(Math.random() * scale.length)], 0.05), 1700)
  pad = { stop() { clearInterval(id); g.gain.linearRampToValueAtTime(0, c.currentTime + 0.6); oscs.forEach((o) => o.stop(c.currentTime + 0.7)) } }
}
export function toggleMusic(src = ''): boolean {
  on = !on
  if (on) {
    ac()
    if (src) { bgm = bgm ?? Object.assign(new Audio(src), {loop: true, volume: 0.35}); void bgm.play().catch(() => {}) } else startPad()
  } else { pad?.stop(); pad = null; bgm?.pause() }
  return on
}
export function setMusicPausedForVideo(pause: boolean) {
  if (!on) return
  if (pause) { pad?.stop(); pad = null; bgm?.pause() }
  else {
    if (bgm) void bgm.play().catch(() => {})
    else startPad()
  }
}
export function sfx(n: 'boing' | 'pop' | 'sparkle' | 'hmph') {
  if (!on) return
  if (n === 'boing') { sweep(280, 620, 0.18, 0.18); setTimeout(() => sweep(620, 240, 0.22, 0.15), 140) }
  if (n === 'pop') sweep(500, 1100, 0.12, 0.2)
  if (n === 'hmph') sweep(220, 130, 0.25, 0.15, 'sawtooth')
  if (n === 'sparkle') [1046, 1318, 1568, 2093].forEach((f, i) => setTimeout(() => note(f, 0.06, 0.8), i * 90))
}
