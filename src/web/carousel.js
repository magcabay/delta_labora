// Endless row of cards: moves one card every 5 seconds, can be dragged, stops while the student looks at a card.
import { icon, still } from './dom.js'

const EVERY = 5000, MOVE = 650

/**
 * @param {HTMLElement} root Holds .lb-track with the cards, [data-prev], [data-next], [data-pause] and .lb-progress
 * @returns {() => void} cleanup
 */
export function createCarousel(root) {
  const frame = root.querySelector('.lb-rail'), track = root.querySelector('.lb-track'), real = [...track.children], count = real.length
  const pause = root.querySelector('[data-pause]'), bars = root.querySelector('.lb-progress')
  // Copies on both sides make the row endless. They are pictures only: not for the keyboard or a screen reader.
  for (const [where, list] of [['prepend', [...real]], ['append', [...real]]]) {
    track[where](...list.map(item => {
      const copy = item.cloneNode(true)
      copy.setAttribute('aria-hidden', 'true')
      copy.inert = true
      return copy
    }))
  }
  bars.innerHTML = real.map((_, i) => `<button type="button" aria-label="${i + 1}. deneye git"><i></i></button>`).join('')
  const dots = [...bars.children]
  let at = 0, off = false, hovered = false, seen = false, start = performance.now(), used = 0, raf = 0, busy = null

  const step = () => real[1].getBoundingClientRect().left - real[0].getBoundingClientRect().left || track.clientWidth
  const place = (x, animate) => {
    track.style.transition = animate && !still() ? `transform ${MOVE}ms cubic-bezier(0.22, 1, 0.36, 1)` : 'none'
    track.style.transform = `translate3d(${x}px, 0, 0)`
  }
  const rest = (animate = false) => place(-(at + count) * step(), animate)
  function inertness() {
    // A copy becomes usable with the mouse while it is on screen; only the originals take the keyboard.
    const box = frame.getBoundingClientRect()
    for (const item of track.children) {
      const { left, right } = item.getBoundingClientRect(), visible = right > box.left + 8 && left < box.right - 8
      if (item.hasAttribute('aria-hidden')) item.inert = !visible
    }
  }
  function draw() {
    const now = ((at % count) + count) % count
    dots.forEach((dot, i) => {
      if (i === now) dot.setAttribute('aria-current', 'true')
      else dot.removeAttribute('aria-current')
    })
  }
  function go(by) {
    settle()
    at += by
    rest(true)
    draw()
    used = 0
    start = performance.now()
    clearTimeout(busy)
    busy = setTimeout(settle, still() ? 0 : MOVE)
  }
  /** Back into the middle set, without a visible jump. */
  function settle() {
    clearTimeout(busy)
    busy = null
    const now = ((at % count) + count) % count
    if (now !== at) {
      at = now
      rest()
      track.offsetWidth // The next transition starts from here.
    }
    inertness()
  }
  function loop(now) {
    raf = requestAnimationFrame(loop)
    const running = !off && !still() && !hovered && !root.contains(document.activeElement) && !drag && seen && !document.hidden && !busy
    if (running) used += Math.min(100, now - start)
    start = now
    if (running) bars.style.setProperty('--share', Math.min(1, used / EVERY))
    if (used >= EVERY) go(1)
  }
  function drawPause() {
    pause.hidden = still()
    bars.style.setProperty('--share', off || still() ? 1 : used / EVERY)
    pause.innerHTML = icon(off ? 'play' : 'pause', 18)
    pause.setAttribute('aria-label', off ? 'Otomatik kaydırmayı başlat' : 'Otomatik kaydırmayı duraklat')
    pause.setAttribute('aria-pressed', off)
  }
  pause.onclick = () => { off = !off; used = 0; drawPause() }
  root.querySelector('[data-prev]').onclick = () => go(-1)
  root.querySelector('[data-next]').onclick = () => go(1)
  dots.forEach((dot, i) => { dot.onclick = () => go(i - ((at % count) + count) % count) })

  // Dragging. Vertical movement stays with the page (touch-action: pan-y).
  let drag = null
  frame.addEventListener('pointerdown', event => {
    if (event.button) return
    settle()
    drag = { x: event.clientX, from: -(at + count) * step(), by: 0, id: event.pointerId }
  })
  frame.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return
    drag.by = event.clientX - drag.x
    if (Math.abs(drag.by) > 6 && !frame.hasPointerCapture(event.pointerId)) {
      frame.setPointerCapture(event.pointerId)
      frame.classList.add('dragging')
    }
    if (Math.abs(drag.by) > 6) place(drag.from + drag.by)
  })
  const drop = event => {
    if (drag?.id !== event.pointerId) return
    const { by } = drag, cards = Math.round(-by / step()) || (Math.abs(by) > 50 ? -Math.sign(by) : 0)
    drag = null
    if (Math.abs(by) > 6) go(Math.max(-count, Math.min(count, cards)))
    setTimeout(() => frame.classList.remove('dragging'), 0)
  }
  frame.addEventListener('pointerup', drop)
  frame.addEventListener('pointercancel', drop)
  // A drag must not open the card under the finger.
  frame.addEventListener('click', event => { if (frame.classList.contains('dragging')) { event.preventDefault(); event.stopPropagation() } }, true)

  root.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') hovered = true })
  root.addEventListener('pointerleave', () => { hovered = false })
  frame.addEventListener('focusin', event => {
    // The row itself never scrolls: a card reached with Tab is moved into view.
    frame.scrollLeft = 0
    const item = event.target.closest('.lb-card'), index = real.indexOf(item)
    if (index < 0) return
    const box = frame.getBoundingClientRect(), { left, right } = item.getBoundingClientRect()
    if (left < box.left - 2 || right > box.right + 2) go(index - at)
  })
  const sizes = new ResizeObserver(() => { rest(); inertness() }), sight = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting })
  sizes.observe(frame)
  sight.observe(root)
  const preference = matchMedia('(prefers-reduced-motion: reduce)')
  preference.addEventListener('change', drawPause)
  window.addEventListener('labora:motion', drawPause)
  drawPause()
  draw()
  rest()
  raf = requestAnimationFrame(loop)
  return () => {
    cancelAnimationFrame(raf)
    clearTimeout(busy)
    preference.removeEventListener('change', drawPause)
    window.removeEventListener('labora:motion', drawPause)
    sizes.disconnect()
    sight.disconnect()
  }
}
