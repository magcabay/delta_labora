import { EXPERIMENTS, SCENE_TITLES } from '../core/contracts.js'
import { hud } from '../core/hud.js'
import { createInteractions } from '../core/interactions.js'
import { getPlayer } from '../core/player.js'
import { createRoom } from '../core/room.js'
import { SAMPLE_RESULTS } from '../core/sample-results.js'
import { DROP_HEIGHT, GRAVITY } from './fall.js'
import { createGravityExperiment } from './gravity.js'
import { createMars } from './mars.js'
import { createPrediction } from './prediction.js'
import { createTower } from './tower.js'

const TUBE = { x: -4.5, z: -5 }

/**
 * Module B. The physics laboratory. Mars is not a scene of its own: the same scene
 * swaps the room for the Mars surface and gives the student Mars gravity.
 * @returns {import('../core/contracts.js').LabScene}
 */
export function createPhysicsScene() {
  let ctx, player, room, mars, tower, gravity, prediction
  let labSpots, marsSpots, place = 'earth', traveling = false

  /** POE: lock a prediction before the experiment that asks for one. */
  async function start(experimentId) {
    if (prediction.needs(experimentId) && !prediction.get(experimentId)) {
      const locked = await prediction.ask(experimentId)
      if (!locked) return
      hud.toast('Tahminin kilitlendi: ' + locked.text)
    }
    finish(experimentId)
  }
  function finish(experimentId) {
    const result = SAMPLE_RESULTS[experimentId] // TODO(B): replace with the student's own measurements.
    ctx.bus.emit('experiment:done', result)
    ctx.bus.emit('teacher:open', { experimentId, result })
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
    player.enter({
      bounds: here.bounds, colliders: [...here.colliders, tower.foot()],
      spawn, gravity: GRAVITY[planet]
    })
    hud.title(planet === 'mars' ? 'Mars Yüzeyi' : SCENE_TITLES['physics-lab'])
    gravity.arrive(planet)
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

  return {
    id: 'physics-lab',
    init(context) {
      ctx = context
      player = getPlayer(ctx)
      labSpots = createInteractions(ctx, player.position)
      marsSpots = createInteractions(ctx, player.position)
      prediction = createPrediction()
      room = createRoom({ width: 16, depth: 14, height: 12, accent: 0x2f8fd0 })
      tower = createTower(DROP_HEIGHT)
      tower.group.position.set(TUBE.x, 0, TUBE.z)
      mars = createMars(TUBE)
      gravity = createGravityExperiment(ctx, tower, { travel, player })

      const useTube = { x: TUBE.x + .9, z: TUBE.z + 1.6, radius: 1.5, label: 'Yerçekimi deneyi', use: () => gravity.open() }
      room.addSign({ text: 'Yerçekimi', x: TUBE.x - 1.9, y: 2.4, z: -6.9 })
      labSpots.add(useTube)
      marsSpots.add(useTube)
      marsSpots.add({ ...mars.door, radius: 1.8, label: 'Fizik laboratuvarına dön', use: () => travel('earth') })

      const feather = { x: 3.5, title: 'Tüy ve Gülle', experimentId: EXPERIMENTS.featherBall }
      room.addBench({ x: feather.x, z: -6.1 })
      room.addSign({ text: feather.title, x: feather.x, z: -6.95 })
      labSpots.add({ x: feather.x, z: -5.1, label: feather.title + ' deneyi (örnek veri)', use: () => start(feather.experimentId) })

      const door = room.addDoor({ x: 0, z: 6.95, turn: Math.PI, label: 'Ana Laboratuvar' })
      labSpots.add({ ...door, label: 'Ana laboratuvara dön', use: () => ctx.bus.emit('scene:goto', { to: 'hub' }) })
    },
    enter() {
      settle('earth', { x: 0, z: 3.5 }) // Just inside the door.
      hud.toast('Fizik laboratuvarına ışınlandınız.')
    },
    update(dt) {
      if (!gravity.active) player.update(dt)
      room.update(dt)
      if (place === 'mars') mars.update(dt)
      ;(place === 'mars' ? marsSpots : labSpots).update()
      gravity.update(dt)
    },
    exit() {
      gravity.close()
      labSpots.clear()
      marsSpots.clear()
      player.exit()
      room.group.removeFromParent()
      mars.group.removeFromParent()
    },
    dispose() {
      gravity.dispose()
      prediction.dispose()
      tower.dispose()
      mars.dispose()
      room.dispose()
    }
  }
}
