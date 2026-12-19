import * as T from 'three'
import { remind } from './lesson.js'
import { ALKALI_LESSON } from './lessons.js'
import { createCan } from '../core/can.js'
import { createGear } from '../core/gear.js'
import { confetti } from '../core/confetti.js'
import { EXPERIMENTS } from '../core/contracts.js'
import { hud } from '../core/hud.js'
import { disposeTree } from '../core/room.js'
import { sfx } from '../core/sfx.js'
import { GUIDES, fold } from '../teacher/concepts.js'
import { hush, narrate } from '../core/speech.js'
import { ATOMS, createAtoms } from './atoms.js'
import { createHand } from './hand.js'
import { STOP, createTimeline, loadKit } from './kit.js'
import { createAsk } from './ask.js'
import { createLabPad } from './labpad.js'
import { SINK, createLabRoom } from './lab-room.js'
import { SLIDES, createSlides } from './slides.js'
import { DISH, METALS, createStream, createWater } from './water.js'
import { createMicroView } from './molecules.js'
import { TESTS, examSection } from './exam.js'
import { createChart3d } from './chart3d.js'
import { drawBriefing } from './briefing.js'
import { film } from './film.js'
import campus from '../assets/window-campus.webp'
import reaction from '../assets/choose-alkali.webp'

// The story of the experiment, as a call for help.
const CALL = { from: 'Okul laboratuvarı', accent: '#ff9d2e', shots: [
  { image: campus, focus: '60% 40%', text: 'Merhaba, okuldan arıyorum. Depoyu toplarken üç kavanozun etiketi düştü!' },
  { image: reaction, focus: '40% 60%', text: 'İçlerinde lityum, sodyum ve potasyum var. Üçü de suyla tepkimeye giriyor.' },
  { image: campus, focus: '30% 60%', text: 'Hangisi hangisi, bilmeden rafa koyamam. Güvenle deneyip bulur musun?' }
] }

const BENCH = DISH.y, FOV = 50, TASKS = 26, SAFE = 8 // px: a longer move of the mouse turns the view.
// Where the student stands and looks. A change of the view is a walk.
const VIEWS = {
  door: { eye: [-.3, 1.62, 3.7], look: [-.3, 1.4, -1] },
  window: { eye: [1.7, 1.66, .7], look: [3.6, 1.62, .2], fov: 50 },
  brief: { eye: [-1.05, 1.68, .2], look: [-1.35, 1.74, -2.6], fov: 42 },
  intro: { eye: [-1.1, 1.62, 1.5], look: [-1.62, 1.6, -2.5], fov: 37 },
  prep: { eye: [-1.95, 1.6, 1.4], look: [-3.5, 1.26, 1.4], fov: 54 },
  wash: { eye: [-2.74, 1.54, 1.3], look: [-3.24, 1.1, 1.3] },
  bench: { eye: [.2, 1.62, 1.02], look: [.2, 1.08, -.25], fov: 52 },
  dish: { eye: [.02, 1.48, .74], look: [.02, 1.0, -.08] },
  board: { eye: [-.75, 1.72, .9], look: [-1.5, 1.74, -2.5] },
  atoms: { eye: [.02, 1.62, 1.5], look: [.02, 1.5, -.35] }
}
const PLACE = { water: [.6, .2], indicator: [.84, .22] }, STEP = .68 // m
/** Where Can floats in every view. */
const GUIDE = { intro: [-.28, 1.3, -1.35], door: [-.28, 1.3, -1.35], prep: [-3.25, 1.42, .42], wash: [-3.25, 1.38, .1], bench: [1.08, 1.3, -1.3] }
const { damp, clamp } = T.MathUtils
const THEORY = `<h3>Alkali metaller</h3><p>Lityum, sodyum ve potasyum periyodik tablonun 1A grubundadır. Son katmanlarında yalnızca bir elektron vardır ve tepkimede onu verirler.</p><h3>Suyla tepkime</h3><p>Metal + su → baz + hidrojen gazı</p><p>2Na + 2H₂O → 2NaOH + H₂</p><h3>Fenolftalein</h3><p>Asitte ve nötr suda renksiz, bazda pembe olan bir belirteçtir.</p><h3>Neden yağda saklanır?</h3><p>Havadaki nem ve oksijenle bile tepkimeye girerler. Yağ onları korur.</p>`
const STAGES = ['Tanıtım', 'Hazırlık', 'Su', 'Lityum', 'Sodyum', 'Potasyum', 'Atomun içi', 'Evde dene']
const GUESSES = ['Lityum', 'Sodyum', 'Potasyum', 'Hepsi aynı']
const ORDER = ['lithium', 'sodium', 'potassium']
const SEEN = { lithium: 'Yavaşça köpürdü', sodium: 'Eriyip kaydı', potassium: 'Mor alevle yandı' }

/**
 * First-person chemistry laboratory: alkali metals in water.
 * @returns {import('../core/contracts.js').LabScene}
 */
