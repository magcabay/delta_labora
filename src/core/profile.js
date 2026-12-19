/**
 * Profile window behind the name in the top bar: change the name at any
 * time, keep the progress, or start over for the next visitor.
 * @param {import('./contracts.js').SceneContext} ctx
 */
export function openProfile(ctx) {
  const { store } = ctx
  if (document.querySelector('dialog[open]') || document.querySelector('.hud-fade.on')) return
  const dialog = document.createElement('dialog')
  dialog.className = 'profile'
  dialog.setAttribute('aria-labelledby', 'profile-title')
  dialog.innerHTML = `
    <h2 id="profile-title">Profilim</h2>
    <form>
      <label class="field">Adın <input name="name" required maxlength="24" autocomplete="off"></label>
      <p class="scores"><span class="pill"></span> <span class="pill"></span></p>
      <div class="actions"><button class="btn">Kaydet</button><button type="button" class="btn ghost cancel">Vazgeç</button></div>
      <button type="button" class="restart">Yeni öğrenci: ilerlemeyi sıfırla</button>
    </form>`
  const $ = selector => dialog.querySelector(selector), [done, cards] = dialog.querySelectorAll('.scores .pill')
  $('input[name=name]').value = store.name
  done.textContent = store.completedExperiments.length + ' deney tamamlandı'
  cards.textContent = store.cards.length + ' kanıt kartı'
  $('form').onsubmit = event => {
    event.preventDefault()
    const name = $('input[name=name]').value.trim()
    if (!name) return $('input[name=name]').focus()
    store.set({ name })
    dialog.close()
  }
  $('.cancel').onclick = () => dialog.close()
  let sure = false
  $('.restart').onclick = () => {
    if (!sure) {
      sure = true
      $('.restart').textContent = 'Emin misin? Kartlar ve deneyler silinir. Silmek için yeniden bas.'
      return
    }
    store.reset()
    // The notebook, the notes and the study plan belong to the student before.
    for (const key of ['labora-journal', 'labora-study']) try { localStorage.removeItem(key) } catch { /* Private mode: nothing was kept. */ }
    location.reload()
  }
  dialog.addEventListener('close', () => dialog.remove())
  document.body.append(dialog)
  dialog.showModal()
}
