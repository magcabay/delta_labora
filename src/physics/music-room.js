import * as T from 'three'
import { confetti } from '../core/confetti.js'
import { disposeTree } from '../core/room.js'
import { sfx } from '../core/sfx.js'
import { createHand } from '../chem/hand.js'
import { createTimeline, loadKit } from '../chem/kit.js'
import { createLabPad } from '../chem/labpad.js'
import { createLabRoom } from '../chem/lab-room.js'
import { DISH } from '../chem/water.js'
import { SCALE, STRINGS, TUNED, fretAt, fretLength, frequencyOf, noteFrequency, pluck } from './music.js'
import { SONGS, fullName, guitarSpot, nameOf, signOf, staffStep, starsFor } from './songs.js'
import './music-room.css'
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
const BENCH = DISH.y, SAFE = 8, FOV = 50
/** Each room shows its instrument right of the tablet on the left, a little higher than the sheet music below. */
const VIEW = {
  piano: { eye: new T.Vector3(.42, 1.3, .44), look: new T.Vector3(.34, .9, -.08) },
  guitar: { eye: new T.Vector3(.13, 1.72, -.06), look: new T.Vector3(.13, 1, -.42) }
}
const PIANO = { x: .215, z: .02, white: .0235, low: 60, high: 83 }
const NUT = new T.Vector3(-.05, BENCH + .108, -.42), GAP = .0105
/**
 * Computer keys, chosen apart from the app's shortcuts (H experiments, P profile, Esc, Enter, Space, arrows).
 * Upper letter row: white keys Do4 … Re5; digits above: the black keys between them. Z … N: open guitar strings 6 … 1.
 */
const WHITE_KEYS = ['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO']
const BLACK_KEYS = { Digit2: 61, Digit3: 63, Digit5: 66, Digit6: 68, Digit7: 70, Digit9: 73 }
const STRING_KEYS = ['KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN']
const LETTERS = Object.fromEntries([...WHITE_KEYS.map((code, i) => [[60, 62, 64, 65, 67, 69, 71, 72, 74][i], code.slice(3)]), ...Object.entries(BLACK_KEYS).map(([code, midi]) => [midi, code.slice(5)])])
const BLACK = [1, 3, 6, 8, 10]
const STAGES = ['Serbest çal', 'Şarkı seç', 'Çal', 'Bravo']
const THEORY = `<h3>Notalar</h3><p>Do, Re, Mi, Fa, Sol, La, Si: yedi nota sırayla tekrar eder. Sekizinci tuş yine Do’dur, bir <b>oktav</b> yukarıda.</p>
  <h3>Piyano</h3><ul><li>Beyaz tuşlar Do’dan Si’ye.</li><li>Siyah tuşlar aradaki yarım seslerdir: diyez (♯) yarım ses yukarı, bemol (♭) yarım ses aşağı.</li></ul>
  <h3>Porte</h3><p>Notalar beş çizginin üstüne yazılır. Yukarıdaki nota daha incedir. İçi dolu nota bir vuruş, içi boş nota iki vuruş sürer.</p>
  <h3>Gitar</h3><p>Tele bir perdede basınca tel kısalır ve ses yarım ses incelir. Şarkılarda “2. tel 1. perde” gibi yazar.</p>`
const STORE = 'sanal-laboratuvar:sarkilar'
const best = () => { try { return JSON.parse(localStorage.getItem(STORE)) ?? {} } catch { return {} } }
const STAR = '★'
const GOLD = new T.Color(0xffb020)
const { clamp } = T.MathUtils

/** Piano room: play freely, or pick an easy song and play it note by note. */
export const createPianoRoom = () => createMusicRoom('piano')
/** Guitar room: the same, on the three thin strings in the first position. */
export const createGuitarRoom = () => createMusicRoom('guitar')

/**
 * A music room, not an experiment: free play and easy songs with the sheet music on the screen.
 * The next note shines on the staff and on the instrument; a wrong note shakes and says which one was wanted.
 * @param {'piano' | 'guitar'} kind
 * @returns {import('../core/contracts.js').LabScene}
 */
