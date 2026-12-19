import * as T from 'three'
import { createCan } from '../core/can.js'
import { confetti } from '../core/confetti.js'
import { disposeTree } from '../core/room.js'
import { sfx } from '../core/sfx.js'
import { hush, narrate } from '../core/speech.js'
import { fold } from '../teacher/concepts.js'
import { createAsk } from '../chem/ask.js'
import { createHand } from '../chem/hand.js'
import { STOP, createTimeline, loadKit } from '../chem/kit.js'
import { createLabPad } from '../chem/labpad.js'
import { createLabRoom } from '../chem/lab-room.js'
import { DISH } from '../chem/water.js'
import { SCALE, STRINGS, TUNED, fretAt, fretLength, frequencyOf, loudness, noteFrequency, noteName, pitchOf, pluck } from './music.js'
import './music-lab.css'
// Real recordings, trimmed to a few seconds (see CREDITS.md). Between them the pitch is shifted.
import pianoC4 from './sounds/piano-C4.mp3'
import pianoDs4 from './sounds/piano-Ds4.mp3'
import pianoFs4 from './sounds/piano-Fs4.mp3'
import pianoA4 from './sounds/piano-A4.mp3'
import pianoC5 from './sounds/piano-C5.mp3'
import pianoDs5 from './sounds/piano-Ds5.mp3'
import pianoFs5 from './sounds/piano-Fs5.mp3'
import pianoA5 from './sounds/piano-A5.mp3'
import pianoC6 from './sounds/piano-C6.mp3'
import guitarE2 from './sounds/guitar-E2.mp3'
import guitarA2 from './sounds/guitar-A2.mp3'
import guitarD3 from './sounds/guitar-D3.mp3'
import guitarG3 from './sounds/guitar-G3.mp3'
import guitarB3 from './sounds/guitar-B3.mp3'
import guitarE4 from './sounds/guitar-E4.mp3'
import guitarG4 from './sounds/guitar-G4.mp3'
import guitarB4 from './sounds/guitar-B4.mp3'
import guitarD5 from './sounds/guitar-D5.mp3'

/** Note number → recording. */
const RECORDINGS = {
  piano: { 60: pianoC4, 63: pianoDs4, 66: pianoFs4, 69: pianoA4, 72: pianoC5, 75: pianoDs5, 78: pianoFs5, 81: pianoA5, 84: pianoC6 },
  guitar: { 40: guitarE2, 45: guitarA2, 50: guitarD3, 55: guitarG3, 59: guitarB3, 64: guitarE4, 67: guitarG4, 71: guitarB4, 74: guitarD5 }
}
const BENCH = DISH.y, SAFE = 8
const EYE = new T.Vector3(.08, 1.42, .52), LOOK = new T.Vector3(.08, .96, -.28), FOV = 50
/** Piano: two octaves from Do4, white keys from the left end. */
const PIANO = { x: -.53, z: .02, white: .0235, low: 60, high: 83 }
/** Guitar lying on the bench: the nut, the strings run to +x, the bridge is SCALE further. */
const NUT = new T.Vector3(-.06, BENCH + .108, -.42), GAP = .0105
/** White-key letters, then black-key letters, on a computer keyboard. */
const WHITE_KEYS = 'asdfghjklö', BLACK_KEYS = { w: 61, e: 63, t: 66, y: 68, u: 70, o: 73, p: 75 }
const STRING_KEYS = 'zxcvbn' // 6th (thickest) … 1st string
const STAGES = ['Çal', 'Tahmin', 'Vuruş', 'Perde', 'Akort', 'Kanıtla', 'Evde dene']
const THEORY = `<h3>Ses nedir?</h3><p>Ses, titreşen bir cismin havayı itip çekmesiyle yayılan dalgadır. Saniyedeki titreşim sayısına <b>frekans</b> denir, birimi hertz (Hz).</p>
  <h3>Frekans ve şiddet</h3><ul><li>Frekans büyüdükçe ses <b>incelir</b> (tizleşir).</li><li>Titreşimin büyüklüğü (genlik) arttıkça ses <b>yükselir</b>, ama incelmez.</li></ul>
  <h3>Telin frekansı</h3><p class="pd-small">f = 1 / (2L) · √(T / μ)</p><ul><li>L: titreşen telin boyu · T: gerginlik · μ: telin metresinin kütlesi</li><li>Tel yarıya inerse frekans 2 katına çıkar: bir oktav.</li><li>Gerginlik 4 katına çıkarsa frekans 2 katına çıkar.</li></ul>`
const { clamp } = T.MathUtils
const hertz = value => `${Math.round(value)} Hz`
const newtons = value => `${value.toFixed(1).replace('.', ',')} N`
const centimetres = value => `${(value * 100).toFixed(1).replace('.', ',')} cm`
const STRENGTH = value => value < .35 ? 'hafif' : value > .7 ? 'sert' : 'orta'
/** Lesson string out of tune at the start: about 298 Hz instead of 330. */
const LOOSE = 60

/**
 * The music room: a piano and a guitar to play, then a lesson on one string.
 * Can claims that a harder pluck makes a higher note. The student measures pitch and loudness,
 * shortens the string with a fret, hears the octave on the piano and tunes the string to Mi (330 Hz).
 * @returns {import('../core/contracts.js').LabScene}
 */
