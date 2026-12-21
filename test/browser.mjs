import { TESTS, examOf } from '../src/chem/exam.js'
// Plays the offline file and the dev pages in Chrome with real key presses.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'
import { quiet } from '../scripts/quiet.mjs'
import { root } from '../scripts/pages.mjs'

const executablePath = [process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome'].find(path => path && existsSync(path))
assert(executablePath, 'Set CHROME_PATH to a Chrome executable')
const out = root + 'artifacts/', port = Number(process.env.PORT) || 4199, url = 'http://localhost:' + port
mkdirSync(out, { recursive: true })
const server = spawn(process.execPath, [root + 'scripts/serve.mjs'], { env: { ...process.env, PORT: port, TEACHER_API_KEY: '', TEACHER_LOCAL_MODEL: '' }, stdio: ['ignore', 'pipe', 'inherit'] })
const browser = quiet(await chromium.launch({ executablePath }))

async function open(address, offline) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
  if (offline) await page.context().setOffline(true)
  await page.goto(address)
  return { page, errors }
}
const inScene = (page, id) => page.waitForFunction(id => document.body.dataset.scene === id &&
  getComputedStyle(document.querySelector('.hud-fade')).opacity === '0', id)
/** Fills in the name of the catalog and opens an experiment. */
async function choose(page, card, name = 'Elif') {
  if (await page.locator('.cat-start').first().isVisible()) await page.locator('.cat-start').first().click()
  if (await page.locator('.cat-name').isVisible()) {
    await page.getByLabel('Adın').fill(name)
    await page.getByLabel('Adın').press('Enter')
  }
  await page.locator('.cat-card', { hasText: card }).press('Enter') // The log of the dev pages can lie over a card.
  await page.locator('.cat-go').press('Enter')
}
const shot = (page, name) => page.screenshot({ path: out + name + '.png' })

