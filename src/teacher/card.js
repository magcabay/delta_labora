import { CARDS } from './questions.js'

const number = value => value.toLocaleString('tr-TR', { maximumFractionDigits: 2 })
const element = (tag, className, text = '') => Object.assign(document.createElement(tag), { className, textContent: text })

/**
 * The proof card. Every number comes from this student's own work.
 * @param {HTMLElement} root
 * @param {{ result: object, proofs: string[], explanations: number, attempts: number, name: string }} done
 */
export function showCard(root, { result, proofs, explanations, attempts, name }) {
  const card = CARDS[result.experimentId], { height, fallTime, ballTime } = result.measurements ?? {}
  const time = fallTime ?? ballTime
  const paper = element('article', 'proof-card')
  const list = element('ul', 'proof-list')
  list.append(...proofs.map(text => element('li', '', text)))
  paper.append(
    element('p', 'proof-kind', 'Kanıt Kartı'),
    element('h3', '', card.title),
    element('p', 'proof-formula', 'h = ½ · g · t²')
  )
  if (height > 0 && time > 0) {
    paper.append(element('p', 'proof-numbers', `Senin ölçümün: ${number(height)} m, ${number(result.g)} m/s², ${number(time)} s`))
  }
  paper.append(
    element('p', 'proof-myth', card.myth), element('p', 'proof-truth', card.truth),
    element('h4', '', 'Kanıtladıkların'), list,
    element('h4', '', 'Gerçek hayatta'), element('p', '', card.life),
    element('p', 'proof-foot', `${name || 'Öğrenci'} · ${explanations} açıklama · soru ${attempts}. denemede çözüldü`)
  )
  const confetti = element('div', 'confetti')
  confetti.setAttribute('aria-hidden', 'true')
  confetti.append(...Array.from({ length: 36 }, (_, i) => {
    const piece = element('i', '')
    piece.style.cssText = `left:${(i * 37) % 100}%;animation-delay:${(i * 53 % 90) / 100}s;--turn:${i % 2 ? 1 : -1}`
    return piece
  }))
  root.replaceChildren(paper, confetti)
  return card
}
