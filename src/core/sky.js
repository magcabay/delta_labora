import * as T from 'three'
import { noiseShader } from './noise.js'

/** Bright sky high above the clouds. Add it to a scene group and call update(). */
export function createSky() {
  const uniforms = { time: { value: 0 } }
  const mesh = new T.Mesh(new T.SphereGeometry(390, 40, 24), new T.ShaderMaterial({
    uniforms, side: T.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 ray; void main() { ray = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `
      varying vec3 ray;
      uniform float time;
      ${noiseShader}
      void main() {
        vec3 d = normalize(ray);
        float h = d.y;
        vec3 color = mix(vec3(.36, .62, .88), vec3(.07, .27, .66), smoothstep(0., .5, h));
        color = mix(color, vec3(.02, .09, .34), smoothstep(.4, 1., h));
        // Cloud deck below the horizon and loose clouds above it.
        vec2 deck = d.xz / (abs(h) + .12);
        float n = fbm(vec3(deck * .9 + time * .01, 3.));
        float cloud = h < 0. ? smoothstep(.25, .6, n) : smoothstep(.5, .78, n) * smoothstep(.0, .12, h) * smoothstep(.75, .25, h) * .8;
        color = mix(color, mix(vec3(.42, .58, .78), vec3(.88, .92, .96), n), cloud);
        color = mix(color, vec3(.7, .83, .94), exp(-26. * abs(h)) * .6);
        gl_FragColor = vec4(color, 1.);
      }`
  }))
  mesh.renderOrder = -2
  return { mesh, update(dt) { uniforms.time.value += dt } }
}
