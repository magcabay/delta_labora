import './teacher.css'
import { hush, speak } from '../core/speech.js'
import { createCanView } from './can-view.js'
import { showCard } from './card.js'
import { GUIDES } from './concepts.js'
import { drawGraph } from './graph.js'
import { addName, answerLocally, coveredSoFar, repeatsOption, required, score } from './judge.js'
import { createMic, drawWave } from './mic.js'
import { questionsFor } from './questions.js'
import { createReplay } from './replay.js'

const TIMEOUT = 12000
const MAX_EXPLANATIONS = 3 // After this many tries at one question the experiment is repeated.
const LETTERS = 'ABCD'
const TALK = 'Sesli sohbet'
const HINT = 'veya yazarak anlat…'
const PLACES = { earth: 'Dünya', mars: 'Mars', vacuum: 'Vakum odası' }
const MEASUREMENTS = {
  height: ['Yükseklik', 'm'], fallTime: ['Düşme süresi', 's'],
  ballTime: ['Güllenin düşme süresi', 's'], featherTime: ['Tüyün düşme süresi', 's']
}
const MOODS = { stubborn: 'İnatçı', thinking: 'Düşünüyor', surprised: 'Şaşırdı', convinced: 'İkna oldu' }
const STEPS = ['Tahmin', 'Deney', 'Can\'ı İkna Et', 'Soru']
const TITLES = { persuade: 'Can\'ı İkna Et', choose: 'Soru', explain: 'Cevabını Anlat', replay: 'Bir Daha Bak', card: 'Kanıtladın!' }

const markup = `
  <header>
    <h2 id="teacher-title"></h2>
    <ol class="steps" aria-label="Adımlar"></ol>
    <div class="tools"><button type="button" class="voice btn ghost"></button><form method="dialog"><button class="btn ghost">Kapat</button></form></div>
  </header>
  <div class="columns">
    <div class="left">
      <section class="evidence panel"><h3>Ölçümlerin</h3><dl></dl><div class="graph"></div></section>
      <section class="question panel">
        <p class="stem" id="teacher-stem"></p>
        <div class="options" role="radiogroup" aria-labelledby="teacher-stem"></div>
        <button type="button" class="lock btn" disabled>Cevabı kilitle</button>
      </section>
      <section class="replay panel"><h3>Düşüşü tekrar izle</h3><div class="stage"></div><p class="note"></p><button type="button" class="again btn ghost">Baştan oynat</button></section>
      <section class="card"></section>
    </div>
    <section class="talk panel">
      <div class="can">
        <canvas class="robot" aria-hidden="true"></canvas>
        <div class="state"><h3>Can <span class="mood pill"></span></h3><ul class="proofs" aria-label="Kanıtlar"></ul></div>
      </div>
      <div class="log" role="log" tabindex="0" aria-label="Can ile konuşma"></div>
      <p class="note status" role="status" hidden></p>
      <form class="say">
        <button type="button" class="mic btn"><canvas class="wave" width="72" height="28" aria-hidden="true"></canvas><span>${TALK}</span></button>
        <textarea rows="2" maxlength="600" aria-label="Can'a açıklaman" placeholder="${HINT}"></textarea>
        <button class="send btn ghost">Gönder</button>
      </form>
      <button type="button" class="next btn green" hidden></button>
    </section>
  </div>`

/**
 * Module C. Overlay opened by teacher:open. An open <dialog> pauses walking.
 * Persuade Can, answer a question, explain the answer, then get the proof card.
 * A wrong or unexplained answer repeats the experiment in short form and asks again.
 * @returns {import('../core/contracts.js').LabScene}
 */
