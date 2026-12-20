import '../chem/labpad.css' // The step bar of the laboratories
import './teacher.css'
import { EXPERIMENTS } from '../core/contracts.js'
import { confetti } from '../core/confetti.js'
import { calm } from '../core/motion.js'
import { entry, save } from '../core/journal.js'
import { sfx } from '../core/sfx.js'
import { hush, speak } from '../core/speech.js'
import { createCanView } from './can-view.js'
import { showCard } from './card.js'
import { GUIDES, fold } from './concepts.js'
import { drawGraph } from './graph.js'
import { AGAIN, addName, answerLocally, coveredSoFar, repeatsOption, required, score } from './judge.js'
import { createMic, drawWave } from './mic.js'
import { getNotebook } from './notebook.js'
import { questionsFor } from './questions.js'
import { createReplay } from './replay.js'
import { fillEvidence } from './results.js'
import { CHOICES } from '../hub/experiments.js'
import { pageId } from '../web/progress.js'
import { OWN_EXPERIMENT, STEPS as OWN_STEPS, openQuestion, ownExample, readScenario } from './whatif.js'

const TIMEOUT = 12000
const MAX_EXPLANATIONS = 3 // After this many tries at one question the experiment is repeated.
const LETTERS = 'ABCDE'
const BADGE = 450 // ms from one new badge to the next
const TALK = 'Sesli sohbet'
const HINT = 'Yazarak anlat…'
const IN_LAB = [EXPERIMENTS.gravity, EXPERIMENTS.featherBall] // The physics laboratory can repeat these by itself.
const MOODS = {
  happy: 'Mutlu', stubborn: 'İnatçı', suspicious: 'Şüpheli', thinking: 'Düşünüyor', surprised: 'Şaşırdı', shy: 'Utandı', convinced: 'İkna oldu'
}
const STEPS = ['Tahmin', 'Deney', 'Can\'ı İkna Et', 'Soru']
const TITLES = {
  persuade: 'Can\'ı İkna Et', choose: 'Soru', explain: 'Cevabını Anlat', replay: 'Bir Daha Bak', card: 'Kanıtladın!', own: 'Kendi Deneyin'
}
const TALKING = ['persuade', 'explain', 'own']

const markup = `
  <header>
    <h2 id="teacher-title"></h2>
    <div class="pd-bar"><ol class="steps" aria-label="Adımlar"></ol><span class="pd-share" title="Kanıtladığın kavramlar"><i></i><b></b></span></div>
    <div class="tools"><button type="button" class="open-book btn ghost">Defter</button><button type="button" class="voice btn ghost"></button><form method="dialog"><button class="btn ghost">Kapat</button></form></div>
  </header>
  <div class="columns">
    <div class="can">
      <canvas class="robot" aria-hidden="true"></canvas>
      <div class="state"><h3>Can <span class="mood pill"></span></h3><ul class="proofs" aria-label="Kanıtlar"></ul></div>
    </div>
    <div class="left">
      <section class="evidence panel"><h3>Ölçümlerin <span class="caption note"></span></h3><div class="key-numbers"></div><dl></dl><div class="graph"></div></section>
      <section class="question panel">
        <p class="stem" id="teacher-stem"></p>
        <div class="options" role="radiogroup" aria-labelledby="teacher-stem"></div>
        <button type="button" class="lock btn" disabled>Cevabı kilitle</button>
      </section>
      <section class="replay panel"><h3 class="film-title"></h3><div class="stage"></div><p class="note"></p><div class="film-buttons"><button type="button" class="again btn ghost">Baştan oynat</button><button type="button" class="in-lab btn ghost">Laboratuvarda tekrar et</button></div></section>
      <section class="card"></section>
    </div>
    <section class="talk panel">
      <div class="log" role="log" tabindex="0" aria-label="Can ile konuşma"></div>
      <p class="note status" role="status" hidden></p>
      <form class="say">
        <textarea rows="2" maxlength="600" aria-label="Can'a açıklaman" placeholder="${HINT}"></textarea>
        <button type="button" class="mic btn"><canvas class="wave" width="72" height="28" aria-hidden="true"></canvas><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg><span>${TALK}</span></button>
        <button class="send btn">Gönder</button>
      </form>
      <button type="button" class="next btn green" hidden></button>
    </section>
  </div>`

/**
 * Module C. Overlay opened by teacher:open. An open <dialog> pauses walking.
 * Persuade Can, answer a question, explain the answer, then get the proof card.
 * A wrong or unexplained answer repeats the experiment in short form and asks again.
 * After the card the student may ask about an experiment of their own.
 * @returns {import('../core/contracts.js').LabScene}
 */
