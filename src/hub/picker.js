import { sfx } from '../core/sfx.js'
import { CHOICES, VISITS } from './experiments.js'
import './picker.css'

/**
 * Full-screen choice of the experiments.
 * @param {readonly string[]} done Ids of finished experiments
 * @returns {Promise<{to: string, id?: string}|null>} null: closed without a choice
 */
export function pickExperiment(done) {
  const dialog = document.createElement('dialog')
  dialog.className = 'picker'
  dialog.setAttribute('aria-labelledby', 'picker-title')
  dialog.innerHTML = `
    <h2 id="picker-title">Hangi iddiayı çürüteceksin?</h2>
    <div class="picker-cards">${CHOICES.map(({ id, subject, title, claim, color, image }, i) => `
      <button type="button" class="picker-card" style="--tone:${color};--i:${i}">
        <img src="${image}" alt="">
        <span class="picker-tag">${subject}</span>${done.includes(id) ? '<span class="picker-done">✓ Kanıtlandı</span>' : ''}
        <span class="picker-claim"><b>Can:</b> “${claim}”</span>
        <strong>${title}</strong>
        <span class="picker-go">Başla <kbd>${i + 1}</kbd></span>
      </button>`).join('')}</div>
    <div class="picker-more">${VISITS.map(({ title }) => `<button type="button">${title}</button>`).join('')}<button type="button" class="picker-close">Kapat <kbd>Esc</kbd></button></div>`
  document.body.append(dialog)
  dialog.showModal()
  const cards = [...dialog.querySelectorAll('.picker-card')]
  cards[0].focus()
  return new Promise(resolve => {
    const finish = choice => {
      dialog.close()
      dialog.remove()
      resolve(choice)
    }
    cards.forEach((card, i) => {
      card.onclick = () => finish(CHOICES[i])
      card.onpointerenter = () => card.focus()
      card.onfocus = () => sfx('gate')
    })
    dialog.querySelectorAll('.picker-more button').forEach((button, i) => { button.onclick = () => finish(VISITS[i] ?? null) })
    dialog.addEventListener('cancel', event => {
      event.preventDefault()
      finish(null)
    })
    dialog.addEventListener('keydown', event => {
      const step = { ArrowRight: 1, KeyD: 1, ArrowLeft: -1, KeyA: -1 }[event.code], digit = /^(?:Digit|Numpad)([1-9])$/.exec(event.code)?.[1]
      if (step) cards[(cards.indexOf(document.activeElement) + step + cards.length) % cards.length].focus()
      else if (digit && CHOICES[digit - 1]) finish(CHOICES[digit - 1])
      else if (event.repeat && (event.code === 'Enter' || event.code === 'Space')) event.preventDefault()
    })
  })
}
