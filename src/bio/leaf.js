/**
 * Model of the water plant: illustrative numbers, real idea. The slowest supply sets the speed (law of limiting factors).
 * Every stop of the lamp doubles the light of the one before, because light falls with the square of the distance.
 */
export const STOPS = [40, 28, 20, 14, 10] // Distance of the lamp in cm
const BASE = 8, WATER = 34, SODA = 84 // Bubbles a minute: at 40 cm, and the most that the carbon dioxide allows

/** Light on the plant, compared with 40 cm. */
export const light = distance => (STOPS[0] / distance) ** 2
/** Oxygen bubbles a minute. */
export const bubbles = (distance, { soda = false, on = true } = {}) => on ? Math.round(Math.min(BASE * light(distance), soda ? SODA : WATER)) : 0
