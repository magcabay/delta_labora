import { EXPERIMENTS } from '../core/contracts.js'
import { TOPICS } from './concepts.js'
import { isCircuit } from './results.js'

const W = 420, H = 210, LEFT = 60, RIGHT = 14, TOP = 34, BOTTOM = 40
const COLORS = ['var(--blue)', 'var(--amber)', 'var(--green)', 'var(--text)']
const DASHES = ['', '8 5', '2 5', '12 4 2 4'] // Lines that lie on each other stay visible.
const number = value => value.toLocaleString('tr-TR', { maximumFractionDigits: 2 })
const escape = text => text.replace(/[&<>"]/g, letter => `&#${letter.charCodeAt(0)};`)

/** Falls are sent as height or as speed over time. Only a height starts at the drop height. */
function axes(result, points) {
  if (result.experimentId === EXPERIMENTS.spring) return ['Kütle (g)', 'Periyot (s)']
  if (isCircuit(result)) return ['Gerilim (V)', 'Akım (A)']
  const { height } = result.measurements ?? {}
  return ['Zaman (s)', Math.abs(points[0].y - height) <= height * .05 ? 'Yükseklik (m)' : 'Hız (m/s)']
}

/** Graph of the measured points as SVG. Points with the same label form one line. */
export function drawGraph(result) {
  const points = result.graphData
  const valid = (points ?? []).filter(({ x, y }) => Number.isFinite(x) && Number.isFinite(y))
  if (valid.length < 2 || Object.values(TOPICS).includes(result.experimentId)) return ''
  const [axisX, axisY] = axes(result, valid)
  const maxX = Math.max(...valid.map(point => point.x)) || 1, maxY = Math.max(...valid.map(point => point.y)) || 1
  const px = x => LEFT + x / maxX * (W - LEFT - RIGHT), py = y => H - BOTTOM - Math.max(0, y) / maxY * (H - TOP - BOTTOM)
  const ticks = [0, .5, 1].map(part => `
    <line x1="${LEFT}" x2="${W - RIGHT}" y1="${py(maxY * part)}" y2="${py(maxY * part)}" class="grid"/>
    <text x="${LEFT - 8}" y="${py(maxY * part) + 4}" text-anchor="end">${number(maxY * part)}</text>
    <text x="${px(maxX * part)}" y="${H - BOTTOM + 17}" text-anchor="${part === 1 ? 'end' : 'middle'}">${number(maxX * part)}</text>`)
  const groups = [...Map.groupBy(valid, point => point.label ?? '')]
  const lines = groups.map(([label, line], i) => {
    const style = `stroke:${COLORS[i % COLORS.length]};stroke-dasharray:${DASHES[i % DASHES.length] || 'none'}`
    const x = 8 + i * (W - 12) / Math.max(3, groups.length)
    return `<polyline points="${line.map(({ x, y }) => px(x) + ',' + py(y)).join(' ')}" style="${style}"/>` + (label === '' ? '' : `
      <path d="M${x} 12h20" class="key" style="${style}"/><text x="${x + 25}" y="16">${escape(String(label))}</text>`)
  })
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${axisY}, ${axisX} grafiği">${ticks.join('')}${lines.join('')}
    <text x="${W - RIGHT}" y="${H - 5}" text-anchor="end">${axisX}</text><text transform="translate(14 ${(TOP + H - BOTTOM) / 2}) rotate(-90)" text-anchor="middle">${axisY}</text></svg>`
}
