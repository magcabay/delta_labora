import * as T from 'three'
import { createCharacter } from './character.js'

const RADIUS = .35, WALK = 3.2, RUN = 5.2, JUMP = 3.2
const SENSITIVITY = .0024, PIVOT_HEIGHT = 1.5, EYE_HEIGHT = 1.6, DISTANCE = 3
const { clamp, damp } = T.MathUtils
const players = new WeakMap()

/** Pushes a move along one axis out of the boxes it would enter. */
function slide(from, to, other, colliders, axis) {
  const [min, max, crossMin, crossMax] = axis === 'x'
    ? ['minX', 'maxX', 'minZ', 'maxZ'] : ['minZ', 'maxZ', 'minX', 'maxX']
  for (const box of colliders) {
    if (other <= box[crossMin] - RADIUS || other >= box[crossMax] + RADIUS) continue
    const low = box[min] - RADIUS, high = box[max] + RADIUS
    if (from <= low && to > low) to = low
    else if (from >= high && to < high) to = high
  }
  return to
}

/** Distance along a ray to a box standing on the floor, or Infinity. */
function hit(origin, ray, box) {
  let near = 0, far = Infinity
  for (const [axis, min, max] of [['x', box.minX, box.maxX], ['y', 0, box.height], ['z', box.minZ, box.maxZ]]) {
    if (Math.abs(ray[axis]) < 1e-6) {
      if (origin[axis] < min || origin[axis] > max) return Infinity
      continue
    }
    const a = (min - origin[axis]) / ray[axis], b = (max - origin[axis]) / ray[axis]
    near = Math.max(near, Math.min(a, b))
    far = Math.min(far, Math.max(a, b))
  }
  return near <= far ? near : Infinity
}

/**
 * The walking student. There is one per context, so gear attached to
 * player.character.anchors stays on when the scene changes.
 * @param {import('./contracts.js').SceneContext} ctx
 */
export function getPlayer(ctx) {
  if (!players.has(ctx)) players.set(ctx, createPlayer(ctx))
  return players.get(ctx)
}

function createPlayer({ scene, camera, input }) {
  const character = createCharacter()
  const position = new T.Vector3(), velocity = new T.Vector3()
  const pivot = new T.Vector3(), back = new T.Vector3()
  let area = null, yaw = 0, pitch = 0, distance = DISTANCE, firstPerson = false

  /**
   * Call from scene.enter().
   * @param {object} options
   * @param {{minX:number,maxX:number,minZ:number,maxZ:number,height:number}} options.bounds Walkable room
   * @param {Array<{minX:number,maxX:number,minZ:number,maxZ:number,height:number}>} [options.colliders]
   * @param {{x:number,z:number,yaw?:number}} [options.spawn] yaw 0 looks toward -Z
   * @param {number} [options.gravity] m/s², used for the jump
   */
  function enter({ bounds, colliders = [], spawn = { x: 0, z: 0 }, gravity = 9.8 }) {
    area = { bounds, colliders, gravity }
    position.set(spawn.x, 0, spawn.z)
    velocity.set(0, 0, 0)
    yaw = spawn.yaw ?? 0
    pitch = -.12
    distance = DISTANCE
    character.root.rotation.y = yaw
    scene.add(character.root)
    update(0)
  }

  function walk(dt) {
    const { bounds, colliders, gravity } = area
    const speed = input.down('ShiftLeft') || input.down('ShiftRight') ? RUN : WALK
    const sin = Math.sin(yaw), cos = Math.cos(yaw)
    velocity.x = damp(velocity.x, (input.move.x * cos - input.move.y * sin) * speed, 12, dt)
    velocity.z = damp(velocity.z, (-input.move.x * sin - input.move.y * cos) * speed, 12, dt)
    const x = slide(position.x, position.x + velocity.x * dt, position.z, colliders, 'x')
    position.x = clamp(x, bounds.minX + RADIUS, bounds.maxX - RADIUS)
    const z = slide(position.z, position.z + velocity.z * dt, position.x, colliders, 'z')
    position.z = clamp(z, bounds.minZ + RADIUS, bounds.maxZ - RADIUS)

    if (position.y === 0 && input.pressed('Space')) velocity.y = JUMP
    velocity.y -= gravity * dt
    position.y += velocity.y * dt
    if (position.y <= 0) position.y = velocity.y = 0
  }

  function aim(dt) {
    const { bounds, colliders } = area
    camera.rotation.set(pitch, yaw, 0, 'YXZ')
    if (firstPerson) {
      character.root.visible = false
      camera.position.set(position.x, position.y + EYE_HEIGHT, position.z)
      return
    }
    // Step back from the shoulder until a wall, the floor or furniture is in the way.
    pivot.set(position.x + Math.cos(yaw) * .25, position.y + PIVOT_HEIGHT, position.z - Math.sin(yaw) * .25)
    back.set(0, 0, 1).applyEuler(camera.rotation)
    let room = DISTANCE
    for (const [axis, min, max] of [['x', bounds.minX, bounds.maxX], ['y', 0, bounds.height], ['z', bounds.minZ, bounds.maxZ]]) {
      if (Math.abs(back[axis]) < 1e-6) continue
      const limit = back[axis] > 0 ? max - .2 : min + .2
      room = Math.min(room, Math.max(0, (limit - pivot[axis]) / back[axis]))
    }
    for (const box of colliders) room = Math.min(room, Math.max(0, hit(pivot, back, box) - .2))
    distance = room < distance ? room : damp(distance, room, 6, dt)
    camera.position.copy(pivot).addScaledVector(back, distance)
    character.root.visible = distance > .75
  }

  function update(dt) {
    if (!area) return
    yaw -= input.look.x * SENSITIVITY
    pitch = clamp(pitch - input.look.y * SENSITIVITY, -1.2, 1.1)
    if (input.pressed('KeyV')) firstPerson = !firstPerson
    walk(dt)
    const speed = Math.hypot(velocity.x, velocity.z)
    if (speed > .2) {
      const turn = Math.atan2(-velocity.x, -velocity.z) - character.root.rotation.y
      character.root.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-12 * dt))
    }
    character.root.position.copy(position)
    character.update(dt, speed, position.y > 0)
    aim(dt)
  }

  return {
    character, position, enter, update,
    /** Call from scene.exit(). */
    exit() {
      area = null
      character.root.removeFromParent()
    }
  }
}
