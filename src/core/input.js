// Keyboard, mouse and touch. Scenes poll it from update().
const MOVE = {
  KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1],
  KeyA: [-1, 0], KeyD: [1, 0]
}
const EDGE = .05, EDGE_TURN = 700
const STICK_RADIUS = 55, TURN = 900 // Arrow keys turn like this many mouse pixels per second.

export function createInput(canvas, { onFree } = {}) {
  const held = new Set(), pressed = new Set()
  const move = { x: 0, y: 0 }, look = { x: 0, y: 0 }
  let enabled = true, drag = null, stick = null, cursor = null, wantsLock = false, paused = false
  let free = false, refused = false // free: the student pressed Esc to use the buttons

  const typing = target => target instanceof Element && target.closest('input, textarea, select, [contenteditable]')
  // Any open <dialog> (teacher, about, name entry) pauses walking automatically.
  const dialogOpen = () => document.querySelector('dialog[open]') !== null
  const blocked = () => !enabled || dialogOpen()

  function clear() {
    held.clear()
    pressed.clear()
    drag = stick = null
    move.x = move.y = look.x = look.y = 0
  }
  function keydown(event) {
    if (event.altKey || event.ctrlKey || event.metaKey || dialogOpen() || typing(event.target)) return
    if (document.body.classList.contains('on-site')) return // The pages scroll with the arrow keys and Space.
    const focused = document.activeElement
    if (event.code in MOVE && focused instanceof HTMLButtonElement) focused.blur()
    if (event.code.startsWith('Arrow') || (event.code === 'Space' && focused === document.body)) event.preventDefault()
    // Keys held during a teleport keep working on arrival.
    if (event.code in MOVE && !event.repeat && wantsLock && !free) lock()
    if (!event.repeat && enabled) pressed.add(event.code)
    held.add(event.code)
  }
  function pointerdown(event) {
    if (blocked()) return
    document.activeElement?.blur()
    const point = { id: event.pointerId, x: event.clientX, y: event.clientY, travel: 0 }
    if (event.pointerType === 'touch' && event.clientX < innerWidth / 2) stick ??= { ...point, dx: 0, dy: 0 }
    else drag ??= point
    if (!document.pointerLockElement) canvas.setPointerCapture(event.pointerId)
  }
  function pointermove(event) {
    if (event.pointerType === 'mouse') {
      // The view follows the mouse with or without the pointer lock. A freed mouse only turns it while dragging.
      if (!free || drag) {
        look.x += event.movementX
        look.y += event.movementY
      }
      cursor = free || document.pointerLockElement ? null : event.clientX / innerWidth
      if (drag) drag.travel += Math.hypot(event.movementX, event.movementY)
    } else if (stick?.id === event.pointerId) {
      stick.dx = event.clientX - stick.x
      stick.dy = event.clientY - stick.y
    } else if (drag?.id === event.pointerId) {
      const dx = event.clientX - drag.x, dy = event.clientY - drag.y
      look.x += dx
      look.y += dy
      drag.travel += Math.hypot(dx, dy)
      drag.x = event.clientX
      drag.y = event.clientY
    }
  }
  function pointerup(event) {
    if (stick?.id === event.pointerId) stick = null
    if (drag?.id !== event.pointerId) return
    const click = event.type === 'pointerup' && event.pointerType === 'mouse' && drag.travel < 5
    drag = null
    // Dragging still works where the browser refuses the pointer lock.
    if (!click || blocked()) return
    if (document.pointerLockElement !== canvas) lock()
    if (document.pointerLockElement === canvas || refused) pressed.add('Click')
  }
  // Browsers may refuse this. Then the view still follows the mouse and turns at the edges.
  function lock(again = true) {
    wantsLock = true
    if (document.pointerLockElement === canvas || matchMedia('(pointer: coarse)').matches) return
    Promise.resolve(canvas.requestPointerLock()).catch(() => {
      // Chrome refuses for about a second after Esc.
      if (free && again) setTimeout(() => { if (!blocked()) lock(false) }, 1300)
      else if (!free) refused = true
    })
  }
  function lockchange() {
    if (document.pointerLockElement === canvas) return void (free = refused = false)
    if (dialogOpen()) return // Released for a panel; it comes back when the panel closes.
    free = true
    cursor = null
    onFree?.()
  }
  const leave = () => { cursor = null }
  const keyup = event => held.delete(event.code)

  const bindings = [
    [document, 'pointerlockchange', lockchange],
    [window, 'keydown', keydown], [window, 'keyup', keyup], [window, 'blur', clear],
    [canvas, 'pointerdown', pointerdown], [canvas, 'pointermove', pointermove],
    [canvas, 'pointerleave', leave], [canvas, 'pointerup', pointerup], [canvas, 'pointercancel', pointerup]
  ]
  for (const binding of bindings) binding[0].addEventListener(...binding.slice(1))

  return {
    /** Walk direction: x right, y forward, length at most 1. */
    move,
    /** Pointer movement since the last frame, in pixels. */
    look,
    down: code => held.has(code),
    /** True only in the frame where the key went down. */
    pressed: code => pressed.has(code),
    /** Captures the mouse. Call it from a click or key press, for example when a start screen closes. */
    lock: () => lock(),
    /** Lets on-screen buttons act like a key. */
    press: code => { if (!blocked()) pressed.add(code) },
    get blocked() { return blocked() },
    set enabled(value) { enabled = value },
    beginFrame(dt) {
      if (dialogOpen()) {
        paused = true
        clear()
        if (document.pointerLockElement === canvas) document.exitPointerLock()
        return
      }
      if (paused) {
        paused = false
        if (wantsLock && !free && enabled) lock() // A panel has closed.
      }
      if (!enabled) {
        pressed.clear()
        move.x = move.y = look.x = look.y = 0
        return
      }
      look.x += (held.has('ArrowRight') - held.has('ArrowLeft')) * TURN * dt
      if (cursor !== null && cursor < EDGE) look.x -= EDGE_TURN * dt
      if (cursor !== null && cursor > 1 - EDGE) look.x += EDGE_TURN * dt
      let x = 0, y = 0
      for (const [code, [dx, dy]] of Object.entries(MOVE)) {
        if (held.has(code)) { x += dx; y += dy }
      }
      if (stick) {
        x = stick.dx / STICK_RADIUS
        y = -stick.dy / STICK_RADIUS
      }
      const length = Math.max(1, Math.hypot(x, y))
      move.x = x / length
      move.y = y / length
    },
    endFrame() {
      pressed.clear()
      look.x = look.y = 0
    },
    dispose() {
      for (const binding of bindings) binding[0].removeEventListener(...binding.slice(1))
    }
  }
}
