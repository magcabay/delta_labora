const KEY = 'sanal-laboratuvar:profile'
const empty = () => ({ name: '', look: '', completedExperiments: [], cards: [] })

function load(storage) {
  try {
    const saved = JSON.parse(storage?.getItem(KEY)) ?? {}
    const strings = value => Array.isArray(value) ? value.filter(item => typeof item === 'string') : []
    return {
      name: typeof saved.name === 'string' ? saved.name : '',
      look: typeof saved.look === 'string' ? saved.look : '',
      completedExperiments: strings(saved.completedExperiments),
      cards: strings(saved.cards)
    }
  } catch {
    return empty()
  }
}

/**
 * Student profile. Read fields directly (store.name), write with set().
 * Arrays are frozen so that a change cannot skip the subscribers.
 */
export function createStore(storage) {
  const listeners = new Set()
  let profile
  function commit(next) {
    profile = Object.freeze({
      name: next.name,
      look: next.look,
      completedExperiments: Object.freeze([...new Set(next.completedExperiments)]),
      cards: Object.freeze([...new Set(next.cards)])
    })
  }
  commit(load(storage))
  function set(patch) {
    commit({ ...profile, ...patch })
    try {
      storage?.setItem(KEY, JSON.stringify(profile))
    } catch { /* Private mode: keep the profile in memory. */ }
    for (const listener of listeners) listener(profile)
  }
  return {
    get name() { return profile.name },
    /** Chosen student, an id from looks.js. */
    get look() { return profile.look },
    get completedExperiments() { return profile.completedExperiments },
    get cards() { return profile.cards },
    set,
    /** Clears the profile for the next visitor at the demo table. */
    reset: () => set(empty()),
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    }
  }
}
