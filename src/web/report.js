// One student's work as numbers and rows, for the student, the teacher and the parent.
// The data can come from another computer, so nothing here trusts its shape.
import { AREAS } from '../chem/study-plan.js'
import { findPage, suggest, withState } from './catalog-data.js'
import { coursesOf, skillsOf } from './learning.js'

const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value)
const text = value => typeof value === 'string' ? value : ''
const count = value => Number.isFinite(value) ? value : undefined
const minutes = time => { const [m, s] = text(time).split(':').map(Number); return Number.isFinite(m) && Number.isFinite(s) ? m * 60 + s : 0 }

/** @returns progress data with every field present and of the right kind */
export function clean(data) {
  const { profile, journal, finds, favorites, ideas, study } = isObject(data) ? data : {}, strings = list => Array.isArray(list) ? list.filter(item => typeof item === 'string') : []
  const pages = {}
  for (const [id, page] of Object.entries(isObject(journal) ? journal : {})) {
    if (!isObject(page)) continue
    pages[id] = {
      title: text(page.title), stages: strings(page.stages), stage: count(page.stage) ?? 0, done: page.done === true, score: count(page.score), time: text(page.time), date: count(page.date) ?? 0,
      note: text(page.note), exam: text(page.exam), hypothesis: text(page.hypothesis), proof: text(page.proof), learned: strings(page.learned), wrong: count(page.wrong) ?? 0, seconds: count(page.seconds),
      stuck: isObject(page.stuck) && text(page.stuck.stem) ? { stem: page.stuck.stem, tries: count(page.stuck.tries) ?? 2 } : null,
      columns: strings(page.columns), rows: Array.isArray(page.rows) ? page.rows.filter(Array.isArray) : []
    }
  }
  const levels = isObject(study?.levels) ? Object.fromEntries(AREAS.map(({ name }) => [name, study.levels[name]]).filter(([, level]) => [0, 1, 2].includes(level))) : {}
  const tests = Object.fromEntries(Object.entries(isObject(study?.tests) ? study.tests : {}).filter(([, test]) => count(test?.right) !== undefined && test.total > 0).map(([id, { right, total }]) => [id, { right, total }]))
  return {
    study: { levels, tests },
    profile: { completedExperiments: strings(profile?.completedExperiments), cards: strings(profile?.cards) }, journal: pages, finds: strings(finds), favorites: strings(favorites),
    ideas: (Array.isArray(ideas) ? ideas : []).filter(isObject).map(idea => ({ id: text(idea.id), name: text(idea.name), question: text(idea.question), how: text(idea.how), date: count(idea.date) ?? 0 }))
  }
}

/** Everything the panels show. Scores and times only come from pages that really have them. */
export function summary(raw) {
  const data = clean(raw), list = withState(data), done = list.filter(({ state }) => state.status === 'done'), open = list.filter(({ state, soon }) => state.status === 'open' && !soon).sort((a, b) => b.state.date - a.state.date)
  const pages = Object.entries(data.journal).map(([key, page]) => ({ key, choice: findPage(key), ...page })).sort((a, b) => b.date - a.date)
  const scores = done.map(({ state }) => count(state.score)).filter(value => value !== undefined)
  const seconds = pages.reduce((sum, page) => sum + (page.seconds ?? minutes(page.time)), 0)
  return {
    data, list, done, open, pages, seconds, courses: coursesOf(list), skills: skillsOf(list),
    average: scores.length ? Math.round(scores.reduce((a, b) => a + b) / scores.length) : null,
    stuck: pages.filter(page => page.stuck || !page.done).sort((a, b) => a.done - b.done || (b.stuck?.tries ?? 0) - (a.stuck?.tries ?? 0)),
    wrong: pages.reduce((sum, { wrong }) => sum + wrong, 0), next: suggest(list), last: pages[0]?.date ?? 0
  }
}

export const spent = seconds => seconds < 60 ? (seconds ? '1 dakikadan az' : '–') : seconds < 3600 ? `${Math.round(seconds / 60)} dk` : `${Math.floor(seconds / 3600)} sa ${Math.round(seconds % 3600 / 60)} dk`
export const day = date => date ? new Date(date).toLocaleDateString('tr', { day: 'numeric', month: 'long' }) : '–'
