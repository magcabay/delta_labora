import * as T from 'three'
import { bakeSky } from './bake.js'
import { noiseShader } from './noise.js'

/** Deep space as a camera sees it from orbit: black, many small white stars, a faint grey Milky Way. */
export function createSpace() {
  const group = new T.Group()
  const sky = bakeSky(new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 ray; void main() { ray = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `
      varying vec3 ray;
      ${noiseShader}
      void main() {
        vec3 d = normalize(ray);
        float n = fbm(d * 9.) * .6 + fbm(d * 31. + 7.) * .4;
        float off = dot(d, normalize(vec3(.5, .75, -.35)));
        float band = exp(-22. * off * off) * smoothstep(.2, .75, n);
        vec3 color = vec3(.002, .003, .006) + vec3(.004, .006, .01) * n;
        // The Milky Way: dusty white, with dark lanes.
        float dust = smoothstep(.4, .62, fbm(d * 17. + 3.)) * exp(-60. * off * off);
        color += band * vec3(.05, .047, .044) * (1. - .8 * dust);
        // Unresolved stars: fine grain, denser inside the band.
        float grain = noise3(d * 240.);
        color += band * pow(grain, 6.) * vec3(.13, .125, .12);
        gl_FragColor = vec4(color, 1.);
      }`
  }))
  const count = 4000, positions = new Float32Array(count * 3), colors = new Float32Array(count * 3)
  const point = new T.Vector3(), tint = new T.Color()
  for (let i = 0; i < count; i++) {
    point.randomDirection().multiplyScalar(380).toArray(positions, i * 3)
    // Most stars are faint and white; a few bright ones are a little blue or warm.
    tint.setHSL(Math.random() < .5 ? .6 : .1, .25, .18 + Math.random() ** 6 * .8).toArray(colors, i * 3)
  }
  const stars = new T.BufferGeometry()
  stars.setAttribute('position', new T.BufferAttribute(positions, 3))
  stars.setAttribute('color', new T.BufferAttribute(colors, 3))
  group.add(sky, new T.Points(stars, new T.PointsMaterial({ size: 1.6, sizeAttenuation: false, vertexColors: true, depthWrite: false })))
  return group
}
