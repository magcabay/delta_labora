import * as T from 'three'
import { hush, narrate } from './speech.js'

const HELD = new T.Vector3(0, -.1, -.42), UPRIGHT = new T.Quaternion()

/**
 * An experiment that Can and the student do together: Can asks, the student
 * fetches and uses things. Create it in scene.init(). Example: src/dev/lesson.js
 * @param {object} options
 * @param {ReturnType<typeof import('./player.js').getPlayer>} options.player
 * @param {ReturnType<typeof import('./interactions.js').createInteractions>} options.spots
 * @param {ReturnType<typeof import('./can.js').createCan>} options.can
 * @param {T.Object3D} options.group The scene's own group
 */
export function createLesson({ player, spots, can, group }) {
  const items = new Map(), goal = new T.Vector3()
  const beacon = new T.Mesh(new T.ConeGeometry(.09, .2, 4), new T.MeshBasicMaterial({ color: new T.Color(0xffb84d).multiplyScalar(1.8) }))
  beacon.rotation.x = Math.PI
  beacon.visible = false
  group.add(beacon)
  const beam = new T.Mesh(new T.CylinderGeometry(.012, .03, 1, 12, 1, true).translate(0, -.5, 0).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: 0x39b9ff, transparent: true, opacity: .45, depthWrite: false }))
  beam.visible = false
  group.add(beam)
  const side = new T.Vector3(), home = can.root.position.clone(), next = new T.Vector3(), hand = new T.Vector3()
  let task = null, time = 0, run = 0

  function point(position) {
    beacon.visible = Boolean(position)
    if (position) goal.copy(position)
  }
  function finish() {
    const { resolve } = task
    task = null
    point(null)
    resolve()
  }
  function take(item) {
    player.character.anchors.torso.attach(item.mesh)
    player.character.carrying = true
    task.held = item
    point(task.place)
  }
  function put() {
    const { held, place } = task
    group.attach(held.mesh)
    held.target = place
    player.character.carrying = false
    finish()
  }
  function wait(next) {
    const mine = run
    return new Promise(resolve => {
      task = { ...next, resolve: () => { if (mine === run) resolve() } }
    })
  }

  return {
    /**
     * Registers something that can be fetched. Its mesh must already stand in the group.
     * @param {string} id
     * @param {{mesh:T.Object3D, label:string, radius?:number}} options label in the accusative, e.g. "Demir topu"
     */
    addItem(id, { mesh, label, radius = 1.5 }) {
      const item = { mesh, home: mesh.position.clone(), turn: mesh.quaternion.clone(), target: null }
      items.set(id, item)
      spots.add({
        x: item.home.x, z: item.home.z, radius, label: label + ' al',
        enabled: () => task?.item === item && !task.held, use: () => take(item)
      })
    },
    /** Can says lines: ids from lines.json or { id, text, mood }. */
    async say(...list) {
      const mine = run
      await narrate(can, list.map(line => typeof line === 'string' ? { id: line } : line))
      if (mine !== run) await new Promise(() => {}) // The lesson was left: stop here for good.
    },
    /** Resolves when the student has carried the item to the place. */
    bring(id, { x, y, z, label = 'Masaya bırak', radius = 1.6 }) {
      const item = items.get(id), place = new T.Vector3(x, y, z)
      const done = wait({ item, place, held: null, label, radius })
      point(item.home)
      return done
    },
    /** Resolves when the student uses a device, such as a release button. */
    use({ x, y = 1.1, z, label, radius = 1.6 }) {
      const done = wait({ place: new T.Vector3(x, y, z), label, radius })
      point(task.place)
      return done
    },
    /**
     * Starts the steps from the beginning and puts the items back.
     * Steps after a stop() or a new start() never run.
     * @param {() => Promise<void>} steps
     */
    async start(steps) {
      this.stop()
      for (const item of items.values()) {
        group.attach(item.mesh)
        item.mesh.position.copy(item.home)
        item.mesh.quaternion.copy(item.turn)
        item.target = null
      }
      await steps()
    },
    /** Call from scene.exit(). */
    stop() {
      run++
      if (task?.held) group.attach(task.held.mesh)
      task = null
      player.character.carrying = false
      point(null)
      hush()
    },
    update(dt) {
      time += dt
      beacon.position.set(goal.x, goal.y + .55 + Math.sin(time * 4) * .06, goal.z)
      beacon.rotation.y += dt * 2
      const ease = 1 - Math.exp(-9 * dt)
      // Can works along: it floats next to the target and points a light at it.
      if (task) next.set(goal.x * .82, home.y + .25, goal.z * .82 + .2).addScaledVector(side.set(-goal.z, 0, goal.x).normalize(), .9)
      else next.copy(home)
      can.root.position.lerp(next, 1 - Math.exp(-2.2 * dt))
      beam.visible = Boolean(task) && can.root.position.distanceTo(next) < .8
      if (beam.visible) {
        beam.position.copy(can.root.position).y -= .15
        beam.lookAt(group.localToWorld(hand.copy(goal).setY(goal.y + .1)))
        beam.scale.z = beam.position.distanceTo(hand)
      }
      if (task?.held) {
        task.held.mesh.position.lerp(HELD, ease)
        task.held.mesh.quaternion.slerp(UPRIGHT, ease)
      }
      for (const item of items.values()) {
        if (!item.target) continue
        item.mesh.position.lerp(item.target, ease)
        item.mesh.quaternion.slerp(item.turn, ease)
        if (item.mesh.position.distanceTo(item.target) < .002) item.target = null
      }
    },
    /** The current target, for createInteractions. */
    spot: {
      get x() { return task?.place.x ?? 0 },
      get z() { return task?.place.z ?? 0 },
      get radius() { return task?.radius ?? 0 },
      get label() { return task?.label ?? '' },
      // Putting down happens by itself; a device waits for the student's decision.
      get auto() { return Boolean(task?.item) },
      enabled: () => Boolean(task && (!task.item || task.held)),
      use: () => task.item ? put() : finish()
    }
  }
}
