// Takes the screenshots of the entrance page from the real app: node scripts/shots.mjs (after npm run build).
import { execFileSync, spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { chromium } from 'playwright-core'
import { quiet } from './quiet.mjs'
import { root } from './pages.mjs'

const executablePath = [process.env.CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'].find(path => path && existsSync(path))
const port = 4198, url = 'http://localhost:' + port
const server = spawn(process.execPath, [root + 'scripts/serve.mjs'], { env: { ...process.env, PORT: port, TEACHER_API_KEY: '', TEACHER_LOCAL_MODEL: '' }, stdio: ['ignore', 'pipe', 'inherit'] })
await new Promise(resolve => server.stdout.once('data', resolve))
const browser = quiet(await chromium.launch({ executablePath }))

async function open(path, scene) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  await page.goto(url + path)
  await page.addStyleTag({ content: '.dev-log { display: none !important }' })
  await page.waitForFunction(() => window.lab)
  await page.evaluate(scene => {
    window.lab.store.set({ name: 'Elif' })
    window.lab.bus.emit('scene:goto', { to: scene })
  }, scene)
  await page.waitForFunction(scene => document.body.dataset.scene === scene, scene)
  const skip = page.locator('dialog.fm .fm-skip')
  if (await skip.waitFor({ timeout: 4000 }).then(() => true, () => false)) await skip.click() // The story film.
  return page
}
/** Saves a WebP for the entrance next to the other images. */
async function shot(page, name) {
  const png = root + `artifacts/${name}.png`
  await page.screenshot({ path: png })
  execFileSync('cwebp', ['-quiet', '-q', '82', '-resize', '1280', '0', png, '-o', root + `src/assets/${name}.webp`])
  console.log('saved', name)
}

try {
  if (process.argv[2] === 'opening') {
    // The first seconds of the two space experiments: node scripts/shots.mjs opening
    for (const [path, scene] of [['/dev/hub', 'orbit-lab'], ['/dev/world', 'world-lab']]) {
      const page = await open(path, scene)
      await page.waitForTimeout(1600)
      await page.screenshot({ path: root + `artifacts/opening-${scene}-1.png` })
      await page.waitForTimeout(3200)
      await page.screenshot({ path: root + `artifacts/opening-${scene}-mid.png` })
      await page.waitForTimeout(5000)
      await page.screenshot({ path: root + `artifacts/opening-${scene}-2.png` })
      await page.close()
    }
    console.log('saved opening')
  } else if (process.argv[2] === 'covers') {
    // Catalog covers from inside the labs: node scripts/shots.mjs covers
    for (const scene of ['bio-lab', 'field-lab']) {
      const page = await open('/dev/hub', scene)
      await page.waitForTimeout(9000)
      await page.addStyleTag({ content: 'dialog.lab, .hud, .ask-open, .hud-say { visibility: hidden !important }' })
      await page.waitForTimeout(400)
      await page.screenshot({ path: root + `artifacts/cover-${scene}.png` })
      await page.close()
    }
    console.log('saved covers')
  } else if (process.argv[2] === 'lesson') {
    const page = await open('/dev/hub', 'orbit-lab')
    await page.locator('dialog.lab[open]').getByRole('button', { name: 'Göreve başla' }).click()
    await page.locator('dialog.ls').waitFor()
    await page.waitForTimeout(4000)
    await page.screenshot({ path: root + 'artifacts/lesson.png' })
    console.log('saved lesson')
  } else if (process.argv[2] === 'entrance') {
    // Only the entrance, the whole page: node scripts/shots.mjs entrance
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    await page.goto(url + '/')
    await page.locator('.land-hero').waitFor()
    await page.waitForTimeout(3000)
    await page.screenshot({ path: root + 'artifacts/entrance.png', fullPage: true })
    console.log('saved entrance')
  } else {
  // Orbit: the big Earth and the tablet asking why after a perfect circle.
  let page = await open('/dev/hub', 'orbit-lab')
  let pad = page.locator('dialog.lab[open]')
  const press = name => pad.getByRole('button', { name }).click()
  await press('Göreve başla')
  await page.locator('dialog.ls .ls-next').click()
  await press('Var, yerdekine yakın')
  await press('Konsola geç')
  await press('Hazırım')
  await page.locator('.og-aim:not([hidden])').waitFor()
  await page.evaluate(() => { const input = document.querySelector('.og-aim input'); input.value = 7.7; input.oninput() })
  await page.locator('.og-aim button').press('Enter')
  await pad.getByRole('button', { name: /Hâlâ düşüyor/ }).waitFor({ timeout: 30000 })
  await page.waitForTimeout(1500)
  await shot(page, 'land-orbit')
  await page.close()

  // Free laboratory: foam and the reason, a question to Can, then Can stops a dangerous pair.
  page = await open('/dev/hub', 'free-lab')
  pad = page.locator('dialog.lab[open]')
  const heading = text => pad.locator('.pd-page h2', { hasText: text }).waitFor({ timeout: 60000 })
  const order = async text => {
    await pad.getByLabel('Sorun').fill(text)
    await pad.getByLabel('Sorun').press('Enter')
  }
  await page.locator('dialog.ls .ls-next').click()
  await pad.locator('.ask-open').press('Enter')
  await heading('Bir madde')
  await order('sirke')
  await heading('İkinci madde')
  await order('karbonat')
  await heading('Önce tahmin')
  await pad.locator('.pd-options button', { hasText: 'Köpürür' }).press('Enter')
  await heading('Keşfi kanıtla')
  await page.waitForTimeout(600)
  await shot(page, 'land-why')
  await order('Neden köpürdü?')
  await page.waitForTimeout(3500)
  await shot(page, 'land-chat')
  await pad.locator('.pd-options button', { hasText: 'Karbonattan' }).press('Enter')
  await pad.locator('.pd-page .pd-main').press('Enter')
  await heading('Yeni keşif')
  await pad.locator('.pd-row .pd-main').press('Enter')
  await heading('Bir madde')
  await order('çamaşır suyu')
  await heading('İkinci madde')
  await order('limon suyu')
  await heading('Önce tahmin')
  await pad.locator('.pd-options button', { hasText: 'Köpürür' }).press('Enter')
  await heading('Dur!')
  await page.waitForTimeout(800)
  await shot(page, 'land-danger')
  await page.close()

  // Planet: Venus with its thick air.
  page = await open('/dev/world', 'world-lab')
  pad = page.locator('dialog.lab[open]')
  await press('Göreve başla')
  await page.locator('dialog.ls .ls-next').click()
  await pad.locator('.pd-options button').nth(1).click()
  await page.evaluate(() => {
    const move = (key, value) => { const input = document.querySelector(`.wd-sliders input[data-key="${key}"]`); input.value = value; input.dispatchEvent(new Event('input', { bubbles: true })) }
    move('d', .72)
    move('sera', 505)
    move('water', 0)
  })
  await page.waitForTimeout(3000)
  await shot(page, 'land-venus')
  }
} finally {
  await browser.close()
  server.kill()
}
