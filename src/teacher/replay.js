import { EXPERIMENTS } from '../core/contracts.js'

const TOP = 30, FLOOR = 250, W = 420
const seconds = value => value.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' s'

/** Fallen distance after t. With air: quadratic drag and the given terminal speed. */
export function fallen(g, t, terminal) {
  if (!terminal) return g * t * t / 2
  const x = g * t / terminal
  return terminal ** 2 / g * (x + Math.log1p(Math.exp(-2 * x)) - Math.LN2) // ln(cosh x), safe for large x
}

export function fallTime(g, height, terminal) {
  let low = 0, high = Math.sqrt(2 * height / g) + (terminal ? height / terminal + 1 : 0)
  for (let i = 0; i < 50; i++) {
    const middle = (low + high) / 2
    if (fallen(g, middle, terminal) < height) low = middle
    else high = middle
  }
  return high
}

/** Two places side by side, so that only one thing differs. */
function setup({ experimentId, g, planet }) {
  if (experimentId === EXPERIMENTS.gravity) {
    const places = planet === 'earth' ? [['Dünya', g], ['Mars', 3.7]] : [['Dünya', 9.8], ['Mars', g]]
    return places.map(([name, value]) => ({
      name: `${name} · g = ${value.toLocaleString('tr-TR')}`, items: [{ name: 'Bilye', shape: 'ball', g: value }]
    }))
  }
  return [['Hava var', 1], ['Hava yok', 0]].map(([name, air]) => ({
    name, items: [{ name: 'Gülle', shape: 'ball', g, terminal: air * 60 }, { name: 'Tüy', shape: 'feather', g, terminal: air * 1.2 }]
  }))
}

const shapes = {
  ball: '<circle r="11" class="iron"/>',
  feather: '<path d="M0 11C-9 4-6-9 3-14 9-6 7 6 0 11ZM0 11 2-8" class="feather"/>'
}

/** The short repeat of the experiment: a calculated slow-motion fall, at most 30 seconds. */
export function createReplay(root, onEnd) {
  let items = [], height = 1, slow = 1, time = 0, end = 0, playing = false
  function draw() {
    for (const item of items) {
      const t = Math.min(time, item.time)
      const y = TOP + Math.min(1, fallen(item.g, t, item.terminal) / height) * (FLOOR - TOP - 8)
      item.node.setAttribute('transform', `translate(${item.x} ${y})`)
      item.clock.textContent = seconds(t)
    }
  }
  function play() {
    time = 0
    playing = true
    draw()
  }
  return {
    play,
    /** Builds the scene from the student's own height and g, then plays it. */
    show(result) {
      height = result.measurements?.height > 0 ? result.measurements.height : 2
      items = []
      const body = setup(result).map(({ name, items: list }, lane) => {
        const left = 10 + lane * (W / 2), width = W / 2 - 20
        return `<rect x="${left}" y="4" width="${width}" height="${FLOOR}" rx="12" class="tube"/>
          <text x="${left + width / 2}" y="${FLOOR + 24}" text-anchor="middle" class="place">${name}</text>` + list.map((item, i) => {
          const x = left + width * (i + 1) / (list.length + 1)
          items.push({ ...item, x, time: fallTime(item.g, height, item.terminal) })
          return `<g class="item">${shapes[item.shape]}</g><text x="${x}" y="${FLOOR + 46}" text-anchor="middle">${item.name}</text>
            <text x="${x}" y="${FLOOR + 64}" text-anchor="middle" class="clock"></text>`
        }).join('')
      }).join('')
      root.innerHTML = `<svg viewBox="0 0 ${W} ${FLOOR + 70}" role="img" aria-label="Düşüş canlandırması">${body}</svg>`
      const nodes = root.querySelectorAll('.item'), clocks = root.querySelectorAll('.clock')
      items.forEach((item, i) => Object.assign(item, { node: nodes[i], clock: clocks[i] }))
      end = Math.max(...items.map(item => item.time))
      slow = Math.max(1, Math.min(4, 10 / end))
      play()
      return { height, slow }
    },
    stop() { playing = false },
    update(dt) {
      if (!playing) return
      time += dt / slow
      draw()
      if (time < end && time * slow < 30) return
      playing = false
      onEnd()
    }
  }
}
