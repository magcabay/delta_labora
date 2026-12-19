// Satellite launched sideways from a tower. Real sizes: km, s, km/s. No air, no Moon.

const GM = 398600 // km³/s², the Earth
export const EARTH = 6371 // km, radius
export const ALTITUDE = 400 // km, the height of the International Space Station
const START = EARTH + ALTITUDE

export const CIRCLE = Math.sqrt(GM / START) // 7.67 km/s
export const ESCAPE = CIRCLE * Math.SQRT2 // 10.85 km/s
/** Gravity up there compared with the ground: 0.89 */
export const GRAVITY_LEFT = (EARTH / START) ** 2

/**
 * What becomes of a satellite launched sideways with this speed.
 * @param {number} speed km/s
 * @returns {{kind: 'fall'|'orbit'|'escape', near: number, far: number, period: number}} Heights in km, period in s
 */
export function outcome(speed) {
  if (speed >= ESCAPE) return { kind: 'escape', near: ALTITUDE, far: Infinity, period: Infinity }
  const half = 1 / (2 / START - speed * speed / GM), other = 2 * half - START
  return {
    kind: other < EARTH ? 'fall' : 'orbit',
    near: Math.min(START, other) - EARTH, far: Math.max(START, other) - EARTH,
    period: 2 * Math.PI * Math.sqrt(half ** 3 / GM)
  }
}

/** Above the north pole, moving to the right. */
export const launch = speed => ({ x: 0, y: START, vx: speed, vy: 0 })

/** Moves the satellite on by dt seconds in small steps (velocity Verlet). gravity false: a straight line. */
export function advance(body, dt, gravity = true) {
  const count = Math.max(1, Math.ceil(dt / 4)), step = dt / count
  const pull = gravity ? ({ x, y }) => -GM / Math.hypot(x, y) ** 3 : () => 0
  let k = pull(body)
  for (let i = 0; i < count; i++) {
    body.vx += body.x * k * step / 2
    body.vy += body.y * k * step / 2
    body.x += body.vx * step
    body.y += body.vy * step
    k = pull(body)
    body.vx += body.x * k * step / 2
    body.vy += body.y * k * step / 2
    if (Math.hypot(body.x, body.y) <= EARTH) break
  }
  return body
}
export const heightOf = ({ x, y }) => Math.hypot(x, y) - EARTH
export const speedOf = ({ vx, vy }) => Math.hypot(vx, vy)
/** Distance over the ground from the tower, km. */
export const groundOf = ({ x, y }) => (Math.atan2(x, y) + 2 * Math.PI) % (2 * Math.PI) * EARTH
