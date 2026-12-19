// Refraction at a flat surface between two media.
// Snell's law in vector form and the Fresnel reflectance are adapted from Ray Optics Simulation
// (src/core/sceneObjs/BaseGlass.js, refract), https://github.com/ricktu288/ray-optics
// Copyright 2024 The Ray Optics Simulation authors and contributors, Apache License 2.0.
// Changes: 2D vectors only, one surface, no surface merging, no ray splitting or colour; angles in degrees.
// See CREDITS.md for the licence notice.

/** Refractive indices used in the laboratory. */
export const MEDIA = {
  air: { name: 'Hava', n: 1 },
  water: { name: 'Su', n: 1.33 },
  oil: { name: 'Zeytinyağı', n: 1.47 }
}

const RAD = Math.PI / 180

/**
 * A ray hits a flat surface. d: unit direction of the ray, normal: unit normal facing the ray (against d).
 * ratio: n1 / n2. Returns the refracted direction (null on total internal reflection), the mirror direction
 * and the share of light that is reflected.
 */
export function refract(d, normal, ratio) {
  const cos1 = -(normal.x * d.x + normal.y * d.y)
  const sq1 = 1 - ratio * ratio * (1 - cos1 * cos1)
  const mirror = { x: d.x + 2 * cos1 * normal.x, y: d.y + 2 * cos1 * normal.y }
  if (sq1 < 0) return { through: null, mirror, reflect: 1 }
  const cos2 = Math.sqrt(sq1)
  // Fresnel equations, average of both polarisations.
  const rs = ((ratio * cos1 - cos2) / (ratio * cos1 + cos2)) ** 2
  const rp = ((ratio * cos2 - cos1) / (ratio * cos2 + cos1)) ** 2
  const through = { x: ratio * d.x + (ratio * cos1 - cos2) * normal.x, y: ratio * d.y + (ratio * cos1 - cos2) * normal.y }
  return { through, mirror, reflect: (rs + rp) / 2 }
}

/**
 * Light crosses a horizontal surface. angle: from the normal in degrees, n1 → n2.
 * Returns the angle of the refracted ray in degrees (null on total internal reflection) and the reflected share.
 */
export function cross(angle, n1, n2) {
  const down = { x: Math.sin(angle * RAD), y: -Math.cos(angle * RAD) }
  const { through, reflect } = refract(down, { x: 0, y: 1 }, n1 / n2)
  return { angle: through && Math.asin(Math.min(1, Math.abs(through.x))) / RAD, reflect }
}

/** Angle above which light from n1 cannot leave into n2 (n1 > n2), in degrees. */
export const critical = (n1, n2) => Math.asin(n2 / n1) / RAD

/** sin(incoming) / sin(refracted): the number the student finds in the table. */
export const ratioOf = (angle1, angle2) => Math.sin(angle1 * RAD) / Math.sin(angle2 * RAD)
