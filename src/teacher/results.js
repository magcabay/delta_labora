import { EXPERIMENTS } from '../core/contracts.js'

const PLACES = { earth: 'Dünya', mars: 'Mars', vacuum: 'Vakum odası' }
const MEASUREMENTS = {
  height: ['Yükseklik', 'm'], fallTime: ['Düşme süresi', 's'],
  earthG: ['Dünya\'da yerçekimi ivmesi', 'm/s²'], earthTime: ['Dünya\'da düşme süresi', 's'],
  ballTime: ['Güllenin düşme süresi', 's'], featherTime: ['Tüyün düşme süresi', 's'],
  airBallTime: ['Havada gülle', 's'], airFeatherTime: ['Havada tüy', 's'],
  voltage: ['Pilin gerilimi', 'V'], resistance: ['Ampulün direnci', 'Ω'],
  current: ['Ampulden önceki akım', 'A'], currentAfter: ['Ampulden sonraki akım', 'A']
}

export const number = value => value.toLocaleString('tr-TR', { maximumFractionDigits: 2 })
export const isCircuit = ({ experimentId }) => experimentId === EXPERIMENTS.circuit

/** The student's measurements as [label, value with unit] rows. */
export function measurementRows(result) {
  const rows = isCircuit(result) ? [] : [
    ['Ortam', PLACES[result.planet] ?? result.planet], ['Yerçekimi ivmesi (g)', number(result.g) + ' m/s²']
  ]
  for (const [key, [label, unit]] of Object.entries(MEASUREMENTS)) {
    const value = result.measurements?.[key]
    if (Number.isFinite(value)) rows.push([label, number(value) + ' ' + unit])
  }
  return rows
}

/** Fills a <dl> with the measurements. */
export function fillMeasurements(list, result) {
  list.replaceChildren(...measurementRows(result).flatMap(row => row.map((text, i) =>
    Object.assign(document.createElement(i ? 'dd' : 'dt'), { textContent: text }))))
}

/** One line for the proof card, or '' when the numbers are missing. */
export function measuredLine(result) {
  const { height, fallTime, ballTime, voltage, resistance, current } = result.measurements ?? {}, time = fallTime ?? ballTime
  if (isCircuit(result)) {
    return voltage > 0 && resistance > 0 && current > 0 ? `${number(voltage)} V, ${number(resistance)} Ω, ${number(current)} A` : ''
  }
  return height > 0 && time > 0 ? `${number(height)} m, ${number(result.g)} m/s², ${number(time)} s` : ''
}
