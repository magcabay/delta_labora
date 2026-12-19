import { EXPERIMENTS } from '../core/contracts.js'
import gravityArt from './art/card-gravity.webp'
import { CARDS } from './questions.js'
import { measuredLine } from './results.js'

const element = (tag, className, text = '') => Object.assign(document.createElement(tag), { className, textContent: text })
const ART = { [EXPERIMENTS.gravity]: gravityArt } // A card without a picture keeps its plain front.
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * The front of a proof card. Every number comes from this student's own work.
 * @param {{ result: object, proofs: string[], explanations: number, attempts: number, name: string }} done
 */
export function createCardFront({ result, proofs, explanations, attempts, name }) {
  const card = CARDS[result.experimentId], measured = measuredLine(result)
  const paper = element('article', 'proof-card')
  const list = element('ul', 'proof-list')
  list.append(...proofs.map(text => element('li', '', text)))
  const art = ART[result.experimentId]
  if (art) {
    const banner = element('div', 'proof-art'), medal = element('i', 'medal')
    banner.style.backgroundImage = `url(${art})`
    medal.setAttribute('aria-hidden', 'true')
    banner.append(medal)
    paper.classList.add('with-art')
    paper.append(banner)
  }
  paper.append(
    element('p', 'proof-kind', 'Kanıt Kartı'),
    element('h3', '', card.title),
    element('p', 'proof-formula', card.formula)
  )
  if (measured) paper.append(element('p', 'proof-numbers', 'Senin ölçümün: ' + measured))
  paper.append(
    element('p', 'proof-myth', card.myth), element('p', 'proof-truth', card.truth),
    element('h4', '', 'Kanıtladıkların'), list,
    element('h4', '', 'Gerçek hayatta'), element('p', '', card.life),
    element('p', 'proof-foot', `${name || 'Öğrenci'} · ${explanations} açıklama · soru ${attempts}. denemede çözüldü`)
  )
  return paper
}

function createBack({ result, name }) {
  const back = element('div', 'proof-back')
  back.setAttribute('aria-hidden', 'true')
  back.innerHTML = '<svg viewBox="0 0 32 32"><path d="M12 3.5h8M13.6 3.5v8.4L7.1 24.3a2.6 2.6 0 0 0 2.3 3.9h13.2a2.6 2.6 0 0 0 2.3-3.9l-6.5-12.4V3.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M10.4 19.2c1.9-1.2 3.8-1.2 5.6 0s3.7 1.2 5.6 0l3 5.6a1.6 1.6 0 0 1-1.4 2.4H8.8a1.6 1.6 0 0 1-1.4-2.4z" fill="currentColor"/><circle cx="15.2" cy="14.6" r="1.2" fill="currentColor"/><circle cx="17.4" cy="9.6" r=".9" fill="currentColor"/></svg>'
  back.append(element('strong', '', 'Labora'), element('p', '', CARDS[result.experimentId].formula), element('p', '', name || 'Öğrenci'))
  return back
}

/**
 * The winning scene: the card turns out of a light. The student spins it with the mouse,
 * a finger or the arrow keys.
 * @param {HTMLElement} root
 * @returns {{ card: object, flyTo: (target: Element) => Promise<void> }}
 */
export function showCard(root, done) {
  const stage = element('div', 'card-stage'), body = element('div', 'card-body')
  body.tabIndex = 0
  body.setAttribute('role', 'group')
  body.setAttribute('aria-label', 'Kanıt kartın. Ok tuşlarıyla çevirebilirsin.')
  body.append(createCardFront(done), createBack(done))
  stage.append(body)

  const light = element('div', 'card-light'), confetti = element('div', 'confetti')
  for (const layer of [light, confetti]) layer.setAttribute('aria-hidden', 'true')
  light.append(element('i', 'rays'))
  confetti.append(...Array.from({ length: 36 }, (_, i) => {
    const piece = element('i', '')
    piece.style.cssText = `left:${(i * 37) % 100}%;animation-delay:${(i * 53 % 90) / 100}s;--turn:${i % 2 ? 1 : -1}`
    return piece
  }))
  root.replaceChildren(light, stage, confetti)

  let angle = 0, tilt = 0, drag = null
  const turn = () => {
    body.style.setProperty('--angle', angle + 'deg')
    body.style.setProperty('--tilt', tilt + 'deg')
  }
  /** Comes to rest on the nearer side. A quick flick adds at most a quarter turn. */
  function settle(speed = 0) {
    angle = Math.round((angle + Math.max(-90, Math.min(90, speed * 3))) / 180) * 180
    tilt = 0
    body.classList.remove('held')
    turn()
  }
  body.onpointerdown = event => {
    if (event.button !== 0) return
    drag = { x: event.clientX, y: event.clientY, speed: 0 }
    body.setPointerCapture(event.pointerId)
    body.classList.add('held')
  }
  body.onpointermove = event => {
    if (!drag) return
    drag.speed = event.clientX - drag.x
    angle += drag.speed * .6
    tilt = Math.max(-25, Math.min(25, tilt - (event.clientY - drag.y) * .3))
    drag.x = event.clientX
    drag.y = event.clientY
    turn()
  }
  body.onpointerup = body.onpointercancel = () => {
    if (drag) settle(drag.speed)
    drag = null
  }
  body.onkeydown = event => {
    if (event.code !== 'ArrowLeft' && event.code !== 'ArrowRight') return
    event.preventDefault()
    angle += event.code === 'ArrowLeft' ? -180 : 180
    turn()
  }

  return {
    card: CARDS[done.result.experimentId],
    /** The card shrinks into the notebook button. */
    async flyTo(target) {
      settle()
      const from = stage.getBoundingClientRect(), to = target.getBoundingClientRect()
      const x = to.left + to.width / 2 - from.left - from.width / 2, y = to.top + to.height / 2 - from.top - from.height / 2
      root.classList.add('flying-card')
      await stage.animate([
        { transform: 'none' },
        { transform: 'translateY(-24px) scale(.9) rotate(-3deg)', offset: .25 },
        { transform: `translate(${x}px, ${y}px) scale(.04) rotate(25deg)`, opacity: .3 }
      ], { duration: calm() ? 1 : 850, easing: 'cubic-bezier(.5, 0, .3, 1)' }).finished
      root.classList.remove('flying-card')
      root.replaceChildren()
    }
  }
}
