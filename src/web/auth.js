import { sky } from './sky.js'
// Sign in, sign up and a new password. The rules are checked here for quick answers and again on the server.
import orbitCover from '../assets/choose-orbit.webp'
import { EASE, escape, icon, still, toast } from './dom.js'
import { href } from './router.js'
import { benchScene } from './scenes.js'
import { createStage } from './stage.js'

const GOOGLE = '<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62Z"/><path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18Z"/><path fill="#FBBC05" d="M3.97 10.72a5.4 5.4 0 0 1 0-3.44V4.95H.96a9 9 0 0 0 0 8.1l3.01-2.33Z"/><path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.59A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58Z"/></svg>'
const CHECKS = {
  name: value => value.trim().length >= 2 ? '' : 'Adını yaz (en az 2 harf).',
  email: value => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim()) ? '' : value.trim() ? 'Bu bir e-posta adresine benzemiyor. Örnek: elif@okul.com' : 'E-posta adresini yaz.',
  password: value => value.length >= 8 ? '' : value ? `Şifre en az 8 karakter olmalı (${value.length}/8).` : 'Bir şifre yaz.',
  current: value => value ? '' : 'Şifreni yaz.'
}

const field = ({ name, label, type = 'text', complete, check = name, hint = '' }) => `<div class="lb-field" data-check="${check}"><label for="f-${name}">${label}</label>
  <div class="lb-input"><input id="f-${name}" name="${name}" type="${type}" autocomplete="${complete}" ${type === 'email' ? 'inputmode="email" autocapitalize="none" spellcheck="false"' : ''} ${name === 'name' ? 'maxlength="40"' : ''} aria-describedby="e-${name}">
  ${type === 'password' ? `<button type="button" class="lb-eye" aria-label="Şifreyi göster" aria-pressed="false">${icon('eye')}</button>` : ''}</div><p class="lb-error" id="e-${name}" role="alert">${hint}</p></div>`

const frame = (app, inside) => `<div class="auth">
  <section class="auth-side night" aria-hidden="true">${sky()}<img class="lb-still" src="${orbitCover}" alt=""><div class="auth-stage"></div><div><strong>Merak et, dene, kanıtla.</strong><p>Laboratuvarın seni bekliyor. Kaldığın yer burada saklanır.</p></div></section>
  <section class="auth-main"><div class="auth-box">${inside}</div></section></div>`

const others = `<div class="auth-or"><span>ya da</span></div>
  <button type="button" class="lb-btn ghost wide" data-google>${GOOGLE}Google ile devam et</button><p class="auth-google" hidden></p>
  <div class="auth-guest"><button type="button" class="lb-link" data-guest>Hesap açmadan kendi çalışmana başla ${icon('right', 18)}</button></div>`
/** Example accounts: one press, no password. Above the form, so that a visitor sees them at once. */
const demos = `<section class="auth-demo"><h2>Önce bir bak</h2><p>Şifre yok. Örnek bir hesapla gez.</p><div>${[['student', 'grade', 'Demo öğrenci'], ['teacher', 'book', 'Demo öğretmen'], ['parent', 'users', 'Demo veli']].map(([role, image, text]) => `<button type="button" data-demo="${role}">${icon(image, 22)}${text}</button>`).join('')}</div></section>`

/** Where each role begins. */
export const startOf = user => user.role === 'teacher' ? '/ogretmen' : user.role === 'parent' ? '/veli' : '/defterim'

/** stay: a signed-in user may stay on this page (new password). */
function mountFrame(root, app, stay = false) {
  const $ = selector => root.querySelector(selector), host = $('.auth-stage'), wide = matchMedia('(min-width: 900px)').matches
  const stage = wide ? createStage(host, benchScene({ kind: 'auth' })) : null
  if (wide && !stage) $('.auth-side').classList.add('no-gl')
  for (const eye of root.querySelectorAll('.lb-eye')) eye.onclick = () => {
    const input = eye.previousElementSibling, on = input.type === 'password'
    input.type = on ? 'text' : 'password'
    eye.innerHTML = icon(on ? 'eyeOff' : 'eye')
    eye.setAttribute('aria-pressed', on)
    eye.setAttribute('aria-label', on ? 'Şifreyi gizle' : 'Şifreyi göster')
  }
  for (const demo of root.querySelectorAll('[data-demo]')) demo.onclick = () => {
    const role = demo.dataset.demo
    if (!app.account.demo(role)) return toast('Tarayıcın kayda izin vermiyor, demo açılamadı.', 'error')
    app.go(startOf({ role }))
  }
  const guest = $('[data-guest]')
  if (guest) guest.onclick = async () => {
    if (app.account.user?.demo) await app.account.logout()
    if (!app.store.name) app.store.set({ name: 'Misafir' })
    app.go('/defterim')
  }
  const google = $('[data-google]'), note = $('.auth-google'), away = $('.auth-away')
  const draw = () => {
    const { available, google: ready, user } = app.account
    if (user && !user.demo && !stay) return app.go(startOf(user), { replace: true })
    if (away) away.hidden = available !== false
    if (!google) return
    google.disabled = !ready
    note.hidden = ready || available === null
    note.textContent = 'Google ile giriş bu sunucuda henüz açılmadı.'
  }
  if (google) google.onclick = () => location.assign('/api/account/google')
  window.addEventListener('labora:account', draw)
  draw()
  return () => {
    window.removeEventListener('labora:account', draw)
    stage?.dispose()
  }
}

