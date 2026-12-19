import { decimal } from './fall.js'

const MARGIN = { left: 38, right: 58, top: 10, bottom: 22 }
const ink = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim()

/** Round step so that an axis gets about five ticks. */
function step(max) {
  for (const size of [.1, .2, .5, 1, 2, 5, 10, 20]) if (max / size <= 6) return size
  return 50
}

/**
 * @typedef {object} Series
 * @property {string} label Shown in the legend, at the line end and in the tooltip
 * @property {string} color CSS variable from the theme, e.g. "--blue"
 * @property {boolean} [dashed] Second cue besides colour
 * @property {Array<{x:number, y:number}>} points Measured points, drawn as dots
 * @property {{x:number, y:number}} [head] Where the object is now, while it falls
 * @property {boolean} [dots] false for a worked-out curve: no measured points on it
 */

/**
 * Small line chart for an experiment panel: one x and one y axis, dots on the
 * measurements, names at the line ends, a crosshair with values on hover and
 * a data table for screen readers.
 * @param {object} options
 * @param {string} options.title
 * @param {{label:string, unit:string, max:number, digits:number}} options.x
 * @param {{label:string, unit:string, max:number, digits:number}} options.y
 */
export function createChart({ title, x, y }) {
  const root = document.createElement('figure')
  root.className = 'lp-chart'
  root.innerHTML = `
    <figcaption><span class="lc-title"></span><ul class="lc-legend"></ul></figcaption>
    <div class="lc-plot">
      <canvas role="img"></canvas>
      <div class="lc-tip" hidden></div>
    </div>
    <details class="lc-data"><summary>Grafik verisi</summary><table><thead></thead><tbody></tbody></table></details>`
  root.querySelector('.lc-title').textContent = title
  const canvas = root.querySelector('canvas'), tip = root.querySelector('.lc-tip')
  const pen = canvas.getContext('2d')
  /** @type {Series[]} */
  let series = [], axes = { x: { ...x }, y: { ...y } }, hover = null, tableKey = '', legendKey = ''

  const plot = () => ({ width: canvas.clientWidth - MARGIN.left - MARGIN.right, height: canvas.clientHeight - MARGIN.top - MARGIN.bottom })
  const px = value => MARGIN.left + value / axes.x.max * plot().width
  const py = value => MARGIN.top + (1 - value / axes.y.max) * plot().height
  const all = line => line.head ? [...line.points, line.head] : line.points

  function legend() {
    const key = series.map(line => line.label + line.color + line.dashed).join('|')
    if (key !== legendKey) {
      legendKey = key
      root.querySelector('.lc-legend').replaceChildren(...series.map(line => {
      const item = document.createElement('li')
      const swatch = document.createElement('i')
      swatch.style.borderTopColor = `var(${line.color})`
      swatch.classList.toggle('dashed', Boolean(line.dashed))
      item.append(swatch, line.label)
      return item
    }))
    }
    canvas.setAttribute('aria-label', `${title}. ${series.map(line => {
      const end = all(line).at(-1)
      return end ? `${line.label}: ${decimal(end.x, axes.x.digits)} ${axes.x.unit} anında ${decimal(end.y, axes.y.digits)} ${axes.y.unit}` : line.label
    }).join('. ')}`)
  }

  function table() {
    const key = series.map(line => line.label + line.points.length).join('|')
    if (key === tableKey) return
    tableKey = key
    const head = document.createElement('tr')
    for (const text of ['Seri', `${axes.x.label} (${axes.x.unit})`, `${axes.y.label} (${axes.y.unit})`]) {
      const cell = document.createElement('th')
      cell.textContent = text
      head.append(cell)
    }
    root.querySelector('thead').replaceChildren(head)
    root.querySelector('tbody').replaceChildren(...series.flatMap(line => line.points.map(point => {
      const row = document.createElement('tr')
      for (const text of [line.label, decimal(point.x, axes.x.digits), decimal(point.y, axes.y.digits)]) {
        const cell = document.createElement('td')
        cell.textContent = text
        row.append(cell)
      }
      return row
    })))
  }

  function draw() {
    const width = canvas.clientWidth, height = canvas.clientHeight, ratio = devicePixelRatio || 1
    if (!width) return
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
    }
    pen.setTransform(ratio, 0, 0, ratio, 0, 0)
    pen.clearRect(0, 0, width, height)
    const { width: w, height: h } = plot(), muted = ink('--muted'), line = ink('--line'), surface = ink('--panel-solid')
    pen.font = '500 11px Inter, sans-serif'
    pen.lineWidth = 1

    // Recessive grid with tick labels.
    for (const [axis, size] of [['x', step(axes.x.max)], ['y', step(axes.y.max)]]) {
      for (let value = 0; value <= axes[axis].max + 1e-9; value += size) {
        pen.strokeStyle = line
        pen.beginPath()
        if (axis === 'x') { pen.moveTo(px(value), MARGIN.top); pen.lineTo(px(value), MARGIN.top + h) }
        else { pen.moveTo(MARGIN.left, py(value)); pen.lineTo(MARGIN.left + w, py(value)) }
        pen.stroke()
        pen.fillStyle = muted
        pen.textAlign = axis === 'x' ? 'center' : 'right'
        pen.textBaseline = axis === 'x' ? 'top' : 'middle'
        const text = decimal(value, size < 1 ? 1 : 0)
        if (axis === 'x') pen.fillText(text, px(value), MARGIN.top + h + 4)
        else pen.fillText(text, MARGIN.left - 5, py(value))
      }
    }
    // The x axis name sits after the last tick, in the room kept for line names.
    pen.textAlign = 'left'
    pen.textBaseline = 'top'
    pen.fillText(`${axes.x.label} (${axes.x.unit})`, MARGIN.left + w + 14, MARGIN.top + h + 4)
    pen.save()
    pen.translate(10, MARGIN.top)
    pen.rotate(-Math.PI / 2)
    pen.textAlign = 'right'
    pen.textBaseline = 'middle'
    pen.fillText(`${axes.y.label} (${axes.y.unit})`, 0, 0)
    pen.restore()

    // Lines, then measured dots with a ring of the surface colour.
    const ends = []
    for (const entry of series) {
      const points = all(entry)
      if (!points.length) continue
      pen.strokeStyle = ink(entry.color)
      pen.lineWidth = 2
      pen.lineJoin = 'round'
      pen.setLineDash(entry.dashed ? [6, 4] : [])
      pen.beginPath()
      points.forEach((point, i) => i ? pen.lineTo(px(point.x), py(point.y)) : pen.moveTo(px(point.x), py(point.y)))
      pen.stroke()
      pen.setLineDash([])
      for (const point of entry.dots === false ? [] : entry.points) {
        pen.beginPath()
        pen.arc(px(point.x), py(point.y), 3.5, 0, Math.PI * 2)
        pen.fillStyle = ink(entry.color)
        pen.fill()
        pen.lineWidth = 1.5
        pen.strokeStyle = surface
        pen.stroke()
      }
      const end = points.at(-1)
      ends.push({ text: entry.label, x: px(end.x), y: py(end.y) })
    }
    // Names at the line ends, nudged apart when they would overlap.
    ends.sort((a, b) => a.y - b.y)
    for (let i = 1; i < ends.length; i++) {
      if (ends[i].y - ends[i - 1].y < 13 && Math.abs(ends[i].x - ends[i - 1].x) < 60) ends[i].y = ends[i - 1].y + 13
    }
    pen.fillStyle = ink('--text')
    pen.font = '600 11px Inter, sans-serif'
    pen.textBaseline = 'middle'
    for (const end of ends) {
      const right = end.x + 6 + pen.measureText(end.text).width < width
      pen.textAlign = right ? 'left' : 'right'
      pen.fillText(end.text, end.x + (right ? 6 : -6), Math.min(MARGIN.top + h - 4, Math.max(MARGIN.top + 4, end.y)))
    }

    // Crosshair with the nearest measured value of each line.
    if (hover === null) {
      tip.hidden = true
      return
    }
    const t = hover / w * axes.x.max
    pen.strokeStyle = muted
    pen.lineWidth = 1
    pen.beginPath()
    pen.moveTo(px(t), MARGIN.top)
    pen.lineTo(px(t), MARGIN.top + h)
    pen.stroke()
    const rows = []
    for (const entry of series) {
      const points = all(entry)
      if (!points.length || t > points.at(-1).x + step(axes.x.max) / 2) continue
      const near = points.reduce((best, point) => Math.abs(point.x - t) < Math.abs(best.x - t) ? point : best)
      pen.beginPath()
      pen.arc(px(near.x), py(near.y), 5, 0, Math.PI * 2)
      pen.fillStyle = ink(entry.color)
      pen.fill()
      pen.lineWidth = 2
      pen.strokeStyle = surface
      pen.stroke()
      rows.push(`<span><i style="background: var(${entry.color})"></i>${entry.label}: <b>${decimal(near.y, axes.y.digits)} ${axes.y.unit}</b> · ${decimal(near.x, axes.x.digits)} ${axes.x.unit}</span>`)
    }
    tip.hidden = !rows.length
    tip.innerHTML = rows.join('')
    const left = px(t) + 12
    tip.style.left = Math.min(left, width - tip.offsetWidth - 2) + 'px'
  }

  canvas.addEventListener('pointermove', event => {
    const box = canvas.getBoundingClientRect(), at = event.clientX - box.left - MARGIN.left
    hover = at >= 0 && at <= plot().width ? at : null
    draw()
  })
  canvas.addEventListener('pointerleave', () => { hover = null; draw() })

  return {
    root,
    /**
     * Replaces the lines. Call every frame while something falls.
     * @param {Series[]} list
     * @param {{x?:number, y?:number}} [max] New axis ends
     */
    set(list, max = {}) {
      series = list
      if (max.x) axes.x.max = max.x
      if (max.y) axes.y.max = max.y
      legend()
      table()
      draw()
    },
    draw
  }
}
