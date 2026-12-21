// Sound effects made in code: no files, works offline. Browsers allow sound after the first click or key.
let audio = null, out = null, noiseBuffer = null

function start() {
  if (audio) return audio.state === 'suspended' && audio.resume()
  try { audio = new AudioContext() } catch { return }
  out = audio.createGain()
  out.gain.value = .35
  out.connect(audio.destination)
  noiseBuffer = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate)
  const data = noiseBuffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
}
function envelope(volume, attack, length, at) {
  const gain = audio.createGain()
  gain.gain.setValueAtTime(.0001, at)
  gain.gain.exponentialRampToValueAtTime(volume, at + attack)
  gain.gain.exponentialRampToValueAtTime(.0001, at + length)
  gain.connect(out)
  return gain
}
/** One note; `to` slides the pitch. */
function tone(frequency, { to = frequency, length = .25, volume = .3, type = 'sine', delay = 0, attack = .008 } = {}) {
  const at = audio.currentTime + delay, wave = audio.createOscillator()
  wave.type = type
  wave.frequency.setValueAtTime(frequency, at)
  wave.frequency.exponentialRampToValueAtTime(to, at + length)
  wave.connect(envelope(volume, attack, length, at))
  wave.start(at)
  wave.stop(at + length)
}
/** Filtered noise: steps, air and water. */
function rush(frequency, { to = frequency, length = .2, volume = .3, sharp = 1, attack = .008, delay = 0 } = {}) {
  const at = audio.currentTime + delay, source = audio.createBufferSource(), filter = audio.createBiquadFilter()
  source.buffer = noiseBuffer
  source.loop = true
  filter.type = 'bandpass'
  filter.Q.value = sharp
  filter.frequency.setValueAtTime(frequency, at)
  filter.frequency.exponentialRampToValueAtTime(to, at + length)
  source.connect(filter).connect(envelope(volume, attack, length, at))
  source.start(at, Math.random())
  source.stop(at + length)
}
const chord = (notes, gap, options) => notes.forEach((note, i) => tone(note, { ...options, delay: i * gap }))

const SOUNDS = {
  step: () => rush(260 + Math.random() * 120, { length: .07, volume: .22 }),
  jump: () => tone(240, { to: 420, length: .14, volume: .12 }),
  land: () => rush(170, { length: .14, volume: .5 }),
  click: () => tone(880, { to: 1180, length: .07, volume: .12 }),
  take: () => chord([660, 990], .06, { length: .16, volume: .16 }),
  wear: () => { rush(900, { to: 3200, length: .35, volume: .14 }); chord([784, 1175], .12, { length: .3, volume: .12 }) },
  teleport() {
    rush(220, { to: 3800, length: 1.3, volume: .4, attack: .5, sharp: 2 })
    tone(90, { to: 720, length: 1.2, volume: .16, type: 'triangle', attack: .4 })
  },
  arrive() {
    rush(2600, { to: 260, length: .7, volume: .22 })
    chord([523, 784, 1047], .07, { length: .7, volume: .12 })
  },
  bubble: () => tone(380 + Math.random() * 500, { to: 1100, length: .08, volume: .07 }),
  water: () => rush(2400, { length: .5, volume: .1, attack: .12, sharp: .5 }),
  win() {
    chord([523, 659, 784, 1047, 1319], .09, { length: .9, volume: .17, type: 'triangle' })
    rush(5000, { to: 9000, length: 1.1, volume: .06, attack: .3, delay: .3 })
  },
  // For the experiments: release() as the clamp opens, fall(seconds) at the same moment, gate() and impact() below.
  release: () => { tone(1500, { to: 500, length: .05, volume: .2, type: 'square' }); rush(3200, { length: .05, volume: .25 }) },
  fall: (seconds = 1.4) => rush(240, { to: 2200, length: seconds, volume: .32, attack: seconds * .85, sharp: 1.6 }),
  pour: () => { rush(900, { to: 1700, length: 2.4, volume: .2, attack: .15, sharp: 2 }); rush(2600, { length: 2.3, volume: .07, attack: .2 }) },
  fizz: (seconds = 6) => { rush(5200, { to: 3400, length: seconds, volume: .12, attack: .25, sharp: .5 }); rush(1500, { length: seconds, volume: .05, attack: .4, sharp: 1.5 }) },
  pop: () => { rush(700, { to: 160, length: .28, volume: .5 }); rush(3800, { to: 1200, length: .5, volume: .2 }) },
  gate: () => tone(1760, { length: .12, volume: .16 }),
  impact() {
    tone(120, { to: 42, length: .5, volume: .6 })
    chord([523, 1245, 2093], 0, { length: .9, volume: .06, type: 'triangle' })
    rush(180, { length: .25, volume: .6 })
  },
  // The notebook: a sheet turns, the cover opens or closes.
  page: () => { rush(1700, { to: 4200, length: .3, volume: .16, attack: .1, sharp: .7 }); rush(900, { length: .09, volume: .12, delay: .28 }) },
  book: () => { rush(500, { to: 1500, length: .4, volume: .2, attack: .12, sharp: .7 }); rush(220, { length: .12, volume: .3, delay: .4 }) },
  freeze: () => { tone(1400, { to: 70, length: .7, volume: .22, type: 'triangle' }); rush(4000, { to: 300, length: .6, volume: .15 }) },
  thunder() {
    rush(5200, { to: 900, length: .22, volume: .7, sharp: .4 })
    rush(1800, { to: 120, length: .9, volume: .6, sharp: .5, delay: .03 })
    rush(110, { to: 45, length: 2.6, volume: .9, sharp: .6, attack: .12, delay: .1 })
    tone(58, { to: 30, length: 2, volume: .5, delay: .08 })
  },
  challenge: () => chord([392, 392, 587], .13, { length: .35, volume: .18, type: 'triangle' })
}

/**
 * @param {keyof typeof SOUNDS} name
 * @param {number} [seconds] Length, for the sounds that last (fall)
 */
export function sfx(name, seconds) {
  // The entrance is quiet: only the buttons click.
  if (document.body.dataset.scene === 'hub' && name !== 'click') return
  if (audio?.state === 'running') SOUNDS[name](seconds)
}

/** Called once by createApp(). */
export function startSfx() {
  for (const event of ['pointerdown', 'keydown']) window.addEventListener(event, start, true)
  document.addEventListener('click', event => { if (event.target.closest?.('button')) sfx('click') }, true)
}
