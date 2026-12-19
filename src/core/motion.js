const query = matchMedia('(prefers-reduced-motion: reduce)')
/** True when the student's system asks for little motion. */
export const calm = () => query.matches

let dragged = -1e9
/** How fast the view of a laboratory follows. It stays quick for a moment after the mouse is released, so the turn ends where the hand stopped. */
export function gaze(dragging, idle = 4) {
  if (dragging) dragged = performance.now()
  return performance.now() - dragged < 350 ? 18 : idle
}
