import './notebook.css'
import { createCardFront } from './card.js'
import { GUIDES } from './concepts.js'
import { drawGraph } from './graph.js'
import { CARDS } from './questions.js'
import { fillMeasurements } from './results.js'

const KEY = 'sanal-laboratuvar:notebook'
const MAX_POINTS = 240
const element = (tag, className, text = '') => Object.assign(document.createElement(tag), { className, textContent: text })

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY)) ?? {}
    return Object.fromEntries(Object.entries(saved).filter(([id, entry]) =>
      Object.hasOwn(GUIDES, id) && entry?.result?.experimentId === id && Number.isFinite(entry.result.g)))
  } catch {
    return {}
  }
}

let book = null

/**
 * The laboratory notebook: won cards and the student's own measurements. The shared profile
 * only holds card ids, so the measurements are kept here in their own storage key.
 * @param {import('../core/contracts.js').SceneContext} ctx
 */
export function getNotebook(ctx) {
  book ??= createNotebook(ctx)
  return book
}

/** Opens the notebook from anywhere, for example from a button in the top bar. */
export const openNotebook = ctx => getNotebook(ctx).open()

function createNotebook({ bus, store }) {
  let entries = load(), spreads = [], at = 0, turning = false
  const dialog = document.createElement('dialog')
  dialog.className = 'notebook'
  dialog.setAttribute('aria-labelledby', 'notebook-title')
  dialog.innerHTML = `
    <header><h2 id="notebook-title">Laboratuvar Defteri</h2><form method="dialog"><button class="btn ghost">Kapat</button></form></header>
    <div class="book"><section class="page left"></section><section class="page right"></section></div>
    <footer><button type="button" class="back btn ghost">← Önceki</button><span class="count" role="status"></span><button type="button" class="forward btn">Sonraki →</button></footer>`
  const $ = selector => dialog.querySelector(selector)

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(entries)) } catch { /* Private mode: keep it in memory. */ }
  }
  /** @param {object} [card] How the card was won: { explanations, attempts } */
  function record(result, card = entries[result.experimentId]?.card) {
    if (!Object.hasOwn(GUIDES, result?.experimentId)) return
    const points = Array.isArray(result.graphData) ? result.graphData : [], step = Math.ceil(points.length / MAX_POINTS) || 1
    entries[result.experimentId] = { result: { ...result, graphData: points.filter((_, i) => i % step === 0 || i === points.length - 1) }, card }
    save()
  }

  function coverPages() {
    const left = element('div', 'cover'), right = element('div', 'contents')
    left.append(element('strong', '', 'Laboratuvar Defteri'), element('p', '', store.name || 'Öğrenci'), element('p', '', `${wonIds().length} kanıt kartı`))
    right.append(element('h3', '', 'İçindekiler'))
    const ids = pageIds()
    if (!ids.length) right.append(element('p', 'note', 'Defterin henüz boş. Bir deney yap ve Can\'ı ikna et, kartın buraya gelsin.'))
    ids.forEach((id, i) => {
      const button = element('button', 'choice')
      button.type = 'button'
      button.append(element('strong', '', CARDS[id].title), element('span', '', store.cards.includes(CARDS[id].id) ? 'Kart kazanıldı' : 'Ölçüm var, kart bekliyor'))
      button.onclick = () => turnTo(i + 1)
      right.append(button)
    })
    return [left, right]
  }
  function experimentPages(id) {
    const { result, card } = entries[id] ?? {}, right = element('div', 'measured')
    let left
    if (store.cards.includes(CARDS[id].id) && result && card) {
      const proofs = GUIDES[id].concepts.map(concept => concept.topic)
      left = createCardFront({ result, proofs, ...card, name: store.name })
    } else {
      left = element('div', 'waiting')
      left.append(element('h3', '', CARDS[id].title), element('p', '', store.cards.includes(CARDS[id].id)
        ? CARDS[id].truth : 'Bu kartı henüz kazanmadın. Ölçümünle Can\'ı ikna et.'))
    }
    right.append(element('h3', '', 'Ölçümlerim'))
    if (result) {
      const list = document.createElement('dl'), graph = element('div', 'graph')
      fillMeasurements(list, result)
      graph.innerHTML = drawGraph(result)
      right.append(list, graph)
    } else right.append(element('p', 'note', 'Bu deneyin ölçümü bu bilgisayarda kayıtlı değil.'))
    return [left, right]
  }
  const wonIds = () => Object.keys(CARDS).filter(id => store.cards.includes(CARDS[id].id))
  const pageIds = () => Object.keys(CARDS).filter(id => entries[id] || store.cards.includes(CARDS[id].id))

  function fill() {
    const [left, right] = spreads[at]()
    $('.left').replaceChildren(left)
    $('.right').replaceChildren(right)
    $('.back').disabled = at === 0
    $('.forward').disabled = at === spreads.length - 1
    $('.count').textContent = `${at + 1} / ${spreads.length}`
  }
  /** One sheet turns over the spine: its front is the old page, its back the new one. */
  async function turnTo(next) {
    if (turning || next === at || !spreads[next]) return
    const forward = next > at, [oldLeft, oldRight] = spreads[at](), [newLeft, newRight] = spreads[next]()
    at = next
    if (matchMedia('(prefers-reduced-motion: reduce), (max-width: 820px)').matches) return fill()
    turning = true
    const sheet = element('div', 'sheet ' + (forward ? 'forward' : 'backward'))
    const front = element('section', 'page'), back = element('section', 'page behind')
    front.append(forward ? oldRight : oldLeft)
    back.append(forward ? newLeft : newRight)
    sheet.append(front, back)
    sheet.inert = true
    fill()
    $(forward ? '.left' : '.right').replaceChildren(forward ? oldLeft : oldRight)
    $('.book').append(sheet)
    await sheet.animate([{ transform: 'rotateY(0deg)' }, { transform: `rotateY(${forward ? -180 : 180}deg)` }],
      { duration: 750, easing: 'cubic-bezier(.45, .05, .3, 1)' }).finished.catch(() => {})
    sheet.remove()
    turning = false
    fill()
  }

  $('.back').onclick = () => turnTo(at - 1)
  $('.forward').onclick = () => turnTo(at + 1)
  dialog.addEventListener('keydown', event => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.code]
    if (step) turnTo(at + step)
  })
  document.body.append(dialog)
  bus.on('experiment:done', result => record(result))
  // store.reset() prepares the demo table for the next visitor.
  store.subscribe(profile => {
    if (profile.cards.length || profile.completedExperiments.length || profile.name) return
    entries = {}
    save()
  })

  return {
    record,
    /** @param {string} [experimentId] Opens at this experiment */
    open(experimentId) {
      const ids = pageIds()
      spreads = [coverPages, ...ids.map(id => () => experimentPages(id))]
      at = Math.max(0, ids.indexOf(experimentId) + 1)
      fill()
      if (!dialog.open) dialog.showModal()
    }
  }
}
