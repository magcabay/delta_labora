import './quick-question.css'
import { hush, speak } from '../core/speech.js'
import { addName } from './judge.js'
import { createMic } from './mic.js'
import { heardOption, quickQuestion } from './quick.js'

const LETTERS = 'AB'
const TALK = 'Sesle cevapla'

/**
 * Can asks one short question in the middle of an experiment. The student answers with a
 * button, the A or B key, or by voice. While it is open, walking stops like with any dialog.
 * Can does not say who is right: the experiment shows it.
 * @param {import('../core/contracts.js').SceneContext} ctx
 * @param {{ experimentId: string, questionId?: string }} which Without questionId: the first one
 * @returns {Promise<{ questionId: string, choice: 0|1, text: string, correct: boolean }|null>}
 *   null when the student skips it or the question does not exist
 */
export function askQuick(ctx, { experimentId, questionId }) {
  const question = quickQuestion(experimentId, questionId)
  if (!question) {
    console.warn('[teacher] Unknown quick question:', experimentId, questionId)
    return Promise.resolve(null)
  }
  return new Promise(resolve => {
    const dialog = document.createElement('dialog')
    dialog.className = 'quick'
    dialog.setAttribute('aria-labelledby', 'quick-stem')
    dialog.innerHTML = `<p class="quick-stem" id="quick-stem"><b>Can:</b> <span></span></p><div class="quick-options"></div>
      <p class="quick-note" role="status" hidden></p>
      <div class="quick-actions"><button type="button" class="btn ghost quick-mic">${TALK}</button><form method="dialog"><button class="btn ghost">Geç</button></form></div>`
    const $ = selector => dialog.querySelector(selector)
    let answer = null
    const note = text => {
      $('.quick-note').textContent = text
      $('.quick-note').hidden = !text
    }
    const mic = createMic({
      text: note,
      done(text, problem) {
        $('.quick-mic').textContent = TALK
        const choice = heardOption(question, text)
        if (choice !== null) return choose(choice)
        note(problem ?? (text ? `“${text}” dedin. A mı, B mi anlayamadım.` : 'Seni duyamadım. Tekrar dene ya da seç.'))
      }
    })
    async function choose(choice) {
      if (answer) return
      mic.cancel()
      answer = { questionId: question.id, choice, text: question.options[choice], correct: choice === question.correct }
      buttons.forEach((button, i) => {
        button.disabled = true
        button.classList.toggle('picked', i === choice)
      })
      $('.quick-mic').hidden = true
      $('form button').textContent = 'Devam'
      $('form button').focus()
      const reply = addName('Tahminini aldım, {ad}. Bakalım deney ne diyecek!', ctx.store.name)
      note(reply)
      hush()
      await speak(reply)
      dialog.close()
    }
    const buttons = question.options.map((text, i) => {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'choice'
      button.textContent = `${LETTERS[i]}) ${text}`
      button.onclick = () => choose(i)
      return button
    })
    $('.quick-options').append(...buttons)
    $('#quick-stem span').textContent = question.stem
    $('.quick-mic').hidden = !mic.supported
    $('.quick-mic').onclick = () => {
      if (mic.active) return mic.stop()
      hush() // The microphone must not hear Can.
      note('Dinliyorum…')
      $('.quick-mic').textContent = 'Bitir'
      mic.start()
    }
    dialog.addEventListener('keydown', event => {
      const choice = ['KeyA', 'KeyB'].indexOf(event.code)
      if (choice >= 0 && !event.repeat && !event.ctrlKey && !event.metaKey) choose(choice)
    })
    dialog.addEventListener('close', () => {
      mic.cancel()
      hush()
      dialog.remove()
      resolve(answer)
    })
    document.body.append(dialog)
    dialog.showModal()
    buttons[0].focus()
    hush()
    speak(question.stem)
  })
}
