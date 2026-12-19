import * as T from 'three'
import { EXPERIMENTS, SCENE_TITLES } from '../core/contracts.js'
import { createCan } from '../core/can.js'
import { hud } from '../core/hud.js'
import { createInteractions } from '../core/interactions.js'
import { createLesson } from '../core/lesson.js'
import { getPlayer } from '../core/player.js'
import { createBall, createFeather, createPump, createStopwatch } from '../core/props.js'
import { createRoom } from '../core/room.js'
import { CAN_LINES, FARADAY, createFaradayExperiment } from './faraday.js'
import { DROP_HEIGHT, GRAVITY } from './fall.js'
import { createFeatherExperiment } from './featherball.js'
import { createGravityExperiment } from './gravity.js'
import { createMars } from './mars.js'
import { createPrediction } from './prediction.js'
import { createStage } from './stage.js'
import { createTargetGame } from './target.js'
import { createTower } from './tower.js'

const TUBE = { x: -4.5, z: -5 } // gravity drop tube
const PAIR = { x: 3.6, z: -5 }, GAP = 2.8 // feather and ball: middle of the two tubes
// A floating student glides around the glass tubes instead of through them.
const TUBE_SPHERES = [TUBE, { x: PAIR.x - GAP / 2, z: PAIR.z }, { x: PAIR.x + GAP / 2, z: PAIR.z }]
  .flatMap(({ x, z }) => Array.from({ length: 14 }, (_, i) => ({ center: new T.Vector3(x, i * .8, z), radius: .25 })))
const BENCH = { x: 3.6, z: -2.7 }, SUPPLY = { x: 5.6, z: 1.6 }, TOP = .98
// Gravity lesson: its materials wait on a side bench, away from the straight walk to the tube.
const GRAVITY_SUPPLY = { x: -6.1, z: .6 }
const LAB_SKY = new T.Color(0x9db3c4) // Seen only past the edge of the view in the windows.
const SURFACES = { mars: 'Mars Yüzeyi', moon: 'Ay Yüzeyi' }
const GAME = { x: -1.9, z: .9 } // Where "Can'a karşı" starts
const CAGE = { x: 4.7, z: 4.5 } // Lightning cage: front right corner, its desk faces the room
const CAN_HOME = {
  feather: { x: PAIR.x - GAP / 2 - 2.2, y: 2.3, z: PAIR.z + .9 }, gravity: { x: TUBE.x + 2.4, y: 2.3, z: TUBE.z + 1.2 },
  faraday: { x: CAGE.x + 1.5, y: 2.5, z: CAGE.z - 1.3 }
}

/**
 * Module B. The physics laboratory. Mars is not a scene of its own: the same scene
 * swaps the room for the Mars surface and gives the student Mars gravity.
 * @returns {import('../core/contracts.js').LabScene}
 */
