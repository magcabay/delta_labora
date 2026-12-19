import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { createCabinetWall, createStool } from './decor.js'
import { noiseShader } from './noise.js'
import { createPortal } from './portal.js'
import { createSign } from './sign.js'
import { createSpace } from './space.js'

/** Frees the geometries, materials and textures below a node. */
export function disposeTree(node) {
  node.removeFromParent()
  node.traverse(({ geometry, material }) => {
    geometry?.dispose()
    for (const item of [material ?? []].flat()) {
      for (const value of Object.values(item)) if (value?.isTexture) value.dispose()
      for (const { value } of Object.values(item.uniforms ?? {})) if (value?.isTexture) value.dispose()
      item.dispose()
    }
  })
}

function tiles(width, depth, light, dark) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const pen = canvas.getContext('2d')
  pen.fillStyle = dark
  pen.fillRect(0, 0, 128, 128)
  pen.fillStyle = light
  pen.fillRect(2, 2, 124, 124)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(width, depth)
  map.anisotropy = 8
  return map
}

/** Look of each subject. land: near colours and haze of the view outside. */
const THEMES = {
  physics: { accent: 0x2f9dff, wall: 0xa9b7c7, low: 0x6f8196, floor: ['#8f9dad', '#73818f'], land: [0x7a2f16, 0xe08a52, 0x8a4630] },
  chemistry: { accent: 0xa45cf5, wall: 0xb3adc4, low: 0x645a80, floor: ['#9a94ab', '#767089'], land: [0x2c2350, 0x7d6bc0, 0x3a2c68] },
  biology: { accent: 0x35c878, wall: 0xb0c2b4, low: 0x5e8069, floor: ['#a58f72', '#84705a'], land: [0x1c5a2a, 0x7cc25a, 0x8fc6da], day: true }
}

/** Landscape seen through the window. */
function createPlain([low, high, haze]) {
  const geometry = new T.PlaneGeometry(240, 120, 90, 60).rotateX(-Math.PI / 2)
  const points = geometry.attributes.position
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i), z = points.getZ(i), far = T.MathUtils.smoothstep(-z, -40, 60)
    const hills = Math.sin(x * .09 + 1) * Math.cos(z * .12) + Math.sin(x * .23 + z * .17) * .4 + Math.sin(x * .61) * Math.sin(z * .53) * .15
    points.setY(i, hills * (.5 + far * 4.5))
  }
  geometry.computeVertexNormals()
  const uniforms = { low: { value: new T.Color(low) }, high: { value: new T.Color(high) }, haze: { value: new T.Color(haze) } }
  const plain = new T.Mesh(geometry, new T.ShaderMaterial({
    uniforms,
    vertexShader: 'varying vec3 world, bent; void main() { bent = normal; world = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.); }',
    fragmentShader: `
      varying vec3 world, bent;
      uniform vec3 low, high, haze;
      ${noiseShader}
      void main() {
        float n = fbm(world * .55), light = max(0., dot(normalize(bent), normalize(vec3(-.7, .45, .4))));
        vec3 color = mix(low, high, n) * (.12 + 1.1 * light);
        gl_FragColor = vec4(mix(color, haze, smoothstep(30., 130., length(world.xz))), 1.);
      }`
  }))
  return plain
}

/**
 * Lit laboratory room centred on the origin, with helpers to furnish it.
 * Pass bounds and colliders to player.enter().
 * theme: physics, chemistry or biology. furnish: side walls that get cabinets.
 */
