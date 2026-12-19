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
import { createSpace } from '../core/space.js'
import { hush, narrate } from '../core/speech.js'
import { createSafetyArea } from './safety.js'
import { askName } from './welcome.js'

const RADIUS = 11
const PORTALS = [
  { to: 'physics-lab', label: 'FİZİK — İmkânsız Evrenler', use: 'Fizik laboratuvarına ışınlan', color: 0x2f9dff, image: physicsView, x: -4.9, z: -5.3, turn: .5 },
  { to: 'chem-lab', label: 'KİMYA — Molekül Odası', use: 'Kimya laboratuvarına ışınlan', color: 0xa04dff, image: chemistryView, x: 0, z: -7, turn: 0 },
  { to: 'bio-lab', label: 'BİYOLOJİ — Canlı Sera', use: 'Biyoloji laboratuvarına ışınlan', color: 0x2fe070, image: biologyView, x: 4.9, z: -5.3, turn: -.5 },
  { to: 'planet-lab', label: 'GEZEGENLER — Güneş Sistemi', use: 'Gezegen laboratuvarına ışınlan', color: 0xff8438, x: 8, z: .5, turn: -1.5 }
]

/** Glass dome on a dark mirror floor. */
function createDome() {
  const group = new T.Group()
  const frame = new T.MeshStandardMaterial({ color: 0x4d6078, metalness: .6, roughness: .4 })
  const light = new T.MeshBasicMaterial({ color: new T.Color(0x52c8ff).multiplyScalar(2) })
  const mirror = new Reflector(new T.CircleGeometry(RADIUS, 64), { textureWidth: 640, textureHeight: 360, color: 0x8f9bb0 })
  const tint = new T.Mesh(new T.CircleGeometry(RADIUS, 64),
    new T.MeshStandardMaterial({ color: 0x0c1626, transparent: true, opacity: .62, roughness: .5, metalness: .2 }))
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
  const wall = new T.Mesh(new T.CylinderGeometry(RADIUS, RADIUS, .7, 64, 1, true),
    new T.MeshStandardMaterial({ color: 0x223149, side: T.BackSide, roughness: .5 }))
  wall.position.y = .35
  const strip = new T.Mesh(new T.TorusGeometry(RADIUS - .05, .025, 8, 128), light)
  strip.position.y = .72
  strip.rotation.x = Math.PI / 2
  group.add(wall, strip)
  return { group, mirror }
}

/**
 * Module A. Portal hall.
 * @returns {import('../core/contracts.js').LabScene}
 */
export function createHubScene() {
  const bounds = { minX: -6.8, maxX: 7, minZ: -6.9, maxZ: 7.5, height: 6 }
  const group = new T.Group(), portals = [], orbit = new T.PerspectiveCamera()
  let ctx, player, spots, can, dome, safety, dressSpots, intro = null, welcomed = false

  async function welcome() {
    welcomed = true
    const name = await askName(ctx.store.name)
    ctx.store.set({ name })
    can.wave(5)
    intro = { time: 0 }
    await narrate(can, [
      { text: `Hoş geldin ${name}! Ben Can, bilim arkadaşın.` },
      { text: 'Baştan söyleyeyim: bence ağır cisimler her zaman daha hızlı düşer!', mood: 'stubborn' },
      { text: 'Yanıldığımı düşünüyorsan deneyle kanıtla.', mood: 'thinking' },
      { text: 'Ama önce solundaki güvenlik alanına gel, ekipmanlarını takalım.' }
    ])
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
      group.add(createSpace(), dome.group)

      const sun = new T.DirectionalLight(0xcfe3ff, 2)
      sun.position.set(3, 9, 7)
      group.add(sun, new T.HemisphereLight(0x8fb8ff, 0x182338, 1.1))
      for (const { to, label, use, color, image, x, z, turn } of PORTALS) {
        const portal = createPortal({ label, color, image })
        portal.root.position.set(x, 0, z)
        portal.root.rotation.y = turn
        const light = new T.PointLight(color, 14, 7)
        light.position.set(0, 1.5, 1)
        portal.root.add(light)
        group.add(portal.root)
        portals.push(portal)
        const travel = () => ctx.bus.emit('scene:goto', { to })
        const at = distance => ({ x: x + Math.sin(turn) * distance, z: z + Math.cos(turn) * distance })
        spots.add({ ...at(2.4), radius: 1.7, label: use, use: travel })
        spots.add({ ...at(.3), touch: true, label: use, use: travel })
      }

      can = createCan()
      can.root.position.set(-1.25, 1.2, -1)
      group.add(can.root)
      safety = createSafetyArea(player, can)
      group.add(safety.group)
      const dress = { ...safety.spot, label: 'Önlük, gözlük ve eldiveni tak', use: () => safety.dress() }
      dressSpots = [dress, { ...dress, radius: .6, touch: true }]
      dressSpots.forEach(spots.add)
    },
    enter() {
      ctx.scene.add(group)
      player.enter({ bounds, spawn: { x: 0, z: 5 } })
      if (!welcomed) welcome()
    },
    update(dt) {
      if (!safety.active) {
        player.update(dt)
        if (safety.dressed) for (const spot of dressSpots) spot.radius = 0
        spots.update()
      } else spots.clear()
      if (intro) present(dt)
      safety.update(dt, ctx.camera)
      for (const portal of portals) portal.update(dt)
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
