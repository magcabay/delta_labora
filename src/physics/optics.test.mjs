import assert from 'node:assert/strict'
import { MEDIA, critical, cross, ratioOf, refract } from './optics.js'

const near = (a, b, d = .05) => assert(Math.abs(a - b) < d, `${a} ≈ ${b}`)
// Air to water: the ray bends towards the normal and the ratio of sines is n.
for (const angle of [10, 30, 45, 60, 80]) {
  const { angle: out } = cross(angle, 1, MEDIA.water.n)
  assert(out < angle)
  near(ratioOf(angle, out), MEDIA.water.n, 1e-9)
}
near(cross(30, 1, 1.33).angle, 22.08)
near(cross(50, 1, 1.33).angle, 35.17)
assert.equal(cross(0, 1, 1.33).angle, 0)
// Oil bends more than water.
assert(cross(45, 1, MEDIA.oil.n).angle < cross(45, 1, MEDIA.water.n).angle)
// Water to air: away from the normal, then total internal reflection after the critical angle.
near(critical(1.33, 1), 48.75)
assert(cross(30, 1.33, 1).angle > 30)
assert.equal(cross(50, 1.33, 1).angle, null)
assert.equal(cross(50, 1.33, 1).reflect, 1)
// Almost all light goes through near the normal (about 2 % reflects), much more at grazing angles.
near(cross(0, 1, 1.33).reflect, .02, .005)
assert(cross(85, 1, 1.33).reflect > .5)
// The direction is a unit vector.
const { through } = refract({ x: Math.SQRT1_2, y: -Math.SQRT1_2 }, { x: 0, y: 1 }, 1 / 1.33)
near(Math.hypot(through.x, through.y), 1, 1e-9)
console.log('Optics checks passed.')
