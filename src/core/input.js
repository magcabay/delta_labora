// Keyboard, mouse and touch. Scenes poll it from update().
const MOVE = {
  KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0]
}
const STICK_RADIUS = 55

export function createInput(canvas) {
  const held = new Set(), pressed = new Set()
  const move = { x: 0, y: 0 }, look = { x: 0, y: 0 }
  let enabled = true, drag = null, stick = null

  const typing = target => target instanceof Element && target.closest('input, textarea, select, [contenteditable]')
  // Any open <dialog> (teacher, about, name entry) pauses walking automatically.
  const blocked = () => !enabled || document.querySelector('dialog[open]') !== null

  function clear() {
    held.clear()
    pressed.clear()
    drag = stick = null
    move.x = move.y = look.x = look.y = 0
  }
  function keydown(event) {
    if (event.altKey || event.ctrlKey || event.metaKey || blocked() || typing(event.target)) return
    const focused = document.activeElement
    if (event.code in MOVE && focused instanceof HTMLButtonElement) focused.blur()
    if (event.code.startsWith('Arrow') || (event.code === 'Space' && focused === document.body)) event.preventDefault()
    if (!event.repeat) pressed.add(event.code)
    held.add(event.code)
  }
  function pointerdown(event) {
    if (blocked()) return
    document.activeElement?.blur()
    const point = { id: event.pointerId, x: event.clientX, y: event.clientY, travel: 0 }
    if (event.pointerType === 'touch' && event.clientX < innerWidth / 2) stick ??= { ...point, dx: 0, dy: 0 }
    else drag ??= point
    canvas.setPointerCapture(event.pointerId)
  }
  function pointermove(event) {
    if (document.pointerLockElement === canvas) {
      look.x += event.movementX
      look.y += event.movementY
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
    if (click && !blocked()) Promise.resolve(canvas.requestPointerLock()).catch(() => {})
  }
  const keyup = event => held.delete(event.code)

  const bindings = [
    [window, 'keydown', keydown], [window, 'keyup', keyup], [window, 'blur', clear],
    [canvas, 'pointerdown', pointerdown], [canvas, 'pointermove', pointermove],
    [canvas, 'pointerup', pointerup], [canvas, 'pointercancel', pointerup]
  ]
  for (const [target, type, listener] of bindings) target.addEventListener(type, listener)

  return {
    /** Walk direction: x right, y forward, length at most 1. */
    move,
    /** Pointer movement since the last frame, in pixels. */
    look,
    down: code => held.has(code),
    /** True only in the frame where the key went down. */
    pressed: code => pressed.has(code),
    /** Lets on-screen buttons act like a key. */
    press: code => { if (!blocked()) pressed.add(code) },
    get blocked() { return blocked() },
    set enabled(value) { enabled = value },
    beginFrame() {
      if (blocked()) {
        clear()
        if (document.pointerLockElement === canvas) document.exitPointerLock()
        return
      }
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
      for (const [target, type, listener] of bindings) target.removeEventListener(type, listener)
    }
  }
}
