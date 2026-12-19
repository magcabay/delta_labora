import { TESTS } from '../src/chem/exam.js'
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
const out = root + 'artifacts/', port = 4199, url = 'http://localhost:' + port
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
async function walkTo(page, key, label, sideways, sideTime = 900) {
  if (sideways) await page.keyboard.press(sideways, { delay: sideTime })
  await page.keyboard.down(key)
  await page.locator('.hud-prompt:not([hidden])', { hasText: label }).waitFor()
  await page.keyboard.up(key)
}

try {
  await new Promise((resolve, reject) => {
    server.stdout.once('data', resolve)
    server.once('exit', () => reject(Error('Server did not start')))
  })

  const game = await open(pathToFileURL(root + 'dist/index.html').href, true)
  await inScene(game.page, 'hub')
  const { page: player } = game
  await player.waitForTimeout(2500)
  await shot(player, 'hub')
  // First the introduction, then the name: no name, no experiments.
  await player.locator('.cat-start').first().click()
  await player.getByLabel('Adın').press('Enter')
  assert.equal(await player.locator('.cat-card:visible').count(), 0)
  await player.getByLabel('Adın').fill('Elif')
  await player.getByLabel('Adın').press('Enter')
  await player.getByRole('button', { name: 'Kimya', exact: true }).click()
  assert.equal(await player.locator('.cat-card:visible').count(), 1)
  await player.locator('.cat-card').first().click()
  await player.locator('.cat-back').click()
  await player.getByRole('button', { name: 'Tümü', exact: true }).click()
  await choose(player, 'Suya atılan')
  await player.locator('.hud-fade.on').waitFor()
  await inScene(player, 'chem-lab')
  await player.locator('dialog.fm .fm-skip').click() // Skip the story film.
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
  // The name can be changed later from the name in the top bar.
  await player.locator('.hud-name').click()
  await player.locator('dialog.profile[open]').waitFor()
  await player.locator('dialog.profile').getByLabel('Adın').fill('Elif Ada')
  await player.getByText('Kaydet').click()
  await player.locator('.hud-name', { hasText: 'Elif Ada' }).waitFor()
  await game.page.evaluate(() => document.exitPointerLock())
  await game.page.getByText('Hakkında').first().click()
  await game.page.locator('dialog.about[open]').waitFor()
  await shot(game.page, 'about')
  const offlineErrors = game.errors.filter(text => !/api\/teacher|ERR_|CORS/.test(text))
  assert.deepEqual(offlineErrors, [])
  await game.page.context().close()

  for (const [path, scene] of [['/', 'hub'], ['/dev/hub', 'hub'], ['/dev/physics', 'physics-lab'], ['/dev/chem', 'chem-lab'], ['/dev/teacher', 'hub'], ['/dev/lesson', 'physics-lab']].filter(([path]) => !process.env.ONLY || process.env.ONLY.split(',').includes(path))) {
    // ONLY=/dev/chem,/dev/hub node test/browser.mjs plays just those pages.
    const { page, errors } = await open(url + path)
    await inScene(page, scene)
    if (path === '/dev/lesson') {
      await page.locator('.hud-say', { hasText: 'demir topu' }).waitFor()
      await page.waitForTimeout(5000)
      await walkTo(page, 'KeyD', 'Demir topu al', 'KeyW', 850)
      await page.waitForTimeout(1300)
      await shot(page, 'carry')
      await walkTo(page, 'KeyA', 'Masaya bırak')
      await page.locator('.hud-say', { hasText: 'tüyü getir' }).waitFor()
      await page.waitForTimeout(700)
      await shot(page, 'placed')
    }
    if (path === '/dev/hub') {
      await page.evaluate(() => {
        window.lab.bus.emit('experiment:done', { experimentId: 'gravity' })
        window.lab.bus.emit('card:unlocked', { cardId: 'test' })
      })
      await page.locator('dialog.challenge[open]').waitFor()
      await shot(page, 'challenge')
      await page.getByText('Uzayda itmeyi').click()
      await inScene(page, 'planet-lab')
      const height = () => page.evaluate(() => window.lab.camera.position.y)
      const before = await height()
      await page.keyboard.press('Space', { delay: 900 })
      await page.waitForTimeout(600)
      assert(await height() > before + 1, 'Thrust should lift the weightless student')
      // Inertia: without thrust the speed stays the same; X brakes.
      const speed = () => page.evaluate(() => parseFloat(document.querySelector('.hud-speed strong').textContent.slice(4).replace(',', '.')))
      await page.keyboard.press('KeyX', { delay: 1500 })
      await page.keyboard.press('KeyW', { delay: 500 })
      await page.waitForTimeout(200)
      const first = await speed()
      await page.waitForTimeout(500)
      assert(first > .5 && Math.abs(await speed() - first) < .05, 'Speed should stay the same without thrust')
      await shot(page, 'planets')
      await page.keyboard.press('KeyX', { delay: 2000 })
      assert(await speed() < .3, 'X should brake')
      await page.keyboard.press('KeyH') // The way home works from everywhere.
      await inScene(page, 'hub')
      // The catalog leads straight into the experiment and remembers what is finished.
      await page.evaluate(() => window.lab.bus.emit('experiment:done', { experimentId: 'orbit' }))
      await page.locator('.cat-done:not([hidden])').waitFor({ state: 'attached' }) // The list waits behind the introduction.
      await choose(page, 'Uyduyu')
      await inScene(page, 'orbit-lab')
      // Story, prediction, the hologram, then the big Earth; the tablet asks why after the shot.
      const pad = page.locator('dialog.lab[open]'), press = name => pad.getByRole('button', { name }).click()
      await page.locator('dialog.fm .fm-skip').click() // Skip the story film.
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
      await title('Neden böyle')
      await page.keyboard.press('Digit1')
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
      await title('Neden batmadı')
      await right('Yoğunluğu sudan az')
      await next.click()
      for (const step of ['Sodyum', 'Suya bırak']) await select(step)
      await title('Hangi gaz')
      await shot(page, 'chemistry')
      await page.keyboard.press('Digit3')
      await next.click()
      await title('Nasıl kaydı')
      await right('Çıkan gaz onu itti')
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
      for (const question of TESTS.alkali) {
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
      // Gravity: measure on Earth, travel to Mars and measure again.
      await page.keyboard.press('KeyA', { delay: 1000 })
      await page.keyboard.down('KeyW')
      const lab = page.locator('dialog.lab-panel[open]')
      await lab.waitFor()
      await page.keyboard.up('KeyW')
      await page.keyboard.press('Space')
      await lab.locator('tr.earth', { hasText: '9,79' }).waitFor()
      await lab.getByText("Mars'a Işınlan").click()
      await page.locator('.hud-title', { hasText: 'Mars' }).waitFor()
      await page.waitForFunction(() => getComputedStyle(document.querySelector('.hud-fade')).opacity === '0')
      await lab.getByText('Topu Bırak').or(lab.getByText('Tekrar Bırak')).click()
      await lab.locator('tr.mars', { hasText: '3,70' }).waitFor()
      await shot(page, 'mars')
      await page.reload() // The challenge below starts from the door.
      await inScene(page, scene)
      // Can's challenge: the mark that hits on Earth misses on Mars.
      await page.keyboard.down('KeyW')
      await page.keyboard.down('KeyA')
      await page.locator('.hud-prompt:not([hidden])', { hasText: "Can'a karşı" }).waitFor()
      await page.keyboard.up('KeyW')
      await page.keyboard.up('KeyA')
      await page.keyboard.press('KeyE')
      const card = page.locator('.tg-card:not([hidden])')
      const play = async (metres, name) => {
        await card.waitFor()
        await page.keyboard.press('Space')
        await page.evaluate(metres => new Promise(resolve => {
          const watch = () => {
            const left = parseFloat(document.querySelector('.tg-aim strong').textContent.replace(',', '.'))
            if (document.querySelector('.tg-aim').hidden || left > metres) return requestAnimationFrame(watch)
            window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }))
            resolve()
          }
          watch()
        }), metres)
        await card.waitFor()
        await shot(page, name)
      }
      await play(2.9, 'target-earth')
      await card.getByText('Tam isabet').waitFor()
      await page.keyboard.press('Space')
      await card.getByText("Şimdi Mars'tayız").waitFor()
      await play(2.9, 'target-mars')
      await card.getByText('Iska').waitFor()
      await page.keyboard.press('Escape')
      await page.locator('.hud-title', { hasText: 'Fizik' }).waitFor()
      await page.keyboard.press('Space') // Walking works again.
      // Mouse look and a held key must survive a teleport.
      for (let i = 0; i < 8 && !await page.evaluate(() => document.pointerLockElement); i++) {
        await page.mouse.click(400, 500) // Chrome sometimes refuses the first request.
        await page.waitForTimeout(800)
      }
      assert(await page.evaluate(() => document.pointerLockElement !== null), 'The scene should capture the mouse')
      await page.keyboard.down('KeyW')
      await page.evaluate(() => window.lab.bus.emit('scene:goto', { to: 'bio-lab' }))
      await inScene(page, 'bio-lab')
      const z = await page.evaluate(() => window.lab.camera.position.z)
      await page.waitForTimeout(500)
      assert(await page.evaluate(() => window.lab.camera.position.z) < z - .5, 'Held key was lost')
      assert(await page.evaluate(() => document.pointerLockElement !== null), 'Mouse look was lost')
      await page.keyboard.up('KeyW')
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
