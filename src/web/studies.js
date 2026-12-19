import { still } from './dom.js'

function orbitCards(host) {
  const cards = [...host.querySelectorAll('.study')]
  let width = 0, height = 0, size = 0, phase = -.2, hovered = false
  const draw = () => {
    if (!width || !height) return
    const radius = (width - size * 1.12) / 2
    for (const [i, card] of cards.entries()) {
      const angle = phase + i * 2 * Math.PI / cards.length
      const side = Math.sin(angle), depth = Math.cos(angle)
      const x = radius * side, y = height * (.21 * depth + .045 * side)
      const scale = .86 + depth * .14
      card.style.zIndex = String(Math.round(10 + depth * 9))
      const visibility = Math.min(1, Math.max(0, (Math.abs(x) / height - .23) / .31))
      card.style.opacity = String(visibility)
      card.style.pointerEvents = visibility < .6 ? 'none' : ''
      card.style.transform = 'translate(-50%, -50%) translate3d(' + x + 'px,' + y + 'px,0) rotateY(' +
        (-side * 14) + 'deg) rotateZ(' + (side * 3) + 'deg) scale(' + scale + ')'
    }
  }
  const resize = new ResizeObserver(() => {
    size = cards[0].offsetWidth
    width = host.clientWidth
    height = host.clientHeight
    draw()
  })
  resize.observe(host)
  for (const card of cards) {
    card.onpointerenter = event => { if (event.pointerType === 'mouse') hovered = true }
    card.onpointerleave = () => { hovered = false }
    card.onfocus = () => {
      if (!card.matches(':focus-visible')) return
      // Keyboard focus must never disappear behind the globe.
      phase = 1.1 - cards.indexOf(card) * Math.PI * 2 / cards.length
      draw()
    }
  }
  return {
    step(dt) {
      if (hovered || host.querySelector('.study:focus-visible')) return
      phase = (phase + dt * Math.PI / 20) % (Math.PI * 2)
      draw()
    },
    stop: () => resize.disconnect()
  }
}

export function mountStudies(host) {
  const orbit = orbitCards(host)
  const videos = [...host.querySelectorAll('video[data-study]')]
  const media = matchMedia('(prefers-reduced-motion: reduce)')
  const narrow = matchMedia('(max-width: 680px)')
  let previous = 0, frame = 0, visible = false
  function tick(now) {
    orbit.step(Math.min(.05, (now - previous) / 1000))
    previous = now
    frame = requestAnimationFrame(tick)
  }
  function sync() {
    cancelAnimationFrame(frame)
    const play = visible && !document.hidden && !still() && !narrow.matches
    for (const video of videos) {
      if (play) video.play().catch(() => {}) // Leave the first frame visible if autoplay is blocked.
      else video.pause()
    }
    previous = performance.now()
    if (play) frame = requestAnimationFrame(tick)
  }
  const watch = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync() })
  watch.observe(host)
  media.addEventListener('change', sync)
  narrow.addEventListener('change', sync)
  window.addEventListener('labora:motion', sync)
  document.addEventListener('visibilitychange', sync)
  return () => {
    orbit.stop()
    watch.disconnect()
    cancelAnimationFrame(frame)
    videos.forEach(video => video.pause())
    media.removeEventListener('change', sync)
    narrow.removeEventListener('change', sync)
    window.removeEventListener('labora:motion', sync)
    document.removeEventListener('visibilitychange', sync)
  }
}