export function createMusicScene() {
  const group = new T.Group(), timeline = createTimeline(), ray = new T.Raycaster(), pointer = new T.Vector2(), spot = new T.Vector3(), aim = new T.Vector3(), look = new T.Vector3()
  const lesson = { fret: 0, tension: TUNED, strength: .5, on: false }
  let ctx, can, hand, left, pad, chat, keys = [], strings = [], picks = [], marker, peg, panel = null, quiz = null, fov = FOV, drag = null, turn = { x: 0, y: 0 }, mouse = { x: 0 }
  let stops = [], watch = null, live = false, last = null
  let audio = null, master = null, analyser = null, ringing = []
  const buffers = { piano: new Map(), guitar: new Map() }
  const stoppable = promise => Promise.race([promise, new Promise((_, reject) => stops.push(reject))])
  const say = (text, mood = 'happy') => narrate(can, [{ text, mood }])

  // ---- Sound ------------------------------------------------------------------------------
  /** Browsers allow sound only after a click or key, which is always how a note starts. */
  function wake() {
    if (!audio) {
      try { audio = new AudioContext() } catch { return false }
      master = audio.createGain()
      master.gain.value = .9
      analyser = audio.createAnalyser()
      analyser.fftSize = 4096
      master.connect(analyser).connect(audio.destination)
      for (const [kind, list] of Object.entries(RECORDINGS)) {
        for (const [midi, url] of Object.entries(list)) {
          fetch(url).then(answer => answer.arrayBuffer()).then(data => audio.decodeAudioData(data)).then(buffer => buffers[kind].set(Number(midi), buffer)).catch(() => {})
        }
      }
    }
    if (audio.state === 'suspended') audio.resume()
    return true
  }
  /** Plays a piano or guitar note at any frequency: the nearest recording, shifted. Without it, a computed string. */
  function play(kind, frequency, strength = .7) {
    if (!wake()) return
    const loaded = [...buffers[kind].keys()], source = audio.createBufferSource(), gain = audio.createGain()
    if (loaded.length) {
      const midi = loaded.reduce((best, item) => Math.abs(Math.log2(frequency / noteFrequency(item))) < Math.abs(Math.log2(frequency / noteFrequency(best))) ? item : best)
      source.buffer = buffers[kind].get(midi)
      source.playbackRate.value = frequency / noteFrequency(midi)
    } else {
      const samples = pluck(frequency, audio.sampleRate, { strength: 1, seed: Math.random() * 1e9 }), buffer = audio.createBuffer(1, samples.length, audio.sampleRate)
      buffer.copyToChannel(samples, 0)
      source.buffer = buffer
    }
    gain.gain.value = (kind === 'piano' ? .85 : 1.15) * strength ** 1.4
    source.connect(gain).connect(master)
    source.start()
    return { source, gain }
  }
  /** What the meter hears a moment after the note: frequency and loudness of the real sound. */
  function hear(expected) {
    return new Promise(resolve => setTimeout(() => {
      if (!analyser) return resolve({ frequency: -1, level: 0, wave: null })
      const wave = new Float32Array(analyser.fftSize)
      analyser.getFloatTimeDomainData(wave)
      const part = wave.subarray(0, 2048)
      let frequency = pitchOf(part, audio.sampleRate)
      // A recording can show its octave above or below; the meter keeps the reading nearest the string.
      if (frequency > 0 && expected) for (const k of [.5, 2]) if (Math.abs(Math.log2(frequency * k / expected)) < Math.abs(Math.log2(frequency / expected))) frequency *= k
      resolve({ frequency, level: loudness(part), wave })
    }, 160))
  }

  // ---- The bench ----------------------------------------------------------------------------
  function build(kit) {
    const room = createLabRoom(kit)
    group.add(room.group)
    buildPiano()
    buildGuitar()
    hand = createHand(kit.hand)
    left = createHand(kit.hand, -1)
    for (const side of [hand, left]) side.wear(true, true)
    can = createCan()
    can.root.scale.setScalar(.42)
    can.root.position.set(1.02, 1.42, -.95)
    group.add(hand.group, left.group, can.root)
  }
  function buildPiano() {
    const piano = new T.Group(), black = new T.MeshPhysicalMaterial({ color: 0x14161a, roughness: .25, clearcoat: 1 })
    const ivory = new T.MeshPhysicalMaterial({ color: 0xf6f3ec, roughness: .35, clearcoat: .6 }), ebony = new T.MeshPhysicalMaterial({ color: 0x0d0e10, roughness: .3, clearcoat: .8 })
    const whites = [], length = .15
    for (let midi = PIANO.low; midi <= PIANO.high; midi++) if (![1, 3, 6, 8, 10].includes(midi % 12)) whites.push(midi)
    const width = whites.length * PIANO.white
    const box = (w, h, d, material, x, y, z) => {
      const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), material)
      mesh.position.set(x, y, z)
      mesh.castShadow = mesh.receiveShadow = true
      piano.add(mesh)
      return mesh
    }
    box(width + .05, .025, length + .1, black, width / 2, .0125, -length / 2 - .03)
    box(width + .05, .05, .07, black, width / 2, .05, -length - .045)
    box(.025, .045, length + .02, black, -.0125, .047, -length / 2 + .01)
    box(.025, .045, length + .02, black, width + .0125, .047, -length / 2 + .01)
    whites.forEach((midi, i) => keys.push(key(box(PIANO.white - .0012, .02, length, ivory, (i + .5) * PIANO.white, .035, -length / 2), midi)))
    for (let midi = PIANO.low; midi <= PIANO.high; midi++) {
      if (![1, 3, 6, 8, 10].includes(midi % 12)) continue
      const x = whites.indexOf(midi - 1) * PIANO.white + PIANO.white
      keys.push(key(box(.0135, .014, .095, ebony, x, .052, -length + .0475), midi))
    }
    // The name of the brand is a label, so it is drawn: "Labora".
    const name = new T.Mesh(new T.PlaneGeometry(.08, .016), new T.MeshBasicMaterial({ map: label('Labora', '#e9d9a6'), transparent: true }))
    name.position.set(width / 2, .0755, -length - .0095)
    piano.add(name)
    piano.position.set(PIANO.x, BENCH, PIANO.z)
    group.add(piano)
  }
  function key(mesh, midi) {
    mesh.userData = { kind: 'key', midi, rest: mesh.position.y, down: 0 }
    picks.push(mesh)
    return mesh
  }
  function label(text, color) {
    const canvas = Object.assign(document.createElement('canvas'), { width: 256, height: 52 }), pen = canvas.getContext('2d')
    pen.fillStyle = color
    pen.font = 'italic 600 36px Inter, serif'
    pen.textAlign = 'center'
    pen.textBaseline = 'middle'
    pen.fillText(text, 128, 28)
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    return map
  }
  function buildGuitar() {
    const guitar = new T.Group(), wood = new T.MeshPhysicalMaterial({ color: 0xc88a4b, roughness: .4, clearcoat: .8, clearcoatRoughness: .25 })
    const side = new T.MeshStandardMaterial({ color: 0x6b3d1f, roughness: .5 }), dark = new T.MeshStandardMaterial({ color: 0x2a1a10, roughness: .6 })
    const fretWire = new T.MeshStandardMaterial({ color: 0xd8dadc, roughness: .25, metalness: .9 }), bone = new T.MeshStandardMaterial({ color: 0xf1ead8, roughness: .4 })
    const top = NUT.y - .008
    // Body: two rounded bouts and a waist, as a flat shape pulled up.
    const outline = new T.Shape(), body = []
    // Half width along the body: a narrow upper bout by the neck, a waist, a wide lower bout by the bridge.
    const half = t => .148 + .05 * T.MathUtils.smoothstep(t, -.25, .55) - .032 * Math.exp(-(((t + .02) / .2) ** 2))
    for (let i = 0; i <= 96; i++) {
      const a = i / 96 * Math.PI * 2, t = Math.cos(a)
      body.push(new T.Vector2(t * .25, Math.sin(a) * half(t)))
    }
    outline.setFromPoints(body)
    const hole = new T.Path()
    hole.absarc(-.04, 0, .045, 0, Math.PI * 2, true)
    outline.holes.push(hole)
    const shell = new T.Mesh(new T.ExtrudeGeometry(outline, { depth: .1, bevelEnabled: true, bevelThickness: .004, bevelSize: .004, bevelSegments: 3 }).rotateX(-Math.PI / 2), side)
    const face = new T.Mesh(new T.ShapeGeometry(outline, 48).rotateX(-Math.PI / 2), wood)
    const center = NUT.x + SCALE - .13
    shell.position.set(center, BENCH, NUT.z)
    face.position.set(center, top + .0001, NUT.z)
    const inside = new T.Mesh(new T.CircleGeometry(.045, 40).rotateX(-Math.PI / 2), dark)
    inside.position.set(center - .04, BENCH + .02, NUT.z)
    const rosette = new T.Mesh(new T.RingGeometry(.047, .056, 48).rotateX(-Math.PI / 2), side)
    rosette.position.set(center - .04, top + .0004, NUT.z)
    shell.castShadow = face.receiveShadow = true
    // Neck, fretboard, frets, nut, bridge and head.
    const neckEnd = center - .2
    const neck = new T.Mesh(new T.BoxGeometry(neckEnd - NUT.x + .02, .022, .052), side)
    neck.position.set((NUT.x + neckEnd) / 2, top - .011, NUT.z)
    const board = new T.Mesh(new T.BoxGeometry(neckEnd - NUT.x + .06, .005, .054), dark)
    board.position.set((NUT.x + neckEnd) / 2 + .02, top + .0025, NUT.z)
    guitar.add(shell, face, inside, rosette, neck, board)
    for (let fret = 1; fret <= 19; fret++) {
      const wire = new T.Mesh(new T.BoxGeometry(.0022, .002, .054), fretWire)
      wire.position.set(NUT.x + fretAt(fret), top + .006, NUT.z)
      guitar.add(wire)
      if ([3, 5, 7, 9, 12, 15].includes(fret)) {
        const dot = new T.Mesh(new T.CircleGeometry(.0035, 20).rotateX(-Math.PI / 2), bone)
        dot.position.set(NUT.x + (fretAt(fret - 1) + fretAt(fret)) / 2, top + .0052, NUT.z + (fret === 12 ? .012 : 0))
        guitar.add(dot)
        if (fret === 12) guitar.add(dot.clone().translateZ(-.024))
      }
    }
    const nut = new T.Mesh(new T.BoxGeometry(.006, .01, .054), bone)
    nut.position.set(NUT.x, top + .005, NUT.z)
    const bridge = new T.Mesh(new T.BoxGeometry(.03, .012, .15), dark)
    bridge.position.set(NUT.x + SCALE + .01, top + .006, NUT.z)
    const saddle = new T.Mesh(new T.BoxGeometry(.003, .008, .07), bone)
    saddle.position.set(NUT.x + SCALE, top + .011, NUT.z)
    const head = new T.Mesh(new T.BoxGeometry(.18, .014, .075), side)
    head.position.set(NUT.x - .095, top - .004, NUT.z)
    guitar.add(nut, bridge, saddle, head)
    // Six tuning pegs; the one of the 1st string turns with its tension.
    STRINGS.forEach((_, i) => {
      const knob = new T.Group(), post = new T.Mesh(new T.CylinderGeometry(.004, .004, .02, 12), fretWire), button = new T.Mesh(new T.BoxGeometry(.018, .006, .012), bone)
      button.position.y = .012
      knob.add(post, button)
      const row = i < 3 ? i : 5 - i, along = i < 3 ? 1 : -1
      knob.position.set(NUT.x - .04 - row * .045, top + .006, NUT.z + along * .045)
      knob.rotation.x = along * Math.PI / 2
      guitar.add(knob)
      if (i === 0) peg = knob
    })
    // Strings: thin ribbons that bend into a standing wave; a wider invisible box makes them easy to click.
    const steel = new T.MeshStandardMaterial({ color: 0xdfe3e6, roughness: .25, metalness: .95, side: T.DoubleSide }), bronze = new T.MeshStandardMaterial({ color: 0xc9a46a, roughness: .3, metalness: .9, side: T.DoubleSide })
    const hidden = new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false })
    STRINGS.forEach((string, i) => {
      const z = NUT.z + (i - 2.5) * GAP, width = Math.max(.0009, string.gauge / 1000 * 1.6)
      const mesh = new T.Mesh(new T.PlaneGeometry(1, width, 96, 1).rotateX(-Math.PI / 2).translate(.5, 0, 0), i < 2 ? steel : bronze)
      mesh.position.set(NUT.x, NUT.y, z)
      mesh.scale.x = SCALE
      mesh.userData.base = mesh.geometry.attributes.position.array.slice()
      const hit = new T.Mesh(new T.BoxGeometry(SCALE, .012, GAP * .92).translate(SCALE / 2, 0, 0), hidden)
      hit.position.copy(mesh.position)
      hit.userData = { kind: 'string', index: i }
      picks.push(hit)
      strings.push({ mesh, amp: 0, phase: 0, fret: 0, rate: 0, age: 0 })
      guitar.add(mesh, hit)
    })
    // The fingertip on a fret: a soft blue dot.
    marker = new T.Mesh(new T.SphereGeometry(.0055, 16, 10), new T.MeshStandardMaterial({ color: 0x3f9fea, roughness: .4, emissive: 0x0b3a66 }))
    marker.visible = false
    guitar.add(marker)
    group.add(guitar)
  }

  // ---- Playing ------------------------------------------------------------------------------
  /** Frequency of a string now: the lesson string follows the fret and the tuning peg. */
  function stringFrequency(index) {
    const string = STRINGS[index]
    return index === 0 && lesson.on ? frequencyOf(fretLength(lesson.fret), lesson.tension, string.mu) : frequencyOf(SCALE, TUNED, string.mu)
  }
  function pressKey(midi) {
    const mesh = keys.find(item => item.userData.midi === midi)
    if (!mesh) return
    mesh.userData.down = 1
    play('piano', noteFrequency(midi), .75)
    touch(mesh.getWorldPosition(spot).clone().add(new T.Vector3(0, .02, .02)))
    heard.piano.add(midi)
    watch?.()
    readNote(noteFrequency(midi), `Piyano: ${noteName(noteFrequency(midi))}`)
  }
  function strum(index, at = null) {
    const string = strings[index], frequency = stringFrequency(index), strength = index === 0 && lesson.on ? lesson.strength : .7
    // A string that is plucked again stops ringing first, like under a finger.
    for (const note of ringing.filter(item => item.index === index)) {
      note.gain.gain.setTargetAtTime(0, audio.currentTime, .015)
      note.source.stop(audio.currentTime + .1)
    }
    ringing = ringing.filter(item => item.index !== index)
    const note = play('guitar', frequency, strength)
    if (note) ringing.push({ ...note, index })
    Object.assign(string, { amp: .0016 + strength * .0034, phase: 0, age: 0, fret: index === 0 && lesson.on ? lesson.fret : 0, rate: 5 + frequency / 45 })
    touch(at ?? new T.Vector3(NUT.x + SCALE * .82, NUT.y + .015, NUT.z + (index - 2.5) * GAP))
    heard.guitar.add(index)
    watch?.()
    last = { index, frequency, strength, fret: string.fret, tension: index === 0 && lesson.on ? lesson.tension : TUNED }
    return readNote(frequency, `Gitar: ${STRINGS[index].name}`, strength)
  }
  const heard = { piano: new Set(), guitar: new Set() }
  async function touch(at) {
    hand.goal.rest = false
    hand.pose('flat')
    hand.goal.at.copy(at)
    hand.goal.turn = [0, .1, -Math.PI / 2]
    await timeline.wait(.35)
    hand.pose('relaxed')
    hand.goal.rest = true
  }

  // ---- The meter on the tablet ------------------------------------------------------------
  function meter(extra = '') {
    panel = document.createElement('div')
    panel.className = 'ms-controls'
    panel.innerHTML = `<div class="ms-read"><b class="ms-hz">–</b><span class="ms-note">Bir notaya bas</span><canvas width="520" height="120" aria-label="Sesin dalgası"></canvas><div class="ms-level" title="Ses şiddeti"><i></i></div><small class="ms-source"></small></div>${extra}<div class="pd-row"></div>`
    pad.root.querySelector('[data-page="mission"] h2 + p').after(panel)
    for (const input of panel.querySelectorAll('input')) input.oninput = () => {
      lesson[input.name] = Number(input.value)
      draw()
      watch?.()
    }
    draw()
  }
  function slider(name, title, min, max, step) {
    return `<label><span>${title}</span><input type="range" name="${name}" min="${min}" max="${max}" step="${step}" value="${lesson[name]}"><output data-for="${name}"></output></label>`
  }
  function draw() {
    if (!panel) return
    const out = name => panel.querySelector(`[data-for="${name}"]`)
    out('strength') && (out('strength').textContent = STRENGTH(lesson.strength))
    out('fret') && (out('fret').textContent = lesson.fret ? `${lesson.fret}. perde · ${centimetres(fretLength(lesson.fret))}` : `perdesiz · ${centimetres(SCALE)}`)
    out('tension') && (out('tension').textContent = newtons(lesson.tension))
    marker.visible = lesson.on && lesson.fret > 0
    if (marker.visible) marker.position.set(NUT.x + (fretAt(lesson.fret - 1) + fretAt(lesson.fret)) / 2 + .004, NUT.y + .004, NUT.z - 2.5 * GAP)
    if (peg) peg.rotation.y = (lesson.tension - TUNED) * .08
  }
  /** Shows what the meter heard; the formula stands in when the browser plays no sound. */
  async function readNote(expected, title, strength = .75) {
    const { frequency, level, wave } = await hear(expected)
    const measured = frequency > 0, shown = measured ? frequency : expected
    if (!panel) return { frequency: shown, level }
    panel.querySelector('.ms-hz').textContent = hertz(shown)
    panel.querySelector('.ms-note').textContent = `${title} · ${noteName(shown)}`
    panel.querySelector('.ms-source').textContent = measured ? 'Ölçülen' : 'Ses duyulmadı: formülle hesaplanan'
    panel.querySelector('.ms-level i').style.width = `${clamp((measured ? level * 6 : strength * .8) * 100, 4, 100)}%`
    paint(wave, measured ? null : { frequency: expected, strength })
    return { frequency: shown, level: measured ? level : strength * .15 }
  }
  /** The first 25 ms of the sound: a bigger wave is louder, closer peaks are higher. */
  function paint(wave, fake) {
    const canvas = panel.querySelector('canvas'), pen = canvas.getContext('2d'), { width, height } = canvas, rate = audio?.sampleRate ?? 44100, count = Math.round(rate * .025)
    pen.clearRect(0, 0, width, height)
    pen.strokeStyle = 'rgba(11,30,58,.15)'
    pen.beginPath()
    pen.moveTo(0, height / 2)
    pen.lineTo(width, height / 2)
    pen.stroke()
    pen.strokeStyle = '#0070d1'
    pen.lineWidth = 3
    pen.beginPath()
    for (let i = 0; i < count; i++) {
      const value = wave ? wave[i] * 3 : fake.strength * .8 * Math.sin(2 * Math.PI * fake.frequency * i / rate)
      const x = i / count * width, y = height / 2 - clamp(value, -1, 1) * height * .45
      i ? pen.lineTo(x, y) : pen.moveTo(x, y)
    }
    pen.stroke()
  }

  // ---- The student --------------------------------------------------------------------------
  async function ask(question) {
    quiz = question
    try {
      const order = question.open ? question.options.map((_, i) => i) : question.options.map((_, i) => i).sort(() => Math.random() - .5)
      const answer = await stoppable(pad.ask({
        ...question, options: order.map(i => question.options[i]), why: question.why && order.map(i => question.why[i]), correct: order.indexOf(0),
        onWrong: () => say(question.recap + ' Hadi tekrar dene!', 'thinking')
      }))
      return order[answer]
    } finally { quiz = null }
  }
  function step(index) {
    pad.stage(index)
    pad.progress(index / STAGES.length)
  }
  const until = test => test() ? Promise.resolve() : stoppable(new Promise(resolve => { watch = () => { if (test()) { watch = null; resolve() } } }))
  function buttons(labels, onPress) {
    const row = panel.querySelector('.pd-row')
    row.replaceChildren(...labels.map((text, i) => Object.assign(document.createElement('button'), { type: 'button', className: i ? 'pd-quiet' : 'pd-main', textContent: text, onclick: () => onPress(i) })))
  }
  /** Plucks the lesson string from the tablet and writes the row; resolves with what the meter read. */
  async function lessonPluck() {
    const read = await strum(0)
    pad.record(`${lesson.fret}-${lesson.tension}-${STRENGTH(lesson.strength)}`, centimetres(fretLength(lesson.fret)), newtons(lesson.tension), STRENGTH(lesson.strength), hertz(read.frequency), `${Math.round(read.level * 1000)}`)
    return read
  }

  async function run() {
    Object.assign(lesson, { fret: 0, tension: TUNED, strength: .5, on: false })
    heard.piano.clear()
    heard.guitar.clear()
    draw()
    step(0)
    pad.mission('Müzik salonu', 'Piyanonun tuşlarına ya da gitarın tellerine tıkla. Klavyede A S D F G H J K piyanoyu, Z X C V B N gitarın tellerini çalar.', 'Siyah tuşlar W E T Y U O P harfleriyle çalar.')
    pad.tasks(['Piyanoda 3 farklı nota çal', 'Gitarın 3 teline vur'])
    meter()
    say(`${ctx.store.name || 'Arkadaşım'}, müzik salonuna hoş geldin! Önce biraz çal, sonra sana bir görev vereceğim.`)
    const ticked = [false, false]
    watch = () => {
      if (!ticked[0] && heard.piano.size >= 3) { ticked[0] = true; pad.tick() }
      if (ticked[0] && !ticked[1] && heard.guitar.size >= 3) { ticked[1] = true; pad.tick() }
    }
    await stoppable(new Promise(resolve => buttons(['Göreve başla'], resolve)))
    watch = null
    panel = null

    step(1)
    pad.tasks([])
    pad.mission('Görev: okul konseri', 'Okul konseri yarın, ama salondaki gitarın 1. teli akortsuz. Telin sesini neyin belirlediğini bulacak, teli Mi notasına (330 Hz) sen akort edeceksin.')
    Object.assign(lesson, { on: true, tension: LOOSE })
    draw()
    say('Bence burguyla uğraşmaya gerek yok: tele ne kadar sert vurursan ses o kadar incelir! Sert vur, olsun bitsin.')
    const guess = await ask({
      title: 'Önce tahmin et', stem: 'Can diyor ki: “Tele sert vurursan ses incelir!” Aynı tele önce hafif, sonra sert vurursan ne olur?',
      options: ['Ses yükselir (güçlenir) ama incelmez, nota aynı kalır', 'Ses incelir (tizleşir)', 'Ses kalınlaşır (pesleşir)', 'Hiçbir şey değişmez'], open: true
    })

    step(2)
    pad.mission('Hafif ve sert vur', '1. tele önce hafif, sonra sert vur. Tablette frekansa (Hz), dalgaya ve ses şiddeti çubuğuna bak.', 'Vuruş gücünü sürgüyle seç, sonra “Tele vur”a bas. Gitarın 1. teline tıklasan da olur.')
    pad.tasks(['Hafif vur', 'Sert vur'])
    meter(slider('strength', 'Vuruş gücü', .1, 1, .05))
    lesson.strength = .2
    panel.querySelector('[name="strength"]').value = .2
    draw()
    const struck = { soft: null, hard: null }
    await stoppable(new Promise(resolve => {
      const check = read => {
        if (lesson.strength < .35 && !struck.soft) { struck.soft = read; pad.tick() }
        if (lesson.strength > .7 && struck.soft && !struck.hard) { struck.hard = read; pad.tick() }
        if (struck.soft && struck.hard) resolve()
        else if (struck.soft && lesson.strength <= .7) say('Şimdi sürgüyü sona doğru çek ve sert vur.', 'thinking')
        else if (!struck.soft) say('Önce hafif vur: sürgüyü başa doğru çek.', 'thinking')
      }
      buttons(['Tele vur'], () => lessonPluck().then(check))
      onString = () => lessonPluck().then(check)
    }))
    onString = null
    sfx('take')
    say(`Dur bir dakika… Hafif vuruşta ${hertz(struck.soft.frequency)}, sert vuruşta ${hertz(struck.hard.frequency)}. Ses güçlendi ama nota aynı kaldı!`, 'thinking')
    await timeline.wait(1.2)
    panel = null
    await ask({
      title: 'Neden?', stem: 'Tele sert vurunca ses yükseldi ama neden incelmedi?',
      options: ['Sert vuruş telin salınımını (genliğini) büyütür; tel saniyede yine aynı sayıda titreşir', 'İnceldi ama kulağımız fark etmedi', 'Sert vurunca tel gevşer, frekans düşer', 'Ses şiddeti ile frekans aynı şeydir'],
      why: ['Evet. Dalga büyüdü ama tepeleri arasındaki uzaklık aynı kaldı. Şiddet genliğe, incelik frekansa bağlıdır.', 'Ölçer de aynı frekansı gösterdi; kulağımız değil, sayı da değişmedi.', 'Gerginliği burgu belirler, vuruş değil. Frekans düşmedi.', 'Farklı şeyler: biri sesin gücü, öteki saniyedeki titreşim sayısı.'],
      recap: 'Ses şiddeti titreşimin büyüklüğüne (genliğe), sesin inceliği saniyedeki titreşim sayısına (frekansa) bağlıdır. Sert vuruş yalnız genliği büyütür.'
    })

    step(3)
    pad.mission('Perdeye bas', 'Parmağını perdelere koyarak titreşen teli kısalt. Perdesiz, 5. perde ve 12. perdede vur.', '12. perde telin tam ortasıdır.')
    pad.tasks(['5. perdede vur', '12. perdede vur', 'Piyanoda La4 ve La5’e bas'])
    lesson.strength = .6
    meter(slider('fret', 'Perde', 0, 12, 1))
    const frets = new Set()
    await stoppable(new Promise(resolve => {
      const check = read => {
        if (lesson.fret === 5 && !frets.has(5)) { frets.add(5); pad.tick() }
        if (lesson.fret === 12 && frets.has(5) && !frets.has(12)) { frets.add(12); pad.tick(); resolve(read) }
        if (lesson.fret === 12 && !frets.has(5)) say('Önce 5. perdeyi dene.', 'thinking')
      }
      buttons(['Tele vur'], () => lessonPluck().then(check))
      onString = () => lessonPluck().then(check)
    }))
    onString = null
    say(`12. perdede tel ${centimetres(fretLength(12))}, yani yarıya indi. Ses de tam bir oktav inceldi. Şimdi piyanoda iki La’ya bas.`, 'thinking')
    heard.piano.clear()
    await until(() => heard.piano.has(69) && heard.piano.has(81))
    pad.tick()
    sfx('take')
    await timeline.wait(1)
    panel = null
    await ask({
      title: 'Neden?', stem: '12. perdeye basınca, yani titreşen tel yarıya inince ses neden bir oktav inceldi?',
      options: ['Kısa tel daha hızlı titreşir; boy yarıya inince frekans iki katına çıkar', 'Parmak teli gerdiği için', 'Kısa tel daha hafif vurulduğu için', 'Tel kısalınca ses yavaşlar'],
      why: ['Evet. f = 1/(2L)·√(T/μ): L yarıya inince f iki katına çıkar. Gitarın perdeleri bu yüzden gövdeye doğru sıklaşır.', 'Gerginlik aynı kaldı; değişen titreşen telin boyu.', 'Vuruş gücü aynıydı; az önce şiddetin notayı değiştirmediğini gördün.', 'Sesin havadaki hızı değişmez; tel daha sık titreşir.'],
      recap: 'Titreşen tel kısaldıkça daha sık titreşir. Boy yarıya inince frekans iki katına çıkar: buna bir oktav denir.'
    })
    await ask({
      title: 'Neden?', stem: 'Piyanoda La4 440 Hz çaldı. Bir üstteki La5 kaç Hz’dir?',
      options: ['880 Hz: bir oktav yukarısı frekansın iki katıdır', '450 Hz: her La 10 Hz yukarıdadır', '220 Hz: yukarı çıktıkça frekans azalır', '440 Hz: ikisi de La olduğu için aynıdır'],
      why: ['Evet. Tel yarıya inince olduğu gibi, piyanoda da bir oktav frekansı ikiye katlar. Ölçer de 880 Hz gösterdi.', 'Oktavlar toplamayla değil, katlamayla gider.', 'Sağdaki tuşlar daha ince, yani frekansları daha büyük.', 'Aynı adı taşırlar çünkü kulağa benzer gelirler, ama La5 iki kat sık titreşir.'],
      recap: 'Bir oktav yukarıdaki notanın frekansı iki katıdır: La4 440 Hz, La5 880 Hz.'
    })

    step(4)
    lesson.fret = 0
    pad.mission('Akort et', 'Burguyu çevirerek telin gerginliğini değiştir ve teli 330 Hz’e (Mi4) getir. Her denemede tele vur ve ölçere bak.', 'Ses kalınsa teli ger, inceyse gevşet. 1 Hz yakınına gelmen yeter.')
    pad.tasks(['1. teli 330 Hz’e akort et', 'En kalın tele (6. tel) vur'])
    meter(slider('tension', 'Burgu: telin gerginliği', 40, 110, .5))
    await stoppable(new Promise(resolve => {
      const check = () => {
        const f = stringFrequency(0)
        if (Math.abs(f - 329.63) <= 2) resolve()
        else say(f < 329.63 ? `${hertz(f)}: ses biraz kalın. Teli biraz daha ger.` : `${hertz(f)}: ses ince kaldı. Biraz gevşet.`, 'thinking')
      }
      buttons(['Tele vur'], () => lessonPluck().then(check))
      onString = () => lessonPluck().then(check)
    }))
    onString = null
    pad.tick()
    sfx('win')
    say(`${newtons(lesson.tension)} gerginlikte 1. tel tam Mi! Şimdi en kalın tele, 6. tele vur.`, 'happy')
    heard.guitar.clear()
    await until(() => heard.guitar.has(5))
    pad.tick()
    await timeline.wait(1)
    panel = null
    await ask({
      title: 'Neden?', stem: 'Burguyu çevirip teli gerince ses neden inceldi?',
      options: ['Gergin tel daha hızlı titreşir; frekans gerginliğin kareköküyle artar', 'Gergin tel daha uzun olur', 'Burgu tele yeni bir ses ekler', 'Gerginlik yalnız sesi güçlendirir'],
      why: ['Evet. f = 1/(2L)·√(T/μ): gerginlik 4 katına çıkarsa frekans 2 katına çıkar.', 'Tel uzamaz; boyu perdeler ve köprü arasında aynı kalır.', 'Ses yine telin titreşiminden gelir, yalnız titreşim hızlandı.', 'Şiddet vuruşa bağlıydı; gerginlik notayı değiştirdi.'],
      recap: 'Gerginlik arttıkça tel daha hızlı titreşir ve ses incelir. Akort etmek, telin gerginliğini doğru frekansa getirmektir.'
    })
    await ask({
      title: 'Neden?', stem: 'Gitarın teli aynı boyda ve aynı gerginlikteyken 6. tel neden en kalın (pes) sesi verdi?',
      options: ['Kalın telin metresi daha ağırdır; ağır tel daha yavaş titreşir', 'Kalın tel daha uzundur', 'Kalın tele daha hafif vurulur', 'Kalın tel daha gevşektir'],
      why: ['Evet. Formüldeki μ büyüdükçe frekans küçülür. 6. tel 82 Hz, 1. tel 330 Hz.', 'Bütün teller aynı boyda: üst eşikten köprüye 65 cm.', 'Vuruş gücü notayı değiştirmiyordu.', 'Gitarın telleri hemen hemen aynı gerginliktedir; fark kütlede.'],
      recap: 'Telin metresi ağırlaştıkça tel daha yavaş titreşir. Bu yüzden kalın teller pes, ince teller tiz ses verir.'
    })

    step(5)
    await ask({
      title: 'Can’ı ikna et', stem: 'Can: “Peki konserde sesin salonun arkasına ulaşması için tellere çok sert vurursam şarkı tizleşip bozulur mu?”',
      options: ['Hayır. Ses yalnız güçlenir; notayı telin boyu, gerginliği ve kalınlığı belirler', 'Evet, sert vuruş bütün notaları tizleştirir', 'Evet, sert vurunca tel gevşer ve şarkı pesleşir', 'Sert vurunca gitarın sesi salona yayılmaz'],
      why: ['İkna oldum! Ölçer de aynı frekansı gösterdi: şiddet genliğe, nota frekansa bağlı.', 'Az önce ölçtün: sert vuruşta frekans aynı kaldı.', 'Gerginliği burgu değiştirir; vuruş değil.', 'Ses güçlendikçe daha uzağa duyulur, ama nota aynı kalır.'],
      recap: 'Vuruş gücü yalnız sesin şiddetini değiştirir. Notayı telin boyu, gerginliği ve kalınlığı belirler.'
    })
    sfx('win')
    confetti()
    say('İkna oldum! Ses yükselince incelmez. Teli sen akort ettin, konser kurtuldu!')
    await timeline.wait(1.4)
    // Written by us in the style of YKS, like src/chem/exam.js.
    await ask({
      title: 'YKS tarzı soru', stem: 'Boyları ve gerginlikleri eşit K ve L tellerinden K’nin birim uzunluğunun kütlesi L’ninkinin 4 katıdır. Tellerin temel titreşim frekansları f_K ve f_L olduğuna göre f_K / f_L oranı kaçtır?',
      options: ['1/2', '1/4', '1', '2', '4'],
      why: ['Doğru! f, 1/√μ ile orantılı: μ 4 katına çıkınca f yarıya iner. Kalın teller bu yüzden pes ses verir.', 'Frekans μ ile değil, √μ ile ters orantılı.', 'Boy ve gerginlik aynı, ama kütle farkı frekansı değiştirir.', 'Ağır tel daha yavaş titreşir; frekansı büyümez, küçülür.', 'Ağır tel daha yavaş titreşir; oran 1’den küçük olmalı.'],
      recap: 'f = 1/(2L)·√(T/μ). Boy ve gerginlik aynıysa frekans √μ ile ters orantılıdır: μ 4 kat, f yarı.'
    })

    step(6)
    const tried = await stoppable(pad.home({
      title: 'Evde dene: lastik bant gitarı', safe: 'Lastiği yüzüne doğru germe, kopabilir. Kutuyu keserken bir büyüğünden yardım iste.',
      steps: ['Boş bir ayakkabı kutusunun ya da plastik kabın üstüne kalınlığı farklı üç lastik bant geçir.', 'Aynı lastiğe önce hafif, sonra sert vur: ses inceliyor mu, yalnız güçleniyor mu?', 'Bir kalemi lastiklerin altına sokup kaydır: titreşen kısım kısalınca ses ne oluyor?', 'İstersen telefondaki ücretsiz bir akort uygulamasıyla frekansları oku.'],
      ask: 'Hangi lastik en ince sesi verdi? Sence neden?'
    }))
    step(7)
    pad.finish()
    pad.sheet(`<h2>Kanıtladın! Puanın %${pad.score}</h2><p>Vuruş gücü sesi yalnız güçlendirir. Notayı telin boyu, gerginliği ve kalınlığı belirler: f = 1/(2L)·√(T/μ). Tahminin “${['ses yükselir, nota aynı kalır', 'ses incelir', 'ses kalınlaşır', 'hiçbir şey değişmez'][guess]}” idi${guess === 0 ? ', kanıtladın' : '; deney onu değiştirdi'}. ${tried ? 'Gözlemin kaydedildi.' : 'Evde denemeyi unutma.'} Süren ${pad.time}.</p>${pad.table}`, [
      ['Yeniden dene', () => { pad.closeSheet(); start() }], ['Serbest çal', () => { pad.closeSheet(); freePlay() }], ['Deneylere dön', () => ctx.bus.emit('scene:goto', { to: 'hub' })]
    ])
  }
  /** After the lesson the instruments stay for playing. */
  function freePlay() {
    Object.assign(lesson, { fret: 0, tension: TUNED, on: false })
    draw()
    pad.mission('Serbest çal', 'Piyano ve gitar senin. Akort ettiğin gitarla bir şarkı dene.')
    pad.tasks([])
    meter()
  }
  let onString = null
  function start() {
    stop()
    pad.open()
    chat.reset()
    pad.held(null)
    hand.goal.rest = true
    turn = { x: 0, y: 0 }
    live = true
    run().catch(error => { if (error !== STOP) throw error })
  }
  function stop() {
    live = false
    watch = panel = onString = null
    timeline.clear()
    for (const reject of stops) reject(STOP)
    stops = []
    hush()
  }
  /** Spoken words do what a click does: "ikinci", "vur", "devam". */
  function command(text) {
    const words = fold(text), options = pad.root.querySelectorAll('.pd-options button:not(:disabled), .ms-controls .pd-row button')
    if (text.includes('?') || / (neden|niye|nasil|nedir|mi|mu|ne olur) /.test(words)) return null
    const index = [/ (a|birinci|ilk) /, / (b|ikinci) /, / (c|ucuncu) /, / (d|dorduncu) /].findIndex(pattern => pattern.test(words))
    const option = [...options].find(item => words.includes(fold(item.lastChild.textContent).trim())) ?? (index < 0 ? null : options[index])
    if (option) {
      option.click()
      return 'Tamam.'
    }
    const button = pad.root.querySelector('.pd-row .pd-main, .pd-sheet:not([hidden]) .pd-main, .pd-options ~ .pd-main')
    if (button && / (devam|tamam|anladim|vur|cal) /.test(words)) {
      button.click()
      return 'Devam!'
    }
    return null
  }

  // ---- Mouse and keyboard: click to play, drag to look around -------------------------------
  const pointerdown = event => { drag = { x: event.clientX, y: event.clientY, far: 0 } }
  function pointermove(event) {
    mouse.x = event.clientX / innerWidth * 2 - 1
    if (!drag) return
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y
    Object.assign(drag, { x: event.clientX, y: event.clientY, far: drag.far + Math.hypot(dx, dy) })
    if (drag.far < SAFE || pad.paused) return
    turn.x = clamp(turn.x + dx * .0044, -2.8, 2.8)
    turn.y = clamp(turn.y + dy * .0036, -.6, .6)
  }
  function pointerup(event) {
    const click = drag && drag.far < SAFE && event.target === ctx.renderer.domElement
    drag = null
    if (!click || pad.paused || quiz) return
    const rect = ctx.renderer.domElement.getBoundingClientRect()
    pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1)
    ray.setFromCamera(pointer, ctx.camera)
    const [hit] = ray.intersectObjects(picks, false)
    if (!hit) return
    const { kind, midi, index } = hit.object.userData
    if (kind === 'key') pressKey(midi)
    else if (index === 0 && onString) onString()
    else if (!(index === 0 && lesson.on && !onString)) strum(index, hit.point)
  }
  function keydown(event) {
    if (!live || event.repeat || event.ctrlKey || event.metaKey || event.altKey || pad.paused || quiz) return
    if (/TEXTAREA|INPUT|SELECT/.test(event.target.tagName) || event.target.isContentEditable) return
    const letter = event.key.toLocaleLowerCase('tr'), white = WHITE_KEYS.indexOf(letter)
    if (white >= 0) {
      const whites = keys.filter(mesh => ![1, 3, 6, 8, 10].includes(mesh.userData.midi % 12))
      whites[white] && pressKey(whites[white].userData.midi)
    } else if (BLACK_KEYS[letter]) pressKey(BLACK_KEYS[letter])
    else if (STRING_KEYS.includes(letter)) {
      const index = 5 - STRING_KEYS.indexOf(letter)
      if (index === 0 && onString) onString()
      else if (!(index === 0 && lesson.on && !onString)) strum(index)
    }
  }
  function listen(on) {
    const canvas = ctx.renderer.domElement, change = on ? 'addEventListener' : 'removeEventListener'
    canvas[change]('pointerdown', pointerdown)
    window[change]('pointermove', pointermove)
    window[change]('pointerup', pointerup)
    window[change]('keydown', keydown)
    canvas.style.cursor = on ? 'pointer' : ''
  }

  /** Bends each ringing string into its first standing wave, slowed down so the eye can follow it. */
  function vibrate(dt) {
    for (const string of strings) {
      const { mesh } = string, position = mesh.geometry.attributes.position, base = mesh.userData.base
      if (string.amp < 1e-5 && !string.moved) continue
      string.age += dt
      string.phase += dt * string.rate * Math.PI * 2
      const amp = string.amp * Math.exp(-string.age * 1.1), start = fretAt(string.fret) / SCALE
      string.moved = amp > 1e-5
      for (let i = 0; i < position.count; i++) {
        const u = base[i * 3], s = u <= start ? 0 : (u - start) / (1 - start)
        position.array[i * 3 + 2] = base[i * 3 + 2] + amp * Math.sin(Math.PI * s) * Math.cos(string.phase)
      }
      position.needsUpdate = true
      if (!string.moved) string.amp = 0
    }
    for (const mesh of keys) {
      const data = mesh.userData
      data.down = Math.max(0, data.down - dt * 5)
      mesh.position.y = data.rest - data.down * .006
    }
  }

  return {
    id: 'music-lab',
    async init(context) {
      ctx = context
      build(await loadKit())
      pad = createLabPad({
        stages: STAGES, theory: THEORY, columns: ['Tel boyu', 'Gerginlik', 'Vuruş', 'Frekans', 'Şiddet'], empty: 'Henüz ölçüm yok. “Vuruş” adımında dolar.',
        journal: { id: 'music-lab', title: 'Müzik salonu: telin sesi' },
        onPause: value => { if (value) hush() }, onHome: () => ctx.bus.emit('scene:goto', { to: 'hub' }), onSelect() {}, onStep() {}
      })
      chat = createAsk({
        root: pad.root, command, quiet: hush, say: text => say(text, 'thinking'),
        context: () => ({ step: `Müzik salonu: 1. tel ${lesson.fret ? lesson.fret + '. perde' : 'perdesiz'}, gerginlik ${newtons(lesson.tension)}, frekans ${hertz(stringFrequency(0))}${last ? `, son vuruş ${STRENGTH(last.strength)}` : ''}`, quiz })
      })
    },
    enter() {
      ctx.scene.add(group)
      ctx.scene.background = new T.Color(0xc9ced3)
      fov = ctx.camera.fov
      ctx.camera.fov = FOV
      ctx.camera.updateProjectionMatrix()
      aim.subVectors(LOOK, EYE).normalize()
      document.exitPointerLock?.()
      listen(true)
      start()
    },
    update(dt) {
      const { camera } = ctx, time = performance.now() / 1000
      if (!pad.paused) {
        timeline.update(dt)
        chat.update()
        pad.update(dt)
      }
      look.subVectors(LOOK, EYE).normalize().applyAxisAngle(T.Object3D.DEFAULT_UP, turn.x)
      look.y += Math.tan(turn.y) * Math.hypot(look.x, look.z)
      aim.lerp(look.normalize(), 1 - Math.exp(-(drag ? 16 : 4) * dt)).normalize()
      camera.position.set(EYE.x + clamp(mouse.x, -1, 1) * .02, EYE.y, EYE.z)
      camera.up.set(0, 1, 0)
      camera.lookAt(spot.copy(camera.position).add(aim))
      camera.updateMatrixWorld()
      if (hand.goal.rest) {
        hand.goal.turn = [0, .1, 0]
        hand.goal.at.set(.3, -.28 + Math.sin(time * 1.4) * .004, -.56).applyMatrix4(camera.matrixWorld)
      }
      left.goal.at.set(-.3, -.75, -.4).applyMatrix4(camera.matrixWorld)
      hand.update(dt, camera)
      left.update(dt, camera)
      vibrate(dt)
      can.root.position.y = 1.42 + Math.sin(time) * .01
      can.update(dt, camera.position)
    },
    exit() {
      stop()
      listen(false)
      for (const note of ringing) try { note.source.stop() } catch {}
      ringing = []
      audio?.suspend()
      pad.close()
      ctx.camera.fov = fov
      ctx.camera.updateProjectionMatrix()
      group.removeFromParent()
    },
    dispose() {
      pad.dispose()
      audio?.close()
      audio = null
      disposeTree(group)
    }
  }
}
