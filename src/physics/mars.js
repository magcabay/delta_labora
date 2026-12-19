import * as T from 'three'
import { createPortal } from '../core/portal.js'
import { disposeTree } from '../core/room.js'
import { createSign } from '../core/sign.js'

const SKY = 0xc98a5e, FLAT = 16

/** Small repeatable random numbers, so Mars looks the same on every visit. */
function seeded(seed) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }
}

function dust(random) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const pen = canvas.getContext('2d')
  pen.fillStyle = '#a5532c'
  pen.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 2600; i++) {
    const shade = 120 + random() * 90
    pen.fillStyle = `rgba(${shade + 50}, ${shade * .55}, ${shade * .32}, ${.15 + random() * .35})`
    const size = random() ** 3 * 9 + 1
    pen.fillRect(random() * 256, random() * 256, size, size)
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(40, 40)
  map.anisotropy = 8
  return map
}

/**
 * The Mars surface around the drop tube: a flat landing area, hills, rocks, drifting dust,
 * the research base and a portal back to the laboratory.
 * @param {{x:number, z:number}} tube Where the drop tube stands
 */
export function createMars(tube) {
  const random = seeded(4207)
  const group = new T.Group()
  const bounds = { minX: -18, maxX: 18, minZ: -16, maxZ: 16, height: 14 }
  const colliders = []
  const rock = new T.MeshStandardMaterial({ color: 0x7a3a22, roughness: .95, flatShading: true })
  const metal = new T.MeshStandardMaterial({ color: 0xb8c4d2, metalness: .75, roughness: .3 })
  const glow = new T.MeshBasicMaterial({ color: new T.Color(0x45bdf7).multiplyScalar(1.8) })

  const ground = new T.PlaneGeometry(300, 300, 150, 150).rotateX(-Math.PI / 2)
  const points = ground.attributes.position
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i), z = points.getZ(i)
    const rise = T.MathUtils.smoothstep(Math.hypot(x, z), FLAT, FLAT + 45)
    const hills = Math.sin(x * .05 + 1) * Math.cos(z * .06) * 6 + Math.sin(x * .17 + z * .11) * 1.6 + Math.sin(x * .5) * Math.sin(z * .43) * .3
    points.setY(i, (hills + 3) * rise)
  }
  ground.computeVertexNormals()
  const floor = new T.Mesh(ground, new T.MeshStandardMaterial({ map: dust(random), roughness: .97 }))
  floor.receiveShadow = true
  group.add(floor)

  for (let i = 0; i < 90; i++) {
    const angle = random() * Math.PI * 2, distance = FLAT + 2 + random() ** 1.5 * 70
    const size = .4 + random() ** 2 * 3
    const stone = new T.Mesh(new T.DodecahedronGeometry(size, 0), rock)
    stone.position.set(Math.cos(angle) * distance, size * .3, Math.sin(angle) * distance)
    stone.rotation.set(random() * 3, random() * 3, random() * 3)
    stone.scale.y = .5 + random() * .5
    stone.castShadow = stone.receiveShadow = true
    group.add(stone)
  }
  // Pebbles inside the walkable area are too small to block anyone.
  for (let i = 0; i < 40; i++) {
    const pebble = new T.Mesh(new T.DodecahedronGeometry(.06 + random() * .12, 0), rock)
    pebble.position.set((random() - .5) * 30, .03, (random() - .5) * 28)
    if (Math.hypot(pebble.position.x - tube.x, pebble.position.z - tube.z) < 2.5) continue
    group.add(pebble)
  }

  const pad = new T.Mesh(new T.CylinderGeometry(1.9, 2.05, .08, 64), metal)
  pad.position.set(tube.x, .04, tube.z)
  pad.receiveShadow = true
  const ring = new T.Mesh(new T.TorusGeometry(1.8, .02, 8, 96).rotateX(Math.PI / 2), glow)
  ring.position.set(tube.x, .085, tube.z)
  group.add(pad, ring)

  // Research base: a glass dome where Can works.
  const dome = new T.Mesh(new T.SphereGeometry(5, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), new T.MeshPhysicalMaterial({
    color: 0xd9ecff, transparent: true, opacity: .28, roughness: .1, metalness: .2, side: T.DoubleSide, depthWrite: false
  }))
  dome.position.set(9, 0, -24)
  const rim = new T.Mesh(new T.TorusGeometry(5, .18, 12, 80).rotateX(Math.PI / 2), metal)
  rim.position.copy(dome.position)
  const base = createSign('Mars Araştırma Üssü', { height: .45 })
  base.position.set(9, 6, -24)
  group.add(dome, rim, base)

  const sign = createSign(`Mars · g ölçüm alanı`, { height: .24 })
  sign.position.set(tube.x - 1.6, 2.1, tube.z + .3)
  group.add(sign)

  const portal = createPortal({ label: 'Fizik Laboratuvarı', color: 0x2f8fd0 })
  const door = { x: tube.x + 7.5, z: tube.z + 1.5, turn: -Math.PI / 2 }
  portal.root.position.set(door.x, 0, door.z)
  portal.root.rotation.y = door.turn
  group.add(portal.root)

  const sun = new T.DirectionalLight(0xffe1c4, 2.4)
  sun.position.set(14, 22, 10)
  sun.target.position.set(tube.x, 0, tube.z)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.bias = -.0004
  sun.shadow.normalBias = .03
  Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, far: 70 })
  group.add(sun, sun.target, new T.HemisphereLight(0xffcfa8, 0x6a2c16, 1.5))

  // Fine dust drifting in the thin air.
  const count = 700, specks = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    specks[i * 3] = (random() - .5) * 40
    specks[i * 3 + 1] = random() * 9
    specks[i * 3 + 2] = (random() - .5) * 40
  }
  const cloud = new T.BufferGeometry()
  cloud.setAttribute('position', new T.BufferAttribute(specks, 3))
  const motes = new T.Points(cloud, new T.PointsMaterial({ color: 0xf0b483, size: .05, transparent: true, opacity: .7, depthWrite: false }))
  group.add(motes)

  return {
    group, bounds, colliders, portal,
    sky: new T.Color(SKY),
    fog: new T.Fog(SKY, 30, 170),
    /** Where to stand to use the portal. */
    door: { x: door.x - 1.7, z: door.z },
    update(dt) {
      portal.update(dt)
      const position = cloud.attributes.position
      for (let i = 0; i < count; i++) {
        let x = position.getX(i) + dt * .45, y = position.getY(i) + Math.sin(i + x) * dt * .05
        if (x > 20) x -= 40
        position.setXY(i, x, y)
      }
      position.needsUpdate = true
    },
    dispose: () => disposeTree(group)
  }
}
