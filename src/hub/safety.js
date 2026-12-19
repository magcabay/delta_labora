import * as T from 'three'
import { narrate } from '../core/speech.js'
import { createSign } from '../core/sign.js'
import { createGear } from './gear.js'

const ITEMS = [
  { id: 'coat', label: 'Önlük', text: 'Önlük! Dökülen maddeler giysine ve tenine ulaşmaz.' },
  { id: 'goggles', label: 'Gözlük', text: 'Gözlük! Sıçrayan damlalardan gözlerini korur.' },
  { id: 'gloves', label: 'Eldiven', text: 'Ve eldiven! Ellerin artık güvende.' }
]
const STAGE = { x: -4.7, z: 3.4 }
const smooth = t => t * t * (3 - 2 * t)

/** Safety area: display pads, rule board and the dressing sequence. */
export function createSafetyArea(player, can) {
  const group = new T.Group(), gear = createGear(), flying = []
  const metal = new T.MeshStandardMaterial({ color: 0x4a5d78, metalness: .7, roughness: .3 })
  const light = new T.MeshBasicMaterial({ color: new T.Color(0x4fd8ff).multiplyScalar(1.8) })
  const at = new T.Vector3(STAGE.x, 0, STAGE.z), focus = new T.Vector3()
  const cases = []
  let time = 0, dressed = false, shot = null

  function add(geometry, material, x, y, z) {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    mesh.receiveShadow = true
    group.add(mesh)
    return mesh
  }
  function disc(x, z, radius, height) {
    add(new T.CylinderGeometry(radius, radius * 1.08, height, 48), metal, x, height / 2, z)
    add(new T.TorusGeometry(radius * .92, .014, 8, 64), light, x, height + .004, z).rotation.x = Math.PI / 2
  }
  disc(STAGE.x, STAGE.z, .85, .05)
  ITEMS.forEach(({ id, label }, i) => {
    const x = -7.3, z = STAGE.z + (i - 1) * 1.35
    disc(x, z, .34, .55)
    const glass = add(new T.CylinderGeometry(.36, .36, 1.15, 40, 1, true), new T.MeshPhysicalMaterial({
      color: 0x9fdcff, transparent: true, opacity: .13, roughness: .05, side: T.DoubleSide, depthWrite: false
    }), x, 1.14, z)
    glass.renderOrder = 1
    const holder = new T.Group()
    holder.position.set(x, 1.22, z)
    holder.rotation.y = -Math.PI / 2
    for (const { mesh, show } of gear[id]) {
      mesh.position.fromArray(show)
      holder.add(mesh)
    }
    if (id !== 'coat') holder.scale.setScalar(1.6)
    group.add(holder)
    cases.push(holder)
    const sign = createSign(label, { height: .2 })
    sign.position.set(x + .1, 1.95, z)
    sign.rotation.y = Math.PI / 2
    group.add(sign)
  })
  const board = createSign('LABORATUVAR KURALLARI\nÖnce önlük, gözlük ve eldiven\nMaddeleri tatma ve koklama\nUzun saçını topla\nKaza olursa hemen haber ver', { height: .25 })
  board.position.set(-8.1, 2.75, STAGE.z)
  board.rotation.y = Math.PI / 2
  group.add(board)
  const lamp = new T.PointLight(0xa8e4ff, 3.5, 6)
  lamp.position.set(-5.6, 2.8, STAGE.z)
  group.add(lamp)

  function wear(id) {
    for (const { anchor, mesh } of gear[id]) {
      player.character.anchors[anchor].attach(mesh)
      flying.push({ mesh, t: 0, position: mesh.position.clone(), turn: mesh.quaternion.clone(), scale: mesh.scale.x })
    }
  }
  return {
    group,
    spot: { ...STAGE, radius: 1.8 },
    get dressed() { return dressed },
    /** True while the dressing sequence owns the camera. */
    get active() { return shot !== null },
    async dress() {
      if (dressed || shot) return
      dressed = true
      shot = { time: 0 }
      player.position.copy(at).setY(.05)
      player.character.root.position.copy(player.position)
      player.character.root.rotation.y = -Math.PI / 2 // Faces the middle of the hall.
      for (const { id, text } of ITEMS) {
        wear(id)
        if (!await narrate(can, [{ text }])) break
      }
      // If the voice was interrupted, the rest still goes on.
      for (const { id } of ITEMS) if (gear[id][0].mesh.parent === cases[ITEMS.findIndex(item => item.id === id)]) wear(id)
      await new Promise(resolve => setTimeout(resolve, 700))
      player.position.y = 0
      shot = null
      narrate(can, [{ text: 'Harika görünüyorsun! Artık deneye hazırsın.', mood: 'convinced' }, { text: 'Mavi portaldan fizik laboratuvarına geçelim.' }])
    },
    update(dt, camera) {
      time += dt
      for (const [i, holder] of cases.entries()) holder.rotation.y += dt * .6 * (i % 2 ? -1 : 1)
      for (let i = flying.length - 1; i >= 0; i--) {
        const item = flying[i]
        item.t = Math.min(1, item.t + dt / 1.3)
        const t = smooth(item.t)
        item.mesh.position.copy(item.position).multiplyScalar(1 - t)
        item.mesh.position.y += Math.sin(t * Math.PI) * .45
        item.mesh.quaternion.copy(item.turn).slerp(new T.Quaternion(), t)
        item.mesh.scale.setScalar(T.MathUtils.lerp(item.scale, 1, t) + Math.sin(t * Math.PI) * .15)
        if (item.t === 1) flying.splice(i, 1)
      }
      light.color.setRGB(.31, .85, 1).multiplyScalar(flying.length ? 4 : 1.5 + Math.sin(time * 2) * .3)
      if (!shot) return
      shot.time += dt
      player.character.root.visible = true
      player.character.update(dt, 0, false, .42)
      const angle = .75 - shot.time * .11, distance = 2.75 - Math.min(.5, shot.time * .06)
      camera.position.set(at.x + Math.cos(angle) * distance, 1.45, at.z + Math.sin(angle) * distance)
      camera.lookAt(focus.set(at.x, .95, at.z))
    }
  }
}
