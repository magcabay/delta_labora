import * as T from 'three'

/**
 * Experiment view: the camera frames an apparatus on the left of the screen (the panel
 * covers the right) and the student stands still beside it. One per scene.
 * @param {import('../core/contracts.js').SceneContext} ctx
 * @param {{position: T.Vector3, character: object}} player
 */
const FOV = 62, CLOSE_FOV = 45

export function createStage({ camera }, player) {
  const look = new T.Vector3(), camGoal = new T.Vector3(), lookGoal = new T.Vector3()
  let focus = null, snap = false, view = null
  let frame = null // {low, high}: world heights the camera keeps in view during a fall
  let jolt = 0

  /** @param {{x:number, z:number}} stand */
  function standAt(stand) {
    player.position.set(stand.x, 0, stand.z)
    player.character.root.position.copy(player.position)
    // The character faces -Z at rotation 0.
    player.character.root.rotation.y = Math.atan2(focus.x - stand.x, focus.z - stand.z) + Math.PI
    player.character.root.visible = true
  }

  return {
    get active() { return focus !== null },
    /**
     * @param {{x:number, z:number}} centre Middle of the apparatus, on the floor
     * @param {{x:number, z:number}} stand Where the student waits
     * @param {{camera:number[], look:number[], y:number}} [close] A nearer view, e.g. of a bench: offsets from the centre at height y
     */
    open(centre, stand, close = null) {
      if (!focus) look.copy(camera.position).add(new T.Vector3(0, 0, -1).applyQuaternion(camera.quaternion))
      focus = { x: centre.x, z: centre.z }
      view = close
      standAt(stand)
    },
    close() {
      focus = frame = null
      jolt = 0
    },
    /**
     * Follow a fall: keep the heights from low to high in view, closer and narrower.
     * null goes back to the experiment view.
     * @param {{low:number, high:number}|null} span World heights in metres
     */
    follow(span) { frame = span },
    /** A short kick of the camera, for an impact. */
    shake() { jolt = 1 },
    /** Jump to the framing at once, e.g. after a teleport. */
    snap(stand) {
      snap = true
      if (focus && stand) standAt(stand)
    },
    update(dt) {
      if (!focus) return
      let fov = FOV, rate = 4
      if (frame) {
        // Fit the span into the narrow lens, seen a little from the side.
        const size = Math.max(frame.high - frame.low + 1.4, 2.6), middle = (frame.low + frame.high) / 2
        const distance = size / 2 / Math.tan(CLOSE_FOV * Math.PI / 360)
        camGoal.set(focus.x + distance * .2, middle + .35, focus.z + distance)
        lookGoal.set(focus.x, middle, focus.z)
        fov = CLOSE_FOV
        rate = 6
      } else if (view) {
        camGoal.set(focus.x + view.camera[0], view.y + view.camera[1], focus.z + view.camera[2])
        lookGoal.set(focus.x + view.look[0], view.y + view.look[1], focus.z + view.look[2])
      } else {
        camGoal.set(focus.x + 2.7, 5.7, focus.z + 11.6)
        lookGoal.set(focus.x + 2.5, 5.5, focus.z)
      }
      const k = snap ? 1 : 1 - Math.exp(-rate * dt)
      snap = false
      camera.position.lerp(camGoal, k)
      look.lerp(lookGoal, k)
      camera.lookAt(look)
      if (jolt > 0) {
        jolt = Math.max(0, jolt - dt / .35)
        camera.position.y += (Math.random() - .5) * .12 * jolt
        camera.position.x += (Math.random() - .5) * .08 * jolt
      }
      if (Math.abs(camera.fov - fov) > .01) {
        camera.fov = T.MathUtils.damp(camera.fov, fov, 4, dt)
        camera.updateProjectionMatrix()
      }
      player.character.update(dt, 0, false)
    }
  }
}