export function createTeacherOverlay() {
  let ctx, dialog, view = null, mic, replay, notebook
  let result, question, phase, history, visit = 0, busy = false, choice = null
  let said = [] // The sentences that brought Can a new proof.
  let tries = 0, attempts = 0, explanations = 0, muted = false, talk = 0, spoke = true
  let chatting = false, speaking = false // Voice chat is on; Can is talking.
  let resume = null // The open question while the student repeats the experiment in the laboratory.
  const asked = {} // Rotates the questions between visits.
  const bars = new Float32Array(12)
  const $ = selector => dialog.querySelector(selector)

  // Can

  function setMood(mood) {
    view?.setMood(mood)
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
    if (view) view.talking = on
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
    const recap = role === 'can-says' && text.includes(AGAIN) && GUIDES[result.experimentId].concepts.find(concept => concept.recap && text.includes(concept.recap))?.recap
    if (recap) { // The summary stands out from the question.
      const box = document.createElement('span'), [start, end] = text.split(recap)
      box.className = 'recap'
      box.textContent = recap
      line.replaceChildren(start.trim(), box, end.trim())
    }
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
    delete dialog.dataset.film
    const current = phase === 'persuade' ? 2 : phase === 'card' || phase === 'own' ? STEPS.length : 3
    $('.steps').replaceChildren(...STEPS.map((text, i) => {
      const item = document.createElement('li')
      item.className = i < current ? 'done' : i === current ? 'now' : ''
      item.title = text
      item.innerHTML = `<b>${i + 1}</b><span>${text}</span>`
      if (i === current) item.setAttribute('aria-current', 'step')
      return item
    }))
    $('.say').hidden = !TALKING.includes(phase)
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
    if (!text || phase === 'own') return // The own experiment may go on.
    $('.say').hidden = true
    button.focus()
    showLast()
  }
  /** Stays with the way of answering that the student used last. */
  function focusInput() {
    $(mic.supported && spoke ? '.mic' : 'textarea').focus()
  }
  /** New badges light up one after another, each with a sound. Returns how long that takes in ms. */
  function showProofs(covered, before = covered) {
    const concepts = required(result, phase === 'persuade' ? null : question), current = visit
    const share = Math.round(covered.length / concepts.length * 100), open = concepts.find(({ id }) => !covered.includes(id))?.id
    let fresh = 0
    $('.pd-share i').style.width = share + '%'
    $('.pd-share b').textContent = '%' + share
    $('.proofs').replaceChildren(...concepts.map(({ id, topic }) => {
      const item = document.createElement('li'), done = covered.includes(id)
      item.className = !done ? id === open ? 'pill open' : 'pill' : before.includes(id) ? 'pill done' : 'pill done lit'
      item.textContent = done ? topic + ' ✓' : topic
      if (done && !before.includes(id)) {
        const wait = calm() ? 0 : fresh * BADGE
        item.style.animationDelay = wait + 'ms'
        setTimeout(() => { if (current === visit) sfx('gate') }, wait)
        fresh++
      }
      return item
    }))
    return calm() ? 0 : fresh * BADGE
  }
  function showEvidence() {
    fillEvidence($('.evidence'), result)
    $('.graph').innerHTML = drawGraph(result)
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
    $('.options input').focus({ preventScroll: true }) // The question is read from its first line.
  }
  function lockAnswer() {
    if (phase !== 'choose' || choice === null) return
    show('explain')
    for (const input of $('.options').querySelectorAll('input')) input.disabled = true
    studentSays(`Cevabım ${LETTERS[choice]}) ${question.options[choice]}`)
    canSays('Doğru mu yanlış mı, söylemem! Neden bu şıkkı seçtin? Kendi sözlerinle anlat.', 'suspicious', [])
    focusInput()
  }
  function startReplay(text) {
    show('replay')
    canSays(text, 'thinking', [])
    $('.film-title').textContent = 'Deneyi tekrar izle'
    $('.replay .note').textContent = replay.show(result)
    $('.in-lab').hidden = !IN_LAB.includes(result.experimentId)
  }
  /** The physics laboratory repeats the experiment; its "Hocaya Anlat" leads back to the same question. */
  function repeatInLab() {
    const { experimentId } = result
    resume = { experimentId, question, attempts, explanations, said }
    dialog.close()
    ctx.bus.emit('scene:goto', { to: 'physics-lab', params: { retry: experimentId } })
  }
  /** The big moment: the badges light up one by one, time stops, Can turns green, then he admits it. */
  function convince(mood, covered, then) {
    const current = visit
    const done = () => {
      if (current !== visit) return
      delete dialog.dataset.moment
      busy = false
      sfx('win')
      confetti()
      view?.celebrate()
      then()
    }
    busy = true // Nothing is sent or heard meanwhile.
    setMood(mood)
    dialog.dataset.moment = ''
    setTimeout(() => {
      if (current !== visit) return
      sfx('freeze')
      if (view) view.convince(done)
      else done()
    }, showProofs(covered, []))
  }
  function win() {
    const choice = CHOICES.find(({ id }) => id === result.experimentId), page = choice && pageId(choice)
    if (page && entry(page)) save(page, { proof: [...new Set(said)].map(text => /[.!?…]$/.test(text) ? text : text + '.').join(' ') }) // For the report and for “Önce ve şimdi”.
    ctx.bus.emit('teacher:persuaded', { experimentId: result.experimentId, questionId: question.id })
    offer('Kanıt kartını al', () => {
      show('card')
      notebook.record(result, { explanations, attempts })
      const proofs = GUIDES[result.experimentId].concepts.map(concept => concept.topic)
      const scene = showCard($('.card'), { result, proofs, explanations, attempts, name: ctx.store.name })
      $('.proofs').replaceChildren()
      canSays('Harika iş çıkardın, {ad}! Beni gerçekten ikna ettin. Bu kart senin.', 'convinced', [])
      view?.celebrate()
      ctx.bus.emit('card:unlocked', { cardId: scene.card.id })
      offer('Deftere koy', async () => {
        const current = visit
        $('.next').disabled = true
        await scene.flyTo($('.open-book'))
        $('.next').disabled = false
        if (current === visit) startOwn()
      })
    })
  }
  function startOwn() {
    show('own')
    history = []
    canSays(`Kartın defterinde, {ad}! Şimdi sen sor: "Can, ${ownExample(result)}"`, 'happy', [])
    offer('Laboratuvara dön', () => dialog.close())
    focusInput()
  }
  /** Draws the asked experiment when it can be calculated. */
  function showOwn(text) {
    const lanes = readScenario(text, result)?.lanes
    if (!lanes) return
    $('.film-title').textContent = 'Karşılaştır'
    $('.replay .note').textContent = replay.show(result, lanes)
    $('.in-lab').hidden = true
    dialog.dataset.film = ''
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
    const current = visit, explaining = phase === 'explain', own = phase === 'own', before = coveredSoFar(history)
    const request = { experimentResult: result, studentMessage, history: [...history] }
    if (explaining) {
      const { id, experimentId, stem, options, correct, conceptIds } = question
      request.question = { id, experimentId, stem, options, correct, conceptIds }
    }
    if (own) request.question = { id: OWN_EXPERIMENT }
    const asked = own ? openQuestion(history) : null
    quiet()
    note()
    input.value = ''
    if (!own) explanations++
    studentSays(studentMessage)
    if (explaining && choice !== question.correct && !repeatsOption(studentMessage, question)) return startReplay(question.doubt)

    busy = true
    $('.say').classList.add('busy')
    setMood('thinking')
    const answer = await ask(request)
    if (current !== visit) return // Closed or reopened while waiting.
    busy = false
    $('.say').classList.remove('busy')

    if (answer.offline) note(own ? 'Can\'ın internet bağlantısı yok, yalnızca hesaplayabildiği sorulara cevap veriyor.'
      : 'Can\'ın internet bağlantısı yok, hazır cevaplarla konuşuyor. Kanıtların yine sayılıyor.')
    if (own) {
      const { covered, persuaded } = score(OWN_STEPS, answer.covered)
      canSays(answer.reply, persuaded ? 'happy' : 'thinking', covered)
      if (persuaded) showOwn(asked)
      return focusInput()
    }

    const { covered, persuaded } = score(required(result, explaining ? question : null), answer.covered)
    const progress = covered.some(id => !before.includes(id))
    if (progress || persuaded) said.push(studentMessage)
    if (!persuaded) showProofs(covered, before)
    if (explaining && !persuaded && ++tries >= MAX_EXPLANATIONS) {
      return startReplay('Beni henüz ikna edemedin, {ad}. Deneyi bir daha izleyelim, sonra soruya dönelim.')
    }
    if (persuaded) {
      return convince(explaining ? 'surprised' : 'shy', covered, () => {
        canSays(answer.reply, 'convinced', covered)
        if (explaining) win()
        else offer('Soruya geç', startQuestion)
      })
    }
    const begging = / ikna ol/.test(fold(studentMessage))
    canSays(answer.reply, progress ? 'surprised' : answer.reply.includes(AGAIN) ? 'thinking' : begging ? 'stubborn' : 'suspicious', covered)
    focusInput()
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
    view?.cancel()
    delete dialog.dataset.moment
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
      replay = createReplay($('.stage'), () => { if (phase === 'replay') offer('Soruyu yeniden çöz', startQuestion) })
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
      notebook = getNotebook(ctx)
      $('.open-book').onclick = () => {
        mic.stop()
        chatting = false
        quiet()
        notebook.open(result.experimentId)
      }
      $('.lock').onclick = lockAnswer
      $('.in-lab').onclick = repeatInLab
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
      const back = resume?.experimentId === experimentId ? resume : null
      resume = null
      if (!back) {
        const list = questionsFor(experimentId)
        asked[experimentId] = (asked[experimentId] ?? -1) + 1
        question = list[asked[experimentId] % list.length]
      }
      history = []
      busy = false
      tries = attempts = explanations = 0
      said = []
      $('.say').classList.remove('busy')
      $('textarea').value = ''
      $('.log').replaceChildren()
      $('.card').replaceChildren()
      if (!dialog.open) dialog.showModal()
      showEvidence()
      if (back) {
        ({ question, attempts, explanations, said } = back)
        return startQuestion()
      }
      show('persuade')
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
