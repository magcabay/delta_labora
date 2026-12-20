import * as T from 'three'
import { calm, gaze } from '../core/motion.js'
import { createAsk } from '../chem/ask.js'
import { drawBriefing } from '../chem/briefing.js'
import { TESTS, examSection } from '../chem/exam.js'
import { createHand } from '../chem/hand.js'
import { STOP, createTimeline, loadKit } from '../chem/kit.js'
import { remind, teach } from '../chem/lesson.js'
import { createLabPad } from '../chem/labpad.js'
import { createLabRoom } from '../chem/lab-room.js'
import { STUDY } from '../chem/study-data.js'
import { createCan } from '../core/can.js'
import { save } from '../core/journal.js'
import { disposeTree } from '../core/room.js'
import { hush, narrate } from '../core/speech.js'
import { fold } from '../teacher/concepts.js'
import { EXAM } from './exam.js'
import './bench.css'

export const BENCH = .92
const SAFE = 8, EYE = new T.Vector3(.28, 1.56, .86), LOOK = new T.Vector3(.28, 1.08, -.3), FOV = 50
/** The start, as in the other laboratories: in through the door, past the window, to the mission on the wall screen. */
const DOOR = new T.Vector3(-1.5, 1.85, 2.7), WINDOW = new T.Vector3(3.6, 1.7, .1), ARRIVE = 3
/** Seconds without a click or a key after which Can says what to do. */
const IDLE = 20
const { damp, clamp, smoothstep } = T.MathUtils

/**
 * The student's place at the laboratory bench: room, hands, tablet, Can, mouse and keys. A biology experiment
 * brings its own things (build), its steps (run) and what moves (update).
 * @returns {import('../core/contracts.js').LabScene}
 */
