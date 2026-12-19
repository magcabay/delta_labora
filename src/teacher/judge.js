import { GUIDES, citesMeasurement, fold } from './concepts.js'

/** The code decides "persuaded": every required concept has to be covered. */
export function score(experimentId, covered) {
  const ids = GUIDES[experimentId].concepts.map(concept => concept.id)
  const done = ids.filter(id => covered.includes(id)), missing = ids.filter(id => !covered.includes(id))
  return { covered: done, missing, persuaded: missing.length === 0 }
}

/** Progress so far. Each of Can's turns in the history carries the covered list of that moment. */
export function coveredSoFar(history) {
  const last = history.findLast(turn => turn?.role === 'can' && Array.isArray(turn.covered))
  return last ? last.covered.filter(id => typeof id === 'string') : []
}

/** Keeps only the claims that the student's own words support. */
export function proven(experimentId, claims, message, result) {
  const said = fold(message)
  return GUIDES[experimentId].concepts.filter(({ id, measured }) => {
    const enoughWords = said.trim().split(' ').length >= 3
    if (measured && /\d/.test(message)) return enoughWords && citesMeasurement(message, result)
    return claims.some(claim => {
      const quote = fold(claim.quote)
      return claim.id === id && quote.trim().split(' ').length >= 3 && said.includes(quote)
    })
  }).map(concept => concept.id)
}

/** Can's next objection, about the first concept that is still missing. */
export function objection(experimentId, missing, turn) {
  const { hints } = GUIDES[experimentId].concepts.find(concept => concept.id === missing[0])
  return hints[turn % hints.length]
}

/**
 * Can without the model: keyword rules and written replies. Runs on the server when there is
 * no API key and in the browser when the server or the internet is down.
 * @param {import('../core/contracts.js').TeacherRequest} request
 * @returns {import('../core/contracts.js').TeacherResponse}
 */
export function answerLocally({ experimentResult, studentMessage, history }) {
  const { experimentId } = experimentResult, guide = GUIDES[experimentId]
  const before = score(experimentId, coveredSoFar(history))
  const said = fold(studentMessage)
  const found = guide.concepts.filter(concept => concept.says?.(said)).map(concept => concept.id)
  const now = score(experimentId, [...before.covered, ...found, ...proven(experimentId, [], studentMessage, experimentResult)])
  if (now.persuaded) return { reply: guide.convinced, ...now }

  const turn = history.filter(item => item?.role === 'can').length
  const hint = objection(experimentId, now.missing, turn)
  let start = 'Hmm, henüz ikna olmadım.'
  if (now.covered.length > before.covered.length) start = 'Bak bunu kabul ediyorum, {ad}.'
  else if (/ ikna ol/.test(said)) start = 'Ricayla ikna olmam, {ad}. Kanıt isterim!'
  return { reply: start + ' ' + hint, ...now }
}

/** The name never leaves the browser: Can writes {ad} and the page fills it in. */
export function addName(text, name) {
  if (name) return text.replaceAll('{ad}', () => name)
  const bare = text.replace(/,?\s*\{ad\}(?=[.!?…]|$)/g, '').replace(/,\s*\{ad\},/g, ',').replace(/\{ad\},?\s*/g, '').trim()
  return bare.charAt(0).toLocaleUpperCase('tr') + bare.slice(1)
}
