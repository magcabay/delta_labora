import './eyepiece.css'
import { CELL, HOURS, ORDER, PHASES, cellAt, drawHour, drawSheet, size } from './cells.js'

const SAFE = 8, RIM = 26
const clamp = (value, low, high) => Math.min(high, Math.max(low, value))

/** What the student sees through the microscope: a round picture that can be dragged and enlarged. */
export function createEyepiece(root) {
  const eye = document.createElement('div')
  eye.className = 'eye'
  eye.hidden = true
  eye.innerHTML = '<canvas role="img" aria-label="Mikroskop görüntüsü"></canvas>'
  root.append(eye)
  const canvas = eye.firstElementChild, pen = canvas.getContext('2d')
  let cells = [], sheet = null, at = { x: size.w / 2, y: size.h / 2 }, zoom = 1, goal = 1, marks = new Map(), drag = null, onCell = null, film = null, paint = null, width = 0, toward = null

  const unit = () => width / 620 * zoom
  const local = event => {
    const box = canvas.getBoundingClientRect()
    return { x: at.x + (event.clientX - box.left - width / 2) / unit(), y: at.y + (event.clientY - box.top - width / 2) / unit() }
  }
  const hold = () => {
    const free = Math.max(0, 1 - .42 / zoom)
    at.x = clamp(at.x, size.w / 2 * (1 - free), size.w / 2 * (1 + free))
    at.y = clamp(at.y, size.h / 2 * (1 - free), size.h / 2 * (1 + free))
  }
  canvas.onpointerdown = event => {
    canvas.setPointerCapture(event.pointerId)
    drag = { x: event.clientX, y: event.clientY, far: 0 }
  }
  canvas.onpointermove = event => {
    if (!drag || !sheet) return
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y
    Object.assign(drag, { x: event.clientX, y: event.clientY, far: drag.far + Math.hypot(dx, dy) })
    if (drag.far < SAFE) return
    toward = null
    at.x -= dx / unit()
    at.y -= dy / unit()
    hold()
  }
  canvas.onpointerup = event => {
    const far = drag?.far ?? SAFE
    drag = null
    if (far >= SAFE || !onCell || !sheet) return
    const { x, y } = local(event), index = cellAt(cells, x, y)
    if (index >= 0) onCell(index)
  }
  canvas.onwheel = event => {
    event.preventDefault()
    goal = clamp(goal * Math.exp(-event.deltaY * .0012), .4, 2.4)
  }

  function frame(color, share) {
    pen.strokeStyle = color
    pen.lineWidth = RIM
    pen.beginPath()
    pen.arc(width / 2, width / 2, width / 2 - RIM / 2, -Math.PI / 2 + share[0] * Math.PI * 2, -Math.PI / 2 + share[1] * Math.PI * 2)
    pen.stroke()
  }
  function drawFilm() {
    const hour = film.hour, w = width * .7
    pen.fillStyle = '#f7e3ee'
    pen.fillRect(0, 0, width, width)
    for (const id of ORDER) frame(PHASES[id].color, [PHASES[id].from / HOURS, PHASES[id].to / HOURS])
    pen.save()
    pen.translate(width / 2, width * .47)
    const phase = drawHour(pen, hour, w, w * CELL.h / CELL.w)
    pen.restore()
    const a = -Math.PI / 2 + hour / HOURS * Math.PI * 2, r = width / 2 - RIM / 2
    pen.fillStyle = '#fff'
    pen.strokeStyle = '#14202e'
    pen.lineWidth = 4
    pen.beginPath()
    pen.arc(width / 2 + Math.cos(a) * r, width / 2 + Math.sin(a) * r, RIM * .42, 0, 7)
    pen.fill()
    pen.stroke()
    pen.textAlign = 'center'
    pen.fillStyle = PHASES[phase].color
    pen.font = `750 ${width * .052}px Inter, sans-serif`
    pen.fillText(PHASES[phase].name, width / 2, width * .84)
    pen.fillStyle = '#14202e'
    pen.font = `600 ${width * .032}px Inter, sans-serif`
    pen.fillText(`${Math.floor(hour)}. saat`, width / 2, width * .89)
  }
  function drawCells() {
    const k = unit()
    pen.fillStyle = '#f7e3ee'
    pen.fillRect(0, 0, width, width)
    pen.save()
    pen.translate(width / 2, width / 2)
    pen.scale(k, k)
    pen.translate(-at.x, -at.y)
    pen.drawImage(sheet, 0, 0, size.w, size.h)
    for (const [index, { color, soft }] of marks) {
      const { x, y } = cells[index]
      pen.beginPath()
      pen.roundRect(x - CELL.w / 2 + 3, y - CELL.h / 2 + 3, CELL.w - 6, CELL.h - 6, 12)
      pen.fillStyle = color
      pen.globalAlpha = soft ? .3 : .1
      pen.fill()
      pen.globalAlpha = 1
      pen.strokeStyle = color
      pen.lineWidth = soft ? 4 : 8
      pen.stroke()
    }
    pen.restore()
  }

  return {
    get open() { return !eye.hidden },
    show() { eye.hidden = false },
    hide() {
      eye.hidden = true
      film = paint = onCell = null
    },
    /** Puts a sample under the lens. */
    load(list) {
      cells = list
      sheet = drawSheet(cells)
      marks.clear()
      film = paint = toward = null
      at = { x: size.w / 2, y: size.h / 2 }
      zoom = goal = 1
    },
    /** 0 sharp, 1 nothing to see. */
    blur(amount) { canvas.style.filter = amount > .01 ? `blur(${(amount * 26).toFixed(1)}px)` : '' },
    mark(index, color, soft = false) { marks.set(index, { color, soft }) },
    clearMarks() { marks.clear() },
    /** Smaller numbers show more cells. */
    zoom(value) { goal = value },
    /** Moves one cell to the middle of the picture; null leaves the place to the student. */
    look(index) { toward = index === null ? null : cells[index] },
    /** @param {(index: number) => void} handler Called with the clicked cell; null stops it. */
    set onCell(handler) {
      onCell = handler
      canvas.classList.toggle('pick', Boolean(handler))
    },
    /** One cell through a whole cycle: {hour}, or null for the sample. */
    set film(value) { film = value },
    /** A drawing of one's own: (pen, width) => void */
    set paint(value) { paint = value },
    update(dt) {
      if (eye.hidden) return
      const ratio = Math.min(2, devicePixelRatio), now = eye.clientWidth
      if (now !== width || canvas.width !== Math.round(now * ratio)) {
        width = now
        canvas.width = canvas.height = Math.round(width * ratio)
      }
      if (!width) return
      zoom += (goal - zoom) * (1 - Math.exp(-5 * dt))
      if (toward) for (const axis of ['x', 'y']) at[axis] += (toward[axis] - at[axis]) * (1 - Math.exp(-5 * dt))
      hold()
      pen.setTransform(ratio, 0, 0, ratio, 0, 0)
      if (paint) paint(pen, width)
      else if (film) drawFilm()
      else if (sheet) drawCells()
    }
  }
}
