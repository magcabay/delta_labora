// "Defterim": what the student did in each ready experiment, kept on this computer, and the place to go on from.
import { openReport } from '../chem/report.js'
import { openPlan, openStudy } from '../chem/study.js'
import './journal.css'

const KEY = 'labora-journal'

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY))
    return saved && typeof saved === 'object' ? saved : {}
  } catch { return {} }
}

/** The saved page of one experiment, or null. */
export const entry = id => load()[id] ?? null

/** Merges `patch` into the page of `id`. */
export function save(id, patch) {
  const all = load()
  all[id] = { ...all[id], ...patch, date: Date.now() }
  try { localStorage.setItem(KEY, JSON.stringify(all)) } catch { /* Private mode: nothing is kept. */ }
}

export function forget(id) {
  const all = load()
  delete all[id]
  try { localStorage.setItem(KEY, JSON.stringify(all)) } catch { /* Private mode. */ }
}

const escape = text => String(text).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

function page(id, e) {
  const state = e.done
    ? `<b class="jr-done">Tamamlandı · Puan %${e.score ?? 0}${e.time ? ' · ' + e.time : ''}</b>`
    : `<b class="jr-open">${e.stages?.[e.stage] ?? 'Başladın'} adımında kaldın</b>`
  const table = e.rows?.length
    ? `<table><thead><tr>${(e.columns ?? []).map(name => `<th>${escape(name)}</th>`).join('')}</tr></thead><tbody>${e.rows.map(row => `<tr>${row.map(cell => `<td>${escape(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table>`
    : ''
  const learned = e.learned?.length ? `<h4>Kanıtladıkların</h4><ul>${e.learned.map(text => `<li>${escape(text)}</li>`).join('')}</ul>` : ''
  const summary = e.summary ? `<h4>Can’ın özeti</h4><p class="jr-note">${escape(e.summary)}</p>` : ''
  const note = e.note ? `<h4>Evde gözlemin</h4><p class="jr-note">${escape(e.note)}</p>` : ''
  return `<article><header><h3>${escape(e.title ?? id)}</h3><time>${new Date(e.date).toLocaleDateString('tr', { day: 'numeric', month: 'long' })}</time></header>${state}${table}${learned}${summary}${note}
    <button type="button" class="jr-go" data-id="${escape(id)}">${e.done ? 'Yeniden yap' : 'Kaldığın yerden devam et'}</button> <button type="button" class="jr-report" data-id="${escape(id)}">Deney raporu (PDF)</button> <button type="button" class="jr-report jr-study" data-id="${escape(id)}">Formüller ve test</button></article>`
}

let dialog = null
/** Opens the notebook. `go(id)` opens that experiment. */
export function openJournal(go, name = '') {
  dialog ??= Object.assign(document.createElement('dialog'), { className: 'journal' })
  const all = Object.entries(load()).sort(([, a], [, b]) => b.date - a.date)
  dialog.innerHTML = `<header><h2>Defterim</h2><button type="button" class="jr-plan">Çalışma planım</button><form method="dialog"><button class="btn ghost">Kapat</button></form></header>
    <div class="jr-list">${all.length ? all.map(([id, e]) => page(id, e)).join('') : '<p class="jr-empty">Defterin boş. Bir deney yap; ölçümlerin, cevapların ve evde gözlemin buraya yazılır.</p>'}</div>`
  for (const button of dialog.querySelectorAll('.jr-go')) button.onclick = () => { dialog.close(); go(button.dataset.id) }
  for (const button of dialog.querySelectorAll('.jr-report:not(.jr-study)')) button.onclick = () => openReport(button.dataset.id, entry(button.dataset.id), name)
  for (const button of dialog.querySelectorAll('.jr-study')) button.onclick = () => openStudy(button.dataset.id)
  dialog.querySelector('.jr-plan').onclick = () => openPlan(go)
  if (!dialog.isConnected) document.body.append(dialog)
  dialog.showModal()
}
