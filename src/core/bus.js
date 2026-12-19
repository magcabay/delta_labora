import { EVENTS } from './contracts.js'

/** Event bus. A failing listener is logged and does not stop the others. */
export function createBus() {
  const listeners = new Map()
  function known(event) {
    if (event !== '*' && !EVENTS.includes(event)) console.warn('[bus] Unknown event: ' + event)
  }
  function on(event, listener) {
    known(event)
    if (!listeners.has(event)) listeners.set(event, new Set())
    listeners.get(event).add(listener)
    return () => off(event, listener)
  }
  function off(event, listener) {
    listeners.get(event)?.delete(listener)
  }
  function call(event, ...args) {
    for (const listener of [...listeners.get(event) ?? []]) {
      try {
        listener(...args)
      } catch (error) {
        console.error('[bus] Listener failed for ' + event, error)
      }
    }
  }
  function emit(event, payload = {}) {
    known(event)
    call(event, payload)
    call('*', event, payload)
  }
  return { on, off, emit }
}
