import { GUIDES, citesMeasurement, fold } from './concepts.js'
import { questionsFor } from './questions.js'
import { OWN_EXPERIMENT, STEPS, answerOwnLocally } from './whatif.js'

/** The concepts to prove: all of the experiment, or only those of the question. */
export function required({ experimentId }, question) {
  const { concepts } = GUIDES[experimentId]
  return question ? concepts.filter(concept => question.conceptIds.includes(concept.id)) : concepts
}

/** Only the id comes from the request. The question itself comes from our own list. */
export function knownQuestion({ experimentResult, question }) {
  return question && questionsFor(experimentResult.experimentId).find(({ id }) => id === question.id)
}

/** The code decides "persuaded": every required concept has to be covered. */
export function score(concepts, covered) {
  const ids = concepts.map(concept => concept.id)
  const done = ids.filter(id => covered.includes(id)), missing = ids.filter(id => !covered.includes(id))
  return { covered: done, missing, persuaded: missing.length === 0 }
}

/** Reading an option aloud is not an explanation. */
export const repeatsOption = (message, question) =>
  Boolean(question?.options.some(option => (' ' + fold(option)).includes(fold(message).replace(/^ [a-e] /, ' '))))

/** Progress so far. Each of Can's turns in the history carries the covered list of that moment. */
export function coveredSoFar(history) {
  const last = history.findLast(turn => turn?.role === 'can' && Array.isArray(turn.covered))
  return last ? last.covered.filter(id => typeof id === 'string') : []
}

/** Keeps only the claims that the student's own words support. */
export function proven(concepts, claims, message, result) {
  const said = fold(message)
  return concepts.filter(({ id, measured }) => {
    const enoughWords = said.trim().split(' ').length >= 3
    if (measured && /\d/.test(message)) return enoughWords && citesMeasurement(message, result)
    return claims.some(claim => {
      const quote = fold(claim.quote)
      return claim.id === id && quote.trim().split(' ').length >= 3 && said.includes(quote)
    })
  }).map(concept => concept.id)
}

/** What Can said last. */
export const lastSaid = history => String(history.findLast(turn => turn?.role === 'can')?.text ?? '')

export const AGAIN = 'Hadi tekrar dene!'

/** The student tried but the reason is missing: Can sums up the idea and asks about another case. Null when that does not fit. */
function retry({ about }, concepts, missing, message, history) {
  const { recap, example } = concepts.find(concept => concept.id === missing[0])
  if (!recap || lastSaid(history).includes(example.ask)) return null
  if (!about.test(message) && !/ (bilm|emin degil|fikrim yok|anlamad)/.test(message)) return null // Small talk
  return `Burada bir neden eksik, {ad}. ${recap} ${AGAIN} ${example.ask}`
}

/** Can's next objection, about the first concept that is still missing. Never the same one twice in a row. */
export function objection(concepts, missing, history, question) {
  const own = concepts.find(concept => concept.id === missing[0]).hints
  const said = lastSaid(history), turn = history.filter(item => item?.role === 'can').length
  const fresh = [question?.hints?.[missing[0]] ?? own, own].map(hints => hints.filter(hint => !said.includes(hint))).find(hints => hints.length)
  return fresh[turn % fresh.length]
}

/**
 * The ideas that the written rules find in a message, read together with Can's last question: a short answer
 * such as "yüzeyinde dolaşıyor" is whole when it answers "Yük metalin neresinde dolaşıyor?".
 */
export function byRules(concepts, studentMessage, history) {
  const asked = fold(lastSaid(history))
  // A rule may hold for the whole message or for one part: "Süre kısaysa çekim büyük, uzunsa küçük."
  const parts = [studentMessage, ...studentMessage.split(/[.;!?]|,(?!\d)| ama | fakat /)].map(fold)
    .filter(part => part.trim().split(' ').length < 3 || !asked.includes(part)) // Can's own sentence proves nothing.
  return concepts.filter(({ says, example }) => parts.some(part => says?.(part, asked) ||
    (example && asked.includes(fold(example.ask)) && example.says(part)))).map(concept => concept.id)
}

/**
 * Can without the model: keyword rules and written replies. Runs on the server when there is
 * no API key and in the browser when the server or the internet is down.
 * @param {import('../core/contracts.js').TeacherRequest} request
 * @returns {import('../core/contracts.js').TeacherResponse}
 */
export function answerLocally(request) {
  if (request.question?.id === OWN_EXPERIMENT) {
    const { reply, covered } = answerOwnLocally(request)
    return { reply, ...score(STEPS, covered) }
  }
  const { experimentResult, studentMessage, history } = request
  const question = knownQuestion(request), concepts = required(experimentResult, question)
  const before = score(concepts, coveredSoFar(history))
  if (repeatsOption(studentMessage, question)) {
    return { reply: 'Bu şıkkın kendisi, {ad}. Nedenini kendi sözlerinle anlat.', ...before }
  }
  const found = byRules(concepts, studentMessage, history)
  const now = score(concepts, [...before.covered, ...found, ...proven(concepts, [], studentMessage, experimentResult)])
  if (now.persuaded) return { reply: (question ?? GUIDES[experimentResult.experimentId]).convinced, ...now }

  let start = 'Hmm, henüz ikna olmadım.'
  if (now.covered.length > before.covered.length) start = 'Bak bunu kabul ediyorum, {ad}.'
  else if (/ ikna ol/.test(fold(studentMessage))) start = 'Ricayla ikna olmam, {ad}. Kanıt isterim!'
  else {
    const again = !question && retry(GUIDES[experimentResult.experimentId], concepts, now.missing, fold(studentMessage), history)
    if (again) return { reply: again, ...now }
  }
  return { reply: start + ' ' + objection(concepts, now.missing, history, question), ...now }
}

/** The name never leaves the browser: Can writes {ad} and the page fills it in. */
export function addName(text, name) {
  if (name) return text.replaceAll('{ad}', () => name)
  const bare = text.replace(/,?\s*\{ad\}(?=[.!?…]|$)/g, '').replace(/,\s*\{ad\},/g, ',').replace(/\{ad\},?\s*/g, '').trim()
  return bare.charAt(0).toLocaleUpperCase('tr') + bare.slice(1)
}
