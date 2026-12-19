/** Hyperspace streaks on a 2D canvas for the teleport screen. */
export function createWarp(canvas) {
  const pen = canvas.getContext('2d')
  const streaks = Array.from({ length: 170 }, () => ({
    angle: Math.random() * Math.PI * 2, start: Math.random(), speed: .5 + Math.random(),
    width: 1 + Math.random() * 3, color: ['#45bdf7', '#a45cf5', '#d8f3ff', '#3978ff'][Math.random() * 4 | 0]
  }))
  let frame = 0
  function draw(now) {
    const { width, height } = canvas, reach = Math.hypot(width, height) / 2
    pen.fillStyle = '#060a18'
    pen.fillRect(0, 0, width, height)
    pen.save()
    pen.translate(width / 2, height / 2)
    pen.globalCompositeOperation = 'lighter'
    pen.lineCap = 'round'
    for (const { angle, start, speed, width: size, color } of streaks) {
      const depth = ((start + now / 1000 * speed) % 1) ** 2.2
      const from = reach * (.1 + depth), to = from + reach * depth * .4
      pen.globalAlpha = Math.min(1, depth * 3)
      pen.strokeStyle = color
      pen.lineWidth = size * (.4 + depth * 1.6)
      pen.beginPath()
      pen.moveTo(Math.cos(angle) * from, Math.sin(angle) * from)
      pen.lineTo(Math.cos(angle) * to, Math.sin(angle) * to)
      pen.stroke()
    }
    pen.restore()
    frame = requestAnimationFrame(draw)
  }
  return {
    start() {
      canvas.width = innerWidth
      canvas.height = innerHeight
      cancelAnimationFrame(frame)
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) pen.clearRect(0, 0, canvas.width, canvas.height)
      else frame = requestAnimationFrame(draw)
    },
    stop: () => cancelAnimationFrame(frame)
  }
}