export function createBench({ id, title, stages, theory, columns, empty, slides, mission, where, build, start = () => {}, run, update = () => {}, stop: ended = () => {}, words = () => null }) {
  const group = new T.Group(), timeline = createTimeline(), ray = new T.Raycaster(), mouse = new T.Vector2(9, 9), box = new T.Box3()
  const spot = new T.Vector3(), aim = new T.Vector3(), look = new T.Vector3(), things = new Map()
  let lines = [], idle = 0, examining = false // What Can still has to say to a student who is stuck.
  let ctx, chat, stops = [], quiz = null, picking = null, focus = -1, drag = null, turn = { x: 0, y: 0 }, fov = 50, brief, reading = false, arrived = 0, near = 0
  const stand = new T.Vector3(), wall = new T.Vector3()

  const open = () => picking ? picking.ids : []
  function choose(key) {
    if (!picking || bench.pad.paused || !picking.ids.includes(key)) return false
    const { resolve } = picking
    picking = null
    focus = -1
    bench.help()
    // Who takes something knows how it works; the card would cover the cells in the microscope.
    bench.pad.root.querySelector('.pd-howto button')?.click()
    resolve(key)
    return true
  }
  const bench = {
    group, timeline, things, BENCH,
    get ctx() { return ctx },
    /** Where the student looks: a point and a field of view; null is the whole bench. */
    view: null,
    say: (text, mood = 'happy') => narrate(bench.can, [{ text, mood }]),
    // Questions and buttons wait for the student; leaving the scene ends them with the timeline.
    stoppable: promise => Promise.race([promise, new Promise((_, reject) => stops.push(reject))]),
    step(n) {
      bench.pad.stage(n)
      bench.pad.progress(n / stages.length)
      // The points at the door of the step: who comes back answers its questions again, and they must not count twice.
      const page = n && bench.pad.saved
      if (page) save(id, { mark: { score: page.score, possible: page.possible } })
    },
    /** Keeps an answer that a later step needs. */
    keep: patch => save(id, patch),
    /** Asks whether to go on from the saved step. Resolves with the saved page, or null to start from the beginning. */
    async comeBack() {
      const { pad } = bench, saved = pad.saved
      if (!saved || saved.done || !(saved.stage > 0 && saved.stage < stages.length)) return atScreen()
      pad.mission(`Tekrar hoş geldin, ${ctx.store.name || 'kaşif'}!`, `Geçen sefer “${stages[saved.stage]}” adımında kalmıştın. Puanın, cevapların ve tablon defterinde duruyor.`)
      if (await bench.stoppable(pad.choose('Kaldığın yerden devam et', 'Baştan başla')) !== 0) return atScreen()
      pad.resume({ ...saved, ...saved.mark })
      return saved
    },
    /** The right option stands first in the list of every question; here it moves. Resolves with the first choice. */
    async ask(question) {
      quiz = question
      let misses = 0
      try {
        const order = question.options.map((_, i) => i)
        if (!question.open) order.sort(() => Math.random() - .5)
        const button = () => [...bench.pad.root.querySelectorAll('.pd-options button')][order.indexOf(0)]
        const answer = () => {
          button()?.classList.add('told')
          return `Söyleyeyim: doğru cevap “${button()?.lastChild.textContent}”. Onu seç, altında nedenini oku.`
        }
        const left = bench.stoppable(bench.pad.ask({
          ...question, options: order.map(i => question.options[i]), why: question.why && order.map(i => question.why[i]), correct: order.indexOf(0),
          // The first wrong answer opens the topic again, the second one gives the answer.
          onWrong: () => ++misses < 2 ? leavable(remind(slides, text => bench.say(text, 'thinking'))(question.recap)) : bench.say(answer(), 'thinking')
        }))
        // An exam question takes time to read: there nobody is hurried.
        if (question.open) bench.help('Tahminin yanlışı olmaz. Aklına yatan şıkkı seç, sonra birlikte deneyelim.')
        else if (!examining) bench.help(() => bench.pad.root.classList.contains('asking') ? 'İpucu: ' + question.recap : 'Nedenini okuduysan “Devam” düğmesine bas.', () => bench.pad.root.classList.contains('asking') ? answer() : '')
        return order[await left]
      } finally {
        quiz = null
        bench.help()
      }
    },
    /** The exam at the end: examSection takes three of these, the past ÖSYM question last if there is one. */
    async exam(topic) {
      const { classList } = bench.pad.root
      bench.pad.tasks([])
      classList.add('exam')
      examining = true
      await bench.stoppable(examSection(bench.pad, bench.ask, [...EXAM[topic], ...TESTS[topic] ?? []], bench.say))
      classList.remove('exam')
      examining = false
    },
    /** Can explains the topic first, with pictures. */
    lesson() {
      reading = false
      return bench.stoppable(leavable(teach({ slides, say: bench.say })))
    },
    /** Registers something the student can take. height: where its label floats. crowded: it stands among others, so the click goes to the one nearest to the pointer, not to the one in front. how: what Can says when the student does not find it. */
    thing(key, object, name, height = .1, { crowded = false, how = `“${name}” yazan yere tıkla.` } = {}) { things.set(key, { object, name, height, crowded, how }) },
    /** A thing that follows the pointer while the student drags it: { object, move(x) } with x in the room, or null. */
    slide: null,
    /** What Can says plainly after every IDLE seconds without a click: texts, or functions that return one. No arguments: nobody is stuck. */
    help(...next) {
      lines = next
      idle = 0
    },
    /** Waits until the student clicks one of these things. */
    pick: (...ids) => new Promise((resolve, reject) => {
      picking = { ids, resolve, reject }
      const { how } = things.get(ids[0]), tell = () => {
        if (focus < 0) focus = 0 // Its name stands above it.
        return how
      }
      bench.help(tell, tell)
    }),
    /** Nothing on the bench can be clicked any more. */
    unpick() {
      picking = null
      focus = -1
    },
    async reach(x, y, z, seconds = .55, roll = 0) {
      bench.hand.goal.rest = false
      bench.hand.goal.at.set(x, y, z)
      bench.hand.goal.turn = [0, .1, roll]
      await timeline.wait(seconds)
    }
  }

  /** The student reads the mission at the wall screen until the lesson begins. */
  function atScreen() {
    reading = true
    near = 1
    arrived = calm() ? 1 : 0
    return null
  }
  /** Where the camera stands and looks while the mission is on the screen. A phone has no room beside the tablet. */
  function toScreen(dt) {
    near += ((reading ? 1 : 0) - near) * (1 - Math.exp(-2.2 * dt))
    if (near < .002) return
    if (!document.querySelector('.hud-fade.on')) arrived = Math.min(1, arrived + dt / ARRIVE)
    const { camera } = ctx, narrow = innerWidth / innerHeight < 1.25, walk = smoothstep(arrived, .15, 1)
    stand.set(narrow ? -1.35 : -1.15, 1.7, narrow ? 2.2 : .35).lerp(DOOR, 1 - walk)
    wall.set(narrow ? -1.35 : -1.86, narrow ? 1.1 : 1.62, -2.4).lerp(WINDOW, 1 - smoothstep(arrived, 0, .75))
    const ease = near * near * (3 - 2 * near)
    camera.position.lerp(stand, ease)
    camera.lookAt(spot.lerp(wall, ease))
  }
  /** The lesson window holds back the top bar and the H key, so it gets its own way out. */
  function leavable(lesson) {
    const box = [...document.querySelectorAll('dialog.ls')].at(-1), exit = Object.assign(document.createElement('button'), { type: 'button', className: 'ls-exit', textContent: 'Deneyden çık' })
    const leave = () => {
      stop()
      box.querySelector('.ls-next').click() // Closes the window.
      ctx.bus.emit('scene:goto', { to: 'hub' })
    }
    exit.onclick = leave
    box.addEventListener('keydown', ({ code }) => { if (code === 'KeyH') leave() })
    box.append(exit)
    return lesson
  }
  function begin() {
    stop()
    bench.slide = null
    examining = false
    bench.help()
    bench.pad.open()
    bench.pad.root.classList.remove('exam')
    // The card for the first visit also names walking and the wheel; at this bench the student stays in one place.
    const howTo = bench.pad.root.querySelector('.pd-howto ul')
    if (howTo) howTo.innerHTML = '<li><b>Sürükle:</b> etrafına bak</li><li><b>Tıkla:</b> aleti al</li><li><b>Ok tuşları ve Enter:</b> aleti klavyeyle seç</li><li><b>Görev kartı</b> sıradaki adımı söyler</li>'
    chat.reset()
    bench.pad.held(null)
    bench.pad.tasks([])
    bench.hand.pose('relaxed')
    bench.hand.goal.rest = true
    bench.view = null
    turn = { x: 0, y: 0 }
    reading = false
    near = 0
    start(bench)
    run(bench).catch(error => { if (error !== STOP) throw error })
  }
  bench.restart = () => {
    bench.pad.closeSheet()
    begin()
  }
  function stop() {
    timeline.clear()
    for (const reject of stops) reject(STOP)
    stops = []
    picking?.reject(STOP)
    picking = null
    ended(bench)
    hush()
  }
  /** "metafaz", "ikinci", "devam": the words do what a click does. */
  function command(text) {
    const said = fold(text), options = bench.pad.root.querySelectorAll('.pd-options button:not(:disabled)')
    if (text.includes('?') || / (neden|niye|nasil|nedir|mi|mu|ne olur) /.test(said)) return null
    if (options.length) {
      const index = [/ (a|birinci|ilk) /, / (b|ikinci) /, / (c|ucuncu) /, / (d|dorduncu) /].findIndex(pattern => pattern.test(said))
      const option = [...options].find(item => said.includes(fold(item.lastChild.textContent))) ?? options[index]
      option?.click()
      return option ? 'Seçtim.' : null
    }
    const button = bench.pad.root.querySelector('.pd-row .pd-main, .pd-sheet:not([hidden]) .pd-main, .pd-options ~ .pd-main')
    if (button && / (devam|tamam|anladim|basla) /.test(said)) {
      button.click()
      return 'Devam!'
    }
    const key = open().find(key => said.includes(fold(things.get(key).name).trimEnd()))
    return key && choose(key) ? things.get(key).name + ' geliyor.' : words(said)
  }

  // ---- Mouse --------------------------------------------------------------------------------
  const pointer = event => mouse.set(event.clientX / innerWidth * 2 - 1, 1 - event.clientY / innerHeight * 2)
  function under() {
    ray.setFromCamera(mouse, ctx.camera)
    let best = null, near = Infinity
    for (const key of open()) {
      const { object, crowded } = things.get(key), hit = ray.ray.intersectBox(box.setFromObject(object).expandByScalar(crowded ? .005 : .014), spot)
      const distance = !hit ? Infinity : crowded ? ray.ray.distanceToPoint(box.getCenter(spot)) : hit.distanceTo(ctx.camera.position)
      if (distance < near) [best, near] = [key, distance]
    }
    return best
  }
  const onSlide = () => {
    if (!bench.slide || bench.pad.paused) return false
    ray.setFromCamera(mouse, ctx.camera)
    return Boolean(ray.ray.intersectBox(box.setFromObject(bench.slide.object).expandByScalar(.012), spot))
  }
  function pointerdown(event) {
    pointer(event)
    drag = { x: event.clientX, y: event.clientY, far: 0, slide: onSlide() }
  }
  function pointermove(event) {
    pointer(event)
    if (!drag) return
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y
    Object.assign(drag, { x: event.clientX, y: event.clientY, far: drag.far + Math.hypot(dx, dy) })
    if (drag.slide) {
      if (!bench.slide || bench.pad.paused) return
      // Where the pointer meets the upright plane through the thing.
      ray.setFromCamera(mouse, ctx.camera)
      const depth = (bench.slide.object.getWorldPosition(spot).z - ray.ray.origin.z) / ray.ray.direction.z
      return bench.slide.move(ray.ray.origin.x + ray.ray.direction.x * depth)
    }
    if (drag.far < SAFE || bench.pad.paused) return
    turn.x = clamp(turn.x + dx * .0044, -2.8, 2.8)
    turn.y = clamp(turn.y + dy * .0036, -.6, .6)
  }
  function pointerup(event) {
    const far = drag?.far ?? SAFE
    drag = null
    pointer(event)
    if (far < SAFE) choose(under())
  }
  const busy = () => { idle = 0 }
  function encourage(dt) {
    if (!lines.length || (idle += dt) < IDLE || document.querySelector('dialog.ls[open]')) return
    idle = 0
    const line = lines.shift(), text = typeof line === 'string' ? line : line()
    if (text) bench.say(text, 'thinking')
  }
  function listen(on) {
    const canvas = ctx.renderer.domElement, change = on ? 'addEventListener' : 'removeEventListener'
    canvas[change]('pointerdown', pointerdown)
    window[change]('pointermove', pointermove)
    window[change]('pointerup', pointerup)
    for (const sign of ['pointerdown', 'keydown', 'input', 'wheel']) window[change](sign, busy, { capture: true, passive: true })
    if (!on) canvas.style.cursor = ''
  }

  return {
    id,
    async init(context) {
      ctx = context
      const kit = await loadKit()
      bench.room = createLabRoom(kit)
      bench.hand = createHand(kit.hand)
      bench.left = createHand(kit.hand, -1)
      for (const side of [bench.hand, bench.left]) side.wear(true, true)
      bench.can = createCan()
      bench.can.root.scale.setScalar(.42)
      bench.can.root.position.set(1.02, 1.42, -.95)
      bench.room.show(brief = drawBriefing(mission))
      group.add(bench.room.group, bench.hand.group, bench.left.group, bench.can.root)
      bench.pad = createLabPad({
        stages, theory, columns, empty, journal: { id, title },
        onPause: value => { if (value) hush() }, onHome: () => ctx.bus.emit('scene:goto', { to: 'hub' }),
        onSelect: () => choose(open()[focus]),
        onStep(by) { if (open().length) focus = ((focus < 0 ? (by > 0 ? -1 : 0) : focus) + by + open().length) % open().length }
      })
      bench.pad.root.classList.add('bench')
      // Every button that the student has to press also gets its sentence.
      const { choose: offer } = bench.pad
      bench.pad.choose = async (...labels) => {
        const pressed = offer(...labels)
        bench.help(`Hazırsan “${labels[0]}” düğmesine bas.`)
        try { return await pressed } finally { bench.help() }
      }
      // Without formulas and a test of its own (src/chem/study-data.js) that button would open nothing.
      const { sheet } = bench.pad
      bench.pad.sheet = (...content) => {
        sheet(...content)
        bench.pad.root.querySelector('.pd-sheet').scrollTop = 0 // The focus on the first button would hide the title on a phone.
        if (!STUDY[id]) for (const button of bench.pad.root.querySelectorAll('.pd-sheet .pd-actions button')) if (button.textContent === 'Formüller ve test') button.remove()
      }
      // Letters typed for Can or into the notebook are no shortcuts: an "h" must not leave the laboratory.
      bench.pad.root.addEventListener('keydown', event => { if (event.target.matches('textarea, input:not([type="range"])')) event.stopPropagation() })
      build(bench, kit)
      chat = createAsk({
        root: bench.pad.root, command, quiet: hush, say: text => bench.say(text, 'thinking'),
        context: () => ({ step: where(bench), quiz })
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
      begin()
    },
    update(dt) {
      const { camera } = ctx, { pad, hand, left, can } = bench, time = performance.now() / 1000
      if (!pad.paused) {
        timeline.update(dt)
        chat.update()
        pad.update(dt)
        encourage(dt)
      }
      const wide = reading ? FOV : bench.view?.fov ?? FOV
      if (Math.abs(camera.fov - wide) > .05) {
        camera.fov = damp(camera.fov, wide, 2.5, dt)
        camera.updateProjectionMatrix()
      }
      look.subVectors(bench.view?.at ?? LOOK, EYE).normalize().applyAxisAngle(T.Object3D.DEFAULT_UP, turn.x)
      look.y += Math.tan(turn.y) * Math.hypot(look.x, look.z)
      aim.lerp(look.normalize(), 1 - Math.exp(-gaze(drag) * dt)).normalize()
      camera.position.set(EYE.x + clamp(mouse.x, -1, 1) * .02, EYE.y, EYE.z)
      camera.up.set(0, 1, 0)
      camera.lookAt(spot.copy(camera.position).add(aim))
      toScreen(dt)
      camera.updateMatrixWorld()
      if (hand.goal.rest) {
        hand.goal.turn = [0, .1, 0]
        hand.goal.at.set(.3, -.28 + Math.sin(time * 1.4) * .004, -.56).applyMatrix4(camera.matrixWorld)
      }
      left.goal.at.set(-.3, -.75, -.4).applyMatrix4(camera.matrixWorld)
      hand.update(dt, camera)
      left.update(dt, camera)
      can.root.position.y = 1.42 + Math.sin(time) * .01
      can.update(dt, camera.position)
      update(bench, dt, time)

      const hover = drag?.far >= SAFE || pad.root.querySelector(':hover') ? null : under()
      if (hover) focus = -1
      ctx.renderer.domElement.style.cursor = hover ? 'pointer' : drag?.slide || !drag && !pad.root.querySelector(':hover') && onSlide() ? 'ew-resize' : 'grab'
      const key = pad.paused ? null : hover ?? open()[focus]
      if (!key) return pad.tag(null)
      const { object, name, height } = things.get(key)
      object.getWorldPosition(spot)
      spot.y += height
      spot.project(camera)
      pad.tag(name, (spot.x + 1) / 2 * innerWidth, (1 - spot.y) / 2 * innerHeight, true)
    },
    exit() {
      stop()
      listen(false)
      bench.pad.close()
      ctx.camera.fov = fov
      ctx.camera.updateProjectionMatrix()
      group.removeFromParent()
    },
    dispose() {
      bench.pad.dispose()
      brief.dispose()
      disposeTree(group)
    }
  }
}