export function createChemScene() {
  const waterline = new T.Plane(new T.Vector3(0, -1, 0), 9) // Cuts the water in the beaker: its surface stays level.
  const FLOOR = new T.Plane(new T.Vector3(0, 1, 0), 0), ground = new T.Vector3()
  const group = new T.Group(), timeline = createTimeline(), items = new Map()
  const ray = new T.Raycaster(), mouse = new T.Vector2(), box = new T.Box3(), spot = new T.Vector3(), eye = new T.Vector3(), look = new T.Vector3(), aim = new T.Vector3(0, 0, -1), roam = new T.Vector3()
  let micro, chart, ctx, kit, room, water, hand, left, stream, slides, floor, foot, chat, pad, can, atoms, tongs, dropper, flask, chunk, marker, arrows = []
  let view = 'bench', turn = { x: 0, y: 0 }, goal = null, hover = null, focus = -1, held = null, drag = null, done = 0, live = false, light = 1, lightGoal = 1, pulling = null, fov = 62, guess = 0, carry = null, scrub = null, rested = true, walked = 0, facing = null, arrived = null, showing = false, quiz = null, said = ''
  const times = {}
  const props = {}
  let keyHeld = false, dressed = false
  const walking = new Set()
  const key = event => {
    const down = event.type === 'keydown'
    if (event.code === 'Enter') keyHeld = down
    if (/^Key[WASD]$/.test(event.code) && !/INPUT|TEXTAREA/.test(event.target.tagName)) walking[down ? 'add' : 'delete'](event.code)
  }

  const say = (text, mood = 'happy') => {
    said = text
    return narrate(can, [{ text, mood }])
  }
  const step = () => {
    pad.progress(++done / TASKS)
    pad.tick()
  }
  /** Clickable object. lift: height of its label above its origin. */
  function item(id, name, object, lift) {
    items.set(id, { id, name, object, lift })
    group.add(object)
    return object
  }
  const places = (x, z) => [x, BENCH, z]

  function build() {
    room = createLabRoom(kit)
    water = createWater()
    group.add(room.group)
    item('dish', 'Cam kap', water.group, DISH.h + .05)
    flask = item('water', 'Saf su', kit.piece(1.15, 'beaker_med'), .2)
    flask.position.set(...places(...PLACE.water))
    const fill = new T.Mesh(new T.CylinderGeometry(.042, .042, .112, 40).translate(-.003, .06, 0), new T.MeshStandardMaterial({ color: 0x5fb9e0, transparent: true, opacity: .62, roughness: .1, depthWrite: false, side: T.DoubleSide, clippingPlanes: [waterline] }))
    fill.name = 'fill'
    fill.renderOrder = 2
    flask.add(fill)
    const bottle = item('indicator', 'Fenolftalein', kit.piece(2.1, 'bottle_dark_e'), .29)
    bottle.position.set(...places(...PLACE.indicator))
    dropper = kit.piece(2.1, 'bottle_dark_e_dropper')
    bottle.add(dropper)
    dropper.scale.setScalar(1)
    const label = (text, color) => {
      const canvas = Object.assign(document.createElement('canvas'), { width: 256, height: 160 }), pen = canvas.getContext('2d')
      pen.fillStyle = '#fbfdff'
      pen.fillRect(0, 0, 256, 160)
      pen.fillStyle = color
      pen.fillRect(0, 0, 256, 34)
      pen.fillStyle = '#14202e'
      pen.font = '700 96px Inter, sans-serif'
      pen.textAlign = 'center'
      pen.fillText(text, 128, 132)
      const map = new T.CanvasTexture(canvas)
      map.colorSpace = T.SRGBColorSpace
      return new T.Mesh(new T.CylinderGeometry(.0256, .0256, .026, 24, 1, true, -.8, 1.6), new T.MeshStandardMaterial({ map, roughness: .7 }))
    }
    ORDER.forEach((id, i) => {
      const jar = item(id, METALS[id].name, kit.piece(2.5, 'bottle_clear_a', 'bottle_content_c', 'bottle_clear_lid'), .25)
      jar.position.set(...places(.6 + i * .18, -.24 + i * .03))
      jar.rotation.y = -.35 - i * .08
      const name = label(METALS[id].symbol, '#ff9d2e')
      name.position.y = .03
      jar.add(name)
      jar.lid = jar.getObjectByName('bottle_clear_lid')
      jar.getObjectByName('bottle_content_c').material = new T.MeshPhysicalMaterial({ color: 0xe8b64c, transparent: true, opacity: .42, roughness: .1, depthWrite: false })
      for (let k = 0; k < 4; k++) {
        const piece = water.createPiece(id)
        piece.scale.setScalar(.0058)
        piece.position.set(Math.cos(k * 1.7) * .011, .008 + k % 2 * .004, Math.sin(k * 1.7) * .011)
        jar.add(piece)
      }
    })
    // Changing corner: coat on the hook, goggles and gloves beside the basin. They stay away once the student wears them.
    const gear = createGear()
    for (const [id, name, size, lift, at, spin] of [['coat', 'Önlük', 1.1, .42, [-3.4, 1.52, 1.98], -Math.PI / 2], ['goggles', 'Koruyucu gözlük', .75, .12, [-3.24, 1, .78], -Math.PI / 2 - .25], ['gloves', 'Eldiven', .8, .12, [-3.2, .985, .5], -Math.PI / 2 + .3]]) {
      const object = props[id] = new T.Group()
      for (const { mesh, show } of gear[id]) {
        mesh.position.set(...show)
        if (id === 'gloves') mesh.rotation.x = Math.PI / 2
        object.add(mesh)
      }
      object.scale.setScalar(size)
      object.position.set(...at)
      object.rotation.y = spin
      item(id, name, object, lift)
    }
    const hook = new T.Mesh(new T.TorusGeometry(.03, .006, 8, 24, 4.5), new T.MeshStandardMaterial({ color: 0x8a97a5, metalness: .9, roughness: .3 }))
    hook.position.set(-3.45, 1.88, 1.98)
    hook.rotation.y = Math.PI / 2
    group.add(hook)
    items.set('tap', { id: 'tap', name: 'Musluk', object: room.faucet, lift: .46 })
    hand = createHand(kit.hand)
    left = createHand(kit.hand, -1)
    stream = createStream()
    slides = createSlides()
    group.add(stream.mesh, left.group)
    tongs = kit.piece(1.25, 'clamp_tool')
    tongs.rotation.y = -Math.PI / 2
    tongs.position.set(0, -.006, 0)
    tongs.visible = false
    hand.root.add(tongs)
    group.add(hand.group)
    atoms = createAtoms()
    micro = createMicroView()
    group.add(micro.group)
    // The measurements also stand on the bench, like a hologram screen.
    chart = createChart3d({ title: 'Tepkime süresi', unit: 'saniye · kısa çubuk = hızlı tepkime', max: 50, bars: ORDER.map(id => ({ id, label: METALS[id].symbol, color: { lithium: 0xff5a7a, sodium: 0xffc845, potassium: 0xb07cff }[id] })) })
    chart.group.position.set(DISH.x + .3, BENCH + .07, DISH.z - .55)
    group.add(chart.group)
    group.add(atoms.group)
    for (const id of ORDER) items.set('atom-' + id, { id: 'atom-' + id, name: ATOMS[id].name + ' elektronu', object: atoms.atoms[id].root, lift: -.45, hidden: true })
    can = createCan()
    can.root.scale.setScalar(.56)
    group.add(can.root)
    marker = new T.Mesh(new T.TorusGeometry(1, .035, 8, 72).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: new T.Color(0x3aa0ff).multiplyScalar(1.6), transparent: true }))
    group.add(marker)
    foot = new T.Mesh(new T.RingGeometry(.13, .165, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .85, depthWrite: false }))
    foot.visible = false
    group.add(foot)
    // Ring on the floor: the next station.
    floor = new T.Group()
    for (const [r, thick] of [[.3, .022], [.2, .012]]) floor.add(new T.Mesh(new T.TorusGeometry(r, thick, 8, 64).rotateX(Math.PI / 2).scale(1, .3, 1), new T.MeshBasicMaterial({ color: new T.Color(0x2f9dff).multiplyScalar(1.7) })))
    floor.add(new T.Mesh(new T.CylinderGeometry(.3, .3, 1.1, 48, 1, true).translate(0, .55, 0), new T.MeshBasicMaterial({ color: 0x3aa8ff, transparent: true, opacity: .13, side: T.DoubleSide, depthWrite: false })))
    item('walk', '', floor, .45).visible = false
    // Blue arrows on the edge of the bench change the view.
    const shape = new T.Shape()
    for (const [i, [x, y]] of [[-.05, -.03], [0, .03], [.05, -.03], [.05, -.005], [0, .055], [-.05, -.005]].entries()) i ? shape.lineTo(x, y) : shape.moveTo(x, y)
    arrows = [['board', 'Periyodik tabloya bak', -.45, -.6, .5], ['bench', 'Tezgâha dön', -1.05, -.75, -2.2]].map(([to, name, x, z, spin]) => {
      const arrow = new T.Mesh(new T.ExtrudeGeometry(shape, { depth: .012, bevelSize: .003, bevelThickness: .003, bevelSegments: 2 }).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: new T.Color(0x2f8dff).multiplyScalar(1.3) }))
      arrow.rotation.y = spin
      item('go-' + to, name, arrow, .07).position.set(x, BENCH + .004, z)
      return { to, arrow }
    })
    arrows[1].arrow.position.set(-1.35, 1.12, BACK_EDGE)
    arrows[1].arrow.rotation.set(Math.PI / 2, 0, Math.PI)
  }
  const BACK_EDGE = -2.4

  /** Moves the hand; resolves on arrival. turn: [pitch, yaw, roll] on top of the natural direction of the arm. */
  async function reach(at, turnTo = [0, 0, 0], seconds = .6) {
    rested = false
    hand.goal.at.set(...at)
    hand.goal.turn = turnTo
    await timeline.wait(seconds)
  }
  const retreat = () => {
    rested = true
    hand.goal.turn = [0, .1, 0]
  }
  /** name: what the student holds. object stands upright in the hand: grip in the space of the hand, high: from its foot to the grip. */
  function hold(name, pose = name ? 'pinch' : 'relaxed', object = null, grip, high) {
    held = name
    pad.held(name)
    hand.pose(pose)
    carry = object && { object, grip, high, tilt: 0 }
    if (object) group.attach(object)
  }
  /** Waits until the student picks this object. */
  const click = id => new Promise((resolve, reject) => { goal = { id, resolve, reject } })
  function choose(id) {
    if (!id || pad.paused || !live) return
    if (id.startsWith('go-')) {
      sfx('click')
      view = id.slice(3)
      turn = { x: 0, y: 0 }
      return
    }
    if (goal?.id === id) {
      const { resolve } = goal
      goal = null
      roam.set(0, 0, 0)
      turn = { x: 0, y: 0 }
      focus = -1
      sfx('click')
      resolve()
    } else if (goal) {
      sfx('land')
      hud.toast(held ? `Elinde ${held} var. Önce onu ${items.get(goal.id).name === 'Cam kap' ? 'cam kaba götür' : 'bırak'}.` : `Önce: ${items.get(goal.id).name}`, 2.6)
    }
  }

  /** A piece of the safety gear flies to the student and stays on. */
  async function put(id, title, text) {
    pad.mission(title, text)
    await click(id)
    hush()
    const object = props[id], from = object.position.clone(), spin = object.quaternion.clone(), size = object.scale.x, { camera } = ctx
    sfx('take')
    // Goggles come to the eyes, coat and gloves down to the hands.
    const [low, near, grow] = id === 'goggles' ? [0, .1, .5] : [.34, .3, -.5]
    if (id !== 'goggles') {
      showing = true
      pad.root.classList.add('down')
      hand.goal.turn = left.goal.turn = [.34, -.05, 0]
    }
    await timeline.tween(.7, t => {
      camera.getWorldDirection(look)
      object.position.lerpVectors(from, spot.copy(camera.position).addScaledVector(look, near).setY(camera.position.y + look.y * near - low * t), t)
      if (id === 'goggles') object.quaternion.slerpQuaternions(spin, camera.quaternion, t)
      object.scale.setScalar(size * (1 + t * grow))
    })
    object.visible = false
    object.position.copy(from)
    object.quaternion.copy(spin)
    object.scale.setScalar(size)
    if (id !== 'goggles') {
      const what = id === 'coat' ? 'coat' : 'glove'
      for (const side of [hand, left]) {
        side.pose('flat')
        sfx('take')
        await timeline.tween(1.15, t => side.pull(what, t))
        side.wear(what === 'glove', true)
        side.pose('relaxed')
      }
      await timeline.wait(.35)
      showing = false
      pad.root.classList.remove('down')
      left.goal.turn = [0, 0, 0]
      retreat()
    }
    step()
  }
  /** The student walks to the next station: click on the ring or WASD. */
  async function walk(to, name, text) {
    const { eye: from } = VIEWS[to]
    pad.mission('Yürü: ' + name, text, 'Yerdeki mavi halkaya tıkla. İstersen W, A, S, D ile kendin yürü.')
    items.get('walk').name = name
    floor.position.set(from[0], .02, from[2])
    floor.visible = true
    facing = new T.Vector3(from[0], .4, from[2])
    await click('walk')
    floor.visible = false
    facing = null
    view = to
    await new Promise((resolve, reject) => { arrived = { resolve, reject } })
  }
  async function present() {
    // Labster-like opening: the view out of the window, then the mission on the wall screen.
    view = 'window'
    await stoppable(film(CALL))
    room.show(drawBriefing({ from: 'Okul laboratuvarı', title: 'Etiketsiz kavanozlar', goal: 'Depoda üç kavanozun etiketi düşmüş. Suya atarak hangisinin lityum, sodyum ve potasyum olduğunu bul.', facts: ['3 metal: Li, Na, K', 'Belirteç: fenolftalein', 'Önce güvenlik'], accent: '#ff9d2e' }))
    say(`${ctx.store.name || 'Arkadaşım'}, laboratuvara hoş geldin! Bugün önemli bir görevimiz var.`)
    await timeline.wait(2.6)
    view = 'brief'
    await timeline.wait(3.4)
    view = 'intro'
    for (const [i, { title, say: words }] of SLIDES.entries()) {
      slides.draw(i)
      room.show(slides.map)
      pad.mission(title, words)
      say(words)
      if (await stoppable(pad.choose(i < SLIDES.length - 1 ? 'Devam' : 'Anladım', ...i < SLIDES.length - 1 ? ['Tanıtımı geç'] : []))) break
    }
    step()
    room.show(null)
    say(`${ctx.store.name || 'Arkadaşım'}, bence üçü de suda aynı davranır. Atarsın, dibe batar. Bu kadar!`, 'stubborn')
    guess = await ask({ title: 'Önce tahmin et', stem: 'Hangi metal suda en şiddetli tepkimeyi verir?', options: GUESSES, open: true })
    step()
    await ask({ title: 'Neden böyle düşündün?', stem: 'Tahmininin gerekçesini seç. Deneyin sonunda ona geri döneceğiz.', options: ['Atomu daha büyük', 'Daha hafif bir metal', 'Hepsi aynı ailede', 'Emin değilim, deneyip göreceğim'], open: true })
    step()
  }
  async function wash() {
    pad.mission('Ellerini yıka', 'Musluğa tıkla.')
    await click('tap')
    view = 'wash'
    const under = new T.Vector3(SINK.x, 1.28, SINK.z), still = new T.Vector3()
    sfx('water')
    left.pose('flat')
    hand.pose('flat')
    rested = false
    scrub = { amount: 0, power: 0, phase: 0, jet: 0 }
    pad.mission('Köpürt ve ovala', 'Fareyi hızlı hızlı sağa sola oynat.', 'Klavyede Enter tuşunu basılı tut. Gerçekte bu iş en az 20 saniye sürer.')
    await new Promise((resolve, reject) => Object.assign(scrub, { resolve, reject, under, still }))
    stream.set(under, still, 1, 0)
    left.soap(0)
    hand.soap(0)
    scrub = null
    hand.pose('relaxed')
    retreat()
    view = 'prep'
    step()
  }
  /** Both hands rub under the tap. The movement of the mouse makes the foam. */
  function rub(dt) {
    const { under, still } = scrub
    if (!under) return
    scrub.power = damp(scrub.power, keyHeld ? 1 : 0, 2.5, dt)
    scrub.amount += dt * (.09 + scrub.power * .2)
    scrub.phase += dt * (2.5 + scrub.power * 13)
    const { amount, phase } = scrub, soapy = amount > .16 && amount < .74, foamy = amount < .16 ? 0 : amount < .74 ? (amount - .16) / .5 : Math.max(0, 1 - (amount - .74) / .2)
    scrub.jet = damp(scrub.jet, soapy ? 0 : 1, 7, dt)
    stream.set(under, still, 1.135, .0085 * scrub.jet)
    const slide = Math.sin(phase) * .026, round = Math.cos(phase) * .01
    hand.goal.at.set(SINK.x - .07 + slide, 1.115 + round, SINK.z - .024)
    left.goal.at.set(SINK.x - .07 - slide, 1.105 - round, SINK.z + .024)
    hand.goal.turn = [-.1, .12, -1.35]
    left.goal.turn = [-.1, .12, -1.5]
    hand.soap(foamy)
    left.soap(foamy)
    if (Math.random() < dt * 9) water.drip(SINK.x - DISH.x + (Math.random() - .5) * .12, .18, SINK.z - DISH.z + (Math.random() - .5) * .1, [.92, .97, 1], 1)
    if (Math.random() < dt * 2) sfx(soapy ? 'bubble' : 'water')
    if (amount >= 1) scrub.resolve()
  }
  async function dress() {
    await walk('prep', 'Hazırlık köşesi', 'Deneyden önce hazırlanacağız. Mavi halkaya tıkla.')
    await put('coat', 'Önlüğünü giy', 'Askıdaki beyaz önlüğe tıkla.')
    hand.wear(false, true)
    left.wear(false, true)
    await wash()
    await put('goggles', 'Gözlüğünü tak', 'Koruyucu gözlüğe tıkla.')
    pad.goggles(true)
    await put('gloves', 'Eldivenini giy', 'Son parça: mavi eldivene tıkla.')
    hand.wear(true, true)
    left.wear(true, true)
    dressed = true
    say('Hazırsın! Tezgâha geçelim.', 'happy')
  }
  async function pour() {
    pad.mission('Su kabını al', 'Saf su kabına tıkla.', 'Mavi halka, sıradaki malzemenin altında yanar.')
    await click('water')
    const [x, z] = PLACE.water, HIGH = .075, grip = new T.Vector3(-.004, -.058, .03), fill = flask.getObjectByName('fill')
    hand.pose('flat')
    const beside = [x + .06, BENCH + HIGH, z - .02]
    await reach([x + .16, BENCH + HIGH + .03, z], [0, .1, -Math.PI / 2], .5)
    await reach(beside, [0, .1, -Math.PI / 2], .4)
    hand.pose('grasp')
    await timeline.wait(.25)
    hold('saf su', 'grasp', flask, grip, HIGH)
    await reach([x + .02, BENCH + .3, z - .02], [0, .1, -Math.PI / 2], .5)
    step()
    pad.mission('Suyu dök', 'Şimdi cam kaba tıkla.')
    await click('dish')
    view = 'dish'
    const over = [DISH.x + .2, BENCH + .33, DISH.z + .0], lip = new T.Vector3(), push = new T.Vector3(-.28, -.05, 0)
    await reach(over, [0, .1, -Math.PI / 2], .8)
    // The beaker tips until the water reaches the lip; then the angle decides how much is left.
    const tip = tilt => {
      carry.tilt = tilt
      hand.goal.turn = [0, .1, -Math.PI / 2 + tilt]
    }
    await timeline.tween(.7, t => tip(t * .62))
    sfx('pour')
    await timeline.tween(3, t => {
      tip(.62 + t * 1.05)
      lip.set(-.052, .139, 0).applyQuaternion(flask.quaternion).add(flask.position)
      const flow = Math.min(1, t * 8, (1 - t) * 6), surface = BENCH + .011 + .105 * water.level
      stream.set(lip, push, surface, .011 * flow, Math.min(1, t * 9))
      const fall = Math.sqrt(Math.max(0, (lip.y - surface) / 4.9))
      if (t > .1 && t < .95) water.splash(lip.x + push.x * fall - DISH.x, lip.z - DISH.z)
      water.level = clamp((t - .08) / .86, 0, 1)
    }, t => t)
    stream.set(lip, push, 0, 0)
    fill.visible = false
    await timeline.tween(.5, t => tip(1.67 * (1 - t)))
    view = 'bench'
    await reach([x + .02, BENCH + .2, z - .02], [0, .1, -Math.PI / 2], .7)
    await reach(beside, [0, .1, -Math.PI / 2], .4)
    hold(null, 'flat')
    flask.position.set(x, BENCH, z)
    flask.rotation.set(0, 0, 0)
    await reach([x + .16, BENCH + HIGH + .05, z], [0, .1, -Math.PI / 2], .35)
    hand.pose('relaxed')
    retreat()
    step()
  }
  async function indicate() {
    pad.mission('Belirteç ekle', 'Fenolftalein şişesinden damlalığı al.', 'Koyu cam şişe, su kabının yanında.')
    await click('indicator')
    const bottle = items.get('indicator').object, { x, z } = bottle.position, TOP = .225
    await reach([x, BENCH + TOP + .07, z + .01], [-.25, 0, 0], .6)
    await reach([x, BENCH + TOP, z], [-.25, 0, 0], .3)
    hold('damlalık', 'pinch', dropper, new T.Vector3(), TOP)
    await reach([x - .04, BENCH + .42, z], [-.15, 0, 0], .6)
    step()
    pad.mission('Üç damla damlat', 'Cam kaba tıkla.')
    await click('dish')
    view = 'dish'
    await reach([DISH.x, BENCH + .42, DISH.z + .03], [-.15, 0, 0], .8)
    for (let i = 0; i < 3; i++) {
      // Each drop lands a little apart, like a real hand.
      await Promise.race([water.drop(.01 * (i - 1), DISH.h + .1, .03 + .008 * (i % 2)), timeline.wait(1.4)])
      sfx('bubble')
      await timeline.wait(.3)
    }
    view = 'bench'
    await reach([x, BENCH + .4, z], [-.15, 0, 0], .7)
    await reach([x, BENCH + TOP, z], [-.25, 0, 0], .4)
    home()
    hold(null)
    retreat()
    step()
  }
  /** The dropper back in its bottle. */
  function home() {
    carry = null
    items.get('indicator').object.add(dropper)
    dropper.position.set(0, 0, 0)
    dropper.rotation.set(0, 0, 0)
    dropper.scale.setScalar(1)
  }
  async function drop(id) {
    const metal = METALS[id], jar = items.get(id).object
    pad.mission(`${metal.name} parçası al`, `${metal.symbol} etiketli kavanoza tıkla. Maşayla küçük bir parça alacaksın.`, 'Kavanozlar sağda. Metaller yağın içinde bekliyor.')
    await click(id)
    tongs.visible = true
    hand.pose('pinch')
    const lid = jar.lid
    await timeline.tween(.4, t => { lid.position.set(.05 * t, .02 * Math.sin(t * Math.PI), .03 * t) })
    await timeline.tween(.3, t => { lid.position.y = -.054 * t })
    await reach([jar.position.x, BENCH + .34, jar.position.z + .08], [-.95, 0, 0], .7)
    chunk = water.createPiece(id)
    chunk.scale.setScalar(.0165)
    chunk.position.set(0, -.008, -.168)
    hand.root.add(chunk)
    hold(metal.name.toLocaleLowerCase('tr') + ' parçası')
    sfx('take')
    await reach([.44, 1.22, .22], [-.1, .2, 0], .6)
    timeline.tween(.5, t => lid.position.set(.05 * (1 - t), -.054 * (1 - t), .03 * (1 - t)))
    step()
    pad.mission('Suya bırak', `Cam kaba tıkla ve ${metal.name.toLocaleLowerCase('tr')} parçasını bırak. Dikkatle izle.`)
    await click('dish')
    view = 'dish'
    turn = { x: 0, y: 0 }
    await reach([DISH.x + .02, BENCH + .26, DISH.z + .19], [-.35, .05, 0], .8)
    if (metal.burns) lightGoal = .3
    const reaction = water.react(id, chunk, seconds => pad.record(id, metal.name, `${seconds.toLocaleString('tr-TR', { maximumFractionDigits: 0 })} s`, '…'))
    chunk.scale.setScalar(.0165)
    hold(null)
    retreat()
    sfx('fizz', metal.show)
    const speed = metal.seconds / metal.show
    pad.mission('Gözlemle', speed > 1.2 ? `Tepkime ${speed.toLocaleString('tr-TR', { maximumFractionDigits: 0 })} kat hızlı gösteriliyor. Süre Veri sekmesine yazılıyor.` : 'Gerçek hızda izliyorsun. Süre Veri sekmesine yazılıyor.')
    if (id === 'lithium') say('Köpürüyor… ama batmadı! Yüzüyor!', 'surprised')
    if (id === 'sodium') say('Vay, eridi ve top oldu! Suyun üstünde kayıyor.', 'surprised')
    if (id === 'potassium') say('Mor alev! Suyun içinde yanıyor!', 'surprised')
    // What the atoms do, over the dish; the same picture for every alkali metal.
    micro.play('alkali', new T.Vector3(DISH.x - .42, BENCH + .26, DISH.z + .1), new T.Vector3(0, BENCH, 0), .8, `2${metal.symbol} + 2H₂O → 2${metal.symbol}⁺ + 2OH⁻ + H₂↑`)
    await reaction
    if (metal.burns) sfx('pop')
    times[id] = metal.seconds
    chart.set(id, metal.seconds)
    pad.record(id, metal.name, `${metal.seconds} s`, SEEN[id])
    await timeline.wait(1.3)
    tongs.visible = false
    micro.hide()
    lightGoal = 1
    step()
  }
  async function refresh() {
    pad.mission('Su yenileniyor', 'Her metali temiz suda dene. Karşılaştırma böyle adil olur.')
    sfx('water')
    water.clean()
    await timeline.wait(1.6)
    view = 'bench'
  }
  /** A wrong answer is not the end: Can sums the idea up and the student tries again. */
  async function ask(question) {
    quiz = question
    try {
      // Shuffle the options so the right one is not always first; the answer comes back in the original order.
      const shuffle = !question.open && question.correct === 0 && Array.isArray(question.why)
      const order = question.options.map((_, i) => i)
      if (shuffle) for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]] }
      const answer = await stoppable(pad.ask({
        ...question, options: order.map(i => question.options[i]), why: Array.isArray(question.why) ? order.map(i => question.why[i]) : question.why, correct: order.indexOf(question.correct ?? 0),
        onWrong: () => question.recap && remind(ALKALI_LESSON, say)(question.recap)
      }))
      return order[answer]
    } finally { quiz = null }
  }
  /** The tablet waits for a button; leaving the laboratory ends that wait too. */
  let cancel = null
  const stoppable = promise => new Promise((resolve, reject) => {
    cancel = reject
    promise.then(resolve)
  })

  async function pluck() {
    view = 'atoms'
    turn = { x: 0, y: 0 }
    lightGoal = .22
    atoms.reset()
    atoms.group.visible = true
    for (const id of ORDER) items.get('atom-' + id).hidden = false
    say('Atomların içine giriyoruz! Altın rengi olan en dıştaki elektron.', 'happy')
    for (const id of ORDER) {
      const { name, energy } = ATOMS[id]
      pad.mission('Elektronu kopar', `${name} atomunun altın rengi elektronuna basılı tut. Ne kadar direniyor?`, 'Klavyede Enter tuşunu basılı tut. Erken bırakırsan çekirdek elektronu geri çeker.')
      await click('atom-' + id)
      const atom = atoms.atoms[id]
      // Let go too early and the nucleus pulls the electron back.
      await new Promise((resolve, reject) => { pulling = { atom, seconds: ATOMS[id].hold, resolve, reject } })
      sfx('release')
      atom.gone = .001
      pulling = null
      pad.record('e-' + id, name, `${energy} kJ/mol`, 'Elektronu koparma enerjisi')
      step()
      await timeline.wait(.7)
    }
  }

  async function lesson() {
    const stage = (index, ...list) => {
      pad.stage(index)
      pad.tasks(list)
    }
    pad.progress(0)
    stage(0, 'Deneyi tanı', 'Tahmin et', 'Nedenini söyle')
    await present()
    stage(1, 'Önlüğünü giy', 'Ellerini yıka', 'Gözlüğünü tak', 'Eldivenini giy')
    if (dressed) done += 4
    else await dress()
    await walk('bench', 'Deney tezgâhı', 'Her şey hazır. Mavi halkaya tıkla ve tezgâha geç.')
    stage(2, 'Su kabını al', 'Suyu dök', 'Belirteci al', 'Üç damla damlat')
    await pour()
    await indicate()
    stage(3, 'Lityum parçası al', 'Suya bırak ve izle', 'Rengi açıkla', 'Neden batmadı?')
    await drop('lithium')
    await ask({
      recap: 'Asit H⁺, baz OH⁻ verir. Metal sudan hidrojeni koparınca geriye OH⁻ kalır.', title: 'Ne oldu?', stem: 'Lityumun geçtiği yerlerde su pembe oldu. Bu ne anlatır?', options: ['Suda asit oluştu', 'Suda baz oluştu', 'Lityum pembe bir metaldir'], correct: 1,
      why: ['Fenolftalein asitte renksiz kalır.', 'Doğru. Fenolftalein bazda pembeleşir: suda lityum hidroksit oluştu.', 'Kavanoza bak: lityum gri renkli.']
    })
    step()
    await ask({
      recap: 'Yüzmek yoğunluk işidir. Sudan az yoğun olan yüzer, çok yoğun olan batar.', title: 'Neden batmadı?', stem: 'Can “dibe batar” demişti. Lityum neden suyun üstünde kaldı?', options: ['Yoğunluğu sudan az', 'Suyla hiç karışmadığı için', 'Metaller hep yüzer'], correct: 0,
      why: ['Doğru. Lityumun yoğunluğu 0,53 g/cm³, suyunki 1 g/cm³.', 'Karışmayan şeyler de batabilir: taş gibi.', 'Demir bir çiviyi düşün: batar.']
    })
    step()
    stage(4, 'Sodyum parçası al', 'Suya bırak ve izle', 'Gazı bul', 'Nasıl kaydı?')
    await refresh()
    await drop('sodium')
    await ask({
      recap: 'Gaz, tepkimeye giren maddelerden gelir. Suda yalnız hidrojen ve oksijen var; karbon yoksa karbondioksit çıkamaz.', title: 'Hangi gaz?', stem: 'Metal suyla tepkimeye girince çıkan kabarcıklar hangi gazdır?', options: ['Oksijen', 'Karbondioksit', 'Hidrojen'], correct: 2,
      why: ['Denkleme bak: 2Na + 2H₂O → 2NaOH + …', 'Ortamda karbon yok.', 'Doğru. Metal, sudaki hidrojeni açığa çıkarır.']
    })
    step()
    await ask({
      recap: 'Bir cisim ancak bir kuvvet onu iterse hızlanır. Metalin altından ne çıkıyordu?', title: 'Nasıl kaydı?', stem: 'Sodyuma kimse dokunmadı. Suyun üstünde nasıl hareket etti?', options: ['Çıkan gaz onu itti', 'Kabın camı onu çekti', 'Su akıyordu'], correct: 0,
      why: ['Doğru. Altından çıkan hidrojen onu iter. Tepkimenin ısısı da sodyumu eritip top yapar.', 'Cam metali çekmez.', 'Su duruyordu, kabı kimse oynatmadı.']
    })
    step()
    stage(5, 'Potasyum parçası al', 'Suya bırak ve izle')
    await refresh()
    await drop('potassium')
    view = 'bench'
    say(guess === 2 ? 'Bunu bilmiştin! Ama neden potasyum bu kadar öfkeli?' : 'Bunu beklemiyorduk! Neden potasyum bu kadar öfkeli?', 'thinking')
    await timeline.wait(1.4)
    stage(6, 'Lityumun elektronu', 'Sodyumun elektronu', 'Potasyumun elektronu', 'Nedenini bul')
    await pluck()
    await ask({
      recap: 'Çekirdek artı, elektron eksi yüklüdür. Aradaki uzaklık artınca çekim zayıflar.', title: 'Neden?', stem: 'Potasyumun elektronu neden en kolay koptu?', options: ['Çekirdekten en uzakta olduğu için', 'Potasyum en hafif atom olduğu için', 'Potasyumda hiç proton olmadığı için'], correct: 0,
      why: ['Doğru. Atom büyüdükçe son elektron çekirdekten uzaklaşır ve daha zayıf tutulur.', 'Tam tersi: üçünün en ağırı potasyum.', 'Potasyumun çekirdeğinde 19 proton var.']
    })
    await examSection(pad, ask, TESTS.alkali, say)
    step()
    stage(7, 'Evde dene')
    await stoppable(pad.home({
      title: 'Evde dene: mor lahana belirteci', safe: 'Bir yetişkinle yap. Metalleri evde asla deneme.',
      steps: ['Mor lahanayı doğra, bir yetişkin üzerine sıcak su döksün. 10 dakika bekletip süz.', 'Mor suyu iki bardağa paylaştır.', 'Birine sirke, ötekine bir kaşık karbonat ekle.'],
      ask: 'Hangi bardak ne renk oldu? Fenolftaleine benziyor mu, neden?'
    }))
    step()
    finish()
  }
  function finish() {
    const { bus } = ctx, result = {
      experimentId: EXPERIMENTS.alkali, planet: 'earth', g: 9.81,
      measurements: { lithiumTime: times.lithium, sodiumTime: times.sodium, potassiumTime: times.potassium },
      graphData: ORDER.map((id, i) => ({ x: i + 1, y: times[id], label: METALS[id].name }))
    }
    pad.progress(1)
    pad.stage(STAGES.length)
    confetti()
    sfx('win')
    say('Demek metaller aynı değilmiş! Elektron uzaklaştıkça daha kolay kopuyor.', 'convinced')
    bus.emit('experiment:done', { experimentId: EXPERIMENTS.alkali })
    const teacher = GUIDES[EXPERIMENTS.alkali]
    pad.finish()
    pad.sheet(`<h2>Kanıtladın! Puanın %${pad.score}</h2><p>Lityumdan potasyuma inildikçe atom büyür, son elektron kolay kopar ve tepkime şiddetlenir. Tahminin “${GUESSES[guess]}” idi${guess === 2 ? ', kanıtladın' : '; deney onu değiştirdi'}. Süren ${pad.time}.</p>${pad.table}`, [
      ...teacher ? [["Can'ı ikna et", () => { pad.closeSheet(); bus.emit('teacher:open', { experimentId: EXPERIMENTS.alkali, result }) }]] : [],
      ['Deneylere dön', () => bus.emit('scene:goto', { to: 'hub' })],
      ['Tekrar yap', start]
    ])
  }
  function stop() {
    micro?.hide()
    chart?.reset()
    live = false
    goal?.reject(STOP)
    for (const waiting of [pulling, arrived, scrub]) waiting?.reject?.(STOP)
    goal = pulling = arrived = scrub = carry = facing = null
    cancel?.(STOP)
    cancel = null
    timeline.clear()
    water.stop()
    if (chunk) chunk.removeFromParent()
    hush()
  }
  function start() {
    stop()
    water.reset()
    done = 0
    view = 'intro'
    roam.set(0, 0, 0)
    turn = { x: 0, y: 0 }
    light = lightGoal = 1
    stream.set(spot, spot, 0, 0)
    floor.visible = false
    room.show(null)
    left.soap(0)
    hand.soap(0)
    flask.position.set(...places(...PLACE.water))
    flask.rotation.set(0, 0, 0)
    flask.getObjectByName('fill').visible = true
    home()
    for (const id of ORDER) {
      items.get(id).object.lid.position.set(0, 0, 0)
      items.get('atom-' + id).hidden = true
    }
    atoms.group.visible = tongs.visible = false
    for (const side of [hand, left]) side.wear(dressed, dressed)
    for (const object of Object.values(props)) object.visible = !dressed
    pad.open()
    chat.reset()
    showing = false
    quiz = null
    pad.goggles(false)
    pad.stage(0)
    hold(null)
    retreat()
    live = true
    lesson().catch(error => { if (error !== STOP) throw error })
  }

  /** Spoken or written orders. Returns Can's reaction, or null when the words are a question for him. */
  function command(text) {
    const words = fold(text), has = pattern => pattern.test(words), options = pad.root.querySelectorAll('.pd-options button:not(:disabled)')
    if (text.includes('?') || has(/ (neden|niye|nasil|nedir|ne demek|hangi|acaba|mi|mu) /)) return null
    if (options.length) {
      const pick = [/ (a|birinci|bir|ilk) /, / (b|ikinci|iki) /, / (c|ucuncu|uc) /, / (d|dorduncu|dort) /].findIndex(has)
      const named = [...options].find(option => words.includes(fold(option.lastChild.textContent)))
      const option = named ?? (pick >= 0 && words.trim().split(' ').length < 4 ? options[pick] : null)
      if (!option) return null
      option.click()
      return 'Seçtim.'
    }
    if (has(/ (duraklat|mola|dur) /)) {
      pad.root.querySelector('.pd-stop').click()
      return 'Mola. Hazır olunca “Devam et” düğmesine bas.'
    }
    if (has(/ (ipucu|yardim|simdi ne yap\w*) /)) return pad.root.querySelector('.pd-page h2 + p')?.textContent ?? null
    if (has(/ tekrar (anlat|soyle)/) && said) {
      say(said)
      return said
    }
    const button = pad.root.querySelector('.pd-row .pd-main, .pd-sheet:not([hidden]) .pd-main')
    if (button && has(/ (devam|tamam|anladim|gec|ileri|basla\w*|hazirim) /)) {
      button.click()
      return 'Devam!'
    }
    if (!goal || !has(/ (al|alalim|giy\w*|tak\w*|dok\w*|doldur\w*|damlat\w*|birak\w*|at|atalim|yuru\w*|git\w*|gidelim|yika\w*|ac|don|devam|hadi|basla\w*|kopar\w*|cek) /)) return null
    const named = [...items.values()].find(({ id, name }) => name && id !== goal.id && !id.startsWith('go-') && usable().some(item => item.id === id) && words.includes(fold(name).trimEnd()))
    if (goal.id.startsWith('atom-')) return 'Elektronu senin çekmen gerek: tut ve çekirdekten uzaklaştır.'
    choose((named ?? goal).id)
    return named ? `Sıra onda değil. Önce: ${items.get(goal.id).name}.` : 'Tamam, yapıyorum.'
  }

  // The mouse: a short press selects, a longer move turns the view.
  const pointer = event => mouse.set(event.clientX / innerWidth * 2 - 1, 1 - event.clientY / innerHeight * 2)
  const usable = () => [...items.values()].filter(({ id, hidden, object }) => !hidden && object.visible && id !== 'go-' + view && (atoms.group.visible ? id.startsWith('atom-') : true) && (view === 'board' ? id.startsWith('go-') : true) && (id !== 'go-bench' || view === 'board') && (id !== 'tap' || !dressed) && (id !== 'go-board' || view === 'bench'))
  function under() {
    ray.setFromCamera(mouse, ctx.camera)
    let best = null, near = Infinity
    for (const entry of usable()) {
      box.setFromObject(entry.object).expandByScalar(.012)
      const hit = ray.ray.intersectBox(box, spot)
      // The bowl is wide: things in front of it or behind it win.
      const distance = hit ? hit.distanceTo(ctx.camera.position) + (entry.id === 'dish' ? .25 : 0) : Infinity
      if (distance < near) [best, near] = [entry, distance]
    }
    return best
  }
  /** Where the mouse points at the floor the student can walk on; the result is in ground. */
  function onFloor() {
    if (scrub || pad.paused || atoms.group.visible || view === 'dish' || view === 'wash') return false
    ray.setFromCamera(mouse, ctx.camera)
    return Boolean(ray.ray.intersectPlane(FLOOR, ground)) && Math.abs(ground.x) < 2.75 && ground.z > .74 && ground.z < 4
  }
  function wheel(event) {
    if (scrub || pad.paused || atoms.group.visible) return
    look.copy(aim).setY(0).normalize()
    roam.addScaledVector(look, clamp(-event.deltaY * .0022, -.35, .35))
  }
  function pointerdown(event) {
    pointer(event)
    drag = { x: event.clientX, y: event.clientY, far: 0 }
    const electron = atoms.group.visible && under()
    if (electron && !pulling) choose(electron.id)
    drag.electron = Boolean(electron)
  }
  function pointermove(event) {
    if (scrub) scrub.power = Math.min(1, scrub.power + Math.hypot(event.movementX, event.movementY) / 500)
    pointer(event)
    if (!drag) return
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y
    drag.far += Math.hypot(dx, dy)
    drag.x = event.clientX
    drag.y = event.clientY
    if (drag.far < SAFE || pad.paused || drag.electron) return
    turn.x = clamp(turn.x + dx * .0044, -2.8, 2.8)
    turn.y = clamp(turn.y + dy * .0036, -.6, .6)
  }
  function pointerup(event) {
    if (!drag) return
    const { far, electron } = drag
    drag = null
    pointer(event)
    if (far >= SAFE || electron) return
    const found = under()
    if (found) choose(found.id)
    else if (onFloor()) {
      const [x, , z] = VIEWS[view].eye
      roam.set(ground.x - x, 0, ground.z - z)
    }
  }
  function listen(on) {
    const canvas = ctx.renderer.domElement, change = on ? 'addEventListener' : 'removeEventListener'
    canvas[change]('pointerdown', pointerdown)
    canvas[change]('wheel', wheel, { passive: true })
    window[change]('pointermove', pointermove)
    window[change]('pointerup', pointerup)
    window[change]('keydown', key)
    window[change]('keyup', key)
    if (!on) canvas.style.cursor = ''
  }
  function label(entry) {
    if (!entry || pad.paused || !live || (!goal && !entry.id.startsWith('go-'))) return pad.tag(null)
    const at = entry.id.startsWith('atom-') ? spot.copy(atoms.electronAt(entry.id.slice(5))).setY(spot.y + .05) : entry.object.getWorldPosition(spot).setY(spot.y + entry.lift)
    at.project(ctx.camera)
    if (at.z > 1) return pad.tag(null)
    pad.tag(entry.name, (at.x + 1) / 2 * innerWidth, (1 - at.y) / 2 * innerHeight, goal?.id === entry.id)
  }

  return {
    id: 'chem-lab',
    async init(context) {
      ctx = context
      kit = await loadKit()
      pad = createLabPad({
        journal: { id: 'chem-lab', title: 'Suya atılan metaller' },
        stages: STAGES, theory: THEORY, onPause: value => { if (value) hush() }, onHome: () => ctx.bus.emit('scene:goto', { to: 'hub' }),
        onSelect: () => choose(usable()[focus]?.id ?? goal?.id),
        onStep(by) {
          const list = usable()
          focus = ((focus < 0 ? (by > 0 ? -1 : 0) : focus) + by + list.length) % list.length
        }
      })
      chat = createAsk({
        root: pad.root, command, quiet: hush, say: text => say(text, 'thinking'),
        context: () => ({ step: pad.root.querySelector('.pd-page h2')?.textContent ?? '', quiz })
      })
      build()
    },
    enter() {
      ctx.scene.add(group)
      ctx.scene.background = new T.Color(0xc9ced3)
      fov = ctx.camera.fov
      ctx.camera.fov = FOV
      ctx.camera.updateProjectionMatrix()
      eye.set(...VIEWS.door.eye)
      aim.set(0, -.05, -1).normalize()
      ctx.renderer.localClippingEnabled = true
      document.exitPointerLock?.()
      listen(true)
      start()
    },
    update(dt) {
      const { camera } = ctx
      micro.update(dt, camera)
      chart.update(dt, camera)
      if (!pad.paused) {
        if (!chat.talking) timeline.update(dt)
        water.update(dt)
        stream.update(dt)
        chat.update()
        if (scrub) rub(dt)
        atoms.update(dt)
        if (pulling) {
          const { atom, seconds, resolve } = pulling
          atom.pull = clamp(atom.pull + (drag?.electron || keyHeld ? dt / seconds : -dt * 2), .001, 1)
          if (atom.pull === 1) {
            pulling = null
            resolve()
          }
        }
        if (live && !document.querySelector('dialog:modal')) pad.update(dt)
      }
      for (const { to, arrow } of arrows) arrow.visible = live && (to === 'board' ? view === 'bench' && !held : view === 'board')
      light = damp(light, lightGoal, 3, dt)
      room.light = light
      ctx.scene.environmentIntensity = .35 * light
      // Camera: the student walks to the chosen view. Dragging turns the head, WASD walks freely.
      const { eye: from, look: to, fov: wide = FOV } = VIEWS[view], time = performance.now() / 1000
      const way = { x: walking.has('KeyD') - walking.has('KeyA'), z: walking.has('KeyW') - walking.has('KeyS') }
      if ((way.x || way.z) && !pad.paused && !scrub && !atoms.group.visible) {
        look.copy(aim).setY(0).normalize()
        roam.addScaledVector(look, way.z * 1.7 * dt).addScaledVector(spot.set(-look.z, 0, look.x), way.x * 1.7 * dt)
      }
      if (roam.lengthSq()) {
        roam.x = clamp(from[0] + roam.x, -2.75, 2.75) - from[0]
        roam.z = clamp(from[2] + roam.z, .74, 4) - from[2]
      }
      spot.set(from[0] + mouse.x * .03, from[1] + mouse.y * .015, from[2]).add(roam).sub(eye)
      const far = spot.length(), pace = Math.min(far * 3.4, 1.75)
      if (far > .0001) eye.addScaledVector(spot, pace * dt / far)
      const before = walked
      if (pace > .35) walked += pace * dt
      if (Math.floor(walked / STEP) > Math.floor(before / STEP)) sfx('step')
      if (arrived && far < .12) {
        const { resolve } = arrived
        arrived = null
        resolve()
      }
      if (goal?.id === 'walk' && roam.lengthSq() > .04 && Math.hypot(eye.x - floor.position.x, eye.z - floor.position.z) < .5) choose('walk')
      if (facing) look.subVectors(facing, eye)
      else look.set(...to).sub(spot.set(...from))
      look.normalize().applyAxisAngle(T.Object3D.DEFAULT_UP, turn.x)
      look.y += Math.tan(turn.y) * Math.hypot(look.x, look.z)
      aim.lerp(look.normalize(), 1 - Math.exp(-(drag ? 16 : 3.6) * dt)).normalize()
      camera.position.copy(eye)
      camera.position.y += Math.sin(walked / STEP * Math.PI * 2) * .013 * Math.min(1, pace)
      camera.up.set(0, 1, 0)
      camera.lookAt(look.copy(camera.position).add(aim))
      if (Math.abs(camera.fov - wide) > .05) {
        camera.fov = damp(camera.fov, wide, 3, dt)
        camera.updateProjectionMatrix()
      }
      camera.updateMatrixWorld()
      // A hand without work hangs at the side of the view and breathes.
      const away = ['board', 'atoms', 'intro', 'door'].includes(view) ? .5 : 0, breath = Math.sin(time * 1.4) * .004 + Math.sin(walked / STEP * Math.PI) * .012
      if (showing) {
        hand.goal.at.set(.12, -.05, -.5).applyMatrix4(camera.matrixWorld)
        left.goal.at.set(-.12, -.07, -.5).applyMatrix4(camera.matrixWorld)
      } else if (rested) hand.goal.at.set(.27, -.27 - away + breath, -.56).applyMatrix4(camera.matrixWorld)
      if (!scrub && !showing) left.goal.at.set(-.3, -.75, -.4).applyMatrix4(camera.matrixWorld)
      hand.update(dt, camera)
      left.update(dt, camera)
      if (carry) {
        const { object, grip, high, tilt } = carry
        object.rotation.set(0, 0, tilt)
        object.position.copy(hand.root.localToWorld(spot.copy(grip))).sub(look.set(0, high, 0).applyQuaternion(object.quaternion))
      }
      // The level of the water in the beaker: at rest a line on the glass, tipped the height of the lip.
      waterline.constant = Math.min(flask.position.y + .115, spot.set(-.052, .139, 0).applyQuaternion(flask.quaternion).add(flask.position).y)
      can.root.visible = view !== 'atoms'
      const seat = GUIDE[view] ?? GUIDE.bench
      can.root.position.lerp(spot.set(seat[0], seat[1] + Math.sin(time) * .01, seat[2]), 1 - Math.exp(-2.4 * dt))
      can.update(dt, camera.position)

      hover = drag?.far >= SAFE || pad.root.querySelector(':hover') ? null : under()
      if (hover) focus = -1
      // The ring under the mouse shows where a click leads.
      foot.visible = !hover && !drag && !pad.root.querySelector(':hover') && onFloor()
      if (foot.visible) foot.position.set(ground.x, .015, ground.z)
      ctx.renderer.domElement.style.cursor = hover || foot.visible ? 'pointer' : 'grab'
      const target = goal && items.get(goal.id)
      label(hover ?? usable()[focus] ?? target)
      marker.visible = Boolean(target) && !/^(atom-|walk|tap|coat|gog|glo)/.test(goal.id)
      if (marker.visible) {
        const size = goal.id === 'dish' ? DISH.r + .045 : .085
        marker.position.set(target.object.position.x, BENCH + (goal.id === 'dish' ? .012 : .008), target.object.position.z)
        marker.scale.setScalar(size * (1 + Math.sin(time * 4) * .05))
        marker.material.opacity = .65 + Math.sin(time * 4) * .3
      }
    },
    exit() {
      stop()
      listen(false)
      pad.close()
      ctx.camera.fov = fov
      ctx.camera.updateProjectionMatrix()
      ctx.scene.environmentIntensity = .35
      group.removeFromParent()
    },
    dispose() {
      pad.dispose()
      disposeTree(group)
    }
  }
}
