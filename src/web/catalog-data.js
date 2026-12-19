// The catalog of the team (src/hub/experiments.js) with the few fields that only the site needs.
import { CHOICES } from '../hub/experiments.js'
import { snapshot, stateOf } from './progress.js'

export const CATEGORIES = [
  { name: 'Tümü', value: '' }, { name: 'Fizik', value: 'Fizik', icon: 'atom' }, { name: 'Kimya', value: 'Kimya', icon: 'flask' },
  { name: 'Biyoloji', value: 'Biyoloji', icon: 'dna' }, { name: 'Uzay', value: 'Uzay', icon: 'orbit' }, { name: 'Serbest laboratuvar', value: 'Serbest', icon: 'beaker' }
]
export const iconOf = subject => CATEGORIES.find(({ value }) => value === subject)?.icon ?? 'flask'

// How hard the reasoning is, set by us. A new experiment without a line here counts as "Orta".
const DIFFICULTY = { orbit: 'Kolay', free: 'Kolay', refraction: 'Orta', world: 'Orta', biodiversity: 'Orta', alkali: 'Orta', division: 'İleri' }
export const LEVELS = ['Kolay', 'Orta', 'İleri']

/** Every experiment that the student can start. */
export const EXPERIMENTS = CHOICES.map(choice => ({ ...choice, difficulty: choice.difficulty ?? DIFFICULTY[choice.id] ?? 'Orta', middle: /ortaokul/i.test(choice.level), high: /lise/i.test(choice.level) }))
export const find = id => EXPERIMENTS.find(choice => choice.id === id)
export const findScene = to => EXPERIMENTS.find(choice => choice.to === to)

/** Catalog with the student's own state. */
export function withState(data = snapshot()) {
  return EXPERIMENTS.map(choice => ({ ...choice, state: stateOf(choice, data), favorite: data.favorites.includes(choice.id) }))
}
/** The experiments to suggest: not finished, first from subjects that the student has not proved yet. */
export function suggest(list) {
  const proved = new Set(list.filter(({ state }) => state.status === 'done').map(({ subject }) => subject))
  const ease = item => LEVELS.indexOf(item.difficulty)
  return list.filter(({ state }) => state.status === 'new').sort((a, b) => proved.has(a.subject) - proved.has(b.subject) || ease(a) - ease(b))
}
