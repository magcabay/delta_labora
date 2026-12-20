import { STEPS } from '../hub/experiments.js'
import { card, liveCards } from './cards.js'
import { CATEGORIES, LEVELS, find, iconOf, withState } from './catalog-data.js'
import { escape, icon, rearrange, toast } from './dom.js'
import { pageId, snapshot, toggleFavorite } from './progress.js'
import { href } from './router.js'

const FILTERS = [
  { name: 'level', label: 'Zorluk', options: LEVELS.map(value => [value, value]), test: (item, value) => item.difficulty === value },
  { name: 'time', label: 'Süre', options: [['short', '5 dakikaya kadar'], ['middle', '6–8 dakika'], ['long', '9 dakika ve üstü']], test: ({ minutes }, value) => value === 'short' ? minutes <= 5 : value === 'middle' ? minutes > 5 && minutes < 9 : minutes > 8 },
  { name: 'grade', label: 'Sınıf', options: [['middle', 'Ortaokul'], ['high', 'Lise']], test: (item, value) => item[value] },
  { name: 'state', label: 'Durum', options: [['new', 'Başlanmadı'], ['open', 'Yarım kaldı'], ['done', 'Tamamlandı'], ['heart', 'Favorilerim']], test: (item, value) => value === 'heart' ? item.favorite : item.state.status === value }
]
const plain = text => text.toLocaleLowerCase('tr').normalize('NFD').replace(/\p{M}/gu, '').replaceAll('ı', 'i')

export function catalog(app, { query }) {
  const list = withState(), open = list.filter(({ state, soon }) => state.status === 'open' && !soon).sort((a, b) => b.state.date - a.state.date)[0]
  return {
    html: `<div class="lb-wrap page">
      <div class="page-head catalog-title"><div><h1>Deneyler</h1><p>Bir konu seç, tahminini yap ve laboratuvarda sına.</p></div><a class="lb-link" href="${href('/defterim')}">${icon('notebook')}Defterim ${icon('right', 18)}</a></div>
      ${open ? `<a class="resume" href="${href('/laboratuvar/' + open.id)}" data-resume="${open.id}"><img src="${open.image}" alt=""><span><small>Kaldığın yerden devam et</small><strong>${escape(open.title)}</strong><span>${escape(open.state.note)}</span><i class="lb-bar"><i style="--share:${open.state.share}"></i></i></span>${icon('right', 24)}</a>` : ''}
      <div class="filters">
        <label class="lb-search">${icon('search')}<input type="search" name="q" placeholder="Deney, konu ya da ders ara" aria-label="Deney ara" autocomplete="off"></label>
        <button type="button" class="lb-btn ghost filter-toggle" aria-expanded="false" aria-controls="filter-group">${icon('filters')}<span class="lb-sr">Filtreler</span></button>
        <div id="filter-group">${FILTERS.map(({ name, label, options }) => `<label class="lb-select"><span>${label}</span><select name="${name}"><option value="">Hepsi</option>${options.map(([value, text]) => `<option value="${value}">${text}</option>`).join('')}</select></label>`).join('')}</div>
      </div>
      <div class="tabs" role="group" aria-label="Kategori">${CATEGORIES.map(({ name, value, icon: image }) => `<button type="button" data-subject="${value}" aria-pressed="${value === ''}">${image ? icon(image, 18) : ''}${name}</button>`).join('')}</div>
      <p class="found" role="status"></p>
      <div class="lb-grid">${list.map(item => card(item)).join('')}</div>
      <div class="lb-empty" hidden>${icon('search', 32)}<h2>Bu aramaya uyan deney yok</h2><p>Başka bir kelime dene ya da filtreleri temizle.</p><button type="button" class="lb-btn ghost">Filtreleri temizle</button></div>
    </div>`,
    mount(root) {
      const $ = selector => root.querySelector(selector), cards = [...root.querySelectorAll('.lb-card')], tabs = [...root.querySelectorAll('[data-subject]')], field = $('[name=q]')
      const words = list.map(item => plain([item.title, item.text, item.about, item.subject, item.claim, item.tease].join(' ')))
      const selects = FILTERS.map(({ name }) => $(`select[name=${name}]`))
      const toggle = $('.filter-toggle')
      toggle.onclick = () => toggle.setAttribute('aria-expanded', toggle.getAttribute('aria-expanded') !== 'true')
      let subject = ''
      function apply() {
        const parts = plain(field.value).split(/\s+/).filter(Boolean)
        const active = selects.filter(select => select.value).length
        toggle.classList.toggle('filtered', active > 0)
        toggle.setAttribute('aria-label', active ? 'Filtreler, ' + active + ' etkin' : 'Filtreler')
        let count = 0
        rearrange(cards, () => cards.forEach((node, i) => {
          const fits = (!subject || list[i].subject === subject) && parts.every(part => words[i].includes(part)) && FILTERS.every(({ test }, k) => !selects[k].value || test(list[i], selects[k].value))
          node.hidden = !fits
          if (fits) count++
        }))
        $('.found').textContent = `${count} deney`
        $('.lb-empty').hidden = count > 0
      }
      const choose = value => {
        subject = value
        tabs.forEach(tab => tab.setAttribute('aria-pressed', tab.dataset.subject === value))
        apply()
      }
      tabs.forEach(tab => { tab.onclick = () => choose(tab.dataset.subject) })
      field.oninput = apply
      selects.forEach(select => { select.onchange = apply })
      $('.lb-empty button').onclick = () => {
        field.value = ''
        selects.forEach(select => { select.value = '' })
        choose('')
      }
      liveCards($('.lb-grid'), app, (id, on) => { list.find(item => item.id === id).favorite = on; if (selects[3].value === 'heart') apply() })
      $('[data-resume]')?.addEventListener('click', event => { event.preventDefault(); app.start(event.currentTarget.dataset.resume) })
      const wanted = query.get('ders')
      choose(CATEGORIES.some(({ value }) => value === wanted) ? wanted : '')
    }
  }
}

