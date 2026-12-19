/**
 * Module C. Overlay opened by teacher:open. An open <dialog> pauses walking.
 * Stub: shows the result and checks the API connection.
 * @returns {import('../core/contracts.js').LabScene}
 */
export function createTeacherOverlay() {
  let dialog, result = null, visit = 0
  const $ = selector => dialog.querySelector(selector)

  async function checkApi() {
    const current = visit
    const show = text => { if (current === visit) $('.reply').textContent = text }
    show('Bağlanıyor…')
    try {
      const response = await fetch('/api/teacher', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ experimentResult: result, studentMessage: 'Merhaba hocam', history: [] })
      })
      if (!response.ok) throw Error('HTTP ' + response.status)
      show((await response.json()).reply)
    } catch {
      show('Hocaya ulaşılamadı. Sunucu kapalı ya da çevrimdışısın.')
    }
  }
  return {
    id: 'teacher',
    init() {
      dialog = document.createElement('dialog')
      dialog.className = 'teacher'
      dialog.setAttribute('aria-labelledby', 'teacher-title')
      dialog.innerHTML = `
        <h2 id="teacher-title">Can ile Çapraz Sorgu</h2>
        <p class="summary"></p>
        <p class="reply" style="min-height: 2.5em" role="status"></p>
        <button type="button" class="check btn">Bağlantıyı dene</button>
        <form method="dialog"><button class="btn ghost">Kapat</button></form>`
      $('.check').onclick = checkApi
      document.body.append(dialog)
      // TODO(C): chat, push-to-talk, concepts, question, persuasion and card.
    },
    enter(params) {
      visit++
      result = params.result
      const { experimentId, planet, g } = result
      $('.summary').textContent = `Deney: ${experimentId} · Ortam: ${planet} · g = ${g.toLocaleString('tr-TR')} m/s²`
      $('.reply').textContent = ''
      dialog.showModal()
    },
    update() {},
    exit() {
      visit++
      dialog.close()
    },
    dispose: () => dialog.remove()
  }
}
