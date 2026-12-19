import './teacher.css'
import { createCanView } from './can-view.js'
import { GUIDES } from './concepts.js'
import { drawGraph } from './graph.js'
import { addName, answerLocally, coveredSoFar, score } from './judge.js'

const TIMEOUT = 12000
const PLACES = { earth: 'Dünya', mars: 'Mars', vacuum: 'Vakum odası' }
const MEASUREMENTS = {
  height: ['Yükseklik', 'm'], fallTime: ['Düşme süresi', 's'],
  ballTime: ['Güllenin düşme süresi', 's'], featherTime: ['Tüyün düşme süresi', 's']
}
const MOODS = { stubborn: 'İnatçı', thinking: 'Düşünüyor', surprised: 'Şaşırdı', convinced: 'İkna oldu' }

const markup = `
  <header>
    <h2 id="teacher-title">Can'ı İkna Et</h2>
    <ol class="steps"><li class="pill done">1. Tahmin</li><li class="pill done">2. Deney</li><li class="pill active" aria-current="step">3. Can'ı İkna Et</li><li class="pill">4. Soru</li></ol>
    <form method="dialog"><button class="btn ghost">Kapat</button></form>
  </header>
  <div class="columns">
    <section class="evidence panel"><h3>Ölçümlerin</h3><dl></dl><div class="graph"></div></section>
    <section class="talk panel">
      <div class="can">
        <canvas aria-hidden="true"></canvas>
        <div class="state"><h3>Can <span class="mood pill"></span></h3><ul class="proofs" aria-label="Kanıtlar"></ul></div>
      </div>
      <div class="log" role="log" tabindex="0" aria-label="Can ile konuşma"></div>
      <p class="offline" role="status" hidden>Can'ın internet bağlantısı yok, hazır cevaplarla konuşuyor. Kanıtların yine sayılıyor.</p>
      <form class="say">
        <textarea rows="2" maxlength="600" aria-label="Can'a açıklaman" placeholder="Ne gördüğünü ve nedenini Can'a anlat…"></textarea>
        <button class="btn">Anlat</button>
      </form>
      <form class="won" method="dialog" hidden><span>Can'ı ikna ettin!</span><button class="btn green">Laboratuvara dön</button></form>
    </section>
  </div>`

/**
 * Module C. Overlay opened by teacher:open. An open <dialog> pauses walking.
 * The student persuades Can; the required concepts are in concepts.js.
 * @returns {import('../core/contracts.js').LabScene}
 */
export function createTeacherOverlay() {
  let ctx, dialog, view = null, result, history = [], visit = 0, busy = false
  const $ = selector => dialog.querySelector(selector)

  function setMood(mood) {
    view?.can.setMood(mood)
    $('.mood').className = 'mood pill ' + mood
    $('.mood').textContent = MOODS[mood]
  }
  function say(role, text) {
    const line = document.createElement('p')
    line.className = 'bubble ' + role
    line.textContent = text
    $('.log').append(line)
    $('.log').scrollTop = $('.log').scrollHeight
  }
  function showProofs(covered) {
    $('.proofs').replaceChildren(...GUIDES[result.experimentId].concepts.map(({ id, topic }) => {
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
    if (!studentMessage || busy) return
    const current = visit, before = coveredSoFar(history)
    busy = $('.say button').disabled = true
    input.value = ''
    say('student', studentMessage)
    setMood('thinking')
    const answer = await ask({ experimentResult: result, studentMessage, history })
    if (current !== visit) return // Closed or reopened while waiting.
    busy = $('.say button').disabled = false

    const { covered, persuaded } = score(result.experimentId, answer.covered)
    history.push({ role: 'student', text: studentMessage }, { role: 'can', text: answer.reply, covered })
    $('.offline').hidden = !answer.offline
    showProofs(covered)
    say('can-says', addName(answer.reply, ctx.store.name))
    const progress = covered.some(id => !before.includes(id))
    setMood(persuaded ? 'convinced' : progress ? 'surprised' : 'stubborn')
    if (persuaded) {
      // TODO(C): open the question here; teacher:persuaded needs its questionId.
      $('.say').hidden = true
      $('.won').hidden = false
      $('.won button').focus()
    }
  }

  return {
    id: 'teacher',
    init(context) {
      ctx = context
      dialog = document.createElement('dialog')
      dialog.className = 'teacher'
      dialog.setAttribute('aria-labelledby', 'teacher-title')
      dialog.innerHTML = markup
      $('.say').onsubmit = event => {
        event.preventDefault()
        send()
      }
      $('textarea').onkeydown = event => {
        if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return
        event.preventDefault()
        send()
      }
      dialog.onclose = () => { visit++ }
      document.body.append(dialog)
      try {
        view = createCanView($('canvas'))
      } catch (error) {
        console.warn('[teacher] Can is shown without 3D:', error.message)
        $('canvas').hidden = true
      }
    },
    enter(params) {
      if (!Object.hasOwn(GUIDES, params.result.experimentId)) throw Error('Unknown experiment: ' + params.result.experimentId)
      visit++
      result = params.result
      history = []
      busy = $('.say button').disabled = false
      $('textarea').value = ''
      $('.log').replaceChildren()
      $('.say').hidden = false
      $('.won').hidden = $('.offline').hidden = true
      showEvidence()
      showProofs([])
      setMood('stubborn')
      const { claim } = GUIDES[result.experimentId]
      history.push({ role: 'can', text: claim, covered: [] })
      if (!dialog.open) dialog.showModal()
      say('can-says', claim)
      $('textarea').focus()
    },
    update(dt) {
      if (dialog.open) view?.update(dt)
    },
    exit() {
      visit++
      dialog.close()
    },
    dispose() {
      view?.dispose()
      dialog.remove()
    }
  }
}
