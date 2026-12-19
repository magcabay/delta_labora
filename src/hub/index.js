import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import biologyView from '../assets/portal-biology.jpg'
import chemistryView from '../assets/portal-chemistry.jpg'
import physicsView from '../assets/portal-physics.jpg'
import { createCan } from '../core/can.js'
import { createInteractions } from '../core/interactions.js'
import { getPlayer } from '../core/player.js'
import { createPortal } from '../core/portal.js'
import { disposeTree } from '../core/room.js'
import { createSky } from '../core/sky.js'
import { hush, narrate } from '../core/speech.js'
import { createGuide } from './guide.js'
import { createHologram } from './hologram.js'
import { createSafetyArea } from './safety.js'
import { chooseLook } from './choose.js'
import { askName } from './welcome.js'

const RADIUS = 11
const PORTALS = [
  { to: 'physics-lab', label: 'FİZİK — İmkânsız Evrenler', use: 'Fizik laboratuvarına ışınlan', color: 0x2f9dff, image: physicsView, x: -4.9, z: -5.3, turn: .5 },
  { to: 'chem-lab', label: 'KİMYA — Molekül Odası', use: 'Kimya laboratuvarına ışınlan', color: 0xa04dff, image: chemistryView, x: 0, z: -7, turn: 0 },
  { to: 'bio-lab', label: 'BİYOLOJİ — Canlı Sera', use: 'Biyoloji laboratuvarına ışınlan', color: 0x2fe070, image: biologyView, x: 4.9, z: -5.3, turn: -.5 },
  { to: 'planet-lab', label: 'GEZEGENLER — Güneş Sistemi', use: 'Gezegen laboratuvarına ışınlan', color: 0xff8438, x: 8, z: .5, turn: -1.5 }
]

/** Glass dome on a polished floor. */
function createDome() {
  const group = new T.Group()
  const frame = new T.MeshStandardMaterial({ color: 0xd9e3ee, metalness: .2, roughness: .35 })
  const light = new T.MeshBasicMaterial({ color: new T.Color(0x2fa8f0).multiplyScalar(1.5) })
  const mirror = new Reflector(new T.CircleGeometry(RADIUS, 64), { textureWidth: 640, textureHeight: 360, color: 0xb9c6d4 })
  const tint = new T.Mesh(new T.CircleGeometry(RADIUS, 64),
    new T.MeshStandardMaterial({ color: 0x8fa6bf, transparent: true, opacity: .68, roughness: .5 }))
  mirror.rotation.x = tint.rotation.x = -Math.PI / 2
  tint.position.y = .004
  tint.receiveShadow = true
  group.add(mirror, tint)
  for (let i = 0; i < 6; i++) {
    const rib = new T.Mesh(new T.TorusGeometry(RADIUS, .13, 8, 64, Math.PI), frame)
    rib.rotation.y = i * Math.PI / 6 + Math.PI / 12
    group.add(rib)
  }
  for (const height of [4.2, 8]) {
    const ring = new T.Mesh(new T.TorusGeometry(Math.sqrt(RADIUS ** 2 - height ** 2), .08, 8, 96), frame)
    ring.position.y = height
    ring.rotation.x = Math.PI / 2
    group.add(ring)
  }
  const wall = new T.Mesh(new T.CylinderGeometry(RADIUS, RADIUS, .9, 64, 1, true),
    new T.MeshStandardMaterial({ color: 0xb3c4d6, side: T.BackSide, roughness: .5 }))
  wall.position.y = .45
  const strip = new T.Mesh(new T.TorusGeometry(RADIUS - .05, .025, 8, 128), light)
  strip.position.y = .92
  strip.rotation.x = Math.PI / 2
  group.add(wall, strip)
  return { group, mirror }
}

/**
 * Module A. Portal hall.
 * @returns {import('../core/contracts.js').LabScene}
 */
