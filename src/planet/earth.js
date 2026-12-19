import * as T from 'three'
import { noiseShader } from '../core/noise.js'

/**
 * Detailed Earth for close views: seas, deserts, drifting clouds, city lights on the night side.
 * @param {T.Vector3} sun Direction to the sun
 */
export function createEarth(radius, sun) {
  const group = new T.Group(), time = { value: 0 }, toSun = { value: sun.clone().normalize() }
  const globe = new T.Mesh(new T.SphereGeometry(radius, 160, 100), new T.ShaderMaterial({
    uniforms: { time, toSun },
    vertexShader: `
      varying vec3 local, normalW, world;
      void main() {
        local = normalize(position);
        normalW = normalize(mat3(modelMatrix) * normal);
        world = (modelMatrix * vec4(position, 1.)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.);
      }`,
    fragmentShader: `
      varying vec3 local, normalW, world; uniform vec3 toSun; uniform float time;
      ${noiseShader}
      void main() {
        vec3 p = local, eye = normalize(cameraPosition - world), n = normalize(normalW);
        vec3 bend = vec3(noise3(p * 3. + 2.), noise3(p * 3. + 11.), noise3(p * 3. + 23.)) - .5;
        float land = fbm(p * 1.9 + bend * .7 + 4.3) + (fbm(p * 9. + 7.) - .5) * .16, shore = .525;
        float dry = smoothstep(.42, .62, fbm(p * 4. + 31.)) * smoothstep(.75, .25, abs(p.y));
        vec3 sea = mix(vec3(.004, .03, .11), vec3(.015, .16, .27), smoothstep(shore - .13, shore, land));
        vec3 ground = mix(vec3(.035, .12, .035), vec3(.36, .25, .12), dry);
        ground = mix(ground, vec3(.2, .17, .13), smoothstep(.62, .75, land)) * (.65 + .7 * fbm(p * 22.));
        float isLand = smoothstep(shore - .006, shore + .006, land);
        vec3 color = mix(sea, ground, isLand);
        color = mix(color, vec3(.62, .72, .84) * (.7 + .5 * fbm(p * 14.)), smoothstep(.86, .93, abs(p.y) + (fbm(p * 8.) - .5) * .14));
        // Long bands of cloud with torn edges.
        float a = time * .006; vec3 c = vec3(p.x * cos(a) - p.z * sin(a), p.y, p.x * sin(a) + p.z * cos(a));
        vec3 curl = vec3(noise3(c * 4.), noise3(c * 4. + 9.), noise3(c * 4. + 17.)) - .5;
        float cloud = smoothstep(.5, .74, fbm(c * vec3(3., 6., 3.) + curl * 1.5) * .75 + fbm(c * 13. + curl * 2.) * .3);
        float light = dot(n, toSun), day = smoothstep(-.12, .3, light);
        float glint = pow(max(0., dot(reflect(-toSun, n), eye)), 60.) * (1. - isLand) * (1. - cloud);
        vec3 lit = mix(color, vec3(.92), cloud * .9) * (max(0., light) * 1.9 + .05) + glint * vec3(1., .85, .6) * .8;
        float city = isLand * smoothstep(.68, .8, noise3(p * 130.)) * smoothstep(.42, .62, noise3(p * 9. + 3.)) * (1. - cloud);
        vec3 night = color * .03 + city * vec3(1.6, .95, .4);
        vec3 result = mix(night, lit, day);
        result += vec3(.16, .42, 1.) * pow(1. - max(0., dot(n, eye)), 2.6) * (.06 + day * 1.05);
        gl_FragColor = vec4(result, 1.);
      }`
  }))
  // Thin shining air around the globe.
  const air = new T.Mesh(new T.SphereGeometry(radius * 1.09, 96, 64), new T.ShaderMaterial({
    uniforms: { toSun }, side: T.BackSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `
      varying vec3 normalW, world;
      void main() {
        normalW = normalize(mat3(modelMatrix) * normal);
        world = (modelMatrix * vec4(position, 1.)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.);
      }`,
    fragmentShader: `
      varying vec3 normalW, world; uniform vec3 toSun;
      void main() {
        vec3 n = normalize(normalW);
        float depth = max(0., -dot(n, normalize(cameraPosition - world)));
        float glow = pow(smoothstep(0., .4, depth), 2.2) * smoothstep(-.35, .5, dot(n, toSun));
        gl_FragColor = vec4(vec3(.2, .5, 1.) * glow * .95, 1.);
      }`
  }))
  group.add(globe, air)
  return {
    group,
    update(dt) {
      time.value += dt
      globe.rotation.y += dt * .015
    }
  }
}
