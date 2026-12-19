import * as T from 'three'

const COUNT = 70, LENGTH = 1.7

/** Column of light with rings and sparks around a student who has just been beamed in. */
export function createArrival(color = 0x39b9ff) {
  const root = new T.Group(), node = new T.Object3D(), tint = new T.Color(color)
  root.visible = false
  const uniforms = { color: { value: tint }, age: { value: 0 } }
  const column = new T.Mesh(new T.CylinderGeometry(.75, .75, 4.4, 40, 1, true).translate(0, 2.2, 0), new T.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, side: T.DoubleSide,
    vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `
      varying vec2 at; uniform vec3 color; uniform float age;
      void main() {
        float lines = .45 + .55 * step(.55, fract(sin(floor(at.x * 60.) * 91.7) * 437.5 + at.y * 1.5 - age * 1.4));
        float power = lines * pow(clamp(1. - at.y, 0., 1.), 1.5) * smoothstep(1., .25, age) * .75;
        gl_FragColor = vec4(mix(color, vec3(1.), .35) * 1.5, power);
      }`
  }))
  const glow = new T.MeshBasicMaterial({ color: tint.clone().multiplyScalar(1.7), transparent: true, depthWrite: false })
  const rings = [0, 1, 2].map(() => {
    const ring = new T.Mesh(new T.TorusGeometry(.8, .018, 8, 64).rotateX(Math.PI / 2), glow)
    root.add(ring)
    return ring
  })
  const sparks = new T.InstancedMesh(new T.OctahedronGeometry(.022), glow, COUNT)
  sparks.frustumCulled = false
  const seeds = Array.from({ length: COUNT }, () => [Math.random() * 6.28, .3 + Math.random() * .7, Math.random()])
  root.add(column, sparks)
  let age = 1
  return {
    root,
    play() { age = 0 },
    update(dt) {
      root.visible = age < 1
      if (!root.visible) return
      age = Math.min(1, age + dt / LENGTH)
      uniforms.age.value = age
      glow.opacity = 1 - age ** 2
      column.scale.x = column.scale.z = 1 - age * .35
      rings.forEach((ring, i) => {
        const t = Math.min(1, age * 1.5 + i * .12)
        ring.position.y = .05 + (1 - t) ** 2 * (1.1 + i * .8)
        ring.scale.setScalar(.7 + t * (1 + i * .45))
      })
      seeds.forEach(([angle, reach, high], i) => {
        const out = 1 - (1 - age) ** 2
        node.position.set(Math.cos(angle + age * 2) * (.4 + reach * out * 1.3), high * 1.2 + out * 1.9 * high, Math.sin(angle + age * 2) * (.4 + reach * out * 1.3))
        node.rotation.y = age * 9 + angle
        node.scale.setScalar(Math.sin(Math.min(1, age * 1.2) * Math.PI) * (.6 + reach) + .001)
        node.updateMatrix()
        sparks.setMatrixAt(i, node.matrix)
      })
      sparks.instanceMatrix.needsUpdate = true
    }
  }
}