export function createHubScene() {
  const pedestal = new T.Mesh(new T.TorusGeometry(.75, .022, 10, 80).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: new T.Color(0x2fa8f0).multiplyScalar(1.7) }))
  const bounds = { minX: -6.8, maxX: 7, minZ: -6.9, maxZ: 7.5, height: 6 }
  const guide = createGuide(), hologram = createHologram()
  const group = new T.Group(), portals = [], orbit = new T.PerspectiveCamera()
  let ctx, player, spots, can, dome, sky, safety, intro = null, choosing = null, welcomed = false

  async function welcome() {
    welcomed = true
    const name = await askName(ctx.store.name)
    choosing = { time: 0 }
    const look = await chooseLook(name, ctx.store.look, id => {
      player.character.setLook(id)
      player.character.greet()
      player.beam()
      choosing.turn = 2.6
    })
    choosing = null
    player.character.root.rotation.y = 0
    ctx.input.lock()
    // Another name means another student: start with an empty profile.
    if (name !== ctx.store.name) ctx.store.reset()
    ctx.store.set({ name, look })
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

  /** The student on a ring of light, seen from the front with the portals behind. */
  function showcase(dt) {
    choosing.time += dt
    choosing.turn = T.MathUtils.damp(choosing.turn, 0, 3, dt)
    const { root } = player.character, { x, z } = player.position
    root.visible = true
    root.rotation.y = Math.PI + choosing.turn + Math.sin(choosing.time * .7) * .22
    const near = T.MathUtils.smoothstep(choosing.time, 0, 1.8)
    ctx.camera.position.set(x + (1 - near) * 2.5, 1.35 + (1 - near) * 2.2, z + 2.55 + (1 - near) * 2.5)
    ctx.camera.lookAt(x, .78, z)
  }

  /** Circles from the student's face to the normal camera behind the back. */
  function present(dt) {
    const { camera, input } = ctx
    intro.time += dt
    const leave = T.MathUtils.smoothstep(intro.time, 3.6, 5)
    if (leave === 1 || input.move.x || input.move.y) {
      intro = null
      return
    }
    const angle = player.character.root.rotation.y + Math.PI - .5 + T.MathUtils.smoothstep(intro.time, 0, 4.6) * 2.6
    orbit.position.set(player.position.x + Math.sin(angle) * 2.3, 1.45, player.position.z + Math.cos(angle) * 2.3)
    orbit.lookAt(player.position.x, 1.05, player.position.z)
    camera.position.lerpVectors(orbit.position, camera.position, leave)
    camera.quaternion.slerpQuaternions(orbit.quaternion, camera.quaternion, leave)
  }
  return {
    id: 'hub',
    init(context) {
      ctx = context
      player = getPlayer(ctx)
      spots = createInteractions(ctx, player.position)
      dome = createDome()
      sky = createSky()
      hologram.root.position.set(0, 5, -8.6)
      pedestal.position.set(0, .02, 5)
      group.add(pedestal, sky.mesh, dome.group, guide.mesh, hologram.root)

      const sun = new T.DirectionalLight(0xfff0d8, 2)
      sun.position.set(3, 9, 7)
      sun.castShadow = true
      sun.shadow.mapSize.set(1024, 1024)
      sun.shadow.normalBias = .03
      Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, far: 30 })
      group.add(sun, new T.HemisphereLight(0xd5e8ff, 0x5f7188, 1.05))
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
      if (choosing) showcase(dt)
      if (intro) present(dt)
      pedestal.visible = choosing !== null
      safety.update(dt, ctx.camera)
      portals[0].calling = safety.ready && !ctx.store.completedExperiments.includes('gravity')
      for (const portal of portals) portal.update(dt)
      sky.update(dt)
      hologram.update(dt)
      const next = !safety.washed ? safety.sink : !safety.dressed ? safety.stage : PORTALS[0]
      guide.update(dt, player.position, safety.active || intro || choosing ? null : next)
      can.update(dt, ctx.camera.position)
    },
    exit() {
      hush()
      spots.clear()
      player.exit()
      group.removeFromParent()
    },
    dispose() {
      dome.mirror.dispose()
      disposeTree(group)
    }
  }
}
