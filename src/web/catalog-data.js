// The catalog of the team (src/hub/experiments.js) with the few fields that only the site needs.
import { CHOICES, SUBJECTS } from '../hub/experiments.js'
import { pageId, snapshot, stateOf } from './progress.js'

import alkali from '../assets/covers/alkali.webp'
import orbit from '../assets/covers/orbit.webp'
import world from '../assets/covers/world.webp'
import refraction from '../assets/covers/refraction.webp'
import circuit from '../assets/covers/circuit.webp'
import spring from '../assets/covers/spring.webp'
import faraday from '../assets/covers/faraday.webp'
import division from '../assets/covers/division.webp'
import biodiversity from '../assets/covers/biodiversity.webp'
import piano from '../assets/covers/piano.webp'
import guitar from '../assets/covers/guitar.webp'
import free from '../assets/covers/free.webp'

const covers = { alkali, orbit, world, refraction, circuit, spring, faraday, division, biodiversity, piano, guitar, free }
const ICONS = { Fizik: 'atom', Kimya: 'flask', Biyoloji: 'dna', Uzay: 'orbit', Müzik: 'music', Serbest: 'beaker' }, ORDER = ['Fizik', 'Kimya', 'Biyoloji', 'Uzay', 'Müzik', 'Serbest']
/** The order of the site first, then any subject that the team adds later. Only subjects with an experiment. */
export const CATEGORIES = [{ name: 'Tümü', value: '' }, ...[...new Set([...ORDER, ...SUBJECTS.slice(1)])].filter(value => CHOICES.some(({ subject }) => subject === value))
  .map(value => ({ name: value === 'Serbest' ? 'Serbest laboratuvar' : value, value, icon: ICONS[value] ?? 'flask' }))]
export const iconOf = subject => CATEGORIES.find(({ value }) => value === subject)?.icon ?? 'flask'

// How hard the reasoning is, set by us. A new experiment without a line here counts as "Orta".
const DIFFICULTY = { orbit: 'Kolay', free: 'Kolay', refraction: 'Orta', world: 'Orta', biodiversity: 'Orta', alkali: 'Orta', division: 'İleri', circuit: 'Kolay', spring: 'Orta', faraday: 'Orta', piano: 'Orta', guitar: 'Orta' }
export const LEVELS = ['Kolay', 'Orta', 'İleri']

/** Every experiment that the student can start. */
export const EXPERIMENTS = CHOICES.map(choice => ({ ...choice, image: covers[choice.id] ?? choice.image, difficulty: choice.difficulty ?? DIFFICULTY[choice.id] ?? 'Orta', middle: /ortaokul/i.test(choice.level), high: /lise/i.test(choice.level) }))
export const find = id => EXPERIMENTS.find(choice => choice.id === id)
/** Experiments that open now: those marked soon in src/hub/experiments.js stay in the catalog with "Yakında". */
export const READY = EXPERIMENTS.filter(choice => !choice.soon)
export const SOON = 'Bu deney yakında geliyor.'
/** The experiment behind a page of the notebook. */
export const findPage = key => EXPERIMENTS.find(choice => pageId(choice) === key)

/** Catalog with the student's own state. */
export function withState(data = snapshot()) {
  return EXPERIMENTS.map(choice => ({ ...choice, state: stateOf(choice, data), favorite: data.favorites.includes(choice.id) }))
}
/** The experiments to suggest: not finished, first from subjects that the student has not proved yet. */
export function suggest(list) {
  const proved = new Set(list.filter(({ state }) => state.status === 'done').map(({ subject }) => subject))
  const ease = item => LEVELS.indexOf(item.difficulty)
  return list.filter(({ state, soon }) => state.status === 'new' && !soon).sort((a, b) => proved.has(a.subject) - proved.has(b.subject) || ease(a) - ease(b))
}
