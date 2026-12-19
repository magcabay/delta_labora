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
const shot = (page, name) => page.screenshot({ path: out + name + '.png' })
async function walkTo(page, key, label, sideways) {
  if (sideways) await page.keyboard.press(sideways, { delay: 1150 })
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
  await game.page.waitForTimeout(900)
  await shot(game.page, 'hub')
  await walkTo(game.page, 'KeyW', 'Fizik', 'KeyA')
  await shot(game.page, 'portal')
  await game.page.keyboard.press('KeyE')
  await game.page.waitForTimeout(800)
  await shot(game.page, 'warp')
  await inScene(game.page, 'physics-lab')
  await shot(game.page, 'physics')
  await walkTo(game.page, 'KeyW', 'Yerçekimi', 'KeyA')
  await game.page.keyboard.press('KeyE')
  await game.page.locator('dialog.teacher[open]').waitFor()
  await game.page.getByText('Bağlantıyı dene').click()
  await game.page.getByText('Hocaya ulaşılamadı').waitFor()
  await shot(game.page, 'teacher')
  await game.page.keyboard.press('Escape')
  await walkTo(game.page, 'KeyS', 'Ana laboratuvara', 'KeyD')
  await game.page.keyboard.press('KeyE')
  await inScene(game.page, 'hub')
  await game.page.getByText('Hakkında').first().click()
  await game.page.locator('dialog.about[open]').waitFor()
  await shot(game.page, 'about')
  const offlineErrors = game.errors.filter(text => !/api\/teacher|ERR_|CORS/.test(text))
  assert.deepEqual(offlineErrors, [])
  await game.page.context().close()

  for (const [path, scene] of [['/', 'hub'], ['/dev/hub', 'hub'], ['/dev/physics', 'physics-lab'], ['/dev/teacher', 'hub']]) {
    const { page, errors } = await open(url + path)
    await inScene(page, scene)
    if (path === '/dev/hub') {
      await page.evaluate(() => window.lab.bus.emit('scene:goto', { to: 'planet-lab' }))
      await inScene(page, 'planet-lab')
      const height = () => page.evaluate(() => window.lab.camera.position.y)
      const before = await height()
      await page.keyboard.press('Space', { delay: 900 })
      await page.waitForTimeout(600)
      assert(await height() > before + 1, 'Thrust should lift the weightless student')
      await shot(page, 'planets')
    }
    if (path === '/dev/teacher') {
      await page.getByText('Hocayı aç: gravity').click()
      await page.getByText('Bağlantıyı dene').click()
      await page.getByText('Bağlantı çalışıyor').waitFor()
    }
    assert.deepEqual(errors, [], path)
    await page.context().close()
  }
  console.log('Browser checks passed. Screenshots: artifacts/')
} finally {
  await browser.close()
  server.kill()
}
