// "Can'ı ikna et": the student explains the reason in their own words, written or spoken. Can names what is
// missing, sums it up and asks again. A model judges when there is one; else the written rules do.
import { confetti } from '../core/confetti.js'
import { eased } from '../core/ease.js'
import { createMic } from '../teacher/mic.js'
import { judge } from './convince-rules.js'
import './convince.css'

const TIMEOUT = 13000, TRIES = 4
// Each open line shows the question that the idea answers, so the student knows what to explain, never the answer.
const upper = text => text ? text[0].toLocaleUpperCase('tr') + text.slice(1) : ''

/**
 * @typedef {import('./convince-rules.js').Idea} Idea
 * @param {{ pad: object, say: (text: string, mood?: string) => unknown, quiet: () => void, stem: string, ideas: Idea[], convinced: string }} options
 * @returns {Promise<{ convinced: boolean, text: string }>} what the student said, joined
 */
const safe = text => text.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)

/** The moment the student wins: the student's own words, big, over the laboratory. */
function celebrate(said) {
  document.querySelector('.cv-win')?.remove()
  const card = Object.assign(document.createElement('div'), { className: 'cv-win', role: 'status' })
  const words = said.slice(-3).map(text => `<li>“${safe(text.length > 140 ? text.slice(0, 137) + '…' : text)}”</li>`).join('')
  card.innerHTML = `<div><span class="cv-win-face" aria-hidden="true">🤖</span><h2>Can ikna oldu!</h2><p>Şıklardan seçmedin; kendi cümlelerinle kanıtladın:</p><ul>${words}</ul><button type="button" class="cv-win-go">Harika, devam</button></div>`
  const close = () => card.remove()
  card.querySelector('button').onclick = close
  card.onclick = event => { if (event.target === card) close() }
  setTimeout(close, 9000)
  document.body.append(card)
  card.querySelector('button').focus()
  confetti()
}

export function convince({ pad, say, quiet, stem, ideas, convinced }) {
  pad.mission('Can’ı ikna et', stem)
  const page = pad.root.querySelector('[data-page="mission"]'), box = document.createElement('form')
  box.className = 'cv'
  box.innerHTML = `<ol class="cv-ideas" aria-label="Can’ın duymak istedikleri">${ideas.map(idea => `<li class="cv-ask">${upper(idea.ask)}</li>`).join('')}</ol>
    <p class="cv-can" role="status" hidden></p>
    <textarea rows="3" maxlength="400" aria-label="Açıklaman" placeholder="Kendi cümlelerinle anlat…"></textarea>
    <div class="pd-row"><button class="pd-main">Can’a anlat</button><button type="button" class="pd-quiet cv-mic">Sesle anlat</button></div>`
  page.append(box)
  const field = box.querySelector('textarea'), note = box.querySelector('.cv-can'), micButton = box.querySelector('.cv-mic'), send = box.querySelector('.pd-main')
  const history = [], said = []
  let covered = [], tries = 0, busy = false
  field.focus()
  function answer(text, mood) {
    note.hidden = false
    note.textContent = text
    say(text, mood)
  }
  async function ask(text) {
    const written = judge(ideas, text, covered)
    try {
      const response = await fetch('/api/ask', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(TIMEOUT),
        body: JSON.stringify({ question: text, history, prove: { stem, ideas: ideas.map(idea => idea.text), covered }, simple: eased('text') })
      })
      const model = response.ok ? await response.json() : null
      if (!model?.reply || !Array.isArray(model.covered)) return written
      const all = ideas.map((_, i) => i).filter(i => covered.includes(i) || model.covered.includes(i))
      return { covered: all, reply: model.reply }
    } catch { return written }
  }
  return new Promise(resolve => {
    const mic = createMic({
      text: heard => { field.value = heard },
      done(heard, problem) {
        micButton.textContent = 'Sesle anlat'
        if (heard) { field.value = heard; box.requestSubmit() } else if (problem) { note.hidden = false; note.textContent = problem }
      }
    })
    micButton.hidden = !mic.supported
    micButton.onclick = () => {
      if (mic.active) return mic.stop()
      quiet()
      micButton.textContent = 'Dinliyorum… bitir'
      mic.start()
    }
    function end(won) {
      mic.cancel()
      for (const part of [field, micButton, send]) part.hidden = true
      const next = Object.assign(document.createElement('button'), { type: 'button', className: 'pd-main', textContent: 'Devam' })
      if (won) { pad.remember({ proof: said.join(' ') }); celebrate(said) }
      next.onclick = () => resolve({ convinced: won, text: said.join(' ') })
      box.append(next)
      next.focus()
    }
    box.onsubmit = async event => {
      event.preventDefault()
      const text = field.value.trim()
      if (busy || !text) return field.focus()
      busy = send.disabled = true
      send.textContent = 'Can düşünüyor…'
      const result = await ask(text)
      if (!box.isConnected) return mic.cancel() // The student left the experiment.
      busy = send.disabled = false
      send.textContent = 'Can’a anlat'
      said.push(text)
      tries++
      covered = result.covered
      box.querySelectorAll('.cv-ideas li').forEach((item, i) => {
        item.className = covered.includes(i) ? 'done' : 'cv-ask'
        item.textContent = covered.includes(i) ? ideas[i].text : upper(ideas[i].ask)
      })
      if (covered.length === ideas.length) {
        answer(convinced, 'convinced')
        return end(true)
      }
      if (tries >= TRIES) {
        answer('İyi denedin. Birlikte toplayalım: ' + ideas.map(idea => idea.text).join('. ') + '.', 'thinking')
        return end(false)
      }
      history.push({ role: 'student', text }, { role: 'can', text: result.reply })
      answer(result.reply, 'stubborn')
      field.value = ''
      field.focus()
    }
  })
}
