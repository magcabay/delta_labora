import * as T from 'three'
import { createCharacter } from './character.js'
import { hud } from './hud.js'

const THRUST = 9, DRIFT = .45, FLY_SPEED = 7
const RADIUS = .35, WALK = 4, RUN = 7, JUMP = 3.2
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
  character.root.rotation.order = 'YXZ'
  const position = new T.Vector3(), velocity = new T.Vector3()
  const push = new T.Vector3(), pivot = new T.Vector3(), back = new T.Vector3()
  let area = null, stride = 0, yaw = 0, pitch = 0, distance = DISTANCE, firstPerson = false

  /**
   * Call from scene.enter().
   * @param {object} options
   * @param {{minX:number,maxX:number,minZ:number,maxZ:number,height:number}} options.bounds Walkable room
   * @param {Array<{minX:number,maxX:number,minZ:number,maxZ:number,height:number,camera?:boolean}>} [options.colliders] camera false: the view passes through
   * @param {{x:number,y?:number,z:number,yaw?:number}} [options.spawn] yaw 0 looks toward -Z
   * @param {Array<{center:T.Vector3, radius:number}>} [options.spheres] Solid balls for weightless flight
   * @param {number} [options.gravity] m/s². 0 turns walking into weightless flight
   */
  function enter({ bounds, colliders = [], spawn = { x: 0, z: 0 }, gravity = 9.8, spheres = [] }) {
    area = { bounds, colliders, gravity, spheres }
    position.set(spawn.x, spawn.y ?? 0, spawn.z)
    velocity.set(0, 0, 0)
    yaw = spawn.yaw ?? 0
    pitch = -.1
    distance = DISTANCE
    character.root.rotation.set(0, yaw, 0)
    scene.add(character.root)
    hud.flying(gravity === 0)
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

  /** No weight: thrust changes the speed, and without thrust the student keeps drifting. */
  function fly(dt) {
    const { bounds } = area
    const boost = input.down('ShiftLeft') || input.down('ShiftRight') ? 2 : 1
    push.set(input.move.x, 0, -input.move.y).applyEuler(camera.rotation)
    push.y += Number(input.down('Space')) - Number(input.down('KeyC'))
    velocity.addScaledVector(push, THRUST * boost * dt).multiplyScalar(Math.exp(-DRIFT * dt)).clampLength(0, FLY_SPEED * boost)
    position.addScaledVector(velocity, dt)
    for (const [axis, min, max] of [['x', bounds.minX + RADIUS, bounds.maxX - RADIUS], ['y', 0, bounds.height - 2], ['z', bounds.minZ + RADIUS, bounds.maxZ - RADIUS]]) {
      const inside = clamp(position[axis], min, max)
      if (inside !== position[axis]) velocity[axis] *= -.3
      position[axis] = inside
    }
    for (const { center, radius } of area.spheres) {
      push.copy(position).sub(center)
      push.y += 1.2 // Body centre
      const distance = push.length(), reach = radius + 1
      if (distance >= reach) continue
      push.divideScalar(Math.max(distance, .01))
      position.addScaledVector(push, reach - distance)
      const inward = velocity.dot(push)
      if (inward < 0) velocity.addScaledVector(push, -inward) // Glide along the surface.
    }
  }

  function aim(dt) {
    const { bounds, colliders } = area
    camera.rotation.set(pitch, yaw, 0, 'YXZ')
    if (firstPerson) {
      character.root.visible = false
      const speed = Math.hypot(velocity.x, velocity.z)
      const walking = area.gravity > 0 && position.y === 0
      if (walking) stride += speed * dt * 2.6
      const bob = walking ? Math.sin(stride) * .022 * Math.min(1, speed / WALK) : 0
      camera.position.set(position.x, position.y + EYE_HEIGHT + bob, position.z)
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
    for (const box of colliders) if (box.camera !== false) room = Math.min(room, Math.max(0, hit(pivot, back, box) - .2))
    distance = room < distance ? room : damp(distance, room, 6, dt)
    camera.position.copy(pivot).addScaledVector(back, distance)
    character.root.visible = distance > .75
  }

  function update(dt) {
    if (!area) return
    yaw -= input.look.x * SENSITIVITY
    pitch = clamp(pitch - input.look.y * SENSITIVITY, -1.2, 1.1)
    if (input.pressed('KeyV')) firstPerson = !firstPerson
    if (area.gravity === 0) fly(dt)
    else walk(dt)
    const speed = Math.hypot(velocity.x, velocity.z)
    if (speed > .2) {
      const turn = Math.atan2(-velocity.x, -velocity.z) - character.root.rotation.y
      character.root.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-12 * dt))
    }
    character.root.position.copy(position)
    // Lean into the flight like a swimmer.
    const lean = area.gravity === 0 ? -Math.min(1, speed / FLY_SPEED) * .95 : 0
    character.root.rotation.x = damp(character.root.rotation.x, lean, 5, dt)
    character.update(dt, speed, position.y > 0)
    aim(dt)
  }

  return {
    character, position, enter, update,
    /** Call from scene.exit(). */
    exit() {
      area = null
      hud.flying(false)
      character.root.removeFromParent()
    }
  }
}
