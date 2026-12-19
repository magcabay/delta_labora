import * as T from 'three'
import { EXPERIMENTS, SCENE_TITLES } from '../core/contracts.js'
import { createCan } from '../core/can.js'
import { hud } from '../core/hud.js'
import { createInteractions } from '../core/interactions.js'
import { createLesson } from '../core/lesson.js'
import { getPlayer } from '../core/player.js'
import { createBall, createFeather, createPump } from '../core/props.js'
import { createRoom } from '../core/room.js'
import { DROP_HEIGHT, GRAVITY } from './fall.js'
import { createFeatherExperiment } from './featherball.js'
import { createGravityExperiment } from './gravity.js'
import { createMars } from './mars.js'
import { createPrediction } from './prediction.js'
import { createStage } from './stage.js'
import { createTower } from './tower.js'

const TUBE = { x: -4.5, z: -5 } // gravity drop tube
const PAIR = { x: 3.6, z: -5 }, GAP = 2.8 // feather and ball: middle of the two tubes
// A floating student glides around the glass tubes instead of through them.
const TUBE_SPHERES = [TUBE, { x: PAIR.x - GAP / 2, z: PAIR.z }, { x: PAIR.x + GAP / 2, z: PAIR.z }]
  .flatMap(({ x, z }) => Array.from({ length: 14 }, (_, i) => ({ center: new T.Vector3(x, i * .8, z), radius: .25 })))
const BENCH = { x: 3.6, z: -2.7 }, SUPPLY = { x: 5.6, z: 1.6 }, TOP = .98

/**
 * Module B. The physics laboratory. Mars is not a scene of its own: the same scene
 * swaps the room for the Mars surface and gives the student Mars gravity.
 * @returns {import('../core/contracts.js').LabScene}
 */
export function createPhysicsScene() {
  let ctx, player, room, mars, tower, gravity, feather, prediction, stage, can, lesson
  let labSpots, marsSpots, place = 'earth', traveling = false
  let props, started = false, finished = false, bringing = false
  let retrying = 0 // counts short repeats: a newer one or exit() stops the one running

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

  /** POE first, then the lesson. */
  async function startFeather() {
    if (!prediction.get(EXPERIMENTS.featherBall)) {
      const locked = await prediction.ask(EXPERIMENTS.featherBall)
      if (!locked) return
      hud.toast('Tahminin kilitlendi: ' + locked.text)
    }
    started = true
    lesson.start(featherSteps)
  }

  /**
   * Puts the student and the drop tube on Earth (the lab) or on Mars.
   * @param {"earth"|"mars"} planet
   * @param {{x:number, z:number}} [spawn] Default: beside the tube
   */
  function settle(planet, spawn = { x: TUBE.x + 1.4, z: TUBE.z + 2.6 }) {
    place = planet
    const here = planet === 'mars' ? mars : room
    const there = planet === 'mars' ? room : mars
    there.group.removeFromParent()
    ctx.scene.add(here.group)
    here.group.add(tower.group)
    ctx.scene.background = planet === 'mars' ? mars.sky : null
    ctx.scene.fog = planet === 'mars' ? mars.fog : null
    if (feather.weightless) feather.setWeightless(false, false)
    player.enter({ bounds: here.bounds, colliders: collidersOn(planet), spawn, gravity: GRAVITY[planet] })
    hud.title(planet === 'mars' ? 'Mars Yüzeyi' : SCENE_TITLES['physics-lab'])
    gravity.arrive(planet)
  }

  const collidersOn = planet => [...(planet === 'mars' ? mars : room).colliders, tower.foot(), ...(planet === 'earth' ? feather.colliders() : [])]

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

  async function travel(planet) {
    if (traveling || planet === place) return
    traveling = true
    ctx.input.enabled = false
    const trip = hud.teleport(planet === 'mars' ? 'Mars' : SCENE_TITLES['physics-lab'], true)
    await trip.covered
    settle(planet)
    ctx.renderer.compile(ctx.scene, ctx.camera)
    await trip.finish()
    ctx.input.enabled = true
    traveling = false
    hud.toast(planet === 'mars'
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
      const useTube = { x: TUBE.x + .9, z: TUBE.z + 1.6, radius: 1.5, label: 'Yerçekimi deneyi', use: () => gravity.open() }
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
      props = { ball: createBall(), feather: createFeather(), pump: createPump() }
      const supplies = [['ball', 'Demir topu', -.9], ['feather', 'Tüyü', 0], ['pump', 'Vakum pompasını', .9]]
      for (const [id, label, dz] of supplies) {
        props[id].position.set(SUPPLY.x, TOP, SUPPLY.z + dz)
        room.group.add(props[id])
        lesson.addItem(id, { mesh: props[id], label })
      }
      labSpots.add(lesson.spot)
      labSpots.add({ x: BENCH.x, z: BENCH.z + 1.3, radius: 1.3, label: 'Tüy ve Gülle deneyine başla', enabled: () => !started, use: startFeather })
      labSpots.add({
        x: BENCH.x - 1, z: BENCH.z + 1.2, radius: 1.4, auto: false, label: 'Deney düzeneğine bak',
        enabled: () => feather.loaded && !bringing && !feather.active, use: () => feather.open()
      })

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
      if (params.retry === EXPERIMENTS.featherBall) feather.reset()
      settle('earth', { x: 0, z: 3.5 }) // Just inside the door.
      if (params.retry) replay(params.retry)
      else hud.toast('Fizik laboratuvarına ışınlandınız.')
    },
    update(dt) {
      if (!stage.active) player.update(dt)
      room.update(dt)
      if (place === 'mars') mars.update(dt)
      else {
        lesson.update(dt)
        can.update(dt, ctx.camera.position)
      }
      ;(place === 'mars' ? marsSpots : labSpots).update()
      gravity.update(dt)
      feather.update(dt)
      stage.update(dt)
    },
    exit() {
      retrying++ // Stops a short repeat that is still running.
      lesson.stop()
      gravity.close()
      feather.close()
      labSpots.clear()
      marsSpots.clear()
      player.exit()
      room.group.removeFromParent()
      mars.group.removeFromParent()
    },
    dispose() {
      gravity.dispose()
      feather.dispose()
      prediction.dispose()
      tower.dispose()
      mars.dispose()
      room.dispose()
    }
  }
}