const show = (box, text) => {
  const input = box.querySelector('input'), note = box.querySelector('.lb-error')
  box.classList.toggle('bad', Boolean(text))
  box.classList.toggle('good', !text && Boolean(input.value))
  input.setAttribute('aria-invalid', Boolean(text))
  note.textContent = text
}

/** Checks while typing (after the first mistake), waits while sending and shows the answer of the server. */
function liveForm(form, send) {
  const boxes = [...form.querySelectorAll('[data-check]')], button = form.querySelector('button[type=submit]'), message = form.querySelector('.lb-form-note')
  const test = box => CHECKS[box.dataset.check](box.querySelector('input').value)
  for (const box of boxes) {
    const input = box.querySelector('input')
    let touched = false
    input.onblur = () => { if (input.value) { touched = true; show(box, test(box)) } }
    input.oninput = () => { if (touched || box.classList.contains('bad') || !test(box)) show(box, test(box)) }
  }
  form.onsubmit = async event => {
    event.preventDefault()
    let first = null
    for (const box of boxes) {
      const text = test(box)
      show(box, text)
      if (text) first ??= box
    }
    if (first) return first.querySelector('input').focus()
    if (button.disabled) return
    const words = button.innerHTML
    button.disabled = true
    button.innerHTML = '<i class="lb-spin"></i>Bekle…'
    message.hidden = true
    const { ok, status, data } = await send(Object.fromEntries(new FormData(form)))
    if (ok) {
      button.innerHTML = `${icon('check')}Tamam`
      return
    }
    button.disabled = false
    button.innerHTML = words
    const box = boxes.find(box => box.querySelector('input').name === data.field)
    if (box) {
      show(box, data.error)
      return box.querySelector('input').focus()
    }
    message.textContent = status === 0 ? 'Sunucuya ulaşılamadı. Bağlantını kontrol et ya da misafir olarak devam et.' : data.error ?? 'Bir şeyler ters gitti. Yeniden dene.'
    message.hidden = false
  }
}

const tabs = at => `<nav class="auth-tabs" aria-label="Giriş ya da kayıt" data-at="${at}"><a href="${href('/giris')}" ${at ? '' : 'aria-current="page"'}>Giriş yap</a><a href="${href('/kayit')}" ${at ? 'aria-current="page"' : ''}>Kayıt ol</a><i></i></nav>`
const away = '<p class="lb-note auth-away" hidden>Üyelik sunucusu şu an kapalı. Deneyleri misafir olarak yapabilirsin; çalışman bu bilgisayarda saklanır.</p>'
/** The marker of the tabs slides over from the other page. */
function slideTabs(root, at) {
  const line = root.querySelector('.auth-tabs i')
  if (!still()) line.animate([{ transform: `translateX(${at ? 0 : 100}%)` }, { transform: `translateX(${at ? 100 : 0}%)` }], { duration: 300, easing: EASE })
}

export function login(app, { query }) {
  return {
    html: frame(app, `${tabs(0)}<h1>Tekrar hoş geldin</h1>${away}${demos}
      <form novalidate><p class="lb-form-note" role="alert" hidden></p>
        ${field({ name: 'email', label: 'E-posta', type: 'email', complete: 'email' })}${field({ name: 'password', label: 'Şifre', type: 'password', complete: 'current-password', check: 'current' })}
        <p class="auth-forgot"><a href="${href('/sifremi-unuttum')}">Şifremi unuttum</a></p><button type="submit" class="lb-btn wide">Giriş yap</button></form>${others}`),
    mount(root) {
      slideTabs(root, 0)
      const stop = mountFrame(root, app), form = root.querySelector('form')
      liveForm(form, values => app.account.login(values).then(result => { if (result.ok) toast(`Hoş geldin ${result.data.user.name}!`); return result }))
      if (query.get('hata')) {
        const note = form.querySelector('.lb-form-note')
        note.textContent = query.get('hata') === 'google-kapali' ? 'Google ile giriş bu sunucuda henüz açılmadı.' : 'Google ile giriş tamamlanamadı. Yeniden dene ya da e-postanla gir.'
        note.hidden = false
      }
      return stop
    }
  }
}

