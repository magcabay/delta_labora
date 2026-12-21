// "Defterim": what the student did in each ready experiment, kept on this computer, and the place to go on from.
// The book itself is drawn by notebook.js (the pages) and desk-book.js (the one on the bench).
const KEY = 'labora-journal'

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY))
    return saved && typeof saved === 'object' ? saved : {}
  } catch { return {} }
}

/** The saved page of one experiment, or null. */
export const entry = id => load()[id] ?? null

/** Every saved page as [id, page], the newest first. */
export const entries = () => Object.entries(load()).sort(([, a], [, b]) => b.date - a.date)

/** Merges `patch` into the page of `id`. */
export function save(id, patch) {
  const all = load()
  all[id] = { ...all[id], ...patch, date: Date.now() }
  try { localStorage.setItem(KEY, JSON.stringify(all)) } catch { /* Private mode: nothing is kept. */ }
}

export function forget(id) {
  const all = load()
  delete all[id]
  try { localStorage.setItem(KEY, JSON.stringify(all)) } catch { /* Private mode. */ }
}

/** The experiment on the bench now. The tablet sets it; the notebook lies there and opens at its page. */
export const desk = { id: null, title: '' }
