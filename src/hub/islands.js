import * as T from 'three'
import panorama from '../assets/cloud-panorama.webp'
import { createPlaza, PLAZA } from './plaza.js'
import { boulderGeometry, earthMaterial, islandGeometry, seeded } from './rock.js'
import { createCrystals, createLeaves, createRocket, createTree, createWaterfall, puffTexture } from './wonders.js'

const FAR = 27, RADIUS = 8.6
// Behind the gates: physics, chemistry, biology, planets. angle 0 is straight ahead, positive to the right.
const ISLANDS = [
  { angle: -.746, seed: 3, sink: 0, wonder: () => createWaterfall() },
  { angle: 0, seed: 11, sink: 0, wonder: ground => createCrystals(ground) },
  { angle: .746, seed: 23, sink: 0, wonder: () => createTree() },
  { angle: 1.62, seed: 37, sink: 0, wonder: () => createRocket() }
]

/** The painted sky. Its low sun stands at the left of the first view. */
function createHeaven() {
  const map = new T.TextureLoader().load(panorama)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = T.RepeatWrapping
  const mesh = new T.Mesh(new T.SphereGeometry(390, 64, 40), new T.ShaderMaterial({
    uniforms: { map: { value: map } }, side: T.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 ray; void main() { ray = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `
      varying vec3 ray; uniform sampler2D map;
      void main() {
        vec3 d = normalize(ray);
        // Straight ahead (-Z) is u = .445; the sun of the picture is at u = .32.
        float u = atan(d.x, -d.z) / 6.2832 + .445, v = asin(d.y) / 3.1416 + .5;
        // Explicit level: the jump at the back would pick the smallest one.
        vec3 color = textureLod(map, vec2(u, v), 0.).rgb;
        // Undo the darkening of the film curve.
        gl_FragColor = vec4(color * .82 + color * color * .28, 1.);
      }`
  }))
  mesh.renderOrder = -2
  mesh.frustumCulled = false
  return mesh
}

/** Loose clouds around and below the islands. They always face the camera. */
function createClouds() {
  const random = seeded(90), COUNT = 80, node = new T.Object3D()
  const material = new T.ShaderMaterial({
    uniforms: { map: { value: puffTexture() }, time: { value: 0 } }, transparent: true, depthWrite: false,
    vertexShader: `
      varying vec2 at; varying float high, close; uniform float time;
      void main() {
        at = uv;
        vec4 center = instanceMatrix * vec4(0., 0., 0., 1.);
        float drift = time * .012, c = cos(drift), s = sin(drift);
        center.xz = mat2(c, s, -s, c) * center.xz;
        vec4 view = modelViewMatrix * center;
        close = smoothstep(4., 16., -view.z);
        view.xy += position.xy * vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz));
        high = uv.y;
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: `
      varying vec2 at; varying float high, close; uniform sampler2D map;
      void main() {
        vec4 cloud = texture2D(map, at);
        gl_FragColor = vec4(cloud.rgb * mix(vec3(.5, .45, .6), vec3(.98, .88, .78), smoothstep(.2, .75, high)), cloud.a * .8 * close);
      }`
  })
  const mesh = new T.InstancedMesh(new T.PlaneGeometry(1, 1), material, COUNT)
  const list = Array.from({ length: COUNT }, (_, i) => {
    const far = 16 + random() * 62, angle = random() * 7, size = 13 + random() * 20
    return { far, angle, size, y: -13 - random() * 9 - (i % 7 === 0 ? 0 : 2) }
  }).sort((a, b) => b.far - a.far)
  list.forEach(({ far, angle, size, y }, i) => {
    node.position.set(Math.cos(angle) * far, y, Math.sin(angle) * far)
    node.scale.set(size, size * .62, 1)
    node.updateMatrix()
    mesh.setMatrixAt(i, node.matrix)
  })
  mesh.frustumCulled = false
  mesh.renderOrder = 2
  return { mesh, update(dt) { material.uniforms.time.value += dt } }
}

/** Plaza, bridges and the four science islands above the clouds. */
export function createIslands() {
  const group = new T.Group(), soil = earthMaterial(), moving = [], boulders = [], bushes = []
  const heaven = createHeaven(), clouds = createClouds(), node = new T.Object3D()
  group.add(heaven, clouds.mesh, createPlaza(ISLANDS.map(({ angle }) => ({ angle, length: FAR - PLAZA - RADIUS * .72 }))))
  for (const { angle, seed, wonder } of ISLANDS) {
    const island = new T.Group(), { geometry, rim, ground } = islandGeometry(RADIUS, 10, seed), random = seeded(seed)
    island.position.set(Math.sin(angle) * FAR, 0, -Math.cos(angle) * FAR)
    island.rotation.y = -angle
    island.add(new T.Mesh(geometry, soil))
    const { group: sight, update } = wonder(ground)
    sight.position.z = -1
    island.add(sight)
    island.updateMatrixWorld(true)
    // Rocks and bushes along the edge, but not where the bridge arrives (+Z).
    for (let i = 0; i < 15; i++) {
      const turn = random() * Math.PI * 2, edge = rim(turn), far = edge * (.66 + random() * .24), x = Math.cos(turn) * far, z = Math.sin(turn) * far
      if (z > 0 && Math.abs(x) < 2.6) continue
      const at = new T.Vector3(x, ground(x, z), z).applyMatrix4(island.matrixWorld)
      if (i % 3 === 0) {
        node.position.copy(at)
        node.rotation.set(random() * .5, random() * 7, random() * .5)
        node.scale.set(.7 + random() * .8, 1 + random() * 1.7, .7 + random() * .8)
        node.updateMatrix()
        boulders.push(node.matrix.clone())
      } else bushes.push({ x: at.x, y: at.y + .25, z: at.z, r: .55 + random() * .6, colors: [0x6fa238, 0x93bd48, 0x4f8a35] })
    }
    group.add(island)
    moving.push(update)
  }
  // Small pieces that broke off float between the islands.
  const random = seeded(64)
  for (let i = 0; i < 22; i++) {
    const turn = random() * Math.PI * 2, far = 19 + random() * 22
    node.position.set(Math.cos(turn) * far, -7 + random() * 5, Math.sin(turn) * far)
    node.rotation.set(random() * .4, random() * 7, random() * .4)
    node.scale.setScalar(.3 + random() * .9)
    node.updateMatrix()
    boulders.push(node.matrix.clone())
  }
  const stones = new T.InstancedMesh(boulderGeometry(7), soil, boulders.length)
  boulders.forEach((matrix, i) => stones.setMatrixAt(i, matrix))
  stones.frustumCulled = false
  const green = createLeaves(bushes, 60, .5)
  group.add(stones, green.mesh)
  return {
    group,
    update(dt) {
      for (const update of moving) update(dt)
      clouds.update(dt)
      green.update(dt)
    }
  }
}
