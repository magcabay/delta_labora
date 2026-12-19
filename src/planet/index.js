import * as T from 'three'
import { createCan } from '../core/can.js'
import { hud } from '../core/hud.js'
import { createInteractions } from '../core/interactions.js'
import { noiseShader } from '../core/noise.js'
import { getPlayer } from '../core/player.js'
import { createPortal } from '../core/portal.js'
import { disposeTree } from '../core/room.js'
import { createSign } from '../core/sign.js'
import { createSpace } from '../core/space.js'
import { hush, narrate } from '../core/speech.js'
import { PLANETS } from './planets.js'

const SUN = new T.Vector3(0, 7, -4), SUN_RADIUS = 3

function planetMaterial({ colors, ocean, bands, air }) {
  return new T.ShaderMaterial({
    uniforms: {
      low: { value: new T.Color(colors[0]) }, high: { value: new T.Color(colors[1]) },
      air: { value: new T.Color(air ?? 0x000000) }, sun: { value: SUN },
      ocean: { value: ocean ? 1 : 0 }, bands: { value: bands ? 1 : 0 }
    },
    vertexShader: `
      varying vec3 local, normalW, world;
      void main() {
        local = normalize(position);
        normalW = normalize(mat3(modelMatrix) * normal);
        world = (modelMatrix * vec4(position, 1.)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.);
      }`,
    fragmentShader: `
      varying vec3 local, normalW, world;
      uniform vec3 low, high, air, sun; uniform float ocean, bands;
      ${noiseShader}
      void main() {
        float n = fbm(local * 3.2 + 4.);
        float stripe = .5 + .5 * sin(local.y * 17. + fbm(local * vec3(3., 9., 3.)) * 5.);
        float mixture = mix(smoothstep(.25, .75, n), stripe, bands);
        mixture = mix(mixture, smoothstep(.49, .53, n), ocean);
        vec3 color = mix(low, high, mixture);
        float ice = ocean * smoothstep(.83, .9, abs(local.y) + n * .08);
        float cloud = ocean * smoothstep(.52, .72, fbm(local * vec3(4., 7., 4.) + 20.));
        color = mix(color, vec3(.92), max(ice, cloud * .85));
        float day = max(0., dot(normalW, normalize(sun - world)));
        float edge = pow(1. - max(0., dot(normalW, normalize(cameraPosition - world))), 3.);
        gl_FragColor = vec4(color * (.24 + day) + air * edge * (.15 + day), 1.);
      }`
  })
}

/**
 * Weightless flight between the planets.
 * @returns {import('../core/contracts.js').LabScene}
 */
export function createPlanetScene() {
  const group = new T.Group(), spheres = [], billboards = []
  const bounds = { minX: -26, maxX: 26, minZ: -24, maxZ: 34, height: 18 }
  const goal = new T.Vector3(), offset = new T.Vector3()
  let ctx, player, spots, portal, can

  function label(text, x, y, z, height) {
    const sign = createSign(text, { height })
    sign.position.set(x, y, z)
    group.add(sign)
    billboards.push(sign)
  }
  return {
    id: 'planet-lab',
    init(context) {
      ctx = context
      player = getPlayer(ctx)
      spots = createInteractions(ctx, player.position)
      group.add(createSpace(), new T.HemisphereLight(0x9cc4ff, 0x1a2033, 1.4))
      const lamp = new T.DirectionalLight(0xffe2b8, 1.6)
      lamp.position.copy(SUN)
      group.add(lamp)

      const sun = new T.Mesh(new T.SphereGeometry(SUN_RADIUS, 48, 32),
        new T.MeshBasicMaterial({ color: new T.Color(0xffa63d).multiplyScalar(2.2) }))
      sun.position.copy(SUN)
      group.add(sun)
      spheres.push({ center: SUN, radius: SUN_RADIUS, mesh: sun })
      label('Güneş', SUN.x, SUN.y + SUN_RADIUS + .7, SUN.z, .5)

      for (const planet of PLANETS) {
        const mesh = new T.Mesh(new T.SphereGeometry(planet.radius, 56, 36), planetMaterial(planet))
        mesh.position.set(...planet.at)
        mesh.rotation.z = .3
        group.add(mesh)
        if (planet.ring) {
          for (const [inner, outer, opacity] of [[1.35, 1.75, .75], [1.82, 2.15, .5]]) {
            const ring = new T.Mesh(new T.RingGeometry(planet.radius * inner, planet.radius * outer, 96),
              new T.MeshBasicMaterial({ color: 0xd9c08f, transparent: true, opacity, side: T.DoubleSide, depthWrite: false }))
            ring.rotation.x = Math.PI / 2 - .15
            mesh.add(ring)
          }
        }
        spheres.push({ center: mesh.position, radius: planet.radius, mesh })
        const [x, y, z] = planet.at
        label(`${planet.name}\ng = ${planet.g} m/s²\n1 yıl = ${planet.year}`, x, y + planet.radius + .8, z, .3)
      }
      label('Boyutlar ve uzaklıklar ölçekli değildir', 0, 1.2, 22, .22)

      portal = createPortal({ label: 'Ana Laboratuvar', color: 0x2f9dff })
      portal.root.position.set(5, 3, 30)
      portal.root.rotation.y = -Math.PI / 2
      group.add(portal.root)
      spots.add({ x: 4, z: 30, radius: 2.5, label: 'Ana laboratuvara dön', use: () => ctx.bus.emit('scene:goto', { to: 'hub' }) })
      can = createCan()
      group.add(can.root)
    },
    enter() {
      ctx.scene.add(group)
      player.enter({ bounds, spawn: { x: 0, y: 3.5, z: 30 }, gravity: 0 })
      can.root.position.set(-1.5, 5, 26.5)
      can.wave(4)
      hud.toast('Baktığın yöne uç. Boşluk yükseltir, C alçaltır.', 7)
      narrate(can, [{ id: 'planets-1', mood: 'surprised' }, { id: 'planets-2' }, { id: 'planets-3', mood: 'thinking' }])
    },
    update(dt) {
      player.update(dt)
      spots.update()
      portal.update(dt)
      for (const { center, radius, mesh } of spheres) {
        mesh.rotation.y += dt * .08
        offset.copy(player.position).sub(center)
        offset.y += 1.2 // Body centre, so that nobody flies through a planet.
        const reach = radius + 1
        const distance = offset.length()
        if (distance < reach) player.position.addScaledVector(offset, reach / Math.max(distance, .01) - 1)
      }
      for (const sign of billboards) sign.lookAt(ctx.camera.position)
      // Can drifts along, a little ahead and to the left of the student.
      goal.set(-1.6, -.2, -3.4).applyEuler(ctx.camera.rotation).add(ctx.camera.position)
      can.root.position.lerp(goal, 1 - Math.exp(-1.2 * dt))
      can.update(dt, ctx.camera.position)
    },
    exit() {
      hush()
      spots.clear()
      player.exit()
      group.removeFromParent()
    },
    dispose: () => disposeTree(group)
  }
}
