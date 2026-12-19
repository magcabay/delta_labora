import { EXPERIMENTS } from '../core/contracts.js'
import { hud } from '../core/hud.js'
import { createInteractions } from '../core/interactions.js'
import { getPlayer } from '../core/player.js'
import { createRoom } from '../core/room.js'
import { SAMPLE_RESULTS } from '../core/sample-results.js'
import { createPrediction } from './prediction.js'

/**
 * Module B. Stub: two stations that emit sample results.
 * @returns {import('../core/contracts.js').LabScene}
 */
export function createPhysicsScene() {
  let ctx, player, room, spots, prediction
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
  return {
    id: 'physics-lab',
    init(context) {
      ctx = context
      player = getPlayer(ctx)
      spots = createInteractions(ctx, player.position)
      prediction = createPrediction()
      room = createRoom({ width: 14, depth: 11, accent: 0x2f8fd0 })
      const stations = [
        { x: -3.5, title: 'Yerçekimi', experimentId: EXPERIMENTS.gravity },
        { x: 3.5, title: 'Tüy ve Gülle', experimentId: EXPERIMENTS.featherBall }
      ]
      for (const { x, title, experimentId } of stations) {
        room.addBench({ x, z: -4.6 })
        room.addSign({ text: title, x, z: -5.45 })
        spots.add({ x, z: -3.6, label: title + ' deneyi (örnek veri)', use: () => start(experimentId) })
      }
      const door = room.addDoor({ x: 0, z: 5.45, turn: Math.PI, label: 'Ana Laboratuvar' })
      spots.add({ ...door, label: 'Ana laboratuvara dön', use: () => ctx.bus.emit('scene:goto', { to: 'hub' }) })
    },
    enter() {
      ctx.scene.add(room.group)
      player.enter({ bounds: room.bounds, colliders: room.colliders, spawn: { x: 0, z: 2 } })
      hud.toast('Fizik laboratuvarına ışınlandınız.')
    },
    update(dt) {
      player.update(dt)
      room.update(dt)
      spots.update()
    },
    exit() {
      spots.clear()
      player.exit()
      room.group.removeFromParent()
    },
    dispose() {
      prediction.dispose()
      room.dispose()
    }
  }
}
