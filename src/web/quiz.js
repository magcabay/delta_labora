// "Test çöz": the student chooses a subject, answers eight questions and goes to the experiment behind them.
// /test?konu=Fizik opens a subject, /test?deney=orbit the questions of one experiment.
import bank from '../assets/magenta.json'
import { EXPERIMENTS, READY, findPage, iconOf } from './catalog-data.js'
import { escape, icon } from './dom.js'
import { pageId } from './progress.js'
import { LENGTH, TOPICS, draw, questionsOf, shuffle } from './quiz-bank.js'
import { href } from './router.js'
import './quiz.css'

const KEY = 'labora-study' // The results lie with the other tests (src/chem/study.js), so they follow the account.
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {} } catch { return {} } }
const keep = patch => { try { localStorage.setItem(KEY, JSON.stringify({ ...load(), ...patch })) } catch { /* Private mode: nothing is kept. */ } }

const groupsOf = list => list.map(choice => ({ choice, questions: questionsOf(choice, pageId(choice), bank) })).filter(({ questions }) => questions.length)
const ofSubject = subject => groupsOf(READY.filter(choice => choice.subject === subject))
const seen = new Set()

function subjects() {
  const { tests = {} } = load()
  return `<div class="page-head"><div><h1>Test çöz</h1><p>Bir konu seç. ${LENGTH} soru, her cevaptan sonra açıklaması.</p></div></div>
    <ul class="quiz-topics">${TOPICS.map(subject => {
      const groups = ofSubject(subject), last = tests['konu:' + subject], count = groups.reduce((sum, { questions }) => sum + questions.length, 0)
      return count ? `<li><a data-subject="${subject}" href="${href('/test?konu=' + encodeURIComponent(subject))}">${icon(iconOf(subject), 28)}<h2>${subject}</h2><p>${groups.map(({ choice }) => escape(choice.title)).join(', ')}</p><small>${count} soruluk havuz${last ? ` · Son sonucun ${last.right}/${last.total}` : ''}</small></a></li>` : ''
    }).join('')}</ul>`
}

export function quiz(app, { query }) {
  const wanted = query.get('deney'), choice = EXPERIMENTS.find(({ id }) => id === wanted) ?? (wanted && findPage(wanted)), subject = TOPICS.find(name => name === query.get('konu'))
  const groups = choice ? groupsOf([choice]) : subject ? ofSubject(subject) : []
  if (!groups.length) return { html: `<div class="lb-wrap page">${subjects()}</div>` }
  const name = choice?.title ?? subject
  return {
    crumbs: [['/test', 'Test çöz'], ['', name]],
    html: `<div class="lb-wrap page"><div class="quiz"><header><a class="lb-link" href="${href('/test')}">${icon('prev', 16)}Konular</a><h1>${escape(name)}</h1></header><div class="quiz-body"></div></div></div>`,
    mount(root) {
      const body = root.querySelector('.quiz-body')
      let list = [], answers = []
      const begin = () => {
        list = draw(groups, seen)
        answers = []
        ask(0)
      }
      function ask(i) {
        const question = list[i], order = question.options.map((_, at) => at), shown = question.mix ? shuffle(order) : order
        body.innerHTML = `<div class="quiz-head"><span>Soru ${i + 1} / ${list.length}</span><span>${escape(question.source)}</span></div><div class="lb-bar"><i style="width:${i / list.length * 100}%"></i></div>
          <div class="quiz-stem" tabindex="-1">${question.html}</div>
          <div class="quiz-options">${shown.map((at, place) => `<button type="button" data-at="${at}"><b>${'ABCDE'[place]}</b><span>${question.options[at]}</span></button>`).join('')}</div><div class="quiz-after" role="status"></div>`
        const buttons = [...body.querySelectorAll('[data-at]')], after = body.querySelector('.quiz-after')
        if (i) {
          body.querySelector('.quiz-stem').focus({ preventScroll: true })
          root.querySelector('.quiz').scrollIntoView({ block: 'start' })
        }
        for (const button of buttons) button.onclick = () => {
          const chosen = Number(button.dataset.at), right = chosen === question.answer
          seen.add(question.id)
          answers.push(right)
          for (const other of buttons) {
            other.disabled = true
            if (Number(other.dataset.at) === question.answer) other.classList.add('right')
          }
          if (!right) button.classList.add('wrong')
          if (question.bank) {
            const { wrong = [] } = load()
            keep({ wrong: right ? wrong.filter(id => id !== question.id) : [...new Set([...wrong, question.id])] }) // "Yanlışlarımı çöz" of the study plan.
          }
          const letter = 'ABCDE'[shown.indexOf(question.answer)], last = i === list.length - 1
          after.innerHTML = `<h2>${right ? 'Doğru!' : `Doğru cevap ${letter}`}</h2>${question.why(right ? 0 : chosen).map(line => `<p>${right ? line.replace(/^Doğru[!.]\s*/, '') : line}</p>`).join('')}<button type="button" class="lb-btn">${last ? 'Sonucu gör' : 'Sonraki soru'}</button>`
          const next = after.querySelector('button')
          next.onclick = () => last ? end() : ask(i + 1)
          next.focus({ preventScroll: true })
          after.scrollIntoView({ block: 'nearest' })
        }
      }
      function end() {
        const right = answers.filter(Boolean).length, total = list.length, missed = list.filter((_, i) => !answers[i])
        if (!choice) keep({ tests: { ...load().tests, ['konu:' + subject]: { right, total, date: Date.now() } } })
        app.account.push()
        const parts = groups.map(({ choice }) => ({ choice, all: list.filter(one => one.choice === choice).length, wrong: missed.filter(one => one.choice === choice).length })).filter(({ all }) => all).sort((a, b) => b.wrong - a.wrong)
        const [first] = parts
        body.innerHTML = `<div class="quiz-end"><b>${right}/${total}</b><p>${right === total ? 'Hepsi doğru! Bu konuyu biliyorsun.' : missed.length && first.wrong ? `En çok “${escape(first.choice.title)}” zorladı. Deneyini yapınca nedenini kendin görürsün.` : ''}</p>
            <div class="lb-row"><button type="button" class="lb-btn" data-go="${first.choice.id}">Bu konunun deneyine git ${icon('right', 18)}</button><button type="button" class="lb-btn ghost" data-again>Yeni test</button></div></div>
          ${parts.length > 1 ? `<h2>Konulara göre</h2><ul class="quiz-parts">${parts.map(({ choice, all, wrong }) => `<li><span>${escape(choice.title)}</span><b>${all - wrong}/${all}</b><button type="button" class="lb-link" data-go="${choice.id}" aria-label="${escape(choice.title)} deneyine git">Deneye git</button></li>`).join('')}</ul>` : ''}
          ${missed.some(({ recap }) => recap) ? `<h2>Aklında kalsın</h2><ul class="quiz-recap">${missed.filter(({ recap }) => recap).map(({ recap }) => `<li>${recap}</li>`).join('')}</ul>` : ''}`
        for (const button of body.querySelectorAll('[data-go]')) button.onclick = () => app.start(button.dataset.go)
        body.querySelector('[data-again]').onclick = begin
        root.querySelector('.quiz').scrollIntoView({ block: 'start' })
        body.querySelector('[data-go]').focus({ preventScroll: true })
      }
      begin()
    }
  }
}
