// "Kaldığın yerden devam et" in the two biology experiments: node src/bio/resume.test.mjs (after npm run build).
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { createServer } from 'node:net'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { quiet } from '../../scripts/quiet.mjs'
import { TESTS, examOf } from '../chem/exam.js'

const executablePath = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'].find(path => path && existsSync(path))
assert(executablePath, 'Set CHROME_PATH to a Chrome executable')
const LABS = {
  'bio-lab': {
    stages: ['Tahmin', 'Hazırla', 'Bul', 'Say', 'İlaç', 'Karşılaştır'], first: ['', 'Preparatı yerleştir', 'Profaz bul', 'Hepsini say', 'Sence ne oldu?', 'Mitoz mu, mayoz mu?'],
    rows: [['İnterfaz', '1', '–']], hypothesis: 'En uzun süreni', guess: 1, said: '“en uzun süreni” idi, kanıtladın',
    answers: ['Mitozda 8, mayozda 4']
  },
  'field-lab': {
    stages: ['Tahmin', 'Kur', 'Tanı', 'Say', 'Hesapla', 'Sorgula'], first: ['', 'Fotokapanları kur', 'Gece başlıyor', 'Türleri say', 'Çeşitlilik indeksini gör', 'Sıfır ne demek?'],
    rows: [['Ova', '1', '1', '1', '3']], hypothesis: 'Yamaç', guess: 1, said: '“Yamaç” idi, kanıtladın',
    answers: ['Bu yöntemle bu gece görülmedi; orada yaşıyor olabilir']
  }
}

const probe = createServer().listen(0)
await once(probe, 'listening')
const { port } = probe.address()
probe.close()
const server = spawn(process.execPath, [fileURLToPath(new URL('../../scripts/serve.mjs', import.meta.url))], { env: { ...process.env, PORT: port, TEACHER_API_KEY: '', TEACHER_LOCAL_MODEL: '' }, stdio: ['ignore', 'pipe', 'inherit'] })
let browser
try {
  await Promise.race([once(server.stdout, 'data'), once(server, 'exit').then(() => { throw Error('Server did not start') })])
  browser = quiet(await chromium.launch({ executablePath, args: ['--mute-audio'] }))

  /** Opens the experiment with a page in the notebook that stopped at `stage`. */
  async function open(id, stage, more = {}) {
    const { stages, rows, hypothesis, guess } = LABS[id], page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
    page.setDefaultTimeout(40000)
    page.on('pageerror', error => { throw error })
    const saved = { title: id, stages, stage, score: 17, possible: 30, mark: { score: 10, possible: 20 }, seconds: 65, rows: stage > 2 ? rows : [], learned: ['x'], wrong: 2, done: false, hypothesis, guess, date: 1, ...more }
    await page.addInitScript(([id, saved]) => { if (!localStorage.getItem('labora-journal')) localStorage.setItem('labora-journal', JSON.stringify({ [id]: saved })) }, [id, saved])
    await page.goto(`http://localhost:${port}/dev/hub`)
    await page.waitForFunction(() => window.lab)
    await page.evaluate(id => window.lab.bus.emit('scene:goto', { to: id }), id)
    await page.waitForFunction(id => document.body.dataset.scene === id, id)
    return { page, entry: () => page.evaluate(id => JSON.parse(localStorage.getItem('labora-journal'))[id], id) }
  }
  const press = (page, text) => page.locator('.pd-page[data-page=mission] button', { hasText: text }).click()
  const title = (page, text) => page.locator('.pd-page[data-page=mission] h2', { hasText: text }).waitFor()

  async function check(id) {
    const lab = LABS[id]
    for (let stage = 1; stage < 6; stage++) {
      const { page, entry } = await open(id, stage)
      await title(page, 'Tekrar hoş geldin')
      await press(page, 'Kaldığın yerden devam et')
      await title(page, lab.first[stage])
      assert.equal(await page.locator('.pd-bar li.now').count(), 1)
      assert.equal(await page.locator('.pd-bar li').nth(stage).getAttribute('class'), 'now', `${id} step ${stage}`)
      const now = await entry()
      assert.deepEqual([now.stage, now.score, now.possible, now.hypothesis], [stage, 10, 20, lab.hypothesis]) // The points at the door of the step.
      if (process.env.SHOTS) {
        await page.waitForTimeout(2500)
        await page.screenshot({ path: `${process.env.SHOTS}/${id}-${stage}.png` })
      }
      if (stage === 3) {
        await page.locator('.pd-row button', { hasText: 'Saydım' }).waitFor()
        const names = (await entry()).rows.map(([name]) => name)
        assert.equal(new Set(names).size, names.length, 'A counted row must replace the saved one')
      }
      if (id === 'bio-lab' && stage === 4) {
        await press(page, 'Metafazda')
        await title(page, 'İlaçlı kökü yerleştir')
        const kept = await entry()
        assert.deepEqual([kept.drugGuess, kept.hypothesis], [1, lab.hypothesis])
      }
      if (stage === 5) {
        await press(page, lab.answers[0])
        await press(page, 'Devam ·')
        await press(page, id === 'bio-lab' ? /^Devam$/ : 'Gördüm')
        // The past ÖSYM question of the experiment comes before the home test.
        await title(page, 'Sınav zamanı')
        await press(page, 'Sınava başla')
        for (const question of examOf(TESTS[id === 'bio-lab' ? 'division' : 'biodiversity'])) {
          await page.locator('.pd-options button:not(:disabled)', { hasText: question.options[0] }).first().click()
          await page.locator('.pd-page > .pd-main').click()
        }
        await title(page, 'Sınav bitti')
        await page.getByRole('button', { name: 'Devam', exact: true }).click()
        await page.locator('.pd-sheet button', { hasText: 'Sonra deneyeceğim' }).click()
        await page.locator('.pd-sheet h2', { hasText: 'Puanın' }).waitFor()
        assert.match(await page.locator('.pd-sheet').innerText(), new RegExp(lab.said))
        assert.equal((await entry()).done, true)
      }
      await page.close()
    }
    // From the beginning, an old page without a guess, and a finished page.
    const again = await open(id, 3)
    await press(again.page, 'Baştan başla')
    await title(again.page, 'Görev:')
    await again.page.close()
    const finished = await open(id, 6, { done: true })
    await title(finished.page, 'Görev:')
    await finished.page.close()
    console.log(id, 'goes on from every step')
  }
  await Promise.all(Object.keys(LABS).map(check))
} finally {
  await browser?.close()
  server.kill()
}
