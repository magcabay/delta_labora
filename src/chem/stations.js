// Point and click, as in Labster: a click on the wall screen or the window glides the camera there; a button brings it back.
import * as T from 'three'

/** Places of the lab room that every experiment shares. */
export const ROOM_SPOTS = [
  { id: 'screen', name: 'Görev ekranı', at: new T.Vector3(-1.35, 1.78, -2.55), size: [.95, .53], eye: new T.Vector3(-1.2, 1.74, -1.25), look: new T.Vector3(-1.35, 1.76, -2.6) },
  { id: 'window', name: 'Pencere', at: new T.Vector3(3.55, 1.72, .3), size: [1.95, .65], eye: new T.Vector3(2.05, 1.7, .5), look: new T.Vector3(3.6, 1.66, .25) }
]

/**
 * @param {typeof ROOM_SPOTS} spots
 * @param {(on: boolean) => void} [onChange] true when the camera leaves the bench
 */
export function createStations(spots = ROOM_SPOTS, onChange) {
  const ray = new T.Raycaster(), box = new T.Box3(), size = new T.Vector3(), at = new T.Vector3(), look = new T.Vector3()
  const back = Object.assign(document.createElement('button'), { type: 'button', className: 'st-back', textContent: '← Masaya dön', hidden: true })
  let current = null, mix = 0, enabled = true

  function hit(mouse, camera) {
    ray.setFromCamera(mouse, camera)
    return spots.find(spot => {
      // A rough box around the thing on the wall is enough to click it.
      box.setFromCenterAndSize(spot.at, size.set(spot.id === 'window' ? .3 : spot.size[0] * 2, spot.size[1] * 2, spot.id === 'window' ? spot.size[0] * 2 : .3))
      return ray.ray.intersectsBox(box)
    })
  }
  function go(spot) {
    current = spot
    back.hidden = !spot
    onChange?.(Boolean(spot))
  }
  back.onclick = () => go(null)

  return {
    get away() { return Boolean(current) || mix > .02 },
    /** Off while something else drives the camera (the dive, the lesson). */
    set enabled(on) { enabled = on; if (!on) go(null) },
    mount() { document.body.append(back) },
    unmount() { go(null); mix = 0; back.remove() },
    /** For pointerup after a short click. Returns true when it used the click. */
    click(mouse, camera) {
      if (!enabled) return false
      if (current) { go(null); return true }
      const spot = hit(mouse, camera)
      if (spot) go(spot)
      return Boolean(spot)
    },
    /** For the cursor. */
    hover(mouse, camera) { return enabled && !current && Boolean(hit(mouse, camera)) },
    /** Call after the normal camera is placed; `aimAt` is where it looks at the bench. */
    update(dt, camera, aimAt) {
      mix += ((current ? 1 : 0) - mix) * (1 - Math.exp(-2.4 * dt))
      if (mix < .002 || !(current || spots.length)) return
      const spot = current ?? this.last
      if (current) this.last = current
      if (!spot) return
      const e = mix * mix * (3 - 2 * mix)
      at.copy(camera.position).lerp(spot.eye, e)
      camera.position.copy(at)
      camera.lookAt(look.copy(aimAt).lerp(spot.look, e))
    }
  }
}
