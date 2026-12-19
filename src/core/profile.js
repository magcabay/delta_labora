import { createLookPicker } from './look-picker.js'
import { getPlayer } from './player.js'

/**
 * Profile window behind the name in the top bar: change the name or the student at any
 * time, keep the progress, or start over for the next visitor.
 * @param {import('./contracts.js').SceneContext} ctx
 */
export function openProfile(ctx) {
  const { store } = ctx, player = getPlayer(ctx), before = store.look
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
  const picker = createLookPicker(before, id => {
    player.character.setLook(id)
    player.character.greet()
    player.beam()
  })
  picker.root.setAttribute('aria-label', 'Karakterin')
  $('.field').after(picker.root)
  $('input[name=name]').value = store.name
  done.textContent = store.completedExperiments.length + ' deney tamamlandı'
  cards.textContent = store.cards.length + ' kanıt kartı'
  let saved = false
  $('form').onsubmit = event => {
    event.preventDefault()
    const name = $('input[name=name]').value.trim()
    if (!name) return $('input[name=name]').focus()
    saved = true
    store.set({ name, look: picker.value })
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
    location.reload()
  }
  dialog.addEventListener('close', () => {
    if (!saved) player.character.setLook(before)
    player.facing = false
    dialog.remove()
  })
  document.body.append(dialog)
  player.facing = true
  dialog.showModal()
}
