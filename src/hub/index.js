import * as T from 'three'
import { createCan } from '../core/can.js'
import { createInteractions } from '../core/interactions.js'
import { getPlayer } from '../core/player.js'
import { disposeTree } from '../core/room.js'
import { hush, narrate } from '../core/speech.js'
import { createGuide } from './guide.js'
import { pickExperiment } from './picker.js'
import { createSafetyArea } from './safety.js'
import { createStation } from './station.js'
import { askName } from './welcome.js'

const FLIGHT = 4.2 // s, from the window back to the student

/**
 * Module A. Hall of the science station: the student chooses an experiment on the screens.
 * @returns {import('../core/contracts.js').LabScene}
 */
export function createHubScene() {
  const bounds = { minX: -6.8, maxX: 6.8, minZ: -6, maxZ: 6.9, height: 6.2 }
  const guide = createGuide()
  const group = new T.Group(), path = new T.PerspectiveCamera()
  let ctx, player, spots, can, station, safety, busy = false, intro = null, welcomed = false

  async function welcome() {
    welcomed = true
    intro = { time: 0, hold: true } // The Earth in the window is the background of the first screen.
    const name = await askName(ctx.store.name)
    player.character.root.rotation.y = 0
    ctx.input.lock()
    // Another name means another student: start with an empty profile.
    if (name !== ctx.store.name) ctx.store.reset()
    ctx.store.set({ name })
    can.wave(5)
    intro = { time: 0 }
    station.reset()
    await narrate(can, [
      { id: 'welcome-1', text: `Hoş geldin ${name}! Ben Can, bilim arkadaşın.` },
      { id: 'welcome-2', mood: 'stubborn' },
      { id: 'welcome-3', mood: 'thinking' },
      { id: 'welcome-4' }
    ])
  }
  /** Choose on the screens, get ready for the laboratory once, and go straight to the experiment. */
  async function choose() {
    if (busy) return
    const choice = await pickExperiment(ctx.store.completedExperiments)
    if (!choice) return ctx.input.lock()
    busy = true
    hush()
    ctx.input.lock()
    // The planets are free; a laboratory needs clean hands and safety gear.
    if (choice.to !== 'planet-lab') {
      if (!safety.washed) await safety.wash()
      if (!safety.dressed) await safety.dress()
    }
    busy = false
    ctx.bus.emit('scene:goto', { to: choice.to, params: choice.id ? { play: choice.id } : {} })
  }

  /** Starts close to the window and glides back to the normal camera behind the student. */
  function arrive(dt) {
    const { camera, input } = ctx
    if (!intro.hold) intro.time += dt
    if (intro.time >= FLIGHT || (intro.time > .6 && (input.move.x || input.move.y))) {
      intro = null
      return
    }
    const t = T.MathUtils.smootherstep(intro.time, 0, FLIGHT)
    path.position.set(0, 3 - t * .8, -6.4 + t * 13)
    path.lookAt(1.2 * (1 - t), 3 - t * 1.2, -30)
    const land = T.MathUtils.smoothstep(t, .7, 1)
    camera.position.lerpVectors(path.position, camera.position, land)
    camera.quaternion.slerpQuaternions(path.quaternion, camera.quaternion, land)
  }
  return {
    id: 'hub',
    init(context) {
      ctx = context
      player = getPlayer(ctx)
      spots = createInteractions(ctx, player.position)
      station = createStation()
      group.add(station.group, guide.mesh)

      const lamp = new T.DirectionalLight(0xffffff, 1.7)
      lamp.position.set(-3, 12, 5)
      lamp.castShadow = true
      lamp.shadow.mapSize.set(1024, 1024)
      lamp.shadow.normalBias = .03
      Object.assign(lamp.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, far: 30 })
      group.add(lamp, new T.HemisphereLight(0xeaf4ff, 0x5f7290, 1.15))
      spots.add({ ...station.spot, label: 'Deney seç', use: choose })

      can = createCan()
      can.root.position.set(-2.5, 1.2, -1.3)
      group.add(can.root)
      safety = createSafetyArea(player, can)
      group.add(safety.group)
      const wash = { ...safety.sink, auto: false, label: 'Ellerini yıka', enabled: () => !safety.washed, use: () => safety.wash() }
      const dress = {
        ...safety.stage, auto: false, label: 'Önlük, gözlük ve eldiveni tak', enabled: () => !safety.dressed,
        use: () => safety.washed ? safety.dress() : narrate(can, [{ id: 'gate-wash', mood: 'stubborn' }])
      }
      for (const spot of [wash, dress]) {
        spots.add(spot)
        spots.add({ ...spot, radius: .65, touch: true })
      }
    },
    enter() {
      ctx.scene.add(group)
      player.enter({ bounds, colliders: [safety.collider, station.collider], spawn: { x: 0, z: 2.9 } })
      if (!welcomed) welcome()
    },
    update(dt) {
      if (!safety.active) {
        player.update(dt)
        spots.update()
      } else spots.clear()
      if (intro) arrive(dt)
      safety.update(dt, ctx.camera)
      station.update(dt)
      guide.update(dt, player.position, safety.active || intro ? null : station.spot)
      can.update(dt, ctx.camera.position)
    },
    exit() {
      hush()
      spots.clear()
      player.exit()
      group.removeFromParent()
    },
    dispose() {
      station.dispose()
      disposeTree(group)
    }
  }
}