function createMusicRoom(kind) {
  const EYE = VIEW[kind].eye, LOOK = VIEW[kind].look
  const group = new T.Group(), timeline = createTimeline(), ray = new T.Raycaster(), pointer = new T.Vector2(), spot = new T.Vector3(), aim = new T.Vector3(), look = new T.Vector3()
  let ctx, hand, left, pad, sheet, keys = [], strings = [], picks = [], marker, peg, fov = FOV, drag = null, turn = { x: 0, y: 0 }, mouse = { x: 0 }
  let audio = null, master = null, ringing = [], live = false, song = null, demo = false, pressAt = 0
  const buffers = new Map()

  // ---- Sound ------------------------------------------------------------------------------
  /** Browsers allow sound only after a click or key, which is always how a note starts. */
  function wake() {
    if (!audio) {
      try { audio = new AudioContext() } catch { return false }
      master = audio.createGain()
      master.gain.value = .9
      master.connect(audio.destination)
      for (const [midi, url] of Object.entries(RECORDINGS[kind])) {
        fetch(url).then(answer => answer.arrayBuffer()).then(data => audio.decodeAudioData(data)).then(buffer => buffers.set(Number(midi), buffer)).catch(() => {})
      }
    }
    if (audio.state === 'suspended') audio.resume()
    return true
  }
  /** Plays a note: the nearest recording, shifted. Without it, a computed string. */
  function play(frequency, strength = .75) {
    if (!wake()) return
    const loaded = [...buffers.keys()], source = audio.createBufferSource(), gain = audio.createGain()
    if (loaded.length) {
      const midi = loaded.reduce((near, item) => Math.abs(Math.log2(frequency / noteFrequency(item))) < Math.abs(Math.log2(frequency / noteFrequency(near))) ? item : near)
      source.buffer = buffers.get(midi)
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
  /** Ends the notes that still sound and match. */
  function damp(ends) {
    for (const note of ringing.filter(ends)) {
      note.gain.gain.setTargetAtTime(0, audio.currentTime, .03)
      note.source.stop(audio.currentTime + .2)
    }
    ringing = ringing.filter(item => !ends(item))
  }

  // ---- The bench ----------------------------------------------------------------------------
  function build(kit) {
    const room = createLabRoom(kit)
    group.add(room.group)
    if (kind === 'piano') buildPiano()
    else buildGuitar()
    hand = createHand(kit.hand)
    left = createHand(kit.hand, -1)
    for (const side of [hand, left]) side.wear(true, true)
    group.add(hand.group, left.group)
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
    mesh.material = mesh.material.clone()
    mesh.userData = { kind: 'key', midi, rest: mesh.position.y, down: 0, glow: 0, color: mesh.material.color.clone() }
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
  /** Fret under a point on a string: between two fret wires, or open beyond the 12th. */
  function fretUnder(x) {
    const distance = x - NUT.x
    for (let fret = 1; fret <= 12; fret++) if (distance <= fretAt(fret)) return fret
    return 0
  }
  function pressKey(midi) {
    const mesh = keys.find(item => item.userData.midi === midi)
    if (!mesh) return
    mesh.userData.down = 1
    damp(() => true) // The key before this one is let go.
    const note = play(noteFrequency(midi))
    if (note) ringing.push({ ...note, index: midi })
    touch(mesh.getWorldPosition(spot).clone().add(new T.Vector3(0, .02, .02)))
    played(midi)
  }
  function strum(index, fret = 0, at = null) {
    const string = strings[index], frequency = frequencyOf(fretLength(fret), TUNED, STRINGS[index].mu)
    damp(item => item.index === index)
    const note = play(frequency, .7)
    if (note) ringing.push({ ...note, index })
    Object.assign(string, { amp: .004, phase: 0, age: 0, fret, rate: 5 + frequency / 45 })
    const z = NUT.z + (index - 2.5) * GAP
    if (fret) {
      marker.visible = true
      marker.position.set(NUT.x + (fretAt(fret - 1) + fretAt(fret)) / 2 + .004, NUT.y + .004, z)
      pressAt = performance.now()
    }
    touch(at ?? new T.Vector3(NUT.x + SCALE * .82, NUT.y + .015, z))
    played(STRINGS[index].midi + fret, { string: index, fret })
  }
  async function touch(at) {
    hand.goal.rest = false
    hand.pose('flat')
    hand.goal.at.copy(at)
    hand.goal.turn = [0, .1, -Math.PI / 2]
    await timeline.wait(.3)
    hand.pose('relaxed')
    hand.goal.rest = true
  }
  /** Plays the note of a song the way the student would: key or string and fret. */
  function sound(midi) {
    if (kind === 'piano') return pressKey(midi)
    const { string, fret } = guitarSpot(midi)
    strum(string, fret, new T.Vector3(NUT.x + (fret ? (fretAt(fret - 1) + fretAt(fret)) / 2 : SCALE * .82), NUT.y + .015, NUT.z + (string - 2.5) * GAP))
  }
  const where = midi => {
    if (kind === 'piano') return LETTERS[midi] ? `klavyede ${LETTERS[midi]}` : 'fareyle'
    const { string, fret } = guitarSpot(midi)
    return fret ? `${string + 1}. tel, ${fret}. perde` : `${string + 1}. tel, boş`
  }

  // ---- What the student sees ------------------------------------------------------------------
  let panel = null, recent = []
  function view(html) {
    panel?.remove()
    panel = Object.assign(document.createElement('div'), { className: 'mr-panel', innerHTML: html })
    pad.root.querySelector('[data-page="mission"] h2 + p').after(panel)
    return panel
  }
  function button(label, action, quiet = false) {
    return Object.assign(document.createElement('button'), { type: 'button', className: quiet ? 'pd-quiet' : 'pd-main', textContent: label, onclick: action })
  }
  /**
   * The sheet music: a staff with note heads, names under them; done notes green, the next one blue.
   * list holds [midi, beats]; now is the index of the next note, or -1 in free play.
   */
  function staff(list, now = -1, wrong = false) {
    const gap = 54, from = now < 0 ? Math.max(0, list.length - 12) : Math.max(0, now - 4), shown = list.slice(from, from + 13)
    const y = step => 92 - step * 6, width = Math.max(shown.length * gap + 40, 360)
    let svg = ''
    for (const step of [2, 4, 6, 8, 10]) svg += `<line x1="8" x2="${width - 8}" y1="${y(step)}" y2="${y(step)}" class="mr-line"/>`
    shown.forEach(([midi, beats], i) => {
      const at = from + i, x = 40 + i * gap, step = staffStep(midi), cy = y(step)
      const state = now < 0 ? 'free' : at < now ? 'done' : at === now ? (wrong ? 'now wrong' : 'now') : 'next'
      let note = ''
      if (state.startsWith('now')) note += `<circle cx="${x}" cy="${cy}" r="15" class="mr-halo"/>`
      for (let ledger = 0; ledger >= step; ledger -= 2) note += `<line x1="${x - 11}" x2="${x + 11}" y1="${y(ledger)}" y2="${y(ledger)}" class="mr-line"/>`
      for (let ledger = 12; ledger <= step; ledger += 2) note += `<line x1="${x - 11}" x2="${x + 11}" y1="${y(ledger)}" y2="${y(ledger)}" class="mr-line"/>`
      const up = step < 6, stem = up ? `<line x1="${x + 6.4}" x2="${x + 6.4}" y1="${cy}" y2="${cy - 32}"/>` : `<line x1="${x - 6.4}" x2="${x - 6.4}" y1="${cy}" y2="${cy + 32}"/>`
      const flag = beats < 1 ? (up ? `<path d="M${x + 6.4} ${cy - 32} q 9 8 7 20" class="mr-flag"/>` : `<path d="M${x - 6.4} ${cy + 32} q 9 -8 7 -20" class="mr-flag"/>`) : ''
      note += `<g class="mr-stem">${beats < 4 ? stem : ''}${flag}</g>`
      note += `<ellipse cx="${x}" cy="${cy}" rx="7.2" ry="5.2" transform="rotate(-20 ${x} ${cy})" class="mr-head${beats >= 2 ? ' open' : ''}"/>`
      if (beats % 1 === .5 && beats > 1) note += `<circle cx="${x + 11}" cy="${cy - (step % 2 ? 0 : 3)}" r="1.8" class="mr-dot"/>`
      if (signOf(midi)) note += `<text x="${x - 17}" y="${cy + 5}" class="mr-sign">${signOf(midi)}</text>`
      note += `<text x="${x}" y="134" class="mr-name">${nameOf(midi)}</text>`
      svg += `<g class="mr-note ${state}">${note}</g>`
    })
    sheet.hidden = false
    sheet.innerHTML = `<svg viewBox="0 0 ${width} 146" width="${width}" height="146" role="img" aria-label="Notalar">${svg}</svg>`
  }

  // ---- Free play ----------------------------------------------------------------------------
  function freePlay() {
    song = null
    demo = false
    shine(null)
    pad.stage(0)
    pad.progress(0)
    pad.mission(kind === 'piano' ? 'Piyano çal' : 'Gitar çal', kind === 'piano'
      ? 'Tuşlara tıkla ya da klavyede Q W E R T Y U I O ile beyaz, 2 3 5 6 7 9 ile siyah tuşları çal. Çaldığın notalar aşağıda portede belirir.'
      : 'Bir tele perdenin üstünden tıkla: tel orada kısalır ve ses incelir. Gövdenin üstünden tıklarsan tel boş çalar. Klavyede Z X C V B N boş telleri çalar.', 'Hazır olunca bir şarkı seç ve notaları sırayla çal.')
    pad.tasks([])
    const box = view(`<p class="mr-now"><b>–</b><span>Bir nota çal</span></p><h3>Şarkılar</h3><div class="mr-songs"></div>`)
    const stars = best()
    box.querySelector('.mr-songs').append(...SONGS.map(item => {
      const choice = button('', () => startSong(item), true)
      const got = stars[`${kind}:${item.id}`] ?? 0
      choice.className = 'mr-song'
      choice.innerHTML = `<b>${item.title}</b><span>${item.origin}</span><i aria-label="${got} yıldız">${STAR.repeat(got)}<s>${STAR.repeat(3 - got)}</s></i>`
      return choice
    }))
    recent = []
    sheet.hidden = false
    sheet.innerHTML = '<p class="mr-empty">Çaldığın notalar burada portede görünür.</p>'
  }

  // ---- Songs --------------------------------------------------------------------------------
  function startSong(item) {
    song = { item, index: 0, mistakes: 0, started: performance.now(), wrong: false }
    demo = false
    pad.stage(2)
    pad.progress(0)
    pad.mission(item.title, `${item.origin}. Mavi parlayan notayı çal; doğru çalınca sıradakine geçer.`, kind === 'piano' ? 'Sarı parlayan tuş sıradaki nota. Önce “Dinle” ile şarkıyı duyabilirsin.' : 'Sarı nokta basacağın teli ve perdeyi gösterir. Önce “Dinle” ile şarkıyı duyabilirsin.')
    pad.tasks([])
    const box = view(`<p class="mr-next"><span>Sıradaki</span><b></b><small></small></p><p class="mr-count"></p><div class="pd-row"></div>`)
    box.querySelector('.pd-row').append(button('Dinle', listen), button('Baştan', () => startSong(item), true), button('Şarkılar', freePlay, true))
    show()
  }
  /** Draws the song where it stands and makes the next key or fret shine. */
  function show(wrong = false) {
    if (!song) return
    const { item, index, mistakes } = song, midi = item.notes[index]?.[0]
    staff(item.notes, index, wrong)
    if (midi === undefined) return
    panel.querySelector('.mr-next b').textContent = fullName(midi)
    panel.querySelector('.mr-next small').textContent = where(midi)
    panel.querySelector('.mr-count').textContent = `${index}/${item.notes.length} nota · ${mistakes} yanlış`
    pad.progress(index / item.notes.length)
    shine(demo ? null : midi)
  }
  /** The key of the next note glows; on the guitar a dot sits on its fret. */
  let target = null
  function shine(midi) {
    target = midi
    if (kind === 'guitar') {
      hint.visible = midi !== null
      if (midi !== null) {
        const { string, fret } = guitarSpot(midi)
        hint.position.set(NUT.x + (fret ? (fretAt(fret - 1) + fretAt(fret)) / 2 + .004 : SCALE * .8), NUT.y + .006, NUT.z + (string - 2.5) * GAP)
      }
    }
  }
  /** Every note played comes here: in free play it is shown, in a song it is checked. */
  function played(midi, place = null) {
    const text = place ? `${fullName(midi)} · ${place.fret ? `${place.string + 1}. tel, ${place.fret}. perde` : `${place.string + 1}. tel, boş`}` : fullName(midi)
    if (!song) {
      recent = [...recent, [midi, 1]].slice(-12)
      staff(recent)
      const now = panel?.querySelector('.mr-now')
      if (now) now.innerHTML = `<b>${nameOf(midi)}</b><span>${text}</span>`
      return
    }
    if (demo) return
    const want = song.item.notes[song.index][0]
    if (midi === want) {
      song.index++
      song.wrong = false
      if (song.index === song.item.notes.length) return done()
      show()
    } else {
      song.mistakes++
      show(true)
      sfx('click')
      panel.querySelector('.mr-count').textContent = `Bu ${fullName(midi)} oldu. Sıradaki nota ${fullName(want)}: ${where(want)}.`
    }
  }
  /** Plays the song from the start with the notes lighting up; the student only listens. */
  async function listen() {
    if (!song || demo) return
    demo = true
    shine(null)
    const run = song, from = song.index
    for (const [i, [midi, beats]] of run.item.notes.entries()) {
      if (song !== run || !live) return
      staff(run.item.notes, i)
      sound(midi)
      await timeline.wait(60 / run.item.tempo * beats)
    }
    if (song !== run) return
    demo = false
    song.index = from
    show()
  }
  function done() {
    const { item, mistakes, started } = song, stars = starsFor(mistakes), seconds = Math.round((performance.now() - started) / 1000)
    const key = `${kind}:${item.id}`, saved = best()
    saved[key] = Math.max(saved[key] ?? 0, stars)
    try { localStorage.setItem(STORE, JSON.stringify(saved)) } catch {}
    shine(null)
    staff(item.notes, item.notes.length)
    pad.progress(1)
    pad.stage(3)
    pad.record(key, item.title, String(mistakes), `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`, STAR.repeat(stars))
    pad.finish()
    sfx('win')
    confetti()
    song = null
    pad.sheet(`<h2>Bravo! ${STAR.repeat(stars)}</h2><p>“${item.title}” şarkısını ${mistakes ? `${mistakes} yanlışla` : 'hiç yanlış yapmadan'} çaldın.${stars < 3 ? ' Hiç yanlışsız çalarsan üç yıldız alırsın.' : ''}</p>`, [
      ['Tekrar çal', () => { pad.closeSheet(); startSong(item) }], ['Başka şarkı', () => { pad.closeSheet(); freePlay() }], ['Deneylere dön', () => ctx.bus.emit('scene:goto', { to: 'hub' })]
    ])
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
    if (!click || pad.paused || demo) return
    const rect = ctx.renderer.domElement.getBoundingClientRect()
    pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1)
    ray.setFromCamera(pointer, ctx.camera)
    const [hit] = ray.intersectObjects(picks, false)
    if (!hit) return
    const { kind: what, midi, index } = hit.object.userData
    if (what === 'key') pressKey(midi)
    else strum(index, fretUnder(hit.point.x), hit.point)
  }
  function keydown(event) {
    if (!live || demo || event.repeat || event.ctrlKey || event.metaKey || event.altKey || pad.paused) return
    if (/TEXTAREA|INPUT|SELECT/.test(event.target.tagName) || event.target.isContentEditable || !pad.root.querySelector('.pd-sheet[hidden]')) return
    const white = WHITE_KEYS.indexOf(event.code)
    if (kind === 'piano' && white >= 0) pressKey([60, 62, 64, 65, 67, 69, 71, 72, 74][white])
    else if (kind === 'piano' && BLACK_KEYS[event.code]) pressKey(BLACK_KEYS[event.code])
    else if (kind === 'guitar' && STRING_KEYS.includes(event.code)) strum(5 - STRING_KEYS.indexOf(event.code))
  }
  function listenInput(on) {
    const canvas = ctx.renderer.domElement, change = on ? 'addEventListener' : 'removeEventListener'
    canvas[change]('pointerdown', pointerdown)
    window[change]('pointermove', pointermove)
    window[change]('pointerup', pointerup)
    window[change]('keydown', keydown)
    canvas.style.cursor = on ? 'pointer' : ''
  }

  /** Strings bend into a slow standing wave; keys go down and come back; the next key glows. */
  function vibrate(dt, time) {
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
    const pulse = .55 + .45 * Math.sin(time * 6)
    for (const mesh of keys) {
      const data = mesh.userData
      data.down = Math.max(0, data.down - dt * 5)
      mesh.position.y = data.rest - data.down * .006
      data.glow = T.MathUtils.damp(data.glow, data.midi === target ? pulse : 0, 12, dt)
      // Light alone turns an ivory key only whiter: the key itself takes the yellow.
      mesh.material.color.copy(data.color).lerp(GOLD, data.glow * .8)
      mesh.material.emissive.copy(GOLD).multiplyScalar(data.glow * (BLACK.includes(data.midi % 12) ? .5 : .15))
    }
    if (marker && performance.now() - pressAt > 600) marker.visible = false
    if (hint) hint.scale.setScalar(.85 + pulse * .35)
  }

  let hint = null
  function start() {
    pad.open()
    pad.held(null)
    hand.goal.rest = true
    turn = { x: 0, y: 0 }
    live = true
    freePlay()
  }
  function stop() {
    live = false
    song = null
    demo = false
    timeline.clear()
  }

  return {
    id: `${kind}-room`,
    async init(context) {
      ctx = context
      build(await loadKit())
      if (kind === 'guitar') {
        // Narrower than the gap between two strings and just over the top of the string's click box: a click on it plays that string.
        hint = new T.Mesh(new T.SphereGeometry(.0045, 16, 10), new T.MeshBasicMaterial({ color: GOLD, toneMapped: false }))
        hint.visible = false
        group.add(hint)
      }
      pad = createLabPad({
        stages: STAGES, theory: THEORY, columns: ['Şarkı', 'Yanlış', 'Süre', 'Yıldız'], empty: 'Henüz şarkı çalmadın. Bir şarkıyı bitirince buraya yazılır.',
        journal: { id: `${kind}-room`, title: kind === 'piano' ? 'Piyano çal' : 'Gitar çal' },
        onPause() {}, onHome: () => ctx.bus.emit('scene:goto', { to: 'hub' }), onSelect() {}, onStep() {}
      })
      sheet = Object.assign(document.createElement('section'), { className: 'mr-staff', hidden: true })
      sheet.setAttribute('aria-label', 'Notalar')
      pad.root.append(sheet)
    },
    enter() {
      ctx.scene.add(group)
      ctx.scene.background = new T.Color(0xc9ced3)
      fov = ctx.camera.fov
      ctx.camera.fov = FOV
      ctx.camera.updateProjectionMatrix()
      aim.subVectors(LOOK, EYE).normalize()
      document.exitPointerLock?.()
      listenInput(true)
      start()
    },
    update(dt) {
      const { camera } = ctx, time = performance.now() / 1000
      if (!pad.paused) {
        timeline.update(dt)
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
      vibrate(dt, time)
    },
    exit() {
      stop()
      listenInput(false)
      if (audio) damp(() => true)
      audio?.suspend()
      sheet.hidden = true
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
