// What the student has done, read from the places where the experiments already write it.
// Pure functions first (tested in web.test.mjs), then the small part that touches localStorage.
export const KEYS = {
  profile: 'sanal-laboratuvar:profile', journal: 'labora-journal', finds: 'sanal-laboratuvar:kesifler',
  notebook: 'sanal-laboratuvar:notebook', favorites: 'labora-favorites', ideas: 'labora-ideas', study: 'labora-study'
}
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value)
const strings = value => Array.isArray(value) ? value.filter(item => typeof item === 'string') : []
const union = (a, b) => [...new Set([...strings(a), ...strings(b)])]

/** Two copies of the same student's work become one. Nothing finished is ever lost. */
export function merge(local, remote) {
  const a = isObject(local) ? local : {}, b = isObject(remote) ? remote : {}
  const profile = { ...b.profile, ...a.profile, completedExperiments: union(a.profile?.completedExperiments, b.profile?.completedExperiments), cards: union(a.profile?.cards, b.profile?.cards) }
  const journal = { ...(isObject(b.journal) ? b.journal : {}) }
  for (const [id, page] of Object.entries(isObject(a.journal) ? a.journal : {})) {
    const other = journal[id]
    if (!other) { journal[id] = page; continue }
    const [newer, older] = (page.date ?? 0) >= (other.date ?? 0) ? [page, other] : [other, page]
    journal[id] = { ...older, ...newer, note: newer.note || older.note, ...(newer.done || !older.done ? {} : { done: true, score: older.score, time: older.time }) }
    if (journal[id].note === undefined) delete journal[id].note
  }
  // Level test, test results and notes of src/chem/study.js. The wrong answers of this computer are the newer ones.
  const mine = isObject(a.study) ? a.study : {}, theirs = isObject(b.study) ? b.study : {}, tests = { ...theirs.tests }
  for (const [id, test] of Object.entries(mine.tests ?? {})) if ((test.date ?? 0) >= (tests[id]?.date ?? 0)) tests[id] = test
  const study = { notes: { ...theirs.notes, ...mine.notes }, tests, levels: mine.levels ?? theirs.levels ?? null, wrong: strings(mine.wrong ?? theirs.wrong) }
  return { profile, journal, study, finds: union(a.finds, b.finds), favorites: union(a.favorites, b.favorites), ideas: [...new Map([...(Array.isArray(b.ideas) ? b.ideas : []), ...(Array.isArray(a.ideas) ? a.ideas : [])].filter(idea => isObject(idea) && idea.id).map(idea => [idea.id, idea])).values()], notebook: { ...(isObject(b.notebook) ? b.notebook : {}), ...(isObject(a.notebook) ? a.notebook : {}) } }
}

/** Page of "Defterim" that belongs to an experiment. Several share the physics laboratory, so those use their own id. */
export const pageId = ({ id, to }) => to === 'physics-lab' ? id : to

/** State of one catalog entry. finds counts only for the free laboratory, which has ten discoveries. */
export function stateOf(choice, { profile = {}, journal = {}, finds = [] }, total = 10) {
  const page = journal[pageId(choice)]
  if (choice.id === 'free') {
    const share = Math.min(1, finds.length / total)
    return { status: share === 1 ? 'done' : share ? 'open' : 'new', share, note: finds.length ? `${finds.length}/${total} keşif` : '', date: 0 }
  }
  const done = page?.done === true || strings(profile.completedExperiments).includes(choice.id)
  if (done) return { status: 'done', share: 1, score: page?.score, time: page?.time, date: page?.date ?? 0, note: page?.score === undefined ? '' : `Puan %${page.score}` }
  if (page) return { status: 'open', share: Math.min(.95, (page.stage ?? 0) / Math.max(1, (page.stages?.length ?? 1))), date: page.date ?? 0, note: `${page.stages?.[page.stage ?? 0] ?? 'Başlangıç'} adımında` }
  return { status: 'new', share: 0, date: 0, note: '' }
}

/** Badges. Each one is counted from real work; share runs from 0 to 1. */
export function badges(choices, data) {
  const states = choices.map(choice => ({ choice, ...stateOf(choice, data) })), done = states.filter(({ status }) => status === 'done').length
  const pages = Object.values(data.journal ?? {}), cards = strings(data.profile?.cards).length, finds = strings(data.finds).length
  const subjects = [...new Set(choices.map(({ subject }) => subject))].filter(name => name !== 'Serbest')
  const tried = subjects.filter(name => states.some(({ choice, status }) => choice.subject === name && status === 'done')).length
  const badge = (id, icon, title, text, have, need) => ({ id, icon, title, text, have: Math.min(have, need), need, won: have >= need })
  return [
    badge('first', 'flask', 'İlk deney', 'Bir deneyi sonuna kadar bitir.', done, 1),
    badge('three', 'atom', 'Meraklı', 'Üç deneyi bitir.', done, 3),
    badge('five', 'telescope', 'Araştırmacı', 'Beş deneyi bitir.', done, 5),
    badge('wide', 'orbit', 'Çok yönlü', 'Her dersten en az bir deneyi bitir.', tried, subjects.length),
    badge('proof', 'award', 'Can’ı ikna ettin', 'Bir kanıt kartı kazan.', cards, 1),
    badge('home', 'home', 'Evde bilim', 'Evde yaptığın bir denemenin gözlemini yaz.', pages.filter(({ note }) => note).length, 1),
    badge('sharp', 'target', 'Keskin gözlem', 'Bir deneyi %90 ve üstü puanla bitir.', pages.filter(({ done, score }) => done && score >= 90).length, 1),
    badge('finds', 'beaker', 'Kâşif', 'Serbest laboratuvarda on keşif yap.', finds, 10)
  ]
}

function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback } catch { return fallback }
}
function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* Private mode: nothing is kept. */ }
}
/** The student's own experiment ideas: { id, name, question, how, date }. */
export const ideas = () => { const list = read(KEYS.ideas, []); return Array.isArray(list) ? list.filter(isObject) : [] }
export const addIdea = idea => write(KEYS.ideas, [...ideas(), { ...idea, id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), date: Date.now() }])
export const removeIdea = id => write(KEYS.ideas, ideas().filter(idea => idea.id !== id))
/** Everything that is saved on this computer. */
export const snapshot = () => ({
  profile: read(KEYS.profile, {}), journal: read(KEYS.journal, {}), finds: strings(read(KEYS.finds, [])), favorites: strings(read(KEYS.favorites, [])), notebook: read(KEYS.notebook, {}), ideas: ideas(), study: read(KEYS.study, {})
})
export function restore(data) {
  for (const [name, key] of Object.entries(KEYS)) write(key, data[name] ?? (['finds', 'favorites', 'ideas'].includes(name) ? [] : {}))
}
export function clear() {
  try { for (const key of Object.values(KEYS)) localStorage.removeItem(key) } catch { /* Private mode. */ }
}
export function toggleFavorite(id) {
  const list = strings(read(KEYS.favorites, [])), on = !list.includes(id)
  write(KEYS.favorites, on ? [...list, id] : list.filter(other => other !== id))
  return on
}
