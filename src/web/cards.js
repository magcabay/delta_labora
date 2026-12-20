// The experiment card, the same one in the carousel, the catalog and the panel.
import { escape, icon, toast } from './dom.js'
import { iconOf } from './catalog-data.js'
import { toggleFavorite } from './progress.js'
import { href } from './router.js'

export function card(item, { heart = true } = {}) {
  const { id, title, text, image, subject, minutes, difficulty, state = {}, favorite } = item
  const go = state.status === 'open' ? 'Devam et' : state.status === 'done' ? 'Yeniden yap' : 'Başlat'
  return `<article class="lb-card" data-id="${id}">
    <a class="lb-card-link" href="${href('/deney/' + id)}" draggable="false"><span class="lb-card-image"><img src="${image}" alt="" loading="lazy" draggable="false" width="960" height="600"></span>
      <h3>${escape(title)}</h3></a>
    <p>${escape(text)}</p>
    <p class="lb-meta"><span>${icon(iconOf(subject), 16)}${escape(subject)}</span><span>${icon('clock', 16)}${minutes} dk</span><span>${icon('gauge', 16)}${difficulty}</span></p>
    <div class="lb-card-end">${item.soon ? `<span class="lb-state">${icon('clock', 16)}Yakında</span>` : `<button type="button" class="lb-go" data-start="${id}" aria-label="${escape(title)}: ${go}">${go}${icon('right', 18)}</button>`}
      ${state.status === 'done' ? `<span class="lb-state done">${icon('done', 16)}Tamamlandı</span>` : state.status === 'open' ? `<span class="lb-state">${escape(state.note)}</span>` : ''}</div>
    ${heart ? `<button type="button" class="lb-heart" data-heart="${id}" aria-pressed="${Boolean(favorite)}" aria-label="${escape(title)}: favorilere ekle">${icon('heart', 18)}</button>` : ''}
  </article>`
}

/** A large picture for the first page. The details come up under the pointer or with the keyboard. */
export const cover = ({ id, title, text, image, subject, minutes }) => `<article class="lb-card cover" data-id="${id}">
    <a href="${href('/deney/' + id)}" draggable="false"><img src="${image}" alt="" loading="lazy" draggable="false" width="960" height="600">
      <span class="cover-text"><strong>${escape(title)}</strong><span class="cover-more"><span><span>${escape(text)}</span><small>${escape(subject)} · ${minutes} dk</small></span></span></span></a>
  </article>`

/** Start and favourite buttons of every card inside root. Returns what takes the buttons off again: a page that
 * passes the shared page box as root must give it back from mount(), or every visit adds one more listener. */
export function liveCards(root, app, onHeart = () => {}) {
  const click = event => {
    const start = event.target.closest('[data-start]'), heart = event.target.closest('[data-heart]')
    if (start) app.start(start.dataset.start)
    if (!heart) return
    const on = toggleFavorite(heart.dataset.heart)
    heart.setAttribute('aria-pressed', on)
    toast(on ? 'Favorilerine eklendi.' : 'Favorilerinden çıkarıldı.')
    app.account.push()
    onHeart(heart.dataset.heart, on)
  }
  root.addEventListener('click', click)
  return () => root.removeEventListener('click', click)
}
