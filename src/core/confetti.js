import { calm } from './motion.js'

const COLORS = ['#0a74c4', '#35c3f5', '#7a3fd6', '#17a673', '#ffb020', '#f0567a']

/** Paper confetti over everything, also over open dialogs. */
export function confetti(seconds = 3.6) {
  if (calm()) return
  const canvas = document.createElement('canvas'), pen = canvas.getContext('2d')
  canvas.className = 'confetti'
  canvas.popover = 'manual' // The top layer is above modal dialogs.
  canvas.width = innerWidth
  canvas.height = innerHeight
  document.body.append(canvas)
  canvas.showPopover()
  const pieces = Array.from({ length: 170 }, (_, i) => {
    const side = i % 2 ? 1 : -1, angle = -Math.PI / 2 - side * (.25 + Math.random() * .6), speed = innerHeight * (.75 + Math.random() * .75)
    return {
      x: innerWidth * (.5 + side * .42), y: innerHeight * .95, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      size: 6 + Math.random() * 9, turn: Math.random() * 6, spin: (Math.random() - .5) * 14, flip: Math.random() * 6, color: COLORS[i % COLORS.length]
    }
  })
  const begin = performance.now()
  let last = begin
  function draw(now) {
    const dt = Math.min(.05, (now - last) / 1000), age = (now - begin) / 1000
    last = now
    pen.clearRect(0, 0, canvas.width, canvas.height)
    pen.globalAlpha = Math.max(0, Math.min(1, (seconds - age) * 1.6))
    for (const piece of pieces) {
      const drag = Math.exp(-1.5 * dt)
      piece.vx *= drag
      piece.vy = piece.vy * drag + innerHeight * 1.05 * dt
      piece.x += (piece.vx + Math.sin(age * 3 + piece.flip) * 45) * dt
      piece.y += piece.vy * dt
      piece.turn += piece.spin * dt
      pen.setTransform(Math.cos(piece.turn), Math.sin(piece.turn), -Math.sin(piece.turn), Math.cos(piece.turn), piece.x, piece.y)
      pen.fillStyle = piece.color
      pen.fillRect(-piece.size / 2, -piece.size * .3, piece.size, piece.size * .6 * Math.cos(age * 7 + piece.flip))
    }
    pen.setTransform(1, 0, 0, 1, 0, 0)
    if (age < seconds) requestAnimationFrame(draw)
    else canvas.remove()
  }
  requestAnimationFrame(draw)
}
