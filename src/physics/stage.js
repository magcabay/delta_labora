import * as T from 'three'

/**
 * Experiment view: the camera frames an apparatus on the left of the screen (the panel
 * covers the right) and the student stands still beside it. One per scene.
 * @param {import('../core/contracts.js').SceneContext} ctx
 * @param {{position: T.Vector3, character: object}} player
 */
export function createStage({ camera }, player) {
  const look = new T.Vector3(), camGoal = new T.Vector3(), lookGoal = new T.Vector3()
  let focus = null, snap = false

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
     */
    open(centre, stand) {
      if (!focus) look.copy(camera.position).add(new T.Vector3(0, 0, -1).applyQuaternion(camera.quaternion))
      focus = { x: centre.x, z: centre.z }
      standAt(stand)
    },
    close() { focus = null },
    /** Jump to the framing at once, e.g. after a teleport. */
    snap(stand) {
      snap = true
      if (focus && stand) standAt(stand)
    },
    update(dt) {
      if (!focus) return
      camGoal.set(focus.x + 2.7, 5.7, focus.z + 11.6)
      lookGoal.set(focus.x + 2.5, 5.5, focus.z)
      const k = snap ? 1 : 1 - Math.exp(-4 * dt)
      snap = false
      camera.position.lerp(camGoal, k)
      look.lerp(lookGoal, k)
      camera.lookAt(look)
      player.character.update(dt, 0, false)
    }
  }
}