try {
  await new Promise((resolve, reject) => {
    server.stdout.once('data', resolve)
    server.once('exit', () => reject(Error('Server did not start')))
  })

  const game = await open(pathToFileURL(root + 'dist/index.html').href, true)
  const { page: player } = game
  await player.locator('main h1').first().waitFor()
  await player.locator('.hero-stage.ready').waitFor()
  await player.waitForTimeout(2500)
  await shot(player, 'hub')
  await player.locator('a[href="#/deneyler"]:visible').first().click()
  await player.locator('[data-subject="Kimya"]').click()
  assert.equal(await player.locator('.lb-card:visible').count(), 1)
  await player.locator('.lb-card-link').first().click()
  await player.locator('.crumbs a').first().click()
  await player.locator('[data-start="alkali"]').click()
  const input = player.locator('.lb-name input')
  await input.press('Enter')
  assert(await input.isVisible())
  await input.fill('Elif')
  await input.press('Enter')
  await inScene(player, 'chem-lab')
  await player.locator('.hud-name', { hasText: 'Elif' }).waitFor()
  // One invalid pixel in a shader spreads over the whole picture through the bloom.
  const blank = () => player.evaluate(() => new Promise(resolve => requestAnimationFrame(() => {
    const probe = document.createElement('canvas').getContext('2d')
    probe.drawImage(document.getElementById('view'), 0, 0, 16, 9)
    const data = probe.getImageData(0, 0, 16, 9).data
    resolve(data.every((value, i) => value === data[i % 4]))
  })))
  for (let i = 0; i < 4; i++) {
    assert.equal(await blank(), false, 'The picture is empty on arrival')
    await player.waitForTimeout(250)
  }
  await player.keyboard.press('KeyH')
  await inScene(player, 'hub')
  await player.locator('.lb-avatar').click()
  await player.locator('.lb-drop-menu a[href="#/profil"]').click()
  await player.locator('#p-name').fill('Elif Ada')
  await player.locator('#p-name').press('Enter')
  await player.locator('.lb-avatar[aria-label*="Elif Ada"]').waitFor()
  await player.locator('a[href="#/hakkinda"]:visible').first().click()
  await player.locator('main h1', { hasText: 'Okulunda' }).waitFor()
  await shot(game.page, 'about')
  const offlineErrors = game.errors.filter(text => !/api\/teacher|ERR_|CORS/.test(text))
  assert.deepEqual(offlineErrors, [])
  await game.page.context().close()

  for (const [path, scene] of [['/', null], ['/dev/hub', 'hub'], ['/dev/physics', 'physics-lab'], ['/dev/chem', 'chem-lab'], ['/dev/teacher', 'hub']].filter(([path]) => !process.env.ONLY || process.env.ONLY.split(',').includes(path))) {
    // ONLY=/dev/chem,/dev/hub node test/browser.mjs plays just those pages.
    const { page, errors } = await open(url + path)
    if (scene) await inScene(page, scene)
    else await page.locator('main h1').first().waitFor()
    if (path === '/dev/hub') {
      // The level test leads to a study plan; the notes stay.
      await page.evaluate(() => window.lab.store.set({ name: 'Elif' }))
      await page.getByRole('button', { name: 'Defterim' }).first().click()
      await page.locator('.jr-plan').click()
      const study = page.locator('dialog.study[open]')
      await study.getByText('Seviye testine başla').click()
      for (let i = 0; i < 10; i++) await study.getByText('Bilmiyorum').click()
      assert.equal(await study.locator('.st-plan li').count(), 5)
      await study.getByText('Formüller ve test').first().click()
      await study.locator('#st-notes').fill('Hızı h ile yaz')
      await study.getByRole('button', { name: 'Testi çöz' }).click()
      // A question can be solved in the experiment; it waits there.
      await study.getByRole('button', { name: 'Deneyde bul' }).click()
      await page.locator('.st-waiting').waitFor()
      await page.locator('dialog.lab[open]').waitFor()
      if (await page.locator('dialog.ls .ls-next').isVisible()) await page.locator('dialog.ls .ls-next').press('Enter')
      await page.locator('.st-waiting').waitFor({ state: 'visible' })
      await page.waitForTimeout(1500)
      await shot(page, 'study-lab')
      await page.getByRole('button', { name: 'Soruya dön' }).click()
      await study.locator('.st-options button').first().click()
      await study.getByText('Devam et').waitFor()
      await shot(page, 'study')
      assert.equal(await page.evaluate(() => Object.values(JSON.parse(localStorage.getItem('labora-study')).notes)[0]), 'Hızı h ile yaz')
      await page.keyboard.press('Escape')
      await page.keyboard.press('KeyH')
      await inScene(page, 'hub')
      // The catalog leads straight into the experiment and remembers what is finished.
      await page.evaluate(() => window.lab.bus.emit('experiment:done', { experimentId: 'orbit' }))
      await page.locator('.cat-done:not([hidden])').waitFor({ state: 'attached' }) // The list waits behind the introduction.
      await choose(page, 'Uyduyu')
      await inScene(page, 'orbit-lab')
      // Story, prediction, the hologram, then the big Earth; the tablet asks why after the shot.
      const pad = page.locator('dialog.lab[open]'), press = name => pad.getByRole('button', { name }).click()
      await press('Göreve başla')
      await page.locator('dialog.ls .ls-next').press('Enter') // Skip Can's lesson.
      await press('Var, yerdekine yakın')
      await press('Konsola geç')
      await press('Hazırım')
      await page.locator('.og-aim:not([hidden])').waitFor()
      await page.evaluate(() => { const input = document.querySelector('.og-aim input'); input.value = 7.7; input.oninput() })
      await page.locator('.og-aim button').press('Enter') // The log of the dev pages can lie over it.
      await press(/Hâlâ düşüyor/)
      await press(/^Devam/)
      await pad.getByRole('button', { name: 'Dümdüz uzaklaşır' }).waitFor() // A circle wins two rounds at once.
      await shot(page, 'orbit')
      await page.keyboard.press('KeyH')
      await inScene(page, 'hub')
      // Free laboratory: a safe pair is mixed, a dangerous one is stopped; both need a reason.
      await choose(page, 'Serbest laboratuvar')
      await inScene(page, 'free-lab')
      const lab = page.locator('dialog.lab[open]'), heading = text => lab.locator('.pd-page h2', { hasText: text }).waitFor({ timeout: 60000 })
      const order = async text => {
        await lab.getByLabel('Sorun').fill(text)
        await lab.getByLabel('Sorun').press('Enter')
      }
      await page.locator('dialog.ls .ls-next').press('Enter') // Skip Can's lesson.
      await lab.locator('.ask-open').press('Enter')
      for (const [first, second, guess, stopped, reason] of [['sirke', 'karbonat', 'Köpürür', false, 'Karbonattan'], ['çamaşır suyu', 'limon suyu', 'Tehlikeli', true, 'klora dönüştürür']]) {
        await heading('Bir madde')
        await order(first)
        await heading('İkinci madde')
        await order(second)
        await heading('Önce tahmin')
        await lab.locator('.pd-options button', { hasText: guess }).press('Enter')
        if (stopped) {
          await heading('Dur!')
          await shot(page, 'danger')
          await lab.locator('.pd-row .pd-main').press('Enter')
        }
        await heading('Keşfi kanıtla')
        await lab.locator('.pd-options button', { hasText: reason }).press('Enter')
        await lab.locator('.pd-page .pd-main').press('Enter')
        await heading('Yeni keşif')
        await lab.locator('.pd-row .pd-main').press('Enter')
      }
      await shot(page, 'free')
    }
    if (path === '/dev/chem') {
      // The whole experiment with the keyboard: pour, drip, three metals, three electrons.
      const title = text => page.locator('.pd-page h2', { hasText: text }).waitFor({ timeout: 60000 })
      const ready = async () => {
        await page.locator('.pd-tag.goal:not([hidden])').waitFor()
        await page.evaluate(() => document.activeElement?.blur())
      }
      const select = async text => {
        await title(text)
        await ready()
        await page.keyboard.press('Enter')
      }
      const next = page.locator('.pd-page > .pd-main')
      // Options are shuffled: answer by the words of the right one.
      const right = text => page.locator('.pd-options button:not(:disabled)').filter({ hasText: new RegExp('^\\d' + text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) }).first().click()
      await page.mouse.move(5, 5) // A pointed object shows its own name instead of the next step.
      for (const slide of ['Görev: etiketsiz', 'Aynı aile', 'Belirteç', 'Planımız']) {
        await title(slide)
        await page.locator('.pd-row .pd-main').click()
      }
      await page.mouse.move(5, 5)
      await title('Önce tahmin')
      await page.keyboard.press('Digit3')
      for (const step of ['Yürü', 'Önlüğünü', 'Ellerini']) await select(step)
      await title('Köpürt')
      await page.keyboard.down('Enter')
      await page.waitForTimeout(1500)
      await shot(page, 'wash')
      await title('Gözlüğünü')
      await page.keyboard.up('Enter')
      for (const step of ['Gözlüğünü', 'Eldivenini']) await select(step)
      // The second walk with the keys instead of the ring.
      await title('Yürü')
      await page.waitForTimeout(1500)
      await page.keyboard.down('KeyW')
      await title('Su kabını')
      await page.keyboard.up('KeyW')
      await page.keyboard.press('Escape')
      await page.getByText('Duraklatıldı').waitFor()
      await page.keyboard.press('Escape')
      // Can explains the reason, checks it and follows spoken orders.
      await page.mouse.move(5, 5)
      await page.locator('.ask-open').click()
      const question = page.getByLabel('Sorun')
      await question.fill('Neden karbondioksit çıkmıyor?')
      await question.press('Enter')
      await page.locator('.ask-can', { hasText: 'hangi gaz' }).waitFor()
      await question.fill('hidrojen çıkar')
      await question.press('Enter')
      await page.locator('.ask-me.proved').waitFor()
      await shot(page, 'ask')
      await page.locator('.ask header button').click()
      await page.mouse.move(5, 5)
      for (const step of ['Su kabını', 'Suyu dök', 'Belirteç', 'Üç damla', 'Lityum', 'Suya bırak']) {
        await select(step)
        // Liquids: the pour and a drop on its way down.
        if (step === 'Suyu dök') await page.waitForTimeout(2400).then(() => shot(page, 'pour'))
        if (step === 'Üç damla') await page.waitForTimeout(2300).then(() => shot(page, 'drop'))
      }
      await title('Ne oldu')
      await page.keyboard.press('Digit1') // Wrong: the second try gives 8 points.
      await page.locator('.pd-options .wrong').waitFor()
      await page.locator('.hud-say', { hasText: 'Hadi tekrar dene' }).waitFor() // Can sums up the idea.
      await page.locator('dialog.ls .ls-next').click() // The topic card: "Hadi tekrar dene".
      await page.keyboard.press('Digit1') // The numbers count the answers that are left.
      await next.click()
      for (const step of ['Sodyum', 'Suya bırak']) await select(step)
      await title('Hangi gaz')
      await shot(page, 'chemistry')
      await page.keyboard.press('Digit3')
      await next.click()
      for (const step of ['Potasyum', 'Suya bırak']) await select(step)
      await page.waitForTimeout(2500)
      await shot(page, 'alkali-micro')
      await page.waitForTimeout(2500)
      await shot(page, 'potassium')
      await title('Elektronu')
      for (const name of ['Lityum', 'Sodyum', 'Potasyum']) {
        await page.locator('.pd-page', { hasText: name + ' atomunun' }).waitFor({ timeout: 60000 })
        await ready()
        await page.keyboard.down('Enter')
        await page.locator('[data-page=data]', { hasText: new RegExp(name + '\\d+ kJ') }).waitFor({ state: 'attached', timeout: 60000 })
        await page.keyboard.up('Enter')
      }
      await title('Neden')
      await right('Çekirdekten en uzakta')
      await next.click()
      // Can wants to hear it in the student's own words.
      await title('Can’ı ikna et')
      await page.locator('.cv textarea').fill('Potasyumun son elektronu çekirdekten daha uzakta, kolay kopuyor. Bu yüzden suyla daha şiddetli tepkimeye giriyor.')
      await page.getByRole('button', { name: 'Can’a anlat' }).click()
      await shot(page, 'convince')
      await page.locator('.cv').getByRole('button', { name: 'Devam' }).click()
      // The exam: YKS-style questions, options shuffled.
      await title('Sınav zamanı')
      await page.getByRole('button', { name: 'Sınava başla' }).click()
      for (const question of examOf(TESTS.alkali)) {
        await title('Sınav')
        await right(question.options[0])
        await next.click()
      }
      await title('Sınav bitti')
      await page.getByRole('button', { name: 'Devam', exact: true }).click()
      await page.locator('.pd-sheet textarea').fill('Karbonatlı bardak yeşil oldu.')
      await shot(page, 'home-test')
      await page.getByText('Gözlemimi kaydet').click()
      await page.locator('.pd-sheet h2', { hasText: /Puanın %9\d/ }).waitFor()
      await shot(page, 'chemistry-end')
      await page.getByText('Deneylere dön').click()
      await inScene(page, 'hub')
    }
    if (path === '/dev/physics') {
      // Each physics experiment opens straight at the bench.
      for (const [id, empty] of [['circuit', 'Ampermetreyi devreye tak'], ['spring', 'Kütle as, çek'], ['faraday', 'Kolu çek']]) {
        await page.evaluate(play => window.lab.bus.emit('scene:goto', { to: 'physics-lab', params: { play } }), id)
        await page.locator('dialog.lab[open]').waitFor()
        await page.waitForFunction(() => getComputedStyle(document.querySelector('.hud-fade')).opacity === '0')
await page.locator('dialog.lab[open]', { hasText: empty }).waitFor()
        await shot(page, 'physics-' + id)
        if (id === 'circuit') {
          // The notebook on the bench: a click lifts it, the note is kept, a sheet turns, and it goes back without touching the experiment.
          const lies = () => page.evaluate(() => {
            const book = window.lab.scene.getObjectByName('desk-book'), at = book.getWorldPosition(book.position.clone()).setX(book.position.x + .07).project(window.lab.camera)
            return [(at.x + 1) / 2 * innerWidth, (1 - at.y) / 2 * innerHeight]
          })
          // Through the briefing and the prediction, until the bench is in the picture and the camera rests.
          await page.waitForFunction(() => {
            document.querySelector('.pd-sheet:not([hidden]) .pd-actions button, .pd-row .pd-main, .pd-options button:not(:disabled), dialog.ls .ls-next')?.click()
            return Math.abs(window.lab.camera.position.z - .5) < .01 && document.querySelector('.pd-tasks li')
          }, null, { polling: 500 })
          await page.addStyleTag({ content: '.dev-log { display: none }' })
          const mission = await page.locator('.pd-page[data-page=mission]').innerText()
          await page.mouse.click(...await lies())
          const book = page.locator('dialog.journal[open]')
          await book.locator('.nb-side h2', { hasText: 'Notlarım' }).waitFor()
          await book.locator('.nb-side textarea').fill('Akım harcanmaz')
          await shot(page, 'notebook')
          await book.locator('.nb-turn.next').click()
          await book.locator('.nb-side h2', { hasText: 'Formüller' }).waitFor()
          await page.waitForFunction(() => !document.querySelector('.nb-sheet'))
          await book.locator('.nb-tabs button', { hasText: 'Deney kaydı' }).click()
          await book.locator('.nb-side button', { hasText: 'Deneye dön' }).click()
          await page.waitForFunction(() => window.lab.scene.getObjectByName('desk-book').position.y < .95)
          assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('labora-study')).notes.circuit), 'Akım harcanmaz')
          assert.equal(await page.locator('.pd-page[data-page=mission]').innerText(), mission)
        }
      }
      // Kolay erişim: every help on, the tablet is read aloud with a mark, and the choice is kept.
      await page.locator('.hud-ease').click()
      await page.locator('dialog.ease[open] .ease-all').click()
      await page.keyboard.press('Escape')
      await page.locator('dialog.lab[open] .ease-listen').waitFor()
      // The mark can be seen only for a moment: Can may start a line, which ends the reading on purpose, or the
      // tablet may write its page anew right then, so nothing is read. A student presses L again; so does the test.
      await page.evaluate(() => {
        window.marked = false
        new MutationObserver(() => { window.marked ||= !!document.querySelector('dialog.lab[open] .ease-now') }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] })
      })
      for (let tries = 0; !(await page.evaluate(() => window.marked)); tries++) {
        assert(tries < 4, 'L never read the tablet aloud')
        if (await page.locator('dialog.lab[open] .ease-listen[aria-pressed="true"]').count()) await page.keyboard.press('KeyL')
        await page.keyboard.press('KeyL')
        await page.waitForFunction(() => window.marked, null, { timeout: 4000 }).catch(() => {})
      }
      await shot(page, 'ease')
      if (await page.locator('dialog.lab[open] .ease-now').count()) await page.keyboard.press('KeyL')
      await page.locator('dialog.lab[open] .ease-now').waitFor({ state: 'detached' })
      assert.deepEqual(await page.evaluate(() => [JSON.parse(localStorage.getItem('labora-ease')), getComputedStyle(document.querySelector('dialog.lab[open] .pd-stars')).display]), [{ text: true, read: true, calm: true, slow: true }, 'none'])
    }
    if (path === '/dev/teacher') {
      await page.getByText('Hocayı aç: gravity').click()
      const teacher = page.locator('dialog.teacher[open]')
      await teacher.locator('.can-says').first().waitFor()
      await teacher.locator('textarea').fill('Yerçekimi ivmesi iki cisim için de aynı, kütleye bağlı değil.')
      await teacher.getByText('Gönder').click()
      await teacher.locator('.can-says').nth(1).waitFor()
      await page.waitForTimeout(800)
      await shot(page, 'teacher')
    }
    assert.deepEqual(errors, [], path)
    await page.context().close()
  }
  console.log('Browser checks passed. Screenshots: artifacts/')
} finally {
  await browser.close()
  server.kill()
}