const ROLES = [['student', 'grade', 'Öğrenci', 'Deney yapacağım'], ['teacher', 'book', 'Öğretmen', 'Sınıfımı izleyeceğim'], ['parent', 'users', 'Veli', 'Çocuğumu izleyeceğim']]
export function register(app) {
  return {
    html: frame(app, `${tabs(1)}<h1>Ücretsiz hesap aç</h1>${away}
      <form novalidate><p class="lb-form-note" role="alert" hidden></p>
        <fieldset class="auth-roles"><legend>Ben bir</legend>${ROLES.map(([value, image, title, text], i) => `<label><input type="radio" name="role" value="${value}" ${i ? '' : 'checked'}>${icon(image, 22)}<strong>${title}</strong><span>${text}</span></label>`).join('')}</fieldset>
        ${field({ name: 'name', label: 'Adın', complete: 'given-name' })}${field({ name: 'email', label: 'E-posta', type: 'email', complete: 'email' })}${field({ name: 'password', label: 'Şifre', type: 'password', complete: 'new-password', hint: 'En az 8 karakter.' })}
        <div class="auth-grade"><div class="lb-field"><label for="f-grade">Sınıfın <span>(isteğe bağlı)</span></label><div class="lb-input"><select id="f-grade" name="grade"><option value="">Seçmek istemiyorum</option>${[5, 6, 7, 8, 9, 10, 11, 12].map(grade => `<option value="${grade}">${grade}. sınıf</option>`).join('')}</select></div></div></div>
        <button type="submit" class="lb-btn wide">Hesabı aç</button>
        <p class="auth-terms">Hesap açarak <a href="${href('/kosullar')}">kullanım koşullarını</a> kabul edersin. Verilerin nasıl saklandığını <a href="${href('/gizlilik')}">gizlilik politikasında</a> oku.</p></form>${others}`),
    mount(root) {
      slideTabs(root, 1)
      const stop = mountFrame(root, app), form = root.querySelector('form'), grade = root.querySelector('.auth-grade')
      form.onchange = () => { const student = form.elements.role.value === 'student'; grade.classList.toggle('closed', !student); grade.inert = !student }
      liveForm(form, values => app.account.register(values).then(result => { if (result.ok) toast(`Hesabın hazır. Hoş geldin ${result.data.user.name}!`); return result }))
      return stop
    }
  }
}

export function forgot(app, { query }) {
  const token = query.get('kod')
  return {
    html: frame(app, `<a class="lb-link back" href="${href('/giris')}">${icon('left', 18)}Girişe dön</a><h1>${token ? 'Yeni şifreni belirle' : 'Şifreni mi unuttun?'}</h1>
      <p class="auth-text">${token ? 'Yeni şifrenle hemen giriş yaparsın. Öteki cihazlardaki oturumlar kapanır.' : 'E-postanı yaz, sana 30 dakika geçerli bir bağlantı hazırlayalım.'}</p>${away}
      <form novalidate><p class="lb-form-note" role="alert" hidden></p>${token ? field({ name: 'password', label: 'Yeni şifre', type: 'password', complete: 'new-password', hint: 'En az 8 karakter.' }) : field({ name: 'email', label: 'E-posta', type: 'email', complete: 'email' })}
        <button type="submit" class="lb-btn wide">${token ? 'Şifreyi değiştir' : 'Bağlantı iste'}</button></form><div class="auth-sent" role="status"></div>`),
    mount(root) {
      const stop = mountFrame(root, app, true), form = root.querySelector('form')
      liveForm(form, async values => {
        if (token) {
          const result = await app.account.call('reset', { token, password: values.password })
          if (result.ok) {
            await app.account.init()
            toast('Şifren değişti.')
            if (app.account.user) app.go(startOf(app.account.user), { replace: true })
          }
          return result
        }
        const result = await app.account.call('forgot', values)
        if (result.ok) {
          form.hidden = true
          root.querySelector('.auth-sent').innerHTML = `<p class="lb-note">${result.data.mail
            ? `<b>${escape(values.email)}</b> adresine ait bir hesap varsa bağlantıyı gönderdik. Gelen kutunu ve istenmeyen klasörünü kontrol et.`
            : 'Bu sunucuda e-posta gönderimi kurulu değil. Hesabın varsa bağlantı sunucunun terminaline yazıldı; sunucuyu açan kişiden (öğretmeninden) iste.'}</p>`
        }
        return result
      })
      return stop
    }
  }
}
