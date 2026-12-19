import * as T from 'three'
import { createCan } from '../core/can.js'
import { createGear } from '../core/gear.js'
import { confetti } from '../core/confetti.js'
import { EXPERIMENTS } from '../core/contracts.js'
import { hud } from '../core/hud.js'
import { disposeTree } from '../core/room.js'
import { sfx } from '../core/sfx.js'
import { hush, narrate } from '../core/speech.js'
import { GUIDES } from '../teacher/concepts.js'
import { ATOMS, createAtoms } from './atoms.js'
import { createHand } from './hand.js'
import { STOP, createTimeline, loadKit } from './kit.js'
import { createLabPad } from './labpad.js'
import { createLabRoom } from './lab-room.js'
import { DISH, METALS, createWater } from './water.js'

const BENCH = DISH.y, FOV = 50, TASKS = 21, SAFE = 8 // px: a longer move of the mouse turns the view.
const VIEWS = {
  bench: { eye: [.04, 1.64, 1.3], look: [.04, 1.13, -.3] },
  dish: { eye: [-.02, 1.5, .78], look: [-.0, 1.02, -.08] },
  sink: { eye: [-.95, 1.55, -1.15], look: [-.95, 1.06, -2.3] },
  board: { eye: [-.75, 1.72, .35], look: [-1.6, 1.74, -2.5] },
  atoms: { eye: [.02, 1.62, 1.5], look: [.02, 1.5, -.35] }
}
const REST = { at: [.6, 1.13, .5], turn: [-.12, .45, .1] }
const { damp, clamp } = T.MathUtils
const THEORY = `<h3>Alkali metaller</h3><p>Lityum, sodyum ve potasyum periyodik tablonun 1A grubundadır. Son katmanlarında yalnızca bir elektron vardır ve tepkimede onu verirler.</p><h3>Suyla tepkime</h3><p>Metal + su → baz + hidrojen gazı</p><p>2Na + 2H₂O → 2NaOH + H₂</p><h3>Fenolftalein</h3><p>Asitte ve nötr suda renksiz, bazda pembe olan bir belirteçtir.</p><h3>Neden yağda saklanır?</h3><p>Havadaki nem ve oksijenle bile tepkimeye girerler. Yağ onları korur.</p>`
const STAGES = ['Hazırlık', 'Su ve belirteç', 'Lityum', 'Sodyum', 'Potasyum', 'Atomun içi']
const ORDER = ['lithium', 'sodium', 'potassium']
const SEEN = { lithium: 'Yavaşça köpürdü', sodium: 'Eriyip kaydı', potassium: 'Mor alevle yandı' }

/**
 * First-person chemistry laboratory: alkali metals in water.
 * @returns {import('../core/contracts.js').LabScene}
 */