export function createTeacherOverlay() {
  let ctx, dialog, view = null, mic, replay
  let result, question, phase, history, visit = 0, busy = false, choice = null
  let tries = 0, attempts = 0, explanations = 0, muted = false, talk = 0, spoke = true
  let chatting = false, speaking = false // Voice chat is on; Can is talking.
  const asked = {} // Rotates the questions between visits.
  const bars = new Float32Array(12)
  const $ = selector => dialog.querySelector(selector)

  // Can

  function setMood(mood) {
    view?.can.setMood(mood)
    $('.mood').className = 'mood pill ' + mood
    $('.mood').textContent = MOODS[mood]
  }
  function quiet() {
    talk++
    hush()
    setSpeaking(false)
  }
  function setSpeaking(on) {
    speaking = on
    if (view) view.can.talking = on
  }
  async function readAloud(text) {
    quiet()
    const mine = talk
    setSpeaking(!muted)
    await (muted ? null : speak(text))
    if (mine !== talk) return
    setSpeaking(false)
    listen() // In voice chat the student's turn follows.
  }
  function write(role, text) {
    const line = document.createElement('p')
    line.className = 'bubble ' + role
    line.textContent = text
    $('.log').append(line)
    showLast()
  }
  const showLast = () => { $('.log').scrollTop = $('.log').scrollHeight }
  function canSays(text, mood, covered) {
    const named = addName(text, ctx.store.name)
    history.push({ role: 'can', text, covered })
    write('can-says', named)
    setMood(mood)
    readAloud(named)
  }
  function studentSays(text) {
    history.push({ role: 'student', text })
    write('student', text)
  }
  function note(text = '') {
    $('.status').textContent = text
    $('.status').hidden = !text
  }

  // Screens

  function show(next) {
    phase = next
    dialog.dataset.phase = phase
    $('#teacher-title').textContent = TITLES[phase]
    const current = phase === 'persuade' ? 2 : phase === 'card' ? STEPS.length : 3
    $('.steps').replaceChildren(...STEPS.map((text, i) => {
      const item = document.createElement('li')
      item.className = 'pill' + (i < current ? ' done' : i === current ? ' active' : '')
      item.textContent = `${i + 1}. ${text}`
      if (i === current) item.setAttribute('aria-current', 'step')
      return item
    }))
    $('.say').hidden = phase !== 'persuade' && phase !== 'explain'
    offer()
    note()
    if (phase !== 'replay') replay.stop()
  }
  /** The one green button that leads to the next screen. */
  function offer(text, action) {
    const button = $('.next')
    button.hidden = !text
    button.textContent = text ?? ''
    button.onclick = action ?? null
    if (!text) return
    $('.say').hidden = true
    button.focus()
  }
  /** Stays with the way of answering that the student used last. */
  function focusInput() {
    $(mic.supported && spoke ? '.mic' : 'textarea').focus()
  }
  function showProofs(covered) {
    const concepts = required(result, phase === 'persuade' ? null : question)
    $('.proofs').replaceChildren(...concepts.map(({ id, topic }) => {
      const item = document.createElement('li'), done = covered.includes(id)
      item.className = done ? 'pill done' : 'pill'
      item.textContent = done ? topic + ' ✓' : topic
      return item
    }))
  }
  function showEvidence() {
    const rows = [['Ortam', PLACES[result.planet] ?? result.planet], ['Yerçekimi ivmesi (g)', result.g.toLocaleString('tr-TR') + ' m/s²']]
    for (const [key, [label, unit]] of Object.entries(MEASUREMENTS)) {
      const value = result.measurements?.[key]
      if (Number.isFinite(value)) rows.push([label, value.toLocaleString('tr-TR', { maximumFractionDigits: 2 }) + ' ' + unit])
    }
    $('dl').replaceChildren(...rows.flatMap(row => row.map((text, i) =>
      Object.assign(document.createElement(i ? 'dd' : 'dt'), { textContent: text }))))
    $('.graph').innerHTML = drawGraph(result.graphData)
  }

  // Flow

  function startQuestion() {
    show('choose')
    history = []
    choice = null
    tries = 0
    attempts++
    showProofs([])
    $('.stem').textContent = question.stem
    $('.lock').disabled = true
    $('.options').replaceChildren(...question.options.map((text, i) => {
      const label = document.createElement('label'), input = document.createElement('input')
      Object.assign(input, { type: 'radio', name: 'teacher-option', value: i })
      input.onchange = () => {
        choice = i
        $('.lock').disabled = false
      }
      label.append(input, `${LETTERS[i]}) ${text}`)
      return label
    }))
    canSays(attempts === 1
      ? 'Şimdi sıra soruda. Bir şık seç ve kilitle. Ama dikkat, sonra nedenini soracağım!'
      : 'Hadi {ad}, aynı soruya bir daha bak. Bu kez ne dersin?', 'thinking', [])
    $('.options input').focus()
  }
  function lockAnswer() {
    if (phase !== 'choose' || choice === null) return
    show('explain')
    for (const input of $('.options').querySelectorAll('input')) input.disabled = true
    studentSays(`Cevabım ${LETTERS[choice]}) ${question.options[choice]}`)
    canSays('Doğru mu yanlış mı, söylemem! Neden bu şıkkı seçtin? Kendi sözlerinle anlat.', 'stubborn', [])
    focusInput()
  }
  function startReplay(text) {
    show('replay')
    canSays(text, 'thinking', [])
    const { height, slow } = replay.show(result)
    const speed = slow > 1 ? `, ${slow.toLocaleString('tr-TR', { maximumFractionDigits: 1 })} kat yavaş` : ''
    $('.replay .note').textContent = `Hesaplanmış canlandırma: ${height.toLocaleString('tr-TR')} m yükseklikten${speed}. Saatler gerçek süreyi gösterir.`
  }
  function win() {
    ctx.bus.emit('teacher:persuaded', { experimentId: result.experimentId, questionId: question.id })
    offer('Kanıt kartını al', () => {
      show('card')
      const proofs = GUIDES[result.experimentId].concepts.map(concept => concept.topic)
      const card = showCard($('.card'), { result, proofs, explanations, attempts, name: ctx.store.name })
      $('.proofs').replaceChildren()
      canSays('Harika iş çıkardın, {ad}! Beni gerçekten ikna ettin. Bu kart senin.', 'convinced', [])
      ctx.bus.emit('card:unlocked', { cardId: card.id })
      offer('Laboratuvara dön', () => dialog.close())
    })
  }

  async function ask(request) {
    try {
      const response = await fetch('/api/teacher', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(TIMEOUT),
        body: JSON.stringify(request)
      })
      if (!response.ok) throw Error('HTTP ' + response.status)
      return { ...await response.json(), offline: false }
    } catch (error) {
      console.warn('[teacher] Using written replies:', error.message)
      return { ...answerLocally(request), offline: true }
    }
  }
  async function send() {
    const input = $('textarea'), studentMessage = input.value.trim()
    if (mic.active) return mic.stop() // Sends what was heard so far.
    if (!studentMessage || busy || $('.say').hidden) return
    const current = visit, explaining = phase === 'explain', before = coveredSoFar(history)
    const request = { experimentResult: result, studentMessage, history: [...history] }
    if (explaining) {
      const { id, experimentId, stem, options, correct, conceptIds } = question
      request.question = { id, experimentId, stem, options, correct, conceptIds }
    }
    quiet()
    note()
    input.value = ''
    explanations++
    studentSays(studentMessage)
    if (explaining && choice !== question.correct && !repeatsOption(studentMessage, question)) return startReplay(question.doubt)

    busy = true
    $('.say').classList.add('busy')
    setMood('thinking')
    const answer = await ask(request)
    if (current !== visit) return // Closed or reopened while waiting.
    busy = false
    $('.say').classList.remove('busy')

    const { covered, persuaded } = score(required(result, explaining ? question : null), answer.covered)
    showProofs(covered)
    if (explaining && !persuaded && ++tries >= MAX_EXPLANATIONS) {
      return startReplay('Beni henüz ikna edemedin, {ad}. Düşüşü bir daha izleyelim, sonra soruya dönelim.')
    }
    const progress = covered.some(id => !before.includes(id))
    canSays(answer.reply, persuaded ? 'convinced' : progress ? 'surprised' : 'stubborn', covered)
    if (answer.offline) note('Can\'ın internet bağlantısı yok, hazır cevaplarla konuşuyor. Kanıtların yine sayılıyor.')
    if (!persuaded) focusInput()
    else if (explaining) win()
    else offer('Soruya geç', startQuestion)
  }

  // Voice chat. One click starts it, then the turns follow by themselves: the student
  // talks, a silence sends it, Can answers, the microphone opens again. It is never
  // open while Can talks, so he does not hear himself.

  function listen() {
    if (!chatting || busy || mic.active || $('.say').hidden) return
    quiet()
    note()
    $('textarea').value = ''
    mic.start()
  }
  function toggleChat() {
    if (chatting && speaking) return listen() // Interrupts Can.
    chatting = !chatting
    if (chatting) listen()
    else mic.stop()
  }
  function heard(text, problem) {
    $('textarea').value = text.slice(0, 600)
    if (text) {
      spoke = true
      return send()
    }
    if (problem) {
      note(problem)
      spoke = false
      focusInput()
    } else if (chatting) note('Seni duyamadım, sesli sohbet durdu. Yeniden başlat ya da yaz.')
    chatting = false
  }
  function showMic() {
    const text = mic.active ? 'Dinliyorum · Bitir' : !chatting ? TALK : speaking ? 'Sözünü kes' : 'Düşünüyor…'
    if ($('.mic span').textContent === text) return
    $('.mic span').textContent = text
    $('.mic').classList.toggle('on', mic.active)
    $('textarea').placeholder = mic.active ? 'Konuş, susunca gönderirim…' : HINT
  }
  /** Another tab is open: the microphone must not stay on. */
  function hidden() {
    if (!document.hidden) return
    chatting = false
    mic.stop()
  }
  function bindVoice() {
    $('.mic').hidden = !mic.supported
    $('.mic').onclick = toggleChat
    // Space works like the button, except on a control that uses Space itself.
    dialog.addEventListener('keydown', event => {
      if (event.code !== 'Space' || !mic.supported || $('.say').hidden || event.target.closest('button, input, textarea')) return
      event.preventDefault()
      if (!event.repeat) toggleChat()
    })
    document.addEventListener('visibilitychange', hidden)
  }
  const showVoice = () => { $('.voice').textContent = muted ? 'Sesi aç' : 'Sesi kapat' }

  function leave() {
    visit++
    chatting = false
    mic.cancel()
    replay.stop()
    quiet()
  }

  return {
    id: 'teacher',
    init(context) {
      ctx = context
      dialog = document.createElement('dialog')
      dialog.className = 'teacher'
      dialog.setAttribute('aria-labelledby', 'teacher-title')
      dialog.innerHTML = markup
      mic = createMic({ text: text => { $('textarea').value = text }, done: heard })
      replay = createReplay($('.stage'), () => offer('Soruyu yeniden çöz', startQuestion))
      bindVoice()
      showVoice()
      $('.say').onsubmit = event => {
        event.preventDefault()
        if (!chatting) spoke = false
        send()
      }
      $('textarea').oninput = () => { // Typing takes over from the voice.
        chatting = false
        mic.cancel()
      }
      $('textarea').onkeydown = event => {
        if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return
        event.preventDefault()
        $('.say').requestSubmit()
      }
      $('.voice').onclick = () => {
        muted = !muted
        if (muted) quiet()
        showVoice()
      }
      $('.lock').onclick = lockAnswer
      $('.again').onclick = () => replay.play()
      dialog.onclose = leave
      new ResizeObserver(showLast).observe($('.log')) // Buttons and notes below change its height.
      document.body.append(dialog)
      try {
        view = createCanView($('.robot'))
      } catch (error) {
        console.warn('[teacher] Can is shown without 3D:', error.message)
        $('.robot').hidden = true
      }
    },
    enter(params) {
      const { experimentId } = params.result
      if (!Object.hasOwn(GUIDES, experimentId)) throw Error('Unknown experiment: ' + experimentId)
      leave()
      result = params.result
      const list = questionsFor(experimentId)
      asked[experimentId] = (asked[experimentId] ?? -1) + 1
      question = list[asked[experimentId] % list.length]
      history = []
      busy = false
      tries = attempts = explanations = 0
      $('.say').classList.remove('busy')
      $('textarea').value = ''
      $('.log').replaceChildren()
      if (!dialog.open) dialog.showModal()
      show('persuade')
      showEvidence()
      showProofs([])
      canSays(GUIDES[experimentId].claim, 'stubborn', [])
      focusInput()
    },
    update(dt) {
      if (!dialog.open) return
      view?.update(dt)
      replay.update(dt)
      if ($('.say').hidden || !mic.supported) return
      showMic()
      if (!mic.levels(bars)) bars.fill(0)
      drawWave($('.wave'), bars)
    },
    exit() {
      leave()
      dialog.close()
    },
    dispose() {
      leave()
      document.removeEventListener('visibilitychange', hidden)
      view?.dispose()
      dialog.remove()
    }
  }
}
