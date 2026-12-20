// "Kaldığın yerden devam et" in the three biology experiments: node src/bio/resume.test.mjs (after npm run build).
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { createServer } from 'node:net'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { quiet } from '../../scripts/quiet.mjs'
import { TESTS, examOf } from '../chem/exam.js'
import { STUDY } from '../chem/study-data.js'
import { EXAM } from './exam.js'

const executablePath = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'].find(path => path && existsSync(path))
assert(executablePath, 'Set CHROME_PATH to a Chrome executable')
const LABS = {
  'bio-lab': {
    topic: 'division',
    stages: ['Tahmin', 'Hazırla', 'Bul', 'Say', 'İlaç', 'Karşılaştır'], first: ['', 'Preparatı yerleştir', 'Profaz bul', 'Hepsini say', 'Sence ne oldu?', 'Mitoz mu, mayoz mu?'],
    rows: [['İnterfaz', '1', '–']], hypothesis: 'En uzun süreni', guess: 1, said: '“en uzun süreni” idi, kanıtladın',
    answers: ['Mitozda 8, mayozda 4']
  },
  'field-lab': {
    topic: 'biodiversity',
    stages: ['Tahmin', 'Kur', 'Tanı', 'Say', 'Hesapla', 'Sorgula'], first: ['', 'Fotokapanları kur', 'Gece başlıyor', 'Türleri say', 'Çeşitlilik indeksini gör', 'Sıfır ne demek?'],
    rows: [['Ova', '1', '1', '1', '3']], hypothesis: 'Yamaç', guess: 1, said: '“Yamaç” idi, kanıtladın',
    answers: ['Bu yöntemle bu gece görülmedi; orada yaşıyor olabilir']
  },
  'plant-lab': {
    topic: 'photosynthesis',
    stages: ['Tahmin', 'Kur', 'Ölç', 'Neden', 'Karbonat', 'Karanlık', 'Sınav'], first: ['', 'Düzeneği kur', 'Yaklaştır ve say', 'Artış neden durdu?', 'Önce tahmin et', 'Karanlıkta ne olur?', 'Sınav zamanı'],
    rows: [['40 cm', '1×', '8', '–']], hypothesis: 'Artar, bir yerde durur', guess: 1, said: '“Artar, bir yerde durur” idi, kanıtladın', answers: []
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

  /** Answers with the option that stands first in the list, the right one. */
  async function answer(page, text) {
    await press(page, text)
    await press(page, 'Devam ·')
  }
  /** The whole exam, then "Evde dene" and the last sheet. */
  async function finish(page, entry, { topic, said }) {
    const questions = examOf([...EXAM[topic], ...TESTS[topic] ?? []])
    await press(page, 'Sınava başla')
    for (const [i, { options }] of questions.entries()) {
      await title(page, `Sınav ${i + 1}/${questions.length}`)
      await answer(page, options[0])
    }
    await title(page, `Sınav bitti: ${questions.length}/${questions.length}`)
    await press(page, /^Devam$/)
    await page.locator('.pd-sheet button', { hasText: 'Sonra deneyeceğim' }).click()
    await page.locator('.pd-sheet h2', { hasText: 'Puanın' }).waitFor()
    assert.match(await page.locator('.pd-sheet').innerText(), new RegExp(said))
    // Without data of its own the button would open nothing.
    const id = await page.evaluate(() => document.body.dataset.scene)
    assert.equal(await page.locator('.pd-sheet button', { hasText: 'Formüller ve test' }).count(), STUDY[id] ? 1 : 0, id)
    const { done, exam } = await entry()
    assert.deepEqual([done, exam], [true, `${questions.length}/${questions.length}`])
  }
  /** The water plant from the second step to the end, with the keyboard for the things on the bench. */
  async function playPlant(page) {
    const take = async text => {
      // Every task stands in the list from the start; the thing can be taken only when its line is the next one.
      await page.waitForFunction(text => document.querySelector('.pd-tasks li:not(.done)')?.textContent.includes(text), text)
      await page.locator('.pd-tag:visible').waitFor().catch(() => {})
      await page.evaluate(() => document.activeElement?.blur())
      await page.keyboard.press('ArrowRight')
      await page.keyboard.press('Enter')
    }
    const count = async at => {
      const slider = page.locator('.leaf input:not(:disabled)')
      await slider.waitFor()
      await slider.evaluate((input, at) => { input.value = at; input.dispatchEvent(new Event('input')) }, at)
      await press(page, '1 dakika say')
    }
    await page.locator('.pd-howto', { hasText: 'Ok tuşları ve Enter' }).waitFor()
    await take('Su bitkisini')
    await page.locator('.pd-howto').waitFor({ state: 'detached' })
    await take('Lambayı yak')
    await answer(page, 'Oksijen')
    for (let at = 0; at < 5; at++) await count(at)
    await press(page, 'Grafiğe baktım')
    await answer(page, 'Işık yetti')
    await press(page, 'Kabarcık artar')
    await take('Karbonatı')
    await title(page, 'Yeniden say')
    await count(4)
    await count(0)
    await answer(page, 'Yakında karbondioksit')
    await take('Lambayı söndür')
    await answer(page, 'Fotosentez durur')
  }

  async function check(id) {
    const lab = LABS[id]
    for (let stage = 1; stage < lab.stages.length; stage++) {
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
      // Nobody clicks for 20 seconds: Can says what to do.
      const plain = { 'bio-lab': [2, 'çerçeve içine aldığım hücre'], 'plant-lab': [5, 'Cetvelin üstündeki lambaya tıkla'], 'field-lab': [1, 'bölgesine tıkla'] }[id]
      if (stage === plain[0]) await page.locator('.hud-say', { hasText: plain[1] }).waitFor()
      if (id === 'field-lab' && stage === 3) for (const region of ['Ova', 'Yamaç', 'Orman']) {
        // Nothing was clicked: the missing species light up, then the trap gives them.
        await title(page, 'Türleri say: ' + region)
        await press(page, 'Başka tür yok')
        await page.locator('.eye-note', { hasText: 'Bir tür daha var' }).waitFor()
        if (region === 'Orman') {
          await page.keyboard.press('ArrowRight')
          await page.keyboard.press('Enter')
          await page.locator('.eye-note', { hasText: 'Tombik: kapanın kaydında 10 tane' }).waitFor()
        }
        await press(page, 'Başka tür yok')
      }
      if (id === 'bio-lab' && stage === 3) {
        await page.locator('.eye-sort button', { hasText: 'Profaz' }).click() // The wrong one: the first cell stays.
        await page.locator('.eye-sort p', { hasText: '1 / 3' }).waitFor()
        await page.locator('.eye-sort button', { hasText: 'Anafaz' }).click() // The second one: Can gives the answer.
        await page.locator('.eye-sort .told', { hasText: 'Metafaz' }).waitFor()
        for (const [i, name] of ['Metafaz', 'İnterfaz', 'Telofaz'].entries()) {
          await page.locator('.eye-sort p', { hasText: `${i + 1} / 3` }).waitFor()
          await page.locator('.eye-sort button', { hasText: name }).click()
        }
      }
      if (id !== 'plant-lab' && stage === 3) {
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
      if (id === 'plant-lab' && stage === 1) {
        await playPlant(page)
        await finish(page, entry, lab)
        assert.deepEqual((await entry()).rows.map(row => row.slice(2)), [[8, 8], [16, '–'], [32, '–'], [34, '–'], [34, 84]])
      }
      if (id !== 'plant-lab' && stage === 5) {
        // Two wrong answers: the topic first, then the right one by name.
        const wrong = page.locator('.pd-options button:not(:disabled)', { hasNotText: lab.answers[0] }).first()
        await wrong.click()
        await page.locator('.ls-next').click()
        await wrong.click()
        await page.locator('.pd-options .told', { hasText: lab.answers[0] }).waitFor()
        assert.equal(await page.locator('.ls').count(), 0)
        await answer(page, lab.answers[0])
        await press(page, id === 'bio-lab' ? /^Devam$/ : 'Gördüm')
        await finish(page, entry, lab)
      }
      if (id === 'plant-lab' && stage === 6) await finish(page, entry, lab)
      await page.close()
    }
    // From the beginning, an old page without a guess, and a finished page.
    const again = await open(id, 3)
    await press(again.page, 'Baştan başla')
    await title(again.page, 'Görev:')
    await again.page.close()
    const finished = await open(id, lab.stages.length, { done: true })
    await title(finished.page, 'Görev:')
    await finished.page.close()
    console.log(id, 'goes on from every step')
  }
  // Two at a time: more 3D pages at once are too slow for the time limits.
  const queue = process.argv[2] ? [process.argv[2]] : Object.keys(LABS).reverse()
  await Promise.all([1, 2].map(async () => { while (queue.length) await check(queue.shift()) }))
} finally {
  await browser?.close()
  server.kill()
}