export function createChemScene() {
  const group = new T.Group(), timeline = createTimeline(), items = new Map()
  const ray = new T.Raycaster(), mouse = new T.Vector2(), box = new T.Box3(), spot = new T.Vector3(), eye = new T.Vector3(), look = new T.Vector3(), aim = new T.Vector3()
  let ctx, kit, room, water, hand, pad, can, atoms, tongs, dropper, flask, chunk, marker, arrows = []
  let view = 'bench', turn = { x: 0, y: 0 }, goal = null, hover = null, focus = -1, held = null, drag = null, done = 0, live = false, light = 1, lightGoal = 1, pulling = null, fov = 62, guess = 0
  const handGoal = { at: new T.Vector3(...REST.at), turn: new T.Euler(...REST.turn) }, handAt = new T.Vector3(...REST.at), handTurn = new T.Quaternion(), turnGoal = new T.Quaternion()
  const times = {}
  const props = {}
  let keyHeld = false, dressed = false
  const key = event => { if (event.code === 'Enter') keyHeld = event.type === 'keydown' }

  const say = (text, mood = 'happy') => { narrate(can, [{ text, mood }]) }
  const step = () => pad.progress(++done / TASKS)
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
    flask = item('water', 'Saf su', kit.piece(1.05, 'beaker_large'), .37)
    flask.position.set(...places(-.36, -.3))
    const fill = new T.Mesh(new T.CylinderGeometry(.045, .045, .2, 32).translate(0, .105, 0), new T.MeshStandardMaterial({ color: 0x8fd0ea, transparent: true, opacity: .5, roughness: .1, depthWrite: false }))
    fill.name = 'fill'
    flask.add(fill)
    const bottle = item('indicator', 'Fenolftalein', kit.piece(2.1, 'bottle_dark_e'), .29)
    bottle.position.set(...places(-.13, -.5))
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
      jar.position.set(...places(.62 + i * .17, -.2 + i * .02))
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
    // Coat on the wall, goggles and gloves on the bench. They stay away once the student wears them.
    const gear = createGear()
    for (const [id, name, size, lift, at, spin] of [['coat', 'Önlük', 1.1, .42, [-.14, 1.56, -2.1], Math.PI], ['goggles', 'Koruyucu gözlük', .75, .12, [.5, BENCH + .035, .08], 2.8], ['gloves', 'Eldiven', .8, .12, [.8, BENCH + .02, .1], .3]]) {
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
    hook.position.set(-.14, 1.9, -2.1)
    group.add(hook)
    items.set('tap', { id: 'tap', name: 'Musluk', object: room.faucet, lift: .46 })
    hand = createHand(kit.hand)
    tongs = kit.piece(1.25, 'clamp_tool')
    tongs.rotation.y = -Math.PI / 2
    tongs.position.set(0, -.006, 0)
    tongs.visible = false
    hand.root.add(tongs)
    group.add(hand.root)
    atoms = createAtoms()
    group.add(atoms.group)
    for (const id of ORDER) items.set('atom-' + id, { id: 'atom-' + id, name: ATOMS[id].name + ' elektronu', object: atoms.atoms[id].root, lift: -.45, hidden: true })
    can = createCan()
    can.root.scale.setScalar(.56)
    group.add(can.root)
    marker = new T.Mesh(new T.TorusGeometry(1, .035, 8, 72).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: new T.Color(0x3aa0ff).multiplyScalar(1.6), transparent: true }))
    group.add(marker)
    // Blue arrows on the edge of the bench change the view.
    const shape = new T.Shape()
    for (const [i, [x, y]] of [[-.05, -.03], [0, .03], [.05, -.03], [.05, -.005], [0, .055], [-.05, -.005]].entries()) i ? shape.lineTo(x, y) : shape.moveTo(x, y)
    arrows = [['board', 'Periyodik tabloya bak', -.72, -.5, .5], ['bench', 'Tezgâha dön', -1.05, -.75, -2.2]].map(([to, name, x, z, spin]) => {
      const arrow = new T.Mesh(new T.ExtrudeGeometry(shape, { depth: .012, bevelSize: .003, bevelThickness: .003, bevelSegments: 2 }).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: new T.Color(0x2f8dff).multiplyScalar(1.3) }))
      arrow.rotation.y = spin
      item('go-' + to, name, arrow, .07).position.set(x, BENCH + .004, z)
      return { to, arrow }
    })
    arrows[1].arrow.position.set(-1.35, 1.12, BACK_EDGE)
    arrows[1].arrow.rotation.set(Math.PI / 2, 0, Math.PI)
    water.group.traverse(node => { node.userData.item = 'dish' })
  }
  const BACK_EDGE = -2.4

  /** Moves the hand; resolves on arrival. */
  async function reach(at, turnTo = [-.35, .25, .05], seconds = .6) {
    handGoal.at.set(...at)
    handGoal.turn.set(...turnTo)
    await timeline.wait(seconds)
  }
  const retreat = () => {
    handGoal.at.set(...REST.at)
    handGoal.turn.set(...REST.turn)
  }
  function hold(name) {
    held = name
    pad.held(name)
    hand.pose(name ? 'pinch' : 'relaxed')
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
      focus = -1
      sfx('click')
      resolve()
    } else if (goal) {
      sfx('land')
      hud.toast(held ? `Elinde ${held} var. Önce onu ${items.get(goal.id).name === 'Cam kap' ? 'cam kaba götür' : 'bırak'}.` : `Önce: ${items.get(goal.id).name}. Mavi halkayı takip et.`, 2.6)
    }
  }

  /** A piece of the safety gear flies to the student and stays on. */
  async function put(id, title, text) {
    pad.mission(title, text)
    await click(id)
    const object = props[id], from = object.position.clone(), size = object.scale.x
    sfx('take')
    await timeline.tween(.55, t => {
      object.position.lerpVectors(from, spot.copy(ctx.camera.position).setY(ctx.camera.position.y - (id === 'goggles' ? 0 : .3)), t * .92)
      object.scale.setScalar(size * (1 - t * .55))
    })
    object.visible = false
    object.position.copy(from)
    object.scale.setScalar(size)
    step()
  }
  async function dress() {
    if (dressed) {
      done += 4
      return
    }
    await put('coat', 'Önlüğünü giy', 'Duvarda asılı beyaz önlüğe tıkla.')
    hand.wear({ coat: true })
    pad.mission('Ellerini yıka', 'Arkadaki musluğa tıkla.')
    await click('tap')
    view = 'sink'
    await reach([-.92, 1.08, -2.2], [.1, .75, .25], .9)
    sfx('water')
    await timeline.tween(2.4, t => {
      water.drip(-.95 - DISH.x, .33, -2.26 - DISH.z, [.8, .93, 1], 4)
      handGoal.turn.z = .25 + Math.sin(t * 30) * .35
    }, t => t)
    view = 'bench'
    retreat()
    step()
    await put('goggles', 'Gözlüğünü tak', 'Tezgâhtaki koruyucu gözlüğe tıkla.')
    pad.goggles(true)
    await put('gloves', 'Eldivenini giy', 'Son parça: mavi eldivene tıkla.')
    hand.wear({ coat: true, gloves: true })
    dressed = true
    say('Hazırsın! Şimdi görelim bakalım.', 'happy')
  }
  async function pour() {
    pad.mission('Kabı suyla doldur', 'Saf su kabına tıkla ve eline al.', 'Mavi halka, sıradaki malzemenin altında yanar.')
    await click('water')
    hand.pose('pinch')
    const home = flask.position.clone()
    await reach([home.x + .055, BENCH + .22, home.z + .05], [.02, .42, 0])
    hold('saf su')
    const carry = flask.position.clone(), hover = new T.Vector3(DISH.x - .2, BENCH + .3, DISH.z)
    step()
    pad.mission('Suyu dök', 'Şimdi cam kaba tıkla.')
    flask.lifted = true
    await timeline.tween(.45, t => { flask.position.lerpVectors(home, carry.set(home.x + .04, BENCH + .16, home.z + .1), t); follow(flask) })
    await click('dish')
    const start = flask.position.clone()
    await timeline.tween(.7, t => { flask.position.lerpVectors(start, hover, t); follow(flask) })
    await timeline.tween(.5, t => { flask.rotation.z = -1.25 * t; follow(flask) })
    sfx('pour')
    const fill = flask.getObjectByName('fill')
    await timeline.tween(2.4, t => {
      water.level = t
      water.ripple(.35)
      fill.scale.y = 1 - t * .85
      water.drip(-.2 + .31, DISH.h + .14, 0, [.75, .92, 1], 4)
    }, t => t)
    await timeline.tween(.4, t => { flask.rotation.z = -1.25 * (1 - t); follow(flask) })
    const end = flask.position.clone()
    await timeline.tween(.7, t => { flask.position.lerpVectors(end, home, t); follow(flask) })
    flask.lifted = false
    hold(null)
    retreat()
    step()
  }
  const follow = object => {
    object.updateMatrixWorld()
    handGoal.at.copy(object.localToWorld(spot.set(.05, .17, .05)))
    handGoal.turn.set(.02, .42, object.rotation.z * .35)
  }
  async function indicate() {
    pad.mission('Belirteç ekle', 'Fenolftalein şişesinden damlalığı al.', 'Koyu cam şişe, su kabının arkasında.')
    await click('indicator')
    const bottle = items.get('indicator').object
    hand.pose('pinch')
    await reach([bottle.position.x + .01, BENCH + .24, bottle.position.z + .01], [-.12, .4, 0])
    hand.root.attach(dropper)
    hold('damlalık')
    await timeline.tween(.4, t => handGoal.at.set(bottle.position.x + .05, BENCH + .24 + t * .16, bottle.position.z + t * .14))
    step()
    pad.mission('Üç damla damlat', 'Cam kaba tıkla.')
    await click('dish')
    await reach([DISH.x, BENCH + .4, DISH.z + .03], [-.12, .35, 0], .7)
    for (let i = 0; i < 3; i++) {
      water.drip(0, DISH.h + .1, .0, [.92, .95, 1], 2)
      await timeline.wait(.28)
      sfx('bubble')
      water.ripple(.3)
      await timeline.wait(.3)
    }
    await reach([bottle.position.x + .01, BENCH + .28, bottle.position.z + .01], [-.12, .4, 0], .7)
    bottle.attach(dropper)
    dropper.position.set(0, 0, 0)
    dropper.rotation.set(0, 0, 0)
    dropper.scale.setScalar(1)
    hold(null)
    retreat()
    step()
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
    await reach([jar.position.x + .0, BENCH + .33, jar.position.z + .1], [-1.15, .1, 0], .7)
    chunk = water.createPiece(id)
    chunk.scale.setScalar(.0165)
    chunk.position.set(0, -.008, -.168)
    hand.root.add(chunk)
    hold(metal.name.toLocaleLowerCase('tr') + ' parçası')
    sfx('take')
    await reach([.46, 1.24, .16], [-.35, .45, 0], .6)
    timeline.tween(.5, t => lid.position.set(.05 * (1 - t), -.054 * (1 - t), .03 * (1 - t)))
    step()
    pad.mission('Suya bırak', `Cam kaba tıkla ve ${metal.name.toLocaleLowerCase('tr')} parçasını bırak. Dikkatle izle.`)
    await click('dish')
    view = 'dish'
    turn = { x: 0, y: 0 }
    await reach([DISH.x + .02, BENCH + .25, DISH.z + .2], [-.45, .08, 0], .8)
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
    await reaction
    if (metal.burns) sfx('pop')
    times[id] = metal.seconds
    pad.record(id, metal.name, `${metal.seconds} s`, SEEN[id])
    await timeline.wait(1.3)
    tongs.visible = false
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
  const ask = question => stoppable(pad.ask(question))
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
    const student = ctx.store.name || 'Arkadaşım'
    pad.progress(0)
    await stoppable(new Promise(resolve => pad.sheet(
      '<h2>Suya atılan metaller</h2><p>Can, bütün metallerin suda aynı davrandığını söylüyor. Üç metali suya bırak ve onu çürüt.</p><ul><li>Metallerin suyla tepkimesini karşılaştır</li><li>Suyun neden renk değiştirdiğini bul</li><li>Atomun içine bakıp nedenini keşfet</li></ul>',
      [['Deneye başla', resolve]])))
    pad.closeSheet()
    say(`${student}, bütün metaller suda aynı davranır. Atarsın, dibe batar. Bu kadar!`, 'stubborn')
    guess = await ask({ title: 'Önce tahmin et', stem: 'Hangi metal suda en şiddetli tepkimeyi verir?', options: ['Lityum', 'Sodyum', 'Potasyum', 'Hepsi aynı'], open: true })
    step()
    pad.stage(0)
    await dress()
    pad.stage(1)
    await pour()
    await indicate()
    pad.stage(2)
    await drop('lithium')
    await ask({
      title: 'Ne oldu?', stem: 'Lityumun geçtiği yerlerde su pembe oldu. Bu ne anlatır?', options: ['Suda asit oluştu', 'Suda baz oluştu', 'Lityum pembe bir metaldir'], correct: 1,
      why: ['Fenolftalein asitte renksiz kalır.', 'Doğru. Fenolftalein bazda pembeleşir: suda lityum hidroksit oluştu.', 'Kavanoza bak: lityum gri renkli.']
    })
    step()
    pad.stage(3)
    await refresh()
    await drop('sodium')
    await ask({
      title: 'Hangi gaz?', stem: 'Metal suyla tepkimeye girince çıkan kabarcıklar hangi gazdır?', options: ['Oksijen', 'Karbondioksit', 'Hidrojen'], correct: 2,
      why: ['Denkleme bak: 2Na + 2H₂O → 2NaOH + …', 'Ortamda karbon yok.', 'Doğru. Metal, sudaki hidrojeni açığa çıkarır.']
    })
    step()
    pad.stage(4)
    await refresh()
    await drop('potassium')
    view = 'bench'
    say(guess === 2 ? 'Bunu bilmiştin! Ama neden potasyum bu kadar öfkeli?' : 'Hiçbirimiz bunu beklemiyorduk! Neden potasyum bu kadar öfkeli?', 'thinking')
    await timeline.wait(1.4)
    pad.stage(5)
    await pluck()
    await ask({
      title: 'Neden?', stem: 'Potasyumun elektronu neden en kolay koptu?', options: ['Çekirdekten en uzakta olduğu için', 'Potasyum en hafif atom olduğu için', 'Potasyumda hiç proton olmadığı için'], correct: 0,
      why: ['Doğru. Atom büyüdükçe son elektron çekirdekten uzaklaşır ve daha zayıf tutulur.', 'Tam tersi: üçünün en ağırı potasyum.', 'Potasyumun çekirdeğinde 19 proton var.']
    })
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
    pad.sheet(`<h2>Kanıtladın! Puanın %${pad.score}</h2><p>Lityumdan potasyuma inildikçe atom büyür, son elektron kolay kopar ve tepkime şiddetlenir. Süren ${pad.time}.</p>${pad.table}`, [
      ...teacher ? [["Can'ı ikna et", () => { pad.closeSheet(); bus.emit('teacher:open', { experimentId: EXPERIMENTS.alkali, result }) }]] : [],
      ['Deneylere dön', () => bus.emit('scene:goto', { to: 'hub' })],
      ['Tekrar yap', start]
    ])
  }
  function stop() {
    live = false
    goal?.reject(STOP)
    pulling?.reject(STOP)
    goal = pulling = null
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
    view = 'bench'
    turn = { x: 0, y: 0 }
    light = lightGoal = 1
    flask.position.set(...places(-.36, -.3))
    flask.rotation.set(0, 0, 0)
    flask.getObjectByName('fill').scale.y = 1
    const bottle = items.get('indicator').object
    bottle.add(dropper)
    dropper.position.set(0, 0, 0)
    dropper.rotation.set(0, 0, 0)
    dropper.scale.setScalar(1)
    for (const id of ORDER) {
      items.get(id).object.lid.position.set(0, 0, 0)
      items.get('atom-' + id).hidden = true
    }
    atoms.group.visible = tongs.visible = false
    hand.wear({ coat: dressed, gloves: dressed })
    for (const object of Object.values(props)) object.visible = !dressed
    pad.open()
    pad.goggles(false)
    pad.stage(0)
    hold(null)
    retreat()
    live = true
    lesson().catch(error => { if (error !== STOP) throw error })
  }

  // The mouse: a short press selects, a longer move turns the view.
  const pointer = event => mouse.set(event.clientX / innerWidth * 2 - 1, 1 - event.clientY / innerHeight * 2)
  const usable = () => [...items.values()].filter(({ id, hidden, object }) => !hidden && object.visible && id !== 'go-' + view && (atoms.group.visible ? id.startsWith('atom-') : true) && (view === 'board' ? id.startsWith('go-') : true) && (id !== 'go-bench' || view === 'board') && (id !== 'tap' || !dressed))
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
  function pointerdown(event) {
    pointer(event)
    drag = { x: event.clientX, y: event.clientY, far: 0 }
    const electron = atoms.group.visible && under()
    if (electron && !pulling) choose(electron.id)
    drag.electron = Boolean(electron)
  }
  function pointermove(event) {
    pointer(event)
    if (!drag) return
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y
    drag.far += Math.hypot(dx, dy)
    drag.x = event.clientX
    drag.y = event.clientY
    if (drag.far < SAFE || pad.paused || drag.electron) return
    turn.x = clamp(turn.x + dx * .0032, -.75, .75)
    turn.y = clamp(turn.y + dy * .0028, -.4, .4)
  }
  function pointerup(event) {
    if (!drag) return
    const { far, electron } = drag
    drag = null
    pointer(event)
    if (far < SAFE && !electron) choose(under()?.id)
  }
  function listen(on) {
    const canvas = ctx.renderer.domElement, change = on ? 'addEventListener' : 'removeEventListener'
    canvas[change]('pointerdown', pointerdown)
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
    pad.tag(entry.name, (at.x + 1) / 2 * innerWidth, (1 - at.y) / 2 * innerHeight, goal?.id === entry.id)
  }

  return {
    id: 'chem-lab',
    async init(context) {
      ctx = context
      kit = await loadKit()
      pad = createLabPad({
        stages: STAGES, theory: THEORY, onPause: value => { if (value) hush() }, onHome: () => ctx.bus.emit('scene:goto', { to: 'hub' }),
        onSelect: () => choose(usable()[focus]?.id ?? goal?.id),
        onStep(by) {
          const list = usable()
          focus = ((focus < 0 ? (by > 0 ? -1 : 0) : focus) + by + list.length) % list.length
        }
      })
      build()
    },
    enter() {
      ctx.scene.add(group)
      ctx.scene.background = new T.Color(0xc9ced3)
      fov = ctx.camera.fov
      ctx.camera.fov = FOV
      ctx.camera.updateProjectionMatrix()
      eye.set(...VIEWS.bench.eye).add({ x: 0, y: .1, z: .5 })
      aim.set(...VIEWS.bench.look)
      document.exitPointerLock?.()
      listen(true)
      start()
    },
    update(dt) {
      const { camera } = ctx
      if (!pad.paused) {
        timeline.update(dt)
        water.update(dt)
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
      // Camera: the chosen view, turned by dragging, with a small drift that follows the mouse.
      const { eye: from, look: to } = VIEWS[view], k = 1 - Math.exp(-3.2 * dt)
      eye.lerp(spot.set(from[0] + mouse.x * .03, from[1] + mouse.y * .015, from[2]), k)
      look.set(...to).sub(spot.set(...from))
      look.applyAxisAngle(T.Object3D.DEFAULT_UP, turn.x)
      look.y += Math.tan(turn.y) * Math.hypot(look.x, look.z)
      aim.lerp(look.add(spot), k)
      camera.position.copy(eye)
      camera.up.set(0, 1, 0)
      camera.lookAt(aim)
      // Hand, with the calm movement of breathing.
      const time = performance.now() / 1000, ease = 1 - Math.exp(-9 * dt), hidden = view === 'board' || view === 'atoms'
      spot.copy(handGoal.at)
      spot.y += Math.sin(time * 1.4) * .003 - (hidden ? .7 : 0)
      handAt.lerp(spot, ease)
      handTurn.slerp(turnGoal.setFromEuler(handGoal.turn), ease)
      hand.root.position.copy(handAt)
      hand.root.quaternion.copy(handTurn)
      hand.update(dt)
      can.root.visible = view !== 'atoms'
      can.root.position.set(1.08, 1.3 + Math.sin(time) * .01, -1.3)
      can.update(dt, camera.position)

      hover = drag?.far >= SAFE || pad.root.querySelector(':hover') ? null : under()
      if (hover) focus = -1
      ctx.renderer.domElement.style.cursor = hover ? 'pointer' : 'grab'
      const target = goal && items.get(goal.id)
      label(hover ?? usable()[focus] ?? target)
      marker.visible = Boolean(target) && !goal.id.startsWith('atom-')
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
