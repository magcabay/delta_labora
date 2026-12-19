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
        float n = noise3(d * 4.) * .6 + noise3(d * 11.) * .3 + noise3(d * 27.) * .1;
        float band = exp(-7. * abs(dot(d, normalize(vec3(.5, .75, -.35))))) * n;
        vec3 color = vec3(.002, .003, .006) + vec3(.004, .006, .01) * n;
        // The Milky Way: dusty white, with dark lanes.
        float dust = smoothstep(.35, .7, noise3(d * 14.));
        color += band * vec3(.16, .15, .14) * (1. - .6 * dust) + band * band * vec3(.05, .045, .04);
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
