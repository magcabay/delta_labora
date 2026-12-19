import * as T from 'three'
import { noiseShader } from '../core/noise.js'
import earthDay from '../assets/earth-day.webp'

// NASA Blue Marble (public domain), loaded once for every Earth.
let dayMap = null
const blueMarble = () => {
  dayMap ??= new T.TextureLoader().load(earthDay)
  dayMap.colorSpace = T.SRGBColorSpace
  dayMap.anisotropy = 8
  return dayMap
}

/**
 * Detailed Earth for close views: seas, deserts, drifting clouds, city lights on the night side.
 * @param {T.Vector3} sun Direction to the sun
 */
export function createEarth(radius, sun) {
  const group = new T.Group(), time = { value: 0 }, toSun = { value: sun.clone().normalize() }
  const globe = new T.Mesh(new T.SphereGeometry(radius, 160, 100), new T.ShaderMaterial({
    uniforms: { time, toSun, map: { value: blueMarble() } },
    vertexShader: `
      varying vec3 local, normalW, world; varying vec2 vUv;
      void main() {
        vUv = uv;
        local = normalize(position);
        normalW = normalize(mat3(modelMatrix) * normal);
        world = (modelMatrix * vec4(position, 1.)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.);
      }`,
    fragmentShader: `
      varying vec3 local, normalW, world; varying vec2 vUv; uniform vec3 toSun; uniform float time; uniform sampler2D map;
      ${noiseShader}
      void main() {
        vec3 p = local, eye = normalize(cameraPosition - world), n = normalize(normalW);
        // The real Earth from NASA; the flat navy sea of the map gets depth and a lighter coast.
        vec3 tex = texture2D(map, vUv).rgb;
        float isLand = smoothstep(-.004, .012, max(tex.r, tex.g) - tex.b * .85);
        float coast = smoothstep(.0, .02, tex.b - .025) * (1. - isLand);
        vec3 sea = mix(vec3(.003, .022, .075), vec3(.01, .09, .17), coast + .25 * fbm(p * 6.));
        vec3 color = mix(sea, tex * 1.15, isLand);
        // Long bands of cloud with torn edges.
        float a = time * .006; vec3 c = vec3(p.x * cos(a) - p.z * sin(a), p.y, p.x * sin(a) + p.z * cos(a));
        vec3 curl = vec3(noise3(c * 4.), noise3(c * 4. + 9.), noise3(c * 4. + 17.)) - .5;
        float cloud = smoothstep(.56, .8, fbm(c * vec3(3., 6., 3.) + curl * 1.5) * .75 + fbm(c * 13. + curl * 2.) * .3);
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