export function createRoom({ width = 14, depth = 12, height = 4, theme = 'physics', accent = THEMES[theme].accent, furnish = ['left', 'right'] } = {}) {
  const look = THEMES[theme]
  const group = new T.Group()
  const bounds = { minX: -width / 2, maxX: width / 2, minZ: -depth / 2, maxZ: depth / 2, height }
  const colliders = [], portals = []
  const standard = (color, extra) => new T.MeshStandardMaterial({ color, roughness: .75, ...extra })

  function add(geometry, material, x, y, z) {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    group.add(mesh)
    return mesh
  }

  const floor = add(new T.PlaneGeometry(width, depth),
    standard(0xffffff, { map: tiles(width, depth, ...look.floor), roughness: .28, metalness: .05 }), 0, 0, 0)
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  const ceiling = add(new T.PlaneGeometry(width, depth), standard(0x8b98a7), 0, height, 0)
  ceiling.rotation.x = Math.PI / 2
  const walls = [
    [width, 0, bounds.maxZ, Math.PI],
    [depth, bounds.minX, 0, Math.PI / 2], [depth, bounds.maxX, 0, -Math.PI / 2]
  ]
  for (const [length, x, z, turn] of walls) {
    const wall = add(new T.PlaneGeometry(length, height), standard(look.wall), x, height / 2, z)
    wall.rotation.y = turn
    wall.receiveShadow = true
    const panel = add(new T.BoxGeometry(length, 1.05, .04), standard(look.low), x, .525, z)
    panel.rotation.y = turn
    const stripe = add(new T.BoxGeometry(length, .03, .06), new T.MeshBasicMaterial({ color: new T.Color(accent).multiplyScalar(1.8) }), x, 1.05, z)
    stripe.rotation.y = turn
  }
  // Back wall: a wide window with a sill, a top beam and slanted posts.
  const shell = standard(look.low, { roughness: .5 })
  const trim = new T.MeshBasicMaterial({ color: new T.Color(accent).multiplyScalar(1.8) })
  add(new T.BoxGeometry(width, 1, .2), shell, 0, .5, bounds.minZ - .1)
  add(new T.BoxGeometry(width, .5, .2), shell, 0, height - .25, bounds.minZ - .1)
  add(new T.BoxGeometry(width, .03, .03), trim, 0, 1.02, bounds.minZ + .01)
  for (const side of [-1, -.34, .34, 1]) {
    add(new T.BoxGeometry(.18, height, .24), shell, side * width / 2, height / 2, bounds.minZ - .1).rotation.z = side * -.08
  }
  const plain = createPlain(look.land)
  plain.position.set(0, -2.5, bounds.minZ - 62)
  group.add(plain)
  if (look.day) {
    const sky = new T.Mesh(new T.SphereGeometry(390, 24, 16), new T.MeshBasicMaterial({ color: 0x8fc6da, side: T.BackSide, depthWrite: false }))
    sky.renderOrder = -2
    group.add(sky)
  } else group.add(createSpace())
  for (const side of furnish) {
    const sign = side === 'left' ? -1 : 1, length = depth - 2.4, wall = createCabinetWall(length, theme, accent)
    wall.position.set(sign * (width / 2 - .02), 0, 0)
    wall.rotation.y = -sign * Math.PI / 2
    group.add(wall)
    const inner = width / 2 - .68
    colliders.push({ minX: side === 'left' ? -width / 2 : inner, maxX: side === 'left' ? -inner : width / 2, minZ: -length / 2, maxZ: length / 2, height: .96 })
    for (const z of [-.28, .2]) {
      const stool = createStool(accent)
      stool.position.set(sign * (inner - .3), 0, z * length)
      group.add(stool)
      colliders.push({ minX: stool.position.x - .17, maxX: stool.position.x + .17, minZ: stool.position.z - .17, maxZ: stool.position.z + .17, height: .65, camera: false })
    }
  }
  for (let x = bounds.minX + 2.5; x < bounds.maxX - 1; x += 4) {
    for (let z = bounds.minZ + 2.5; z < bounds.maxZ - 1; z += 3.5) {
      const panel = add(new T.PlaneGeometry(1.8, .5), new T.MeshBasicMaterial({ color: new T.Color(.85, 1, 1.1) }), x, height - .02, z)
      panel.rotation.x = Math.PI / 2
    }
  }

  const sun = new T.DirectionalLight(0xfff6e8, 1.9)
  sun.position.set(width * .25, height + 8, depth * .35)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.bias = -.0004
  sun.shadow.normalBias = .03
  const reach = Math.hypot(width, depth) / 2
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, far: 40 })
  group.add(sun, sun.target, new T.HemisphereLight(0xf2f7ff, 0x7c8794, 1.7))

  return {
    group, bounds, colliders,
    /** Laboratory bench that blocks the player. */
    addBench({ x, z, w = 2.2, d = .9 }) {
      const part = (pw, ph, pd, radius, material, y) => {
        const mesh = add(new RoundedBoxGeometry(pw, ph, pd, 4, radius), material, x, y, z)
        mesh.castShadow = mesh.receiveShadow = true
      }
      part(w, .08, d, .035, standard(0x9fb0c4, { metalness: .85, roughness: .25 }), .93)
      part(w - .2, .78, d - .2, .06, standard(0xc3cfdd, { metalness: .2, roughness: .35 }), .5)
      part(w - .3, .12, d - .3, .03, standard(0x243246), .06)
      add(new T.BoxGeometry(w - .5, .025, d - .18), trim, x, .78, z)
      colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, height: .97 })
    },
    /** Portal near a wall. turn 0 faces +Z. Returns the spot where a visitor stands. */
    addDoor({ x, z, turn = 0, label, color = accent, image }) {
      const portal = createPortal({ label, color, image })
      const at = distance => ({ x: x + Math.sin(turn) * distance, z: z + Math.cos(turn) * distance })
      portal.root.position.set(at(.45).x, 0, at(.45).z)
      portal.root.rotation.y = turn
      group.add(portal.root)
      portals.push(portal)
      return at(1.7)
    },
    /** Animates the portals. Call from scene.update(). */
    update(dt) { for (const portal of portals) portal.update(dt) },
    /** Text on a wall or above a station. */
    addSign({ text, x, y = 2.2, z, turn = 0, height: size }) {
      const sign = createSign(text, { height: size })
      sign.position.set(x, y, z)
      sign.rotation.y = turn
      group.add(sign)
      return sign
    },
    dispose: () => disposeTree(group)
  }
}
