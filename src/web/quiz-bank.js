// The questions of "Test çöz": the exam questions of the experiments and the Magenta questions, in one shape.
// Only reads src/chem/exam.js, src/chem/study-data.js and src/bio/exam.js.
import { EXAM as BIOLOGY } from '../bio/exam.js'
import { TESTS } from '../chem/exam.js'
import { STUDY } from '../chem/study-data.js'

export const TOPICS = ['Fizik', 'Kimya', 'Biyoloji', 'Uzay']
export const LENGTH = 8

const escape = text => String(text).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
/** "Doğru!" reads wrong when the student chose another option. */
const plain = text => text.replace(/^(Doğru|Evet)[!.]\s*/, '')

function table({ head, rows }) {
  const row = (cells, tag) => `<tr>${cells.map(cell => `<${tag}>${escape(cell)}</${tag}>`).join('')}</tr>`
  if (rows.length) return `<div class="scroll"><table><thead>${row(head, 'th')}</thead><tbody>${rows.map(cells => row(cells, 'td')).join('')}</tbody></table></div>`
  const order = head.filter(Boolean).join(' — ')
  return order ? `<p class="quiz-order">Seçeneklerin sırası: ${escape(order)}</p>` : ''
}

/** A question of exam.js. Its texts are our own HTML, and the first option is the right one. */
const ours = (question, id) => ({
  id: question.id ?? id, source: question.source ?? 'YKS tarzı', html: `<p>${question.stem}</p>`, options: question.options, answer: 0, mix: true,
  why: chosen => [...chosen ? [question.why[chosen]] : [], chosen ? plain(question.why[0]) : question.why[0]], recap: question.recap
})
/** A question of src/assets/magenta.json. Its options have an order, for example from small to large. */
const magenta = (question, id) => ({
  id, source: 'Magenta TYT', answer: question.answer, options: question.options.map(escape),
  html: `${question.stem ? `<p>${escape(question.stem)}</p>` : ''}${question.picture ? `<img src="data:image/svg+xml,${encodeURIComponent(question.picture)}" alt="${escape(question.alt)}">` : ''}${question.items.length ? `<ul>${question.items.map(item => `<li>${escape(item)}</li>`).join('')}</ul>` : ''}<p><strong>${escape(question.ask)}</strong></p>${question.table ? table(question.table) : ''}`,
  why: () => question.solution.map(escape), recap: '', bank: true
})

/** Every question of one experiment. page: its page in the notebook. */
export function questionsOf({ id }, page, bank) {
  const own = [...BIOLOGY[id] ?? [], ...TESTS[id] ?? []].map((question, i) => ours(question, `${id}-${i}`)), known = new Set(own.map(question => question.id.replace(/^MC-TYT-/, '')))
  return [...own, ...(STUDY[page]?.questions ?? []).filter(key => bank[key] && !known.has(key)).map(key => magenta(bank[key], key))]
}

export function shuffle(list, random = Math.random) {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** One test: the experiments take turns, and questions that the student has not seen come first. groups: [{ choice, questions }] */
export function draw(groups, seen = new Set(), length = LENGTH, random = Math.random) {
  const piles = shuffle(groups, random).map(({ choice, questions }) => shuffle(questions, random).sort((a, b) => seen.has(a.id) - seen.has(b.id)).map(question => ({ ...question, choice })))
  const out = []
  while (out.length < length && piles.some(pile => pile.length)) for (const pile of piles) if (pile.length && out.length < length) out.push(pile.shift())
  return out
}
