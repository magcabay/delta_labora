import * as T from 'three'
import { createSign } from './sign.js'

const vertexShader = `
  varying vec2 p;
  void main() { p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`
const noise = `
  float hash(vec2 v) { return fract(sin(dot(v, vec2(41.3, 289.1))) * 43758.5); }
  float noise(vec2 v) {
    vec2 i = floor(v), f = fract(v); f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
  }`
const surface = `
  varying vec2 p;
  uniform float time; uniform vec3 color; uniform sampler2D view; uniform float hasView;
  ${noise}
  void main() {
    float r = length(p) / 1.02, a = atan(p.y, p.x);
    vec2 swirl = vec2(cos(a + r * 3. - time * .7), sin(a + r * 3. - time * .7)) * 2.2;
    float n = noise(swirl + r * 4.) * .6 + noise(swirl * 2.3 - time * .3) * .4;
    vec2 uv = p / 2.04 * (1. + .03 * sin(time + r * 9.)) + .5;
    vec3 inside = hasView > .5 ? texture2D(view, uv).rgb * 1.15 : mix(color * .06, color * .4, n * n);
    float rim = smoothstep(.66, 1.02, r + (n - .5) * .3);
    gl_FragColor = vec4(mix(inside, color * (.3 + 1.5 * n * n), rim), 1.);
  }`
const aura = `
  varying vec2 p;
  uniform float time; uniform vec3 color;
  ${noise}
  void main() {
    float r = length(p), a = atan(p.y, p.x);
    float n = noise(vec2(cos(a), sin(a)) * 4. + vec2(time * .6, -time * .4));
    float arcs = smoothstep(.06, 0., abs(r - 1.36 - (n - .5) * .34)) * smoothstep(.45, .8, n);
    float halo = exp(-9. * abs(r - 1.2)) * .5;
    float power = (halo + arcs * 1.6) * (1. - smoothstep(1.55, 1.75, r));
    gl_FragColor = vec4(color * 1.25, min(1., power));
  }`

/**
 * Glowing teleport ring, 2.9 m tall, standing on the floor and facing +Z.
 * @param {{label:string, color:number, image?:string}} options image is an embedded texture URL
 */
export function createPortal({ label, color, image }) {
  const root = new T.Group(), ring = new T.Group()
  ring.position.y = 1.5
  root.add(ring)
  const metal = new T.MeshStandardMaterial({ color: 0xb9c6d4, metalness: .6, roughness: .32 })
  const light = new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(2) })
  const uniforms = {
    time: { value: Math.random() * 20 }, color: { value: new T.Color(color) },
    view: { value: null }, hasView: { value: image ? 1 : 0 }
  }
  if (image) {
    uniforms.view.value = new T.TextureLoader().load(image)
    uniforms.view.value.colorSpace = T.SRGBColorSpace
  }
  function add(parent, geometry, material, x = 0, y = 0, z = 0) {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    parent.add(mesh)
    return mesh
  }
  add(ring, new T.CircleGeometry(1.04, 64), new T.ShaderMaterial({ uniforms, vertexShader, fragmentShader: surface, side: T.DoubleSide }))
  add(ring, new T.TorusGeometry(1.06, .032, 12, 96), light)
  add(ring, new T.TorusGeometry(1.17, .075, 14, 96), metal)
  add(ring, new T.TorusGeometry(1.27, .014, 8, 96), light)
  const halo = add(ring, new T.PlaneGeometry(3.6, 3.6), new T.ShaderMaterial({
    uniforms, vertexShader, fragmentShader: aura, transparent: true, depthWrite: false
  }), 0, 0, .03)
  halo.renderOrder = 1

  const marks = new T.InstancedMesh(new T.BoxGeometry(.018, .06, .02), light, 36)
  const matrix = new T.Matrix4(), turn = new T.Matrix4()
  for (let i = 0; i < 36; i++) {
    matrix.makeScale(1, i % 3 ? .5 : 1.3, 1).setPosition(0, 1.17, .075)
    marks.setMatrixAt(i, matrix.premultiply(turn.makeRotationZ(i * Math.PI / 18)))
  }
  ring.add(marks)
  for (const side of [-1, 1]) {
    const foot = add(root, new T.BoxGeometry(.24, .7, .5), metal, side * .95, .3, 0)
    foot.rotation.z = side * .45
    add(root, new T.BoxGeometry(.6, .08, .7), metal, side * 1.08, .04, 0)
  }

  const sparks = new T.BufferGeometry()
  const positions = new Float32Array(50 * 3)
  for (let i = 0; i < 50; i++) {
    const angle = Math.random() * Math.PI * 2, r = 1.25 + Math.random() * .6
    positions.set([Math.cos(angle) * r, Math.sin(angle) * r, Math.random() * .5 - .1], i * 3)
  }
  sparks.setAttribute('position', new T.BufferAttribute(positions, 3))
  const dust = new T.Points(sparks, new T.PointsMaterial({ color: light.color, size: .03, transparent: true, depthWrite: false }))
  ring.add(dust)

  const sign = createSign(label)
  sign.position.set(0, 3.12, .1)
  root.add(sign)
  let call = 0, time = 0
  return {
    root,
    /** True for the portal to enter next: it grows, breathes and turns faster. */
    calling: false,
    update(dt) {
      call = T.MathUtils.damp(call, this.calling ? 1 : 0, 2.5, dt)
      time += dt
      ring.scale.setScalar(1 + call * (.16 + Math.sin(time * 2.2) * .025))
      sign.position.y = 3.12 + call * .4
      sign.scale.setScalar(1 + call * .35)
      uniforms.time.value += dt * (1 + call * 1.4)
      marks.rotation.z += dt * (.12 + call * .5)
      dust.rotation.z -= dt * (.2 + call * .9)
    }
  }
}
