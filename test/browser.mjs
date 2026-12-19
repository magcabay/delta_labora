// Plays the offline file and the dev pages in Chrome with real key presses.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'
import { root } from '../scripts/pages.mjs'

const executablePath = [process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome'].find(path => path && existsSync(path))
assert(executablePath, 'Set CHROME_PATH to a Chrome executable')
const out = root + 'artifacts/', port = 4199, url = 'http://localhost:' + port
mkdirSync(out, { recursive: true })
const server = spawn(process.execPath, [root + 'scripts/serve.mjs'], { env: { ...process.env, PORT: port }, stdio: ['ignore', 'pipe', 'inherit'] })
const browser = await chromium.launch({ executablePath })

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
async function enterName(page) {
  await page.getByLabel('Adın').fill('Elif')
  await page.keyboard.press('Enter')
  await page.locator('.hud-say', { hasText: 'Hoş geldin Elif' }).waitFor()
}
const shot = (page, name) => page.screenshot({ path: out + name + '.png' })
async function walkTo(page, key, label, sideways, sideTime = 900) {
  if (sideways) await page.keyboard.press(sideways, { delay: sideTime })
  await page.keyboard.down(key)
  await page.locator('.hud-prompt:not([hidden])', { hasText: label }).waitFor()
  await page.keyboard.up(key)
}

/** Walks to the screens of the hall; the choice opens by itself. */
const pick = async page => {
  await page.keyboard.down('KeyW')
  await page.locator('dialog.picker[open]').waitFor()
  await page.keyboard.up('KeyW')
  await page.waitForTimeout(900)
}

try {
  await new Promise((resolve, reject) => {
    server.stdout.once('data', resolve)
    server.once('exit', () => reject(Error('Server did not start')))
  })

  const game = await open(pathToFileURL(root + 'dist/index.html').href, true)
  await inScene(game.page, 'hub')
  await shot(game.page, 'welcome')
  await enterName(game.page)
  await game.page.waitForTimeout(700)
  await shot(game.page, 'intro')
  await game.page.waitForTimeout(5000)
  await shot(game.page, 'hub')
  // The name can be changed later from the name in the top bar.
  await game.page.evaluate(() => document.exitPointerLock())
  await game.page.locator('.hud-name').click()
  await game.page.locator('dialog.profile[open]').waitFor()
  await game.page.waitForTimeout(1700)
  await shot(game.page, 'profile')
  await game.page.getByLabel('Adın').fill('Elif Ada')
  await game.page.getByText('Kaydet').click()
  await game.page.locator('.hud-name', { hasText: 'Elif Ada' }).waitFor()
  await game.page.evaluate(() => document.activeElement?.blur())
  // Walk to the screens and choose: washing and dressing come by themselves before the first laboratory.
  const { page: player } = game
  await pick(player)
  await shot(player, 'picker')
  await player.getByText('Fizik salonunu gez').click()
  await player.locator('.hud-say', { hasText: 'Gerçekte en az' }).waitFor()
  await player.waitForTimeout(1200)
  await shot(player, 'wash')
  await player.locator('.hud-say', { hasText: 'Önlük tenini' }).waitFor()
  await player.waitForTimeout(1500)
  await shot(player, 'gear')
  await game.page.locator('.hud-fade.on').waitFor()
  await game.page.waitForTimeout(800)
  await shot(game.page, 'warp')
  await inScene(game.page, 'physics-lab')
  await shot(game.page, 'physics')
  // One invalid pixel in a shader spreads over the whole picture through the bloom.
  const blank = () => player.evaluate(() => new Promise(resolve => requestAnimationFrame(() => {
    const probe = document.createElement('canvas').getContext('2d')
    probe.drawImage(document.getElementById('view'), 0, 0, 16, 9)
    const data = probe.getImageData(0, 0, 16, 9).data
    resolve(data.every((value, i) => value === data[i % 4]))
  })))
  for (let i = 0; i < 6; i++) {
    assert.equal(await blank(), false, 'The picture is empty on arrival')
    if (i === 1) await shot(player, 'arrival')
    await player.waitForTimeout(250)
  }
  // Gravity: measure on Earth, travel to Mars and measure again.
  await player.keyboard.press('KeyA', { delay: 1000 })
  await player.keyboard.down('KeyW')
  const lab = player.locator('dialog.lab-panel[open]')
  await lab.waitFor()
  await player.keyboard.up('KeyW')
  await player.keyboard.press('Space')
  await lab.locator('tr.earth', { hasText: '9,79' }).waitFor()
  await shot(player, 'gravity')
  await lab.getByText("Mars'a Işınlan").click()
  await player.locator('.hud-title', { hasText: 'Mars' }).waitFor()
  await player.waitForFunction(() => getComputedStyle(document.querySelector('.hud-fade')).opacity === '0')
  await lab.getByText('Topu Bırak').or(lab.getByText('Tekrar Bırak')).click()
  await lab.locator('tr.mars', { hasText: '3,70' }).waitFor()
  await shot(player, 'mars')
  await lab.getByText('Deneyden Çık').click()
  await player.keyboard.press('KeyH') // Straight home, even from Mars.
  await inScene(player, 'hub')
  await shot(player, 'home')
  await game.page.evaluate(() => document.exitPointerLock())
  await game.page.getByText('Hakkında').first().click()
  await game.page.locator('dialog.about[open]').waitFor()
  await shot(game.page, 'about')
  const offlineErrors = game.errors.filter(text => !/api\/teacher|ERR_|CORS/.test(text))
  assert.deepEqual(offlineErrors, [])
  await game.page.context().close()

  for (const [path, scene] of [['/', 'hub'], ['/dev/hub', 'hub'], ['/dev/physics', 'physics-lab'], ['/dev/chem', 'chem-lab'], ['/dev/teacher', 'hub'], ['/dev/lesson', 'physics-lab']]) {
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
      await enterName(page)
      await page.waitForTimeout(5200)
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
      // A choice on the screens leads straight into the experiment, without safety gear in space.
      await page.waitForTimeout(500)
      await pick(page)
      await page.locator('.picker-done').waitFor() // Gravity was finished above.
      await page.keyboard.press('Digit2')
      await inScene(page, 'planet-lab')
      await page.locator('.orbit .tg-card:not([hidden])').waitFor()
      await page.keyboard.press('Space')
      await page.locator('.og-aim:not([hidden])').waitFor()
      await page.evaluate(() => { const input = document.querySelector('.og-aim input'); input.value = 7.7; input.oninput() })
      await page.keyboard.press('Space')
      await page.locator('.og-guess:not([hidden])').waitFor() // A circle wins two rounds at once.
      await shot(page, 'orbit')
      await page.keyboard.press('KeyH')
      await inScene(page, 'hub')
    }
    if (path === '/dev/chem') {
      // The whole experiment with the keyboard: pour, drip, three metals, three electrons.
      const title = text => page.locator('.lp-page h2', { hasText: text }).waitFor({ timeout: 60000 })
      const ready = async () => {
        await page.locator('.lp-tag.goal:not([hidden])').waitFor()
        await page.evaluate(() => document.activeElement?.blur())
      }
      const select = async text => {
        await title(text)
        await ready()
        await page.keyboard.press('Enter')
      }
      const next = page.locator('.lp-page > .lp-main')
      await page.locator('.lp-sheet .lp-main').click()
      await page.keyboard.press('Digit3')
      await title('Kabı suyla')
      await page.keyboard.press('Escape')
      await page.getByText('Duraklatıldı').waitFor()
      await page.keyboard.press('Escape')
      for (const step of ['Kabı suyla', 'Suyu dök', 'Belirteç', 'Üç damla', 'Lityum', 'Suya bırak']) await select(step)
      await title('Ne oldu')
      await page.keyboard.press('Digit1') // Wrong: the second try gives 8 points.
      await page.locator('.lp-options .wrong').waitFor()
      await page.keyboard.press('Digit1') // The numbers count the answers that are left.
      await next.click()
      for (const step of ['Sodyum', 'Suya bırak']) await select(step)
      await title('Hangi gaz')
      await shot(page, 'chemistry')
      await page.keyboard.press('Digit3')
      await next.click()
      for (const step of ['Potasyum', 'Suya bırak']) await select(step)
      await page.waitForTimeout(2500)
      await shot(page, 'potassium')
      await title('Elektronu')
      for (const name of ['Lityum', 'Sodyum', 'Potasyum']) {
        await page.locator('.lp-page', { hasText: name + ' atomunun' }).waitFor({ timeout: 60000 })
        await ready()
        await page.keyboard.down('Enter')
        await page.locator('[data-page=data]', { hasText: new RegExp(name + '\\d+ kJ') }).waitFor({ state: 'attached', timeout: 60000 })
        await page.keyboard.up('Enter')
      }
      await title('Neden')
      await page.keyboard.press('Digit1')
      await next.click()
      await page.locator('.lp-sheet h2', { hasText: 'Puanın %93' }).waitFor()
      await shot(page, 'chemistry-end')
      await page.getByText('Ana salona dön').click()
      await inScene(page, 'hub')
    }
    if (path === '/dev/physics') {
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
