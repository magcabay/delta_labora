import { EXPERIMENTS } from '../core/contracts.js'
import './prediction.css'

/** Predict, Observe, Explain: what Can claims and what the student may predict. */
const QUESTIONS = {
  [EXPERIMENTS.featherBall]: {
    title: 'Demir top ve tüy',
    can: 'Özetle ağır cisim daha hızlı düşer! İnanmıyorsan önce tahminini seç, sonra kanıtla!',
    options: [
      { id: 'ball-first', text: 'Demir top önce düşer' },
      { id: 'same-time', text: 'İkisi aynı anda düşer' }
    ]
  }
}

const LETTERS = 'ABCDEFGH'

/**
 * @typedef {object} Prediction
 * @property {string} experimentId
 * @property {string} choice Option id, e.g. "same-time"
 * @property {string} text Shown to the student, e.g. "B) İkisi aynı anda düşer"
 */

/** The "Önce Tahmin Et" card. The student picks one answer and locks it before the experiment. */
export function createPrediction() {
  /** @type {Map<string, Prediction>} */
  const locked = new Map()
  const dialog = document.createElement('dialog')
  dialog.className = 'poe'
  dialog.setAttribute('aria-labelledby', 'poe-title')
  dialog.innerHTML = `
    <ol class="steps poe-steps" aria-label="Adımlar">
      <li class="pill active">1. Tahmin</li><li class="pill">2. Deney</li>
      <li class="pill">3. Can'ı İkna Et</li><li class="pill">4. Soru</li>
    </ol>
    <div class="poe-head">
      <h2 id="poe-title">Önce Tahmin Et</h2>
      <span class="pill poe-badge">POE</span>
    </div>
    <p class="poe-topic"></p>
    <p class="bubble poe-can"><b>Can:</b> <span></span></p>
    <div class="poe-options" role="radiogroup" aria-labelledby="poe-title"></div>
    <p class="poe-note">Tahminini kilitledikten sonra değiştiremezsin. Deney kimin haklı olduğunu gösterecek.</p>
    <div class="poe-actions">
      <form method="dialog"><button class="btn ghost">Vazgeç</button></form>
      <button type="button" class="btn poe-lock" disabled>Tahmini Kilitle ve Deneye Geç →</button>
    </div>`
  const $ = selector => dialog.querySelector(selector)
  const options = $('.poe-options'), lock = $('.poe-lock')
  let pending = null, choice = null

  function select(button) {
    choice = button.dataset.choice
    for (const item of options.children) item.setAttribute('aria-checked', String(item === button))
    lock.disabled = false
  }

  lock.onclick = () => {
    const button = options.querySelector('[aria-checked="true"]')
    if (!pending || !button) return
    locked.set(pending, { experimentId: pending, choice, text: button.textContent })
    dialog.close('locked')
  }

  return {
    /**
     * Opens the card. Resolves with the locked prediction, or null when the student closes it.
     * An experiment without a question resolves at once with null.
     * @param {string} experimentId
     * @returns {Promise<Prediction|null>}
     */
    ask(experimentId) {
      const question = QUESTIONS[experimentId]
      if (!question) return Promise.resolve(null)
      if (!dialog.isConnected) document.body.append(dialog)
      pending = experimentId
      choice = null
      lock.disabled = true
      $('.poe-topic').textContent = question.title
      $('.poe-can span').textContent = question.can
      options.replaceChildren(...question.options.map(({ id, text }, i) => {
        const button = document.createElement('button')
        button.type = 'button'
        button.className = 'poe-option'
        button.setAttribute('role', 'radio')
        button.setAttribute('aria-checked', 'false')
        button.dataset.choice = id
        button.textContent = `${LETTERS[i]}) ${text}`
        button.onclick = () => select(button)
        return button
      }))
      dialog.returnValue = ''
      dialog.showModal()
      return new Promise(resolve => dialog.addEventListener('close', () => {
        const result = dialog.returnValue === 'locked' ? locked.get(experimentId) : null
        pending = null
        resolve(result ?? null)
      }, { once: true }))
    },
    /** True when the experiment asks for a prediction first. */
    needs: experimentId => experimentId in QUESTIONS,
    /** @param {string} experimentId @returns {Prediction|undefined} */
    get: experimentId => locked.get(experimentId),
    /** Forgets the prediction, e.g. before a fresh retry. */
    reset(experimentId) { locked.delete(experimentId) },
    dispose: () => dialog.remove()
  }
}
