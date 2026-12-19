import * as T from 'three'

/** Frees the geometries, materials and textures below a node. */
export function disposeTree(node) {
  node.removeFromParent()
  node.traverse(({ geometry, material }) => {
    geometry?.dispose()
    for (const item of [material ?? []].flat()) {
      for (const value of Object.values(item)) if (value?.isTexture) value.dispose()
      item.dispose()
    }
  })
}

/** Flat label with Turkish text, drawn with the embedded UI font. */
export function createSign(text, { height = .34, color = '#ffffff', background = '#0d2b3a' } = {}) {
  const canvas = document.createElement('canvas')
  const pen = canvas.getContext('2d')
  const font = '600 72px Oxanium, sans-serif'
  pen.font = font
  canvas.width = Math.ceil(pen.measureText(text).width) + 80
  canvas.height = 128
  pen.fillStyle = background
  pen.fillRect(0, 0, canvas.width, canvas.height)
  pen.font = font
  pen.fillStyle = color
  pen.textAlign = 'center'
  pen.textBaseline = 'middle'
  pen.fillText(text, canvas.width / 2, 68)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return new T.Mesh(
    new T.PlaneGeometry(height * canvas.width / canvas.height, height),
    new T.MeshBasicMaterial({ map, toneMapped: false })
  )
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

/**
 * Lit laboratory room centred on the origin, with helpers to furnish it.
 * Pass bounds and colliders to player.enter().
 */
export function createRoom({ width = 14, depth = 12, height = 4, accent = 0x2bb8a3 } = {}) {
  const group = new T.Group()
  const bounds = { minX: -width / 2, maxX: width / 2, minZ: -depth / 2, maxZ: depth / 2, height }
  const colliders = []
  const standard = (color, extra) => new T.MeshStandardMaterial({ color, roughness: .75, ...extra })

  function add(geometry, material, x, y, z) {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    group.add(mesh)
    return mesh
  }
  function box(w, h, d, material, x, y, z) {
    const mesh = add(new T.BoxGeometry(w, h, d), material, x, y, z)
    mesh.castShadow = mesh.receiveShadow = true
    return mesh
  }

  const floor = add(new T.PlaneGeometry(width, depth),
    standard(0xffffff, { map: tiles(width, depth, '#dfe7ea', '#b9c6cc'), roughness: .45 }), 0, 0, 0)
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  const ceiling = add(new T.PlaneGeometry(width, depth), standard(0xf4f7f8), 0, height, 0)
  ceiling.rotation.x = Math.PI / 2
  const walls = [
    [width, 0, bounds.minZ, 0], [width, 0, bounds.maxZ, Math.PI],
    [depth, bounds.minX, 0, Math.PI / 2], [depth, bounds.maxX, 0, -Math.PI / 2]
  ]
  for (const [length, x, z, turn] of walls) {
    const wall = add(new T.PlaneGeometry(length, height), standard(0xe9f0f2), x, height / 2, z)
    wall.rotation.y = turn
    wall.receiveShadow = true
    const stripe = add(new T.BoxGeometry(length, .12, .03), standard(accent), x, 1.05, z)
    stripe.rotation.y = turn
  }
  for (let x = bounds.minX + 2.5; x < bounds.maxX - 1; x += 4) {
    for (let z = bounds.minZ + 2.5; z < bounds.maxZ - 1; z += 3.5) {
      const panel = add(new T.PlaneGeometry(1.8, .5), new T.MeshBasicMaterial({ color: 0xffffff }), x, height - .02, z)
      panel.rotation.x = Math.PI / 2
    }
  }

  const sun = new T.DirectionalLight(0xfff4e2, 1.7)
  sun.position.set(width * .25, height + 8, depth * .35)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.bias = -.0004
  sun.shadow.normalBias = .03
  const reach = Math.hypot(width, depth) / 2
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, far: 40 })
  group.add(sun, sun.target, new T.HemisphereLight(0xffffff, 0xb8c4c8, 1.5))

  return {
    group, bounds, colliders,
    /** Laboratory bench that blocks the player. */
    addBench({ x, z, w = 2.2, d = .9 }) {
      box(w, .07, d, standard(0x2d4652, { roughness: .35 }), x, .93, z)
      box(w - .12, .9, d - .12, standard(0xffffff), x, .45, z)
      colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, height: .97 })
    },
    /** Door on a wall. turn 0 faces +Z. Returns the spot where a visitor stands. */
    addDoor({ x, z, turn = 0, label, color = accent }) {
      const door = new T.Group()
      door.position.set(x, 0, z)
      door.rotation.y = turn
      group.add(door)
      const place = (mesh, px, py, pz) => { mesh.position.set(px, py, pz); door.add(mesh) }
      const frame = standard(color, { emissive: color, emissiveIntensity: .35 })
      place(new T.Mesh(new T.BoxGeometry(.12, 2.5, .16), frame), -.86, 1.25, .04)
      place(new T.Mesh(new T.BoxGeometry(.12, 2.5, .16), frame), .86, 1.25, .04)
      place(new T.Mesh(new T.BoxGeometry(1.84, .12, .16), frame), 0, 2.5, .04)
      place(new T.Mesh(new T.BoxGeometry(1.6, 2.44, .06), standard(0x35505d)), 0, 1.22, .02)
      place(new T.Mesh(new T.BoxGeometry(.7, .8, .02),
        new T.MeshBasicMaterial({ color: 0xbfeaf5 })), 0, 1.65, .06)
      place(createSign(label), 0, 2.85, .06)
      return { x: x + Math.sin(turn) * 1.1, z: z + Math.cos(turn) * 1.1 }
    },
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
