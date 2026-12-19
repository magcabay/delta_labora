import * as T from 'three'
import { gaze } from '../core/motion.js'
import { remind, teach } from './lesson.js'
import { FREE_LESSON } from './lessons.js'
import { createCan } from '../core/can.js'
import { confetti } from '../core/confetti.js'
import { disposeTree } from '../core/room.js'
import { sfx } from '../core/sfx.js'
import { hush, narrate } from '../core/speech.js'
import { fold } from '../teacher/concepts.js'
import { createAsk } from './ask.js'
import { createHand } from './hand.js'
import { glassy, STOP, createTimeline, loadKit } from './kit.js'
import { createLabPad } from './labpad.js'
import { createLabRoom } from './lab-room.js'
import { GUESSES, MIXES, THINGS, mixOf } from './mixes.js'
import { DISH, createParticles, createStream } from './water.js'
import { createMicroView } from './molecules.js'

const BENCH = DISH.y, SAFE = 8, NOTE = 'sanal-laboratuvar:kesifler', IDS = Object.keys(THINGS), KINDS = Object.keys(MIXES)
const EYE = new T.Vector3(.28, 1.56, .86), LOOK = new T.Vector3(.28, 1.08, -.3), FOV = 50
const CUP = { x: .28, z: .0, r: .066, h: .222, pour: .072 }, LIP = new T.Vector3(-.02, .205, 0), DEEP = { red: 0xd4103c, blue: 0x128a98 }, CLOSE = new T.Vector3(.2, 1.05, 0)
const THEORY = `<h3>Karıştırmadan önce</h3><ul><li>Maddeyi tanı: asit mi, baz mı, tuz mu?</li><li>Sonucu önce tahmin et.</li><li>Temizlik ürünleri asla karıştırılmaz.</li></ul>
  <h3>İz ara</h3><p>Gaz, renk ya da ısı görürsen yeni bir madde oluşmuş olabilir: kimyasal değişim.</p>`
const { damp, clamp } = T.MathUtils

/**
 * Free laboratory: the student mixes any two things. A mix counts as a discovery only with the right reason,
 * and Can stops everything that would be dangerous in a real kitchen.
 * @returns {import('../core/contracts.js').LabScene}
 */