export function detail(app, { id }) {
  const all = withState(), item = all.find(choice => choice.id === id), { state } = item, page = snapshot().journal[pageId(find(id))]
  const near = [...all.filter(other => other.id !== id && other.subject === item.subject), ...all.filter(other => other.subject !== item.subject)].slice(0, 4)
  const go = item.soon ? 'Yakında' : state.status === 'open' ? 'Deneye devam et' : state.status === 'done' ? 'Yeniden yap' : 'Deneye başla'
  return {
    crumbs: [['/deneyler', 'Deneyler'], ['', item.title]],
    html: `<div class="lb-wrap page detail">
      <nav class="crumbs" aria-label="Konum"><a href="${href('/deneyler')}">Deneyler</a>${icon('next', 16)}<a href="${href('/deneyler?ders=' + encodeURIComponent(item.subject))}">${escape(item.subject)}</a></nav>
      <div class="detail-grid">
        <div>
          <p class="lb-meta"><span>${icon(iconOf(item.subject), 18)}${escape(item.subject)}</span><span>${icon('clock', 18)}${item.minutes} dakika</span><span>${icon('gauge', 18)}${item.difficulty}</span><span>${icon('grade', 18)}${escape(item.level)}</span></p>
          <h1>${escape(item.title)}</h1>
          <p class="detail-story">${escape(item.story)}</p>
          <div class="lb-row"><button type="button" class="lb-btn big" data-start${item.soon ? ' disabled' : ''}>${go}${item.soon ? '' : icon('right')}</button><button type="button" class="lb-btn big ghost" data-heart aria-pressed="${item.favorite}">${icon('heart')}<span>${item.favorite ? 'Favorilerimde' : 'Favorilere ekle'}</span></button></div>
          ${item.soon ? `<p class="detail-state">${icon('clock')}Bu deney yakında geliyor. Şimdilik başka bir deney seçebilirsin.</p>` : ''}
          ${state.status === 'open' && !item.soon ? `<div class="detail-state"><span>${escape(state.note)}</span><i class="lb-bar"><i style="--share:${state.share}"></i></i></div>` : ''}
          ${state.status === 'done' ? `<p class="detail-state done">${icon('done')}Bu deneyi tamamladın${state.score === undefined ? '' : `. Puanın %${state.score}`}${state.time ? `, süren ${escape(state.time)}` : ''}.</p>` : ''}
        </div>
        <figure class="detail-cover"><img src="${item.image}" alt="${escape(item.title)} deneyinin kapak görseli" width="960" height="600"><figcaption><b>Can’ın iddiası</b>“${escape(item.claim)}”</figcaption></figure>
      </div>
      <div class="detail-grid text">
        <section><h2>Bu deneyde</h2><p>${escape(item.about)}</p>
          <h2>Nasıl ilerler?</h2><ol class="detail-steps">${STEPS.map(({ title, text, image }) => `<li><img src="${image}" alt="" loading="lazy"><div><h3>${title}</h3><p>${text}</p></div></li>`).join('')}</ol></section>
        <aside><h2>Sonunda</h2><ul class="ticks">${item.goals.map(goal => `<li>${icon('check', 18)}${escape(goal)}</li>`).join('')}</ul>
          ${page?.learned?.length ? `<h2>Kanıtladıkların</h2><ul class="ticks">${page.learned.slice(0, 6).map(text => `<li>${icon('award', 18)}${escape(text)}</li>`).join('')}</ul>` : ''}
          <h2>Gerekenler</h2><ul class="ticks"><li>${icon('check', 18)}Bilgisayar ve Chrome, Edge ya da Firefox</li><li>${icon('check', 18)}Fare ya da klavye</li><li>${icon('check', 18)}Sesle sormak için mikrofon (isteğe bağlı)</li></ul></aside>
      </div>
      <section class="detail-more"><h2>Sırada ne var?</h2><div class="lb-grid">${near.map(other => card(other)).join('')}</div></section>
    </div>`,
    mount(root) {
      root.querySelector('[data-start].lb-btn').onclick = () => app.start(id)
      const heart = root.querySelector('.lb-btn[data-heart]')
      heart.onclick = () => {
        const on = toggleFavorite(id)
        heart.setAttribute('aria-pressed', on)
        heart.querySelector('span').textContent = on ? 'Favorilerimde' : 'Favorilere ekle'
        toast(on ? 'Favorilerine eklendi.' : 'Favorilerinden çıkarıldı.')
        app.account.push()
      }
      liveCards(root.querySelector('.detail-more'), app)
    }
  }
}
