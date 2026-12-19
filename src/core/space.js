import * as T from 'three'

/** Deep space backdrop with stars and a soft galaxy band. Add it to a scene group. */
export function createSpace() {
  const group = new T.Group()
  const sky = new T.Mesh(new T.SphereGeometry(400, 32, 20), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 ray; void main() { ray = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `
      varying vec3 ray;
      float hash(vec3 v) { return fract(sin(dot(v, vec3(41.3, 289.1, 97.7))) * 43758.5); }
      float noise(vec3 v) {
        vec3 i = floor(v), f = fract(v); f = f * f * (3. - 2. * f);
        vec2 o = vec2(0, 1);
        return mix(mix(mix(hash(i), hash(i + o.yxx), f.x), mix(hash(i + o.xyx), hash(i + o.yyx), f.x), f.y),
                   mix(mix(hash(i + o.xxy), hash(i + o.yxy), f.x), mix(hash(i + o.xyy), hash(i + 1.), f.x), f.y), f.z);
      }
      void main() {
        vec3 d = normalize(ray);
        float n = noise(d * 4.) * .6 + noise(d * 11.) * .3 + noise(d * 27.) * .1;
        float band = exp(-7. * abs(dot(d, normalize(vec3(.5, .75, -.35))))) * n;
        vec3 color = mix(vec3(.004, .008, .022), vec3(.012, .03, .07), n);
        color += band * mix(vec3(.09, .12, .28), vec3(.3, .16, .34), noise(d * 6.));
        gl_FragColor = vec4(color, 1.);
      }`
  }))
  sky.renderOrder = -2
  const count = 1500, positions = new Float32Array(count * 3), colors = new Float32Array(count * 3)
  const point = new T.Vector3(), tint = new T.Color()
  for (let i = 0; i < count; i++) {
    point.randomDirection().multiplyScalar(380).toArray(positions, i * 3)
    tint.setHSL(.55 + Math.random() * .12, .5, .35 + Math.random() ** 3 * .65).toArray(colors, i * 3)
  }
  const stars = new T.BufferGeometry()
  stars.setAttribute('position', new T.BufferAttribute(positions, 3))
  stars.setAttribute('color', new T.BufferAttribute(colors, 3))
  group.add(sky, new T.Points(stars, new T.PointsMaterial({ size: 2, sizeAttenuation: false, vertexColors: true, depthWrite: false })))
  return group
}