export function createFreeScene() {
  const group = new T.Group(), timeline = createTimeline(), ray = new T.Raycaster(), mouse = new T.Vector2(9, 9), box = new T.Box3()
  const spot = new T.Vector3(), aim = new T.Vector3(), look = new T.Vector3(), bottles = new Map()
  let ctx, room, can, hand, left, stream, grains, pad, chat, liquid, top, heap, foam, marker, hover = null, focus = -1, drag = null, turn = { x: 0, y: 0 }
  let micro, picking = null, carry = null, fov = 50, quiz = null, inside = [], level = 0, foamGoal = 0, foamNow = 0, bubbling = 0, close = false, found = new Set(), live = false
  const color = new T.Color(), colorGoal = new T.Color()

  const say = (text, mood = 'happy') => narrate(can, [{ text, mood }])
  // Questions and buttons wait for the student; leaving the scene ends them with the timeline.
  const stoppable = promise => Promise.race([promise, new Promise((_, reject) => stops.push(reject))])
  let stops = []

  function label(text, tint) {
    const canvas = Object.assign(document.createElement('canvas'), { width: 384, height: 200 }), pen = canvas.getContext('2d'), words = text.split(' ')
    const lines = words.length > 1 ? [words.slice(0, -1).join(' '), words.at(-1)] : words
    pen.fillStyle = '#fbfdff'
    pen.fillRect(0, 0, 384, 200)
    pen.fillStyle = '#' + new T.Color(tint).getHexString()
    pen.fillRect(0, 0, 384, 26)
    pen.fillStyle = '#14202e'
    pen.font = `750 ${lines.length > 1 ? 66 : 78}px Inter, sans-serif`
    pen.textAlign = 'center'
    lines.forEach((line, i) => pen.fillText(line, 192, lines.length > 1 ? 98 + i * 72 : 140, 290))
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
    const mesh = new T.Mesh(new T.CylinderGeometry(.0257, .0257, .03, 32, 1, true, -1.15, 2.3), new T.MeshStandardMaterial({ map, roughness: .7 }))
    mesh.position.y = .029
    return mesh
  }
  function build(kit) {
    room = createLabRoom(kit)
    group.add(room.group)
    IDS.forEach((id, i) => {
      const { name, color: tint, powder } = THINGS[id], bottle = kit.piece(2.5, 'bottle_clear_a', 'bottle_content_c', 'bottle_clear_lid')
      bottle.getObjectByName('bottle_content_c').material = new T.MeshPhysicalMaterial({ color: tint, transparent: !powder, opacity: powder ? 1 : .78, roughness: powder ? .95 : .12, depthWrite: Boolean(powder) })
      bottle.add(label(name, powder ? 0x9fb4c8 : tint))
      bottle.home = new T.Vector3(CUP.x + (i - 3.5) * .155, BENCH, -.4 + Math.abs(i - 3.5) * .035)
      bottle.position.copy(bottle.home)
      bottle.rotation.y = (3.5 - i) * .06
      bottle.spin = bottle.rotation.y
      bottle.lid = bottle.getObjectByName('bottle_clear_lid')
      bottles.set(id, bottle)
      group.add(bottle)
    })
    const cup = kit.piece(1.84, 'beaker_med')
    cup.position.set(CUP.x, BENCH, CUP.z)
    cup.traverse(node => { if (node.isMesh) node.material = glassy(Object.assign(node.material.clone(), { opacity: .08, envMapIntensity: 1.2 })) })
    const fluid = opacity => new T.MeshStandardMaterial({ transparent: true, opacity, roughness: .35, envMapIntensity: .5, depthWrite: false })
    liquid = new T.Mesh(new T.CylinderGeometry(CUP.r, CUP.r, 1, 48).translate(0, .5, 0), fluid(.94))
    top = new T.Mesh(liquid.geometry, fluid(.94))
    top.material.color.set(THINGS.oil.color)
    heap = new T.Mesh(new T.ConeGeometry(CUP.r * .94, .05, 40, 4).translate(0, .025, 0), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }))
    const balls = 260
    foam = new T.InstancedMesh(new T.IcosahedronGeometry(1, 2), new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: .25, transparent: true, opacity: .9 }), balls)
    foam.spots = Array.from({ length: balls }, (_, i) => {
      const a = i * 2.4, far = Math.sqrt((i * 37 % balls) / balls) * CUP.r * .95
      return { x: Math.cos(a) * far, z: Math.sin(a) * far, share: i / balls, size: .006 + (i * 13 % 10) * .0009 }
    })
    foam.frustumCulled = false
    for (const mesh of [liquid, top, heap]) mesh.position.set(CUP.x - .004, BENCH + .008, CUP.z)
    liquid.renderOrder = 2
    top.renderOrder = 2
    marker = new T.Mesh(new T.RingGeometry(.086, .098, 64).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x2f9dff, transparent: true }))
    marker.position.set(CUP.x, BENCH + .004, CUP.z)
    hand = createHand(kit.hand)
    left = createHand(kit.hand, -1)
    for (const side of [hand, left]) side.wear(true, true)
    stream = createStream()
    grains = createParticles(320, false)
    can = createCan()
    can.root.scale.setScalar(.42)
    can.root.position.set(1.02, 1.42, -.95)
    group.add(cup, liquid, top, heap, foam, marker, hand.group, left.group, stream.mesh, grains.points, can.root)
    micro = createMicroView()
    group.add(micro.group)
  }

  // ---- What the cup shows -------------------------------------------------------------------
  const surface = () => BENCH + .008 + level
  function empty() {
    inside = []
    level = foamGoal = foamNow = bubbling = 0
    top.scale.y = .0001
    heap.visible = false
    heap.scale.setScalar(.01)
  }
  async function reach(x, y, z, roll = 0, seconds = .55) {
    hand.goal.at.set(x, y, z)
    hand.goal.turn = [0, .1, -Math.PI / 2 + roll]
    await timeline.wait(seconds)
  }
  const retreat = () => { hand.goal.rest = true }
  async function pour(id) {
    const bottle = bottles.get(id), { powder, color: tint } = THINGS[id], { x, z } = bottle.home, HIGH = .085, first = !inside.length
    hand.goal.rest = false
    hand.pose('flat')
    await reach(x + .12, BENCH + HIGH + .05, z + .06, 0, .6)
    await reach(x + .045, BENCH + HIGH, z + .03, 0, .35)
    hand.pose('grasp')
    pad.held(THINGS[id].name)
    sfx('take')
    await timeline.wait(.2)
    carry = { bottle, tilt: 0 }
    bottle.lid.visible = false
    await reach(x + .05, BENCH + .34, z + .06, 0, .45)
    await reach(CUP.x + .2, BENCH + CUP.h + .13, CUP.z, 0, .75)
    const tip = tilt => {
      carry.tilt = tilt
      hand.goal.turn = [0, .1, -Math.PI / 2 + tilt]
    }
    await timeline.tween(.6, t => tip(t * 1.35))
    const lip = new T.Vector3(), push = new T.Vector3(-.2, 0, 0), start = level, onTop = id === 'oil' && !first, under = inside.includes('oil') && !powder && id !== 'oil'
    if (!powder && first) color.copy(colorGoal.set(tint))
    if (powder) heap.visible = true
    else sfx('pour')
    await timeline.tween(powder ? 1.5 : 2, t => {
      tip(1.35 + t * .5)
      lip.copy(LIP).applyQuaternion(bottle.quaternion).add(bottle.position)
      const flow = Math.min(1, t * 8, (1 - t) * 6)
      if (powder) {
        for (let i = 0; i < 3; i++) grains.add({ x: lip.x - .01 + (Math.random() - .5) * .02, y: lip.y, z: lip.z + (Math.random() - .5) * .02, vx: -.2 - Math.random() * .12, vy: 0, vz: 0, pull: 9.8, size: .007, life: .26, color: [1, 1, 1] })
        heap.scale.set(Math.min(1, .35 + t), Math.max(.01, t * .8), Math.min(1, .35 + t))
      } else {
        stream.set(lip, push, surface() + top.scale.y, .008 * flow, Math.min(1, t * 8))
        if (onTop) top.scale.y = Math.max(.0001, t * CUP.pour * .8)
        else level = start + t * CUP.pour
        if (under && color.getHex() !== tint) color.copy(colorGoal.set(tint))
      }
    }, t => t)
    stream.set(lip, push, 0, 0)
    await timeline.tween(.4, t => tip(1.85 * (1 - t)))
    await reach(x + .05, BENCH + .3, z + .06, 0, .65)
    await reach(x + .045, BENCH + HIGH, z + .03, 0, .35)
    carry = null
    bottle.position.copy(bottle.home)
    bottle.rotation.set(0, bottle.spin, 0)
    bottle.lid.visible = true
    pad.held(null)
    hand.pose('relaxed')
    retreat()
    inside.push(id)
    // Oil that was first comes to the top as soon as another liquid is in.
    if (id === 'oil' && first) return
    if (under) {
      await timeline.tween(.8, t => { top.scale.y = Math.max(.0001, t * CUP.pour * .8) })
      level = CUP.pour
    }
  }
  /** The visible result of a safe pair. */
  async function show(kind) {
    const [a, b] = inside, wet = inside.find(id => !THINGS[id].powder && id !== 'oil')
    if (kind === 'gas') {
      sfx('fizz')
      foamGoal = CUP.h - level + .012
      bubbling = 1
      colorGoal.set(0xf3efd2)
      timeline.tween(1.6, t => heap.scale.setScalar(Math.max(.01, 1 - t))).then(() => { heap.visible = false }, () => {})
      await timeline.wait(2.6)
      foamGoal = .035
      bubbling = .4
      await timeline.wait(1.2)
      foamGoal = .012
    } else if (kind === 'red' || kind === 'blue') {
      colorGoal.set(DEEP[kind])
      sfx('bubble')
      if (kind === 'blue') timeline.tween(1.6, t => heap.scale.setScalar(Math.max(.01, 1 - t))).then(() => { heap.visible = false }, () => {})
      await timeline.wait(2)
    } else if (kind === 'dissolves') {
      colorGoal.set(THINGS[wet].color)
      await timeline.tween(2, t => heap.scale.setScalar(Math.max(.01, 1 - t)))
      heap.visible = false
    } else if (kind === 'dilute') {
      colorGoal.set(THINGS[a].color).lerp(new T.Color(THINGS[b].color), .5)
      await timeline.wait(1.4)
    } else await timeline.wait(1)
  }

  // ---- The student --------------------------------------------------------------------------
  const pick = () => new Promise((resolve, reject) => { picking = { resolve, reject } })
  function choose(id) {
    if (!picking || !id || pad.paused) return false
    if (inside.includes(id)) {
      say('Bu zaten kapta. Farklı bir madde seç.', 'thinking')
      return false
    }
    const { resolve } = picking
    picking = null
    resolve(id)
    return true
  }
  async function ask(question) {
    quiz = question
    try {
      // The right option stands first in the list of mixes; here it moves.
      const order = question.open ? question.options.map((_, i) => i) : question.options.map((_, i) => i).sort(() => Math.random() - .5)
      const answer = await stoppable(pad.ask({
        ...question, options: order.map(i => question.options[i]), why: question.why && order.map(i => question.why[i]), correct: order.indexOf(0),
        onWrong: () => remind(FREE_LESSON, say)(question.recap)
      }))
      return order[answer]
    } finally { quiz = null }
  }
  function drawFound() {
    pad.progress(found.size / KINDS.length)
    for (const kind of found) pad.record(kind, MIXES[kind].title, MIXES[kind].home)
  }
  const keep = () => { try { localStorage.setItem(NOTE, JSON.stringify([...found])) } catch { /* Private mode. */ } }

  async function round() {
    empty()
    pad.stage(0)
    micro.hide()
    pad.mission('Bir madde seç', found.size ? `${found.size} / ${KINDS.length} keşif. İstediğin şişeye tıkla.` : 'Burada kural yok: istediğin şişeye tıkla.', 'On farklı sonuç var. Aynı tür maddeler aynı sonucu verir.')
    const a = await pick()
    await pour(a)
    pad.stage(1)
    pad.mission('İkinci maddeyi seç', `Kapta ${THINGS[a].name.toLocaleLowerCase('tr')} var. Şimdi ne eklersin?`)
    const b = await pick(), kind = mixOf(a, b), mix = MIXES[kind], pair = `${THINGS[a].name} + ${THINGS[b].name}`
    const guess = await ask({ title: 'Önce tahmin et', stem: `${pair}: sence ne olur?`, options: GUESSES, open: true })
    if (mix.result === 3) {
      pad.root.classList.add('danger')
      sfx('challenge')
      can.jump?.()
      pad.mission('Dur! Karıştırma', mix.text)
      say(mix.text, 'angry')
      await stoppable(pad.choose(guess === 3 ? 'Biliyordum' : 'Anladım'))
      pad.root.classList.remove('danger')
    } else {
      pad.mission(pair, 'Dökülüyor, dikkatle izle.')
      await pour(b)
      close = true
      await show(kind)
      // Labster-like zoom: what the molecules did, over the glass.
      micro.play(kind, new T.Vector3(CUP.x - .19, BENCH + CUP.h - .01, CUP.z + .07), new T.Vector3(0, BENCH, 0), .62)
      say((guess === mix.result ? 'Tahminin tuttu! ' : 'Beklediğin bu değildi! ') + mix.text, guess === mix.result ? 'happy' : 'thinking')
    }
    pad.stage(2)
    const fresh = !found.has(kind)
    await ask({ title: fresh ? 'Keşfi kanıtla: neden?' : 'Hatırla: neden?', stem: `${mix.text} ${mix.stem}`, options: mix.options, why: mix.why, recap: mix.recap })
    found.add(kind)
    keep()
    drawFound()
    if (fresh) {
      sfx('win')
      confetti()
    }
    const all = found.size === KINDS.length
    pad.mission(all && fresh ? 'On keşfin hepsi tamam!' : fresh ? `Yeni keşif: ${mix.title}` : mix.title, `${mix.home} Keşiflerin “Veri” sekmesinde.`)
    say(all && fresh ? 'Bütün keşifleri kanıtladın. Mutfaktaki kimyayı benden iyi biliyorsun!' : fresh ? 'Nedenini de açıkladın, bu keşif senin!' : 'Bunu zaten kanıtlamıştın. Başka bir çift dene.')
    close = false
    await stoppable(pad.choose('Kabı boşalt, yenisini dene'))
  }
  function start() {
    stop()
    try { found = new Set(JSON.parse(localStorage.getItem(NOTE) ?? '[]').filter(kind => kind in MIXES)) } catch { found = new Set() }
    for (const bottle of bottles.values()) {
      bottle.position.copy(bottle.home)
      bottle.rotation.set(0, bottle.spin, 0)
      bottle.lid.visible = true
    }
    stream.set(spot, spot, 0, 0)
    pad.open()
    chat.reset()
    pad.goggles(false)
    pad.held(null)
    pad.tasks([])
    drawFound()
    hand.pose('relaxed')
    retreat()
    turn = { x: 0, y: 0 }
    live = true
    ;(async () => {
      await stoppable(say(`${ctx.store.name || 'Arkadaşım'}, bugün evde temizlik günü! Hangi maddeleri karıştırmak güvenli, hangileri asla? Önce kısaca konuyu anlatayım.`))
      await stoppable(teach({ slides: FREE_LESSON, say }))
      for (;;) await round()
    })().catch(error => { if (error !== STOP) throw error })
  }
  function stop() {
    micro?.hide()
    live = close = false
    timeline.clear()
    for (const reject of stops) reject(STOP)
    stops = []
    picking?.reject(STOP)
    picking = carry = null
    pad.root.classList.remove('danger')
    hush()
  }
  /** "sirkeyi ekle", "devam", "ikinci": the words do what a click does. */
  function command(text) {
    const words = fold(text), options = pad.root.querySelectorAll('.pd-options button:not(:disabled)')
    if (text.includes('?') || / (neden|niye|nasil|nedir|mi|mu|ne olur) /.test(words)) return null
    if (options.length) {
      const index = [/ (a|birinci|ilk) /, / (b|ikinci) /, / (c|ucuncu) /, / (d|dorduncu) /].findIndex(pattern => pattern.test(words))
      const option = [...options].find(item => words.includes(fold(item.lastChild.textContent))) ?? options[index]
      option?.click()
      return option ? 'Seçtim.' : null
    }
    const button = pad.root.querySelector('.pd-row .pd-main, .pd-sheet:not([hidden]) .pd-main')
    if (button && / (devam|tamam|anladim|bosalt|yeni\w*) /.test(words)) {
      button.click()
      return 'Devam!'
    }
    const id = picking && IDS.filter(id => words.includes(fold(THINGS[id].name).trimEnd())).sort((a, b) => THINGS[b].name.length - THINGS[a].name.length)[0]
    if (!id) return null
    return choose(id) ? `${THINGS[id].name} geliyor.` : 'Bu zaten kapta.'
  }

  // ---- Mouse --------------------------------------------------------------------------------
  const pointer = event => mouse.set(event.clientX / innerWidth * 2 - 1, 1 - event.clientY / innerHeight * 2)
  function under() {
    if (!picking) return null
    ray.setFromCamera(mouse, ctx.camera)
    let best = null, near = Infinity
    for (const [id, bottle] of bottles) {
      const hit = ray.ray.intersectBox(box.setFromObject(bottle).expandByScalar(.008), spot), distance = hit ? hit.distanceTo(ctx.camera.position) : Infinity
      if (distance < near) [best, near] = [id, distance]
    }
    return best
  }
  function pointerdown(event) {
    pointer(event)
    drag = { x: event.clientX, y: event.clientY, far: 0 }
  }
  function pointermove(event) {
    pointer(event)
    if (!drag) return
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y
    Object.assign(drag, { x: event.clientX, y: event.clientY, far: drag.far + Math.hypot(dx, dy) })
    if (drag.far < SAFE || pad.paused) return
    turn.x = clamp(turn.x + dx * .0044, -2.8, 2.8)
    turn.y = clamp(turn.y + dy * .0036, -.6, .6)
  }
  function pointerup(event) {
    const far = drag?.far ?? SAFE
    drag = null
    pointer(event)
    if (far < SAFE) choose(under())
  }
  function listen(on) {
    const canvas = ctx.renderer.domElement, change = on ? 'addEventListener' : 'removeEventListener'
    canvas[change]('pointerdown', pointerdown)
    window[change]('pointermove', pointermove)
    window[change]('pointerup', pointerup)
    if (!on) canvas.style.cursor = ''
  }

  return {
    id: 'free-lab',
    async init(context) {
      ctx = context
      build(await loadKit())
      pad = createLabPad({
        stages: ['Seç', 'Karıştır', 'Kanıtla'], theory: THEORY, columns: ['Keşif', 'Gerçek hayatta'], empty: 'Henüz keşif yok. Bir karışım yap ve nedenini kanıtla.',
        onPause: value => { if (value) hush() }, onHome: () => ctx.bus.emit('scene:goto', { to: 'hub' }),
        onSelect: () => choose(IDS[focus]),
        onStep(by) { focus = ((focus < 0 ? (by > 0 ? -1 : 0) : focus) + by + IDS.length) % IDS.length }
      })
      chat = createAsk({
        root: pad.root, command, quiet: hush, say: text => say(text, 'thinking'),
        context: () => ({ step: 'Serbest laboratuvar: ' + (inside.map(id => THINGS[id].name).join(' + ') || 'boş kap'), quiz })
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
      micro.update(dt, camera)
      if (!pad.paused) {
        if (!chat.talking) timeline.update(dt)
        stream.update(dt)
        grains.update(dt)
        chat.update()
        pad.update(dt)
      }
      const wide = close ? 34 : FOV
      if (Math.abs(camera.fov - wide) > .05) {
        camera.fov = damp(camera.fov, wide, 2.5, dt)
        camera.updateProjectionMatrix()
      }
      look.subVectors(close ? CLOSE : LOOK, EYE).normalize().applyAxisAngle(T.Object3D.DEFAULT_UP, turn.x)
      look.y += Math.tan(turn.y) * Math.hypot(look.x, look.z)
      aim.lerp(look.normalize(), 1 - Math.exp(-gaze(drag) * dt)).normalize()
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
      if (carry) {
        const { bottle, tilt } = carry
        bottle.rotation.set(0, 0, tilt)
        bottle.position.copy(hand.root.localToWorld(spot.set(-.004, -.05, .03))).sub(look.set(0, .085, 0).applyQuaternion(bottle.quaternion))
      }
      // Contents of the cup.
      color.lerp(colorGoal, 1 - Math.exp(-1.8 * dt))
      liquid.material.color.copy(color)
      liquid.visible = level > .001
      liquid.scale.y = Math.max(.0001, level)
      top.visible = top.scale.y > .001
      top.position.y = surface()
      foamNow = damp(foamNow, foamGoal, foamGoal > foamNow ? 2.2 : .9, dt)
      foam.visible = foamNow > .004
      if (foam.visible) {
        foam.spots.forEach(({ x, z, share, size }, i) => foam.setMatrixAt(i, matrix.makeScale(...Array(3).fill(size * (1 + Math.sin(time * 5 + i) * .12))).setPosition(CUP.x - .004 + x, surface() + share * foamNow, CUP.z + z)))
        foam.instanceMatrix.needsUpdate = true
      }
      if (bubbling && Math.random() < dt * 30 * bubbling) grains.add({ x: CUP.x + (Math.random() - .5) * .1, y: surface() + foamNow, z: CUP.z + (Math.random() - .5) * .1, vx: 0, vy: .14, vz: 0, size: .009, life: .5, color: [1, 1, 1], alpha: .7 })
      can.root.position.y = 1.42 + Math.sin(time) * .01
      can.update(dt, camera.position)

      hover = drag?.far >= SAFE || pad.root.querySelector(':hover') ? null : under()
      if (hover) focus = -1
      ctx.renderer.domElement.style.cursor = hover ? 'pointer' : 'grab'
      marker.material.opacity = .55 + Math.sin(time * 4) * .25
      const id = live && picking && !pad.paused ? hover ?? IDS[focus] : null
      for (const [key, bottle] of bottles) if (!carry || carry.bottle !== bottle) bottle.position.y = damp(bottle.position.y, BENCH + (key === id ? .018 : 0), 12, dt)
      if (!id) return pad.tag(null)
      spot.copy(bottles.get(id).position).setY(BENCH + .27).project(camera)
      pad.tag(THINGS[id].name, (spot.x + 1) / 2 * innerWidth, (1 - spot.y) / 2 * innerHeight, true)
    },
    exit() {
      stop()
      listen(false)
      pad.close()
      ctx.camera.fov = fov
      ctx.camera.updateProjectionMatrix()
      group.removeFromParent()
    },
    dispose() {
      pad.dispose()
      disposeTree(group)
    }
  }
}
const matrix = new T.Matrix4()
