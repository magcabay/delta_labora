import * as T from 'three'
import biologyView from '../assets/portal-biology.jpg'
import chemistryView from '../assets/portal-chemistry.jpg'
import physicsView from '../assets/portal-physics.jpg'
import { createCan } from '../core/can.js'
import { createInteractions } from '../core/interactions.js'
import { getPlayer } from '../core/player.js'
import { createPortal } from '../core/portal.js'
import { disposeTree } from '../core/room.js'
import { hush, narrate } from '../core/speech.js'
import { createGuide } from './guide.js'
import { createIslands } from './islands.js'
import { createSafetyArea } from './safety.js'
import { askName } from './welcome.js'

const FLIGHT = 4.6 // s, from the clouds down to the student
const PORTALS = [
  { to: 'physics-lab', label: 'FİZİK — İmkânsız Evrenler', use: 'Fizik laboratuvarına ışınlan', color: 0x2f9dff, image: physicsView, x: -4.9, z: -5.3, turn: .5 },
  { to: 'chem-lab', label: 'KİMYA — Molekül Odası', use: 'Kimya laboratuvarına ışınlan', color: 0xa04dff, image: chemistryView, x: 0, z: -7, turn: 0 },
  { to: 'bio-lab', label: 'BİYOLOJİ — Canlı Sera', use: 'Biyoloji laboratuvarına ışınlan', color: 0x2fe070, image: biologyView, x: 4.9, z: -5.3, turn: -.5 },
  { to: 'planet-lab', label: 'GEZEGENLER — Güneş Sistemi', use: 'Gezegen laboratuvarına ışınlan', color: 0xff8438, x: 8, z: .5, turn: -1.5 }
]

/**
 * Module A. Portal hall.
 * @returns {import('../core/contracts.js').LabScene}
 */
export function createHubScene() {
  const bounds = { minX: -6.8, maxX: 7, minZ: -6.9, maxZ: 7.5, height: 6 }
  const guide = createGuide()
  const group = new T.Group(), portals = [], path = new T.PerspectiveCamera()
  let ctx, player, spots, can, islands, safety, intro = null, welcomed = false

  async function welcome() {
    welcomed = true
    const name = await askName(ctx.store.name)
    player.character.root.rotation.y = 0
    ctx.input.lock()
    // Another name means another student: start with an empty profile.
    if (name !== ctx.store.name) ctx.store.reset()
    ctx.store.set({ name })
    can.wave(5)
    intro = { time: 0 }
    await narrate(can, [
      { id: 'welcome-1', text: `Hoş geldin ${name}! Ben Can, bilim arkadaşın.` },
      { id: 'welcome-2', mood: 'stubborn' },
      { id: 'welcome-3', mood: 'thinking' },
      { id: 'welcome-4' }
    ])
  }
  /** Laboratories open only for students who are washed and dressed. The planets are free. */
  function leaveFor(to) {
    if (to === 'planet-lab' || safety.ready) return ctx.bus.emit('scene:goto', { to })
    narrate(can, [{ id: safety.washed ? 'gate-gear' : 'gate-wash', mood: 'stubborn' }])
  }

  /** Flies out of a cloud, over the islands and down to the normal camera behind the student. */
  function arrive(dt) {
    const { camera, input } = ctx
    intro.time += dt
    if (intro.time >= FLIGHT || (intro.time > .6 && (input.move.x || input.move.y))) {
      intro = null
      return
    }
    const t = T.MathUtils.smootherstep(intro.time, 0, FLIGHT), turn = (1 - t) ** 1.5 * .75, far = 9 + (1 - t) ** 1.6 * 46
    path.position.set(Math.sin(turn) * far, 3 + (1 - t) ** 1.5 * 25, Math.cos(turn) * far)
    path.lookAt(0, 1.2 + t * .8, -9 * (1 - t) - 2 * t)
    const land = T.MathUtils.smoothstep(t, .72, 1)
    camera.position.lerpVectors(path.position, camera.position, land)
    camera.quaternion.slerpQuaternions(path.quaternion, camera.quaternion, land)
  }
  return {
    id: 'hub',
    init(context) {
      ctx = context
      player = getPlayer(ctx)
      spots = createInteractions(ctx, player.position)
      islands = createIslands()
      group.add(islands.group, guide.mesh)

      const sun = new T.DirectionalLight(0xffdca8, 2.6)
      sun.position.set(-14, 14, 5)
      sun.castShadow = true
      sun.shadow.mapSize.set(2048, 2048)
      sun.shadow.normalBias = .03
      Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, far: 45 })
      group.add(sun, new T.HemisphereLight(0xdcebff, 0xa98a80, .95))
      for (const { to, label, use, color, image, x, z, turn } of PORTALS) {
        const portal = createPortal({ label, color, image })
        portal.root.position.set(x, 0, z)
        portal.root.rotation.y = turn
        const light = new T.PointLight(color, 8, 5)
        light.position.set(0, 1.5, 1)
        portal.root.add(light)
        group.add(portal.root)
        portals.push(portal)
        const travel = () => leaveFor(to)
        const at = distance => ({ x: x + Math.sin(turn) * distance, z: z + Math.cos(turn) * distance })
        spots.add({ ...at(2.4), radius: 1.7, auto: false, label: use, use: travel })
        spots.add({ ...at(.3), touch: true, label: use, use: travel })
      }

      can = createCan()
      can.root.position.set(-1.25, 1.2, -1)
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
      player.enter({ bounds, colliders: [safety.collider], spawn: { x: 0, z: 5 } })
      if (!welcomed) welcome()
    },
    update(dt) {
      if (!safety.active) {
        player.update(dt)
        spots.update()
      } else spots.clear()
      if (intro) arrive(dt)
      safety.update(dt, ctx.camera)
      portals[0].calling = safety.ready && !ctx.store.completedExperiments.includes('gravity')
      for (const portal of portals) portal.update(dt)
      islands.update(dt)
      const next = !safety.washed ? safety.sink : !safety.dressed ? safety.stage : PORTALS[0]
      guide.update(dt, player.position, safety.active || intro ? null : next)
      can.update(dt, ctx.camera.position)
    },
    exit() {
      hush()
      spots.clear()
      player.exit()
      group.removeFromParent()
    },
    dispose: () => disposeTree(group)
  }
}
