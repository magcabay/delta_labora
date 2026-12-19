import { eased } from '../core/ease.js'
import { createMic, drawWave } from '../teacher/mic.js'
import { answerFromFacts, answerFromTheory } from './ask-facts.js'
import face from '../assets/can-wave.webp'
import './ask.css'

const TIMEOUT = 13000, MAX = 400
const MIC = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/></svg>'

/**
 * Talk with Can during the experiment, written or spoken. He explains the reason, then checks whether
 * the student has understood it. Spoken words can also do the next step.
 * @param {object} options
 * @param {HTMLElement} options.root
 * @param {() => { step: string, quiz: object|null }} options.context
 * @param {(text: string) => string|null} options.command Does what the words ask for and returns the reaction
 * @param {(text: string) => Promise<boolean>} options.say False when interrupted
 * @param {() => void} options.quiet
 */
export function createAsk({ root, context, command, say, quiet }) {
  const open = document.createElement('button'), box = document.createElement('section')
  open.type = 'button'
  open.className = 'ask-open'
  open.setAttribute('aria-label', "Can'a sor")
  open.innerHTML = `<span>${MIC}Bana sor</span><img src="${face}" alt="" draggable="false">`
  box.className = 'ask'
  box.hidden = true
  box.setAttribute('aria-label', 'Can ile sohbet')
  box.innerHTML = `
    <header><strong>Can ile konuş</strong><button type="button" aria-label="Kapat">×</button></header>
    <div class="ask-log" role="log"></div>
    <canvas class="ask-wave" width="480" height="60" hidden></canvas>
    <form><input maxlength="${MAX}" autocomplete="off" placeholder="Neden böyle oldu?" aria-label="Sorun"><button type="button" class="ask-mic" aria-label="Sesle sor">${MIC}</button><button class="ask-send">Sor</button></form>`
  root.append(open, box)
  const log = box.querySelector('.ask-log'), field = box.querySelector('input'), wave = box.querySelector('canvas'), micButton = box.querySelector('.ask-mic')
  const bars = new Float32Array(32)
  let history = [], asked = -1, busy = false, talk = 0, speaking = false

  // The written facts are about the metals. Every other experiment answers from the theory page of its own tablet.
  const metals = () => ['chem-lab', 'free-lab'].includes(document.body.dataset.scene)
  const theory = () => [...root.querySelectorAll('[data-page="theory"] :is(p, li)')].map(item => item.textContent.trim().replace(/([^.!?])$/, '$1.')).join('\n')

  function bubble(who, text) {
    const line = document.createElement('p')
    line.className = 'ask-' + who
    line.textContent = text
    log.append(line)
    log.scrollTop = log.scrollHeight
    return line
  }
  const mic = createMic({
    text: heard => { field.value = heard },
    done(heard, problem) {
      micButton.classList.remove('on')
      wave.hidden = true
      field.value = ''
      if (heard) send(heard, true)
      else if (problem) bubble('can', problem)
    }
  })
  function listen() {
    if (!mic.supported) return bubble('can', 'Bu tarayıcı ses tanımayı desteklemiyor. Chrome kullan ya da yazarak sor.')
    quiet()
    micButton.classList.add('on')
    wave.hidden = false
    mic.start()
  }
  async function fromModel(question, { step, quiz }, known) {
    const response = await fetch('/api/ask', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(TIMEOUT),
      body: JSON.stringify({ question, step, quiz: quiz && { stem: quiz.stem, options: quiz.options }, known, history, theory: metals() ? '' : theory(), simple: eased('text') })
    })
    if (!response.ok) throw Error('No model')
    const answer = await response.json()
    if (!answer.reply) throw Error('No model')
    return answer
  }
  async function send(text, spoken = false) {
    if (busy || !text.trim()) return
    const mine = ++talk, line = bubble('me', text.trim())
    const done = command(text)
    if (done) {
      bubble('can', done)
      return
    }
    busy = true
    const thinking = bubble('can', '…'), now = context()
    const written = metals() || now.quiz ? answerFromFacts(text, now.quiz, asked) : answerFromTheory(text, theory())
    let answer = written
    // A clear answer to Can's own question needs no model.
    if (written.understood !== 'yes') try { answer = { ...await fromModel(text, now, !written.unknown), asked: -1 } } catch { /* Offline or no model: the written answer. */ }
    busy = false
    if (mine !== talk) return thinking.remove()
    asked = answer.asked
    thinking.textContent = answer.reply
    log.scrollTop = log.scrollHeight
    if (answer.understood === 'yes') line.classList.add('proved')
    history = [...history, { role: 'student', text }, { role: 'can', text: answer.reply }].slice(-8)
    speaking = true
    const finished = await say(answer.reply)
    if (mine === talk) speaking = false
    // A spoken talk goes on: Can listens again after his answer.
    if (spoken && finished && mine === talk && !box.hidden) listen()
  }
  function show(on) {
    box.hidden = !on
    open.hidden = on
    if (!on) {
      talk++
      speaking = false
      mic.cancel()
      micButton.classList.remove('on')
      wave.hidden = true
      return document.activeElement?.blur()
    }
    if (!log.childElementCount) bubble('can', 'Neden ya da nasıl diye sor, anlatayım. Ne yapacağımı söylersen onu da yaparım.')
    field.focus()
  }
  open.onclick = () => show(true)
  box.querySelector('header button').onclick = () => show(false)
  micButton.onclick = () => mic.active ? mic.stop() : listen()
  box.querySelector('form').onsubmit = event => {
    event.preventDefault()
    const text = field.value
    field.value = ''
    send(text)
  }
  return {
    send,
    /** True while the student talks or Can answers: the experiment waits, so that nothing speaks over them. */
    get talking() { return !box.hidden && (mic.active || busy || speaking) },
    update() {
      if (wave.hidden) return
      if (!mic.levels(bars)) bars.fill(0)
      drawWave(wave, bars)
    },
    reset() {
      history = []
      asked = -1
      busy = false
      log.replaceChildren()
      show(false)
    }
  }
}
