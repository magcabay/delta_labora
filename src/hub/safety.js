import * as T from 'three'
import { getOutfit } from '../core/outfit.js'
import { createSign } from '../core/sign.js'
import { narrate } from '../core/speech.js'
import { createArrival } from '../core/arrival.js'
import { sfx } from '../core/sfx.js'
import { createWasher } from './washer.js'

const ITEMS = [{ id: 'coat', label: 'Önlük' }, { id: 'goggles', label: 'Gözlük' }, { id: 'gloves', label: 'Eldiven' }]
const STAGE = { x: -4.7, z: 3.4 }, SINK = { x: -6.75, z: .4 }, WASHER = { x: SINK.x + .8, z: SINK.z }
const smooth = t => t * t * (3 - 2 * t)

/** Safety area: hand washing, display cases, rule board and the dressing scene. */
export function createSafetyArea(player, can) {
  const group = new T.Group(), outfit = getOutfit(player), flying = []
  const metal = new T.MeshStandardMaterial({ color: 0xb4c2d1, metalness: .6, roughness: .3 })
  const light = new T.MeshBasicMaterial()
  const focus = new T.Vector3()
  const cases = [], washer = createWasher(SINK.x, SINK.z)
  group.add(washer.group)
  const arrival = createArrival()
  arrival.root.position.set(STAGE.x, .05, STAGE.z)
  group.add(arrival.root)
  let wet = 0, time = 0, progress = 0, shot = null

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
      color: 0x8fd0f5, transparent: true, opacity: .16, roughness: .05, side: T.DoubleSide, depthWrite: false
    }), x, 1.14, z)
    glass.renderOrder = 1
    const holder = new T.Group()
    holder.position.set(x, 1.22, z)
    holder.rotation.y = -Math.PI / 2
    if (!outfit.worn.has(id)) {
      for (const { mesh, show } of outfit.gear[id]) {
        mesh.position.fromArray(show)
        holder.add(mesh)
      }
    }
    if (id !== 'coat') holder.scale.setScalar(1.6)
    group.add(holder)
    cases.push(holder)
    const sign = createSign(label, { height: .2 })
    sign.position.set(x + .1, 1.95, z)
    sign.rotation.y = Math.PI / 2
    group.add(sign)
  })
  const board = createSign('LABORATUVAR KURALLARI\nÖnce ellerini yıka\nÖnlük, gözlük ve eldiven tak\nMaddeleri tatma ve koklama\nKaza olursa hemen haber ver', { height: .17 })
  board.position.set(-7.6, 1.7, STAGE.z + 2.7)
  board.rotation.y = Math.PI / 2
  group.add(board)

  function wear(id) {
    if (outfit.worn.has(id)) return
    outfit.worn.add(id)
    sfx('wear')
    for (const { anchor, mesh } of outfit.gear[id]) {
      player.character.anchors[anchor].attach(mesh)
      flying.push({ id, mesh, t: 0, position: mesh.position.clone(), turn: mesh.quaternion.clone(), scale: mesh.scale.x })
    }
  }
  /** Puts the student on a mark and gives the camera to this module. */
  function stand({ x, z }, yaw, kind) {
    shot = { kind, time: 0, x, z }
    player.position.set(x, kind === 'dress' ? .05 : 0, z)
    player.character.root.position.copy(player.position)
    player.character.root.rotation.y = yaw
  }
  return {
    group,
    stage: { ...STAGE, radius: 1.8 },
    sink: { ...WASHER, radius: 1.5 },
    /** Keeps the student out of the machine. */
    collider: { minX: -8, maxX: SINK.x + .3, minZ: SINK.z - .5, maxZ: SINK.z + .5, height: 1 },
    get washed() { return progress >= 1 || outfit.complete },
    get dressed() { return outfit.complete },
    get ready() { return outfit.complete },
    /** True while a scene owns the camera. */
    get active() { return shot !== null },
    async wash() {
      if (shot) return
      stand(WASHER, Math.PI / 2, 'wash')
      player.character.carrying = true
      progress = .001
      const talk = narrate(can, [{ id: 'wash-1' }, { id: 'wash-2', mood: 'thinking' }])
      await Promise.all([talk, new Promise(resolve => { shot.finished = resolve })])
      await new Promise(resolve => setTimeout(resolve, 500))
      player.character.carrying = false
      shot = null
      narrate(can, [{ id: 'wash-done', mood: 'convinced' }])
    },
    async dress() {
      if (shot) return
      stand(STAGE, -Math.PI / 2, 'dress') // Faces the middle of the hall.
      for (const { id } of ITEMS) {
        wear(id)
        if (!await narrate(can, [{ id: 'gear-' + id }])) break
      }
      // If the voice was interrupted, the rest still goes on.
      for (const { id } of ITEMS) wear(id)
      await new Promise(resolve => setTimeout(resolve, 900))
      arrival.play()
      sfx('arrive')
      player.character.dress()
      await new Promise(resolve => setTimeout(resolve, 900))
      player.position.y = 0
      shot = null
      narrate(can, [{ id: 'gear-done', mood: 'convinced' }, { id: 'gear-next' }])
    },
    update(dt, camera) {
      time += dt
      arrival.update(dt)
      for (const [i, holder] of cases.entries()) holder.rotation.y += dt * .6 * (i % 2 ? -1 : 1)
      for (let i = flying.length - 1; i >= 0; i--) {
        const item = flying[i]
        item.t = Math.min(1, item.t + dt / 1.3)
        const t = smooth(item.t)
        item.mesh.position.copy(item.position).multiplyScalar(1 - t)
        item.mesh.position.y += Math.sin(t * Math.PI) * .45
        item.mesh.quaternion.copy(item.turn).slerp(new T.Quaternion(), t)
        item.mesh.scale.setScalar(T.MathUtils.lerp(item.scale, 1, t) + Math.sin(t * Math.PI) * .15)
        if (item.t === 1) {
          flying.splice(i, 1)
          player.character.dress(item.id)
        }
      }
      light.color.setRGB(.1, .55, .95).multiplyScalar(flying.length ? 3 : 1.5 + Math.sin(time * 2) * .3)
      if (shot?.kind === 'wash') {
        progress = Math.min(1, progress + dt / 7)
        wet -= dt
        if (wet < 0 && progress < 1) {
          wet = .22
          sfx('water')
          sfx('bubble')
        }
        if (progress === 1) shot.finished?.()
      }
      washer.update(dt, progress)
      if (!shot) return
      shot.time += dt
      const { character } = player
      character.root.visible = true
      character.update(dt, 0, false, shot.kind === 'dress' ? .42 : 0)
      if (shot.kind === 'wash') {
        // Rubbing hands.
        const { armLeft, armRight } = character.anchors, rub = progress < 1 ? Math.sin(time * 9) * .07 : 0
        armLeft.rotation.set(1.12 + rub, 0, .36)
        armRight.rotation.set(1.12 - rub, 0, -.36)
        character.pose()
        const angle = .62 - shot.time * .04
        camera.position.set(shot.x - .25 + Math.cos(angle) * 1.5, 1.62, shot.z + Math.sin(angle) * 1.9)
        camera.lookAt(focus.set(shot.x - .4, 1.08, shot.z))
      } else {
        const angle = .75 - shot.time * .11, distance = 2.75 - Math.min(.5, shot.time * .06)
        camera.position.set(shot.x + Math.cos(angle) * distance, 1.45, shot.z + Math.sin(angle) * distance)
        camera.lookAt(focus.set(shot.x, .95, shot.z))
      }
    }
  }
}