export function createPhysicsScene() {
  let ctx, player, room, mars, tower, game, gravity, feather, prediction, stage, can, lesson
  let labSpots, marsSpots, place = 'earth', traveling = false
  let props, started = false, finished = false, bringing = false
  // Gravity lesson. The tube also works without it: walking up to it opens the experiment.
  let gravityLesson, gravityProps, gravityStarted = false, gravityFinished = false, gravityLoading = false, gravityRun = 0
  let guide // the lesson that moves Can right now
  let retrying = 0 // counts short repeats: a newer one or exit() stops the one running
  // Lightning cage (Issue #7): always with Can, who claims that the tyres protect you.
  let faraday, faradayLesson, faradayStarted = false, faradayFinished = false, faradayRun = 0
  const faradayBusy = () => faradayStarted && !faradayFinished

  /** Can and the student set up the feather and ball together. Lines: src/assets/voice/lines.json */
  async function featherSteps() {
    const slot = dx => ({ x: BENCH.x + dx, y: TOP, z: BENCH.z })
    const bring = async (id, where) => {
      bringing = true
      await lesson.bring(id, where)
      bringing = false
    }
    for (const mesh of Object.values(props)) mesh.visible = true
    await lesson.say('feather-start', 'feather-bring-ball')
    await bring('ball', slot(-.8))
    await lesson.say('feather-bring-feather')
    await bring('feather', slot(-.3))
    props.ball.visible = props.feather.visible = false // They are in the tubes now.
    feather.load()
    feather.open()
    await lesson.say('feather-air')
    await feather.settled()
    await lesson.say({ id: 'feather-air-result', mood: 'stubborn' })
    feather.close()
    await lesson.say('feather-bring-pump')
    await bring('pump', slot(.75))
    feather.connectPump()
    feather.open()
    await feather.pumped()
    await lesson.say('feather-vacuum')
    await feather.settled({ vacuum: true })
    await lesson.say({ id: 'feather-vacuum-result', mood: 'surprised' }, { id: 'feather-explain', mood: 'thinking' })
    finished = true
  }

  /** Can claims the tyres protect you; four strikes later the student has the evidence. */
  async function faradaySteps() {
    const mine = ++faradayRun
    const live = () => faradayRun === mine
    const say = (...list) => faradayLesson.say(...list.map(([key, mood = 'happy']) => ({ text: CAN_LINES[key], mood })))
    const measured = id => until(() => !live() || faraday.has(id))
    faraday.reset()
    await say(['claim', 'stubborn'])
    faraday.open()
    await say(['plastic'])
    await measured('plastic')
    if (!live()) return
    await say(['plasticDone', 'thinking'], ['tyres', 'stubborn'])
    faraday.go('tyres')
    await measured('tyres')
    if (!live()) return
    await say(['tyresDone', 'stubborn'], ['cage', 'thinking'])
    faraday.go('cage')
    await measured('cage')
    if (!live()) return
    await say(['cageDone', 'surprised'], ['final'])
    faraday.go('final')
    await measured('final')
    if (!live()) return
    await say(['finalDone', 'surprised'], ['explain', 'thinking'])
    faradayFinished = true
  }

  function startFaraday() {
    faradayStarted = true
    faradayFinished = false
    guide = faradayLesson
    faradayLesson.start(faradaySteps)
  }

  /** Back to the empty first round after a lightning lesson that was left half way. */
  function resetFaradayLesson() {
    faradayRun++
    faradayLesson.stop()
    faradayStarted = false
    faraday.reset()
  }

  const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
  const until = test => new Promise(resolve => {
    const check = () => test() ? resolve() : setTimeout(check, 100)
    check()
  })

  /**
   * Short repeat (well under 30 s): the experiment runs by itself, then "Hocaya Anlat"
   * is ready. Started with scene:goto { to: "physics-lab", params: { retry: experimentId } }.
   */
  async function replay(experimentId) {
    const mine = ++retrying
    const live = () => retrying === mine
    await until(() => !live() || !document.querySelector('.hud-fade.on')) // The scene's teleport ends.
    // The column of light around the student only fades while they walk: let it finish first.
    await wait(1900)
    if (!live()) return
    if (experimentId === EXPERIMENTS.featherBall) {
      started = finished = true // The lesson is not repeated.
      props.ball.visible = props.feather.visible = false
      props.pump.position.set(BENCH.x + .75, TOP, BENCH.z)
      feather.load()
      feather.connectPump()
      feather.evacuate()
      feather.open()
      hud.toast('Kısa tekrar: Oda A hava, Oda B vakum. İkisi birden bırakılıyor.', 3)
      await wait(1500)
      if (live()) feather.drop()
    } else if (experimentId === FARADAY) {
      if (faradayBusy()) resetFaradayLesson()
      else faraday.reset()
      faradayStarted = faradayFinished = true // The lesson is not repeated.
      faraday.open()
      hud.toast('Kısa tekrar: plastik kabin, lastikli kafes, lastiksiz kafes.', 3)
      for (const id of ['plastic', 'tyres', 'cage']) {
        faraday.go(id)
        await wait(700)
        if (!live() || !faraday.active) return
        faraday.strike()
        await until(() => !live() || !faraday.striking)
        if (!live()) return
      }
    } else if (experimentId === EXPERIMENTS.gravity) {
      gravity.open()
      hud.toast("Kısa tekrar: önce Dünya'da, sonra Mars'ta bırakıyoruz.", 3)
      for (const planet of ['earth', 'mars']) {
        if (planet === 'mars') await travel('mars')
        await wait(900)
        if (!live() || !gravity.active) return
        const before = gravity.trials.length
        gravity.drop()
        await until(() => !live() || !gravity.active || gravity.trials.length > before)
        if (!live()) return
        await wait(1000)
      }
    }
  }

  /** Can and the student set up the drop tube, then measure on Earth and on Mars together. */
  async function gravitySteps() {
    const mine = ++gravityRun
    const live = () => gravityRun === mine
    const bring = async (id, where) => {
      gravityLoading = true
      await gravityLesson.bring(id, where)
      gravityLoading = false
    }
    tower.loaded(false)
    tower.clock('')
    for (const mesh of Object.values(gravityProps)) mesh.visible = true
    await gravityLesson.say('gravity-start')
    await bring('watch', { x: TUBE.x - 1.1, y: .25, z: TUBE.z + .5 })
    tower.clock('0,000 s')
    await gravityLesson.say('gravity-bring-ball')
    await bring('ball', { x: TUBE.x + .35, y: .25, z: TUBE.z + .5 })
    gravityProps.ball.visible = false // It is in the clamp now.
    tower.loaded(true)
    gravity.open()
    await gravityLesson.say('gravity-earth')
    const measured = planet => gravity.trials.some(trial => trial.planet === planet)
    await until(() => !live() || measured('earth'))
    if (!live()) return
    await gravityLesson.say('gravity-to-mars')
    await until(() => !live() || (place === 'mars' && !traveling))
    if (!live()) return
    await gravityLesson.say('gravity-mars')
    await until(() => !live() || measured('mars'))
    if (!live()) return
    await gravityLesson.say({ id: 'gravity-result', mood: 'thinking' }, { id: 'gravity-explain', mood: 'thinking' })
    gravityFinished = true
  }

  function startGravity() {
    gravityStarted = true
    guide = gravityLesson
    gravityLesson.start(gravitySteps)
  }

  /** Back to the plain tube after a gravity lesson that was left half way. */
  function resetGravityLesson() {
    gravityRun++
    gravityLesson.stop()
    gravityStarted = gravityLoading = false
    tower.loaded(true)
    tower.clock('0,000 s')
  }

  /** POE first, then the lesson. */
  async function startFeather() {
    if (!prediction.get(EXPERIMENTS.featherBall)) {
      const locked = await prediction.ask(EXPERIMENTS.featherBall)
      if (!locked) return
      hud.toast('Tahminin kilitlendi: ' + locked.text)
    }
    started = true
    guide = lesson
    lesson.start(featherSteps)
  }

  /**
   * Puts the student and the drop tube on Earth (the lab) or on Mars.
   * @param {"earth"|"mars"|"moon"} planet
   * @param {{x:number, z:number}} [spawn] Default: beside the tube
   */
  function settle(planet, spawn = { x: TUBE.x + 1.4, z: TUBE.z + 2.6 }) {
    place = planet
    const outside = planet !== 'earth', here = outside ? mars : room, there = outside ? room : mars
    if (outside) mars.become(planet)
    if (outside && game.active) mars.portal.root.visible = false // It would stand in front of the game's camera.
    there.group.removeFromParent()
    ctx.scene.add(here.group)
    here.group.add(tower.group)
    here.group.add(can.root) // Can comes along to Mars.
    ctx.scene.background = outside ? mars.sky : LAB_SKY
    ctx.scene.fog = outside ? mars.fog : null
    if (feather.weightless) feather.setWeightless(false, false)
    player.enter({ bounds: here.bounds, colliders: collidersOn(planet), spawn, gravity: GRAVITY[planet] })
    hud.title(SURFACES[planet] ?? SCENE_TITLES['physics-lab'])
    if (planet !== 'moon') gravity.arrive(planet) // The tube measures on Earth and Mars only.
  }

  const collidersOn = planet => [...(planet === 'earth' ? room : mars).colliders, tower.foot(), ...(planet === 'earth' ? [...feather.colliders(), ...faraday.colliders()] : [])]

  /** Gravity off or on in the lab: the student stays where they are, facing the same way. */
  function setGravity(g) {
    const { x, y, z } = player.position
    player.enter({
      bounds: room.bounds, colliders: collidersOn('earth'), gravity: g,
      spawn: { x, y, z, yaw: player.character.root.rotation.y },
      spheres: g === 0 ? TUBE_SPHERES : []
    })
    stage.snap() // The experiment view keeps the camera while the panel is open.
    hud.toast(g === 0 ? 'Yerçekimi kapandı · g = 0' : 'Yerçekimi geri geldi · g = 9,8', 3)
  }

  async function travel(planet, quiet = false) {
    if (traveling || planet === place) return
    traveling = true
    ctx.input.enabled = false
    const trip = hud.teleport(SURFACES[planet] ?? SCENE_TITLES['physics-lab'], true)
    await trip.covered
    settle(planet)
    ctx.renderer.compile(ctx.scene, ctx.camera)
    await trip.finish()
    ctx.input.enabled = true
    traveling = false
    if (!quiet) hud.toast(planet === 'mars'
      ? "Mars'a ışınlandın! Burada zıpla, farkı hisset. Sonra topu bırak."
      : 'Fizik laboratuvarına döndün.', 4)
  }

  /** Results go to the event list as soon as they are complete; the teacher opens on request. */
  const report = {
    done: result => ctx.bus.emit('experiment:done', result),
    explain(result) {
      // Can stops talking in the lab before he starts in the teacher's window.
      if (result.experimentId === 'feather-ball' && started && !finished) {
        lesson.stop()
        finished = true
      }
      if (result.experimentId === FARADAY && faradayBusy()) {
        faradayRun++
        faradayLesson.stop()
        faradayFinished = true
      }
      ctx.bus.emit('teacher:open', { experimentId: result.experimentId, result })
    }
  }

  return {
    id: 'physics-lab',
    init(context) {
      ctx = context
      player = getPlayer(ctx)
      labSpots = createInteractions(ctx, player.position)
      marsSpots = createInteractions(ctx, player.position)
      prediction = createPrediction()
      stage = createStage(ctx, player)
      room = createRoom({ width: 16, depth: 14, height: 12, theme: 'physics', accent: 0x2f8fd0 })

      // Gravity: one tube, on Earth and on Mars.
      tower = createTower(DROP_HEIGHT)
      tower.group.position.set(TUBE.x, 0, TUBE.z)
      mars = createMars(TUBE)
      gravity = createGravityExperiment(tower, { travel, stage, report })
      game = createTargetGame(ctx, player, {
        home: tower.group,
        travel: planet => travel(planet, true),
        measured: planet => { if (planet !== 'moon') gravity.record(planet) },
        explain: () => gravity.explain(),
        leave() {
          can.root.visible = true
          settle('earth', { x: GAME.x, z: GAME.z + 1.6 })
        }
      })
      const useTube = {
        x: TUBE.x + .9, z: TUBE.z + 1.6, radius: 1.5, label: 'Yerçekimi deneyi', use: () => gravity.open(),
        // In the lesson, only once the ball is in the clamp; not while Can is busy at the lightning cage.
        enabled: () => !(gravityStarted && !tower.ballLoaded) && !faradayBusy()
      }
      const ring = new T.Mesh(new T.TorusGeometry(.95, .035, 10, 72).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: new T.Color(0xffa63d).multiplyScalar(1.8) }))
      ring.position.set(GAME.x, .03, GAME.z)
      room.group.add(ring)
      room.addSign({ text: "CAN'A KARŞI\nTopu sepete düşür", x: GAME.x, y: 2.3, z: GAME.z - .9, height: .3 })
      labSpots.add({
        ...GAME, radius: 1.2, auto: false, label: "Can'a karşı oyna",
        enabled: () => !(gravityStarted && !gravityFinished) && !(started && !finished) && !faradayBusy(),
        use() {
          can.root.visible = false // He drives the car.
          game.start()
        }
      })
      room.addSign({ text: 'Yerçekimi', x: TUBE.x - 1.9, y: 2.4, z: -6.9 })
      labSpots.add(useTube)
      marsSpots.add(useTube)
      marsSpots.add({ ...mars.door, radius: 1.8, label: 'Fizik laboratuvarına dön', use: () => travel('earth') })

      // Feather and ball: two tubes, a bench in front of them and the materials on a side bench.
      const pumpAt = { x: BENCH.x + .75, z: BENCH.z }
      feather = createFeatherExperiment({ at: PAIR, gap: GAP, pumpAt, stage, prediction, report, onGravity: setGravity })
      room.group.add(feather.group)
      room.addSign({ text: 'Tüy ve Gülle', x: PAIR.x, y: 2.4, z: -6.9 })
      room.addBench({ ...BENCH, w: 2.6 })
      room.addBench({ ...SUPPLY, w: .9, d: 3 })
      can = createCan()
      can.root.position.set(PAIR.x - GAP / 2 - 2.2, 2.3, PAIR.z + .9)
      room.group.add(can.root)
      lesson = createLesson({ player, spots: labSpots, can, group: room.group })
      // A lesson keeps Can's position at its start as Can's home: one home per lesson.
      can.root.position.set(CAN_HOME.gravity.x, CAN_HOME.gravity.y, CAN_HOME.gravity.z)
      gravityLesson = createLesson({ player, spots: labSpots, can, group: room.group })
      can.root.position.set(CAN_HOME.faraday.x, CAN_HOME.faraday.y, CAN_HOME.faraday.z)
      faradayLesson = createLesson({ player, spots: labSpots, can, group: room.group })
      can.root.position.set(CAN_HOME.feather.x, CAN_HOME.feather.y, CAN_HOME.feather.z)
      guide = lesson
      props = { ball: createBall(), feather: createFeather(), pump: createPump() }
      const supplies = [['ball', 'Demir topu', -.9], ['feather', 'Tüyü', 0], ['pump', 'Vakum pompasını', .9]]
      for (const [id, label, dz] of supplies) {
        props[id].position.set(SUPPLY.x, TOP, SUPPLY.z + dz)
        room.group.add(props[id])
        lesson.addItem(id, { mesh: props[id], label })
      }
      labSpots.add(lesson.spot)
      labSpots.add(gravityLesson.spot)
      room.addBench({ ...GRAVITY_SUPPLY, w: .9, d: 2 })
      gravityProps = { watch: createStopwatch(), ball: createBall() }
      for (const [id, label, dz] of [['watch', 'Kronometreyi', -.5], ['ball', 'Demir topu', .5]]) {
        gravityProps[id].position.set(GRAVITY_SUPPLY.x, TOP, GRAVITY_SUPPLY.z + dz)
        room.group.add(gravityProps[id])
        gravityLesson.addItem(id, { mesh: gravityProps[id], label })
      }
      // The student chooses to start with E, so walking past it does nothing.
      labSpots.add({
        x: GRAVITY_SUPPLY.x + 1.1, z: GRAVITY_SUPPLY.z, radius: 1, auto: false, label: "Yerçekimi deneyine Can'la başla",
        enabled: () => !gravityStarted && !(started && !finished) && !gravity.active && !faradayBusy(), use: startGravity
      })
      labSpots.add({ x: BENCH.x, z: BENCH.z + 1.3, radius: 1.3, label: 'Tüy ve Gülle deneyine başla', enabled: () => !started && !(gravityStarted && !gravityFinished) && !faradayBusy(), use: startFeather })
      labSpots.add({
        x: BENCH.x - 1, z: BENCH.z + 1.2, radius: 1.4, auto: false, label: 'Deney düzeneğine bak',
        enabled: () => feather.loaded && !bringing && !feather.active, use: () => feather.open()
      })

      // Lightning cage: a sphere at 1 million volts over a cabin, a desk with the lever.
      faraday = createFaradayExperiment({ at: CAGE, stage, renderer: ctx.renderer, report })
      room.group.add(faraday.group)
      room.addSign({ text: 'Yıldırım Kafesi', x: CAGE.x - 1.6, y: 3.2, z: 6.9, turn: Math.PI })
      const desk = { x: CAGE.x - 1.75, z: CAGE.z - 2.35, radius: 1.2, auto: false }
      labSpots.add({
        ...desk, label: "Yıldırım kafesi deneyine Can'la başla",
        enabled: () => !faradayStarted && !(started && !finished) && !(gravityStarted && !gravityFinished) && !faraday.active,
        use: startFaraday
      })
      labSpots.add({ ...desk, label: 'Yıldırım kafesine dön', enabled: () => faradayStarted && !faraday.active, use: () => faraday.open() })

      const door = room.addDoor({ x: 0, z: 6.95, turn: Math.PI, label: 'Ana Laboratuvar' })
      labSpots.add({ ...door, label: 'Ana laboratuvara dön', use: () => ctx.bus.emit('scene:goto', { to: 'hub' }) })
    },
    /** @param {{retry?: string}} [params] retry: experiment id for the short repeat */
    enter(params = {}) {
      // An unfinished lesson starts again from the beginning; the prediction stays.
      if (started && !finished) {
        feather.reset()
        started = false
      }
      if (gravityStarted && !gravityFinished) resetGravityLesson()
      if (faradayBusy()) resetFaradayLesson()
      if (params.retry === EXPERIMENTS.featherBall) feather.reset()
      settle('earth', { x: 0, z: 3.5 }) // Just inside the door.
      if (params.retry) replay(params.retry)
      else hud.toast('Can sarı halkada seni bekliyor: ona karşı oyna!', 5)
    },
    update(dt) {
      if (!stage.active && !game.active) player.update(dt)
      room.update(dt)
      if (place !== 'earth') mars.update(dt)
      guide.update(dt)
      can.update(dt, ctx.camera.position)
      if (!game.active) (place === 'mars' ? marsSpots : labSpots).update()
      gravity.update(dt)
      feather.update(dt)
      faraday.update(dt)
      stage.update(dt)
      game.update(dt)
    },
    exit() {
      retrying++ // Stops a short repeat that is still running.
      lesson.stop()
      gravityLesson.stop()
      gravityRun++
      faradayLesson.stop()
      faradayRun++
      game.end()
      gravity.close()
      feather.close()
      faraday.close()
      labSpots.clear()
      marsSpots.clear()
      player.exit()
      room.group.removeFromParent()
      mars.group.removeFromParent()
    },
    dispose() {
      game.dispose()
      gravity.dispose()
      feather.dispose()
      faraday.dispose()
      prediction.dispose()
      tower.dispose()
      mars.dispose()
      room.dispose()
    }
  }
}
