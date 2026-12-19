// Courses and Maarif skills, counted from the student's real pages. Nothing here touches the screen, so it is tested in Node.
// The skills come from src/chem/study-data.js; the team matched them to the experiments (docs/MAARIF.md).
import { STUDY } from '../chem/study-data.js'
import { pageId } from './progress.js'

const COURSES = [
  ['Fizik', 'Fizik', 'Kuvvet, elektrik ve ışık'], ['Kimya', 'Kimya', 'Madde, atom ve tepkimeler'], ['Biyoloji', 'Biyoloji', 'Hücre, canlılar ve ekosistem'],
  ['Uzay', 'Dünya ve uzay', 'Yörünge, gezegenler ve iklim'], ['Müzik', 'Ses ve müzik', 'Titreşim, frekans ve ses']
]
export const studyOf = item => STUDY[pageId(item)] ?? null

/** One course per lesson. list: the catalog with the state of the student (withState). */
export function coursesOf(list) {
  const known = COURSES.map(([subject]) => subject), more = [...new Set(list.map(({ subject }) => subject))].filter(subject => subject !== 'Serbest' && !known.includes(subject)).map(subject => [subject, subject, ''])
  return [...COURSES, ...more].map(([subject, name, about]) => {
    const items = list.filter(item => item.subject === subject), done = items.filter(({ state }) => state.status === 'done')
    const scores = done.map(({ state }) => state.score).filter(Number.isFinite)
    return {
      subject, name, about, items, done: done.length, share: items.length ? items.reduce((sum, { state }) => sum + state.share, 0) / items.length : 0,
      average: scores.length ? Math.round(scores.reduce((a, b) => a + b) / scores.length) : null,
      next: items.find(({ state }) => state.status === 'open') ?? items.find(({ state }) => state.status === 'new') ?? null
    }
  }).filter(({ items }) => items.length)
}

/** Every skill with the experiments that use it, most used first. */
export function skillsOf(list) {
  const skills = new Map()
  for (const item of list) for (const name of studyOf(item)?.skills ?? []) skills.set(name, [...skills.get(name) ?? [], item])
  return [...skills].map(([name, items]) => ({ name, items, done: items.filter(({ state }) => state.status === 'done').length }))
    .sort((a, b) => b.items.length - a.items.length || a.name.localeCompare(b.name, 'tr'))
}
