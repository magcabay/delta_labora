const Recognition = window.SpeechRecognition ?? window.webkitSpeechRecognition
const PAUSE = 2000 // Silence after speaking that ends the turn.
const WAIT = 15000 // Silence without a word that gives up.
const PROBLEMS = {
  'not-allowed': 'Mikrofon izni verilmedi. Yazarak da anlatabilirsin.',
  'service-not-allowed': 'Bu tarayıcı ses tanımaya izin vermiyor. Yazarak da anlatabilirsin.',
  'audio-capture': 'Mikrofon bulunamadı. Yazarak da anlatabilirsin.',
  network: 'Ses tanıma internete ulaşamadı. Yazarak da anlatabilirsin.'
}

/**
 * Listens for one turn with the browser's Turkish speech recognition and the real
 * microphone level. The turn ends by itself when the student stops talking.
 * @param {object} on
 * @param {(text: string) => void} on.text Live transcript
 * @param {(text: string, problem?: string) => void} on.done After the turn, with the final transcript
 */
export function createMic(on) {
  let session = null

  async function listenLevel(mine) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (mine !== session || mine.released) return stream.getTracks().forEach(track => track.stop())
      const audio = new AudioContext(), analyser = audio.createAnalyser()
      analyser.fftSize = 256
      audio.createMediaStreamSource(stream).connect(analyser)
      mine.analyser = analyser
      mine.closeLevel = () => {
        stream.getTracks().forEach(track => track.stop())
        audio.close()
      }
    } catch { /* Recognition reports a missing permission; the wave is optional. */ }
  }
  function finish(mine) {
    if (mine !== session) return
    session = null
    clearTimeout(mine.timer)
    clearTimeout(mine.silence)
    mine.closeLevel?.()
    on.done((mine.kept + mine.heard).trim(), mine.problem)
  }
  function listen(mine) {
    const recognition = mine.recognition = new Recognition()
    Object.assign(recognition, { lang: 'tr-TR', continuous: true, interimResults: true })
    recognition.onresult = event => {
      if (mine !== session) return
      mine.heard = [...event.results].map(result => result[0].transcript).join('')
      on.text((mine.kept + mine.heard).trim())
      endAfter(mine, PAUSE)
    }
    recognition.onerror = event => { mine.problem = PROBLEMS[event.error] ?? mine.problem }
    recognition.onend = () => {
      if (mine !== session) return
      if (mine.released || mine.problem) return finish(mine)
      // Chrome stops by itself after a short silence; keep listening until ours is over.
      if (mine.heard) mine.kept += mine.heard + ' '
      mine.heard = ''
      listen(mine)
    }
    recognition.start()
  }

  function stop() {
    if (!session || session.released) return
    const mine = session
    mine.released = true
    mine.closeLevel?.()
    mine.closeLevel = mine.analyser = null
    mine.recognition.stop()
    mine.timer = setTimeout(() => finish(mine), 1500)
  }
  function endAfter(mine, time) {
    clearTimeout(mine.silence)
    mine.silence = setTimeout(stop, time)
  }

  return {
    supported: Boolean(Recognition),
    get active() { return session !== null },
    start() {
      if (session || !Recognition) return
      const mine = session = { kept: '', heard: '', released: false }
      listen(mine)
      listenLevel(mine)
      endAfter(mine, WAIT)
    },
    /** Ends the turn now: waits briefly for the last words, then calls done. */
    stop,
    /** Drops everything, for example when the window closes. */
    cancel() {
      const mine = session
      session = null
      if (!mine) return
      clearTimeout(mine.timer)
      clearTimeout(mine.silence)
      mine.closeLevel?.()
      mine.recognition.abort()
    },
    /** Fills the array with microphone levels from 0 to 1. Returns false without a microphone. */
    levels(bars) {
      const analyser = session?.analyser
      if (!analyser) return false
      const samples = new Uint8Array(analyser.fftSize), step = samples.length / bars.length
      analyser.getByteTimeDomainData(samples)
      for (let i = 0; i < bars.length; i++) {
        let peak = 0
        for (let j = Math.floor(i * step); j < (i + 1) * step; j++) peak = Math.max(peak, Math.abs(samples[j] - 128) / 128)
        bars[i] = Math.min(1, peak * 2.5)
      }
      return true
    }
  }
}

/** Draws the levels as bars; flat when there is nothing to hear. */
export function drawWave(canvas, bars) {
  const pen = canvas.getContext('2d'), { width, height } = canvas, step = width / bars.length
  pen.clearRect(0, 0, width, height)
  pen.fillStyle = getComputedStyle(canvas).color
  bars.forEach((level, i) => {
    const tall = Math.max(4, level * height)
    pen.fillRect(i * step + step * .25, (height - tall) / 2, step * .5, tall)
  })
}
