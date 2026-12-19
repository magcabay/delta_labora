import { hud } from './hud.js'

const synth = window.speechSynthesis
let turn = 0

async function turkishVoice() {
  const find = () => synth.getVoices().find(voice => voice.lang.replace('_', '-').startsWith('tr'))
  if (!synth) return null
  if (!synth.getVoices().length) {
    await Promise.race([
      new Promise(resolve => synth.addEventListener('voiceschanged', resolve, { once: true })),
      new Promise(resolve => setTimeout(resolve, 600))
    ])
  }
  return find()
}

/**
 * Reads Turkish text aloud. Without a Turkish voice it waits for the reading time,
 * so captions still work. Browsers allow sound only after a click or key press.
 * @returns {Promise<void>} Resolves at the end
 */
export async function speak(text) {
  const voice = await turkishVoice()
  const reading = 1200 + text.length * 62
  return new Promise(resolve => {
    let timer = setTimeout(resolve, reading)
    if (!voice) return
    const speech = new SpeechSynthesisUtterance(text)
    Object.assign(speech, { voice, lang: voice.lang, rate: 1.06, pitch: 1.2 })
    speech.onstart = () => {
      clearTimeout(timer)
      timer = setTimeout(resolve, reading * 2.5) // Chrome sometimes loses the end event.
    }
    speech.onend = speech.onerror = () => {
      clearTimeout(timer)
      resolve()
    }
    synth.speak(speech)
  })
}

/** Stops the voice and hides the caption. */
export function hush() {
  turn++
  synth?.cancel()
  hud.say('')
}

/**
 * Can says the lines one after another with captions, mood and mouth movement.
 * A new call or hush() interrupts it.
 * @param {ReturnType<typeof import('./can.js').createCan>} can
 * @param {Array<{text:string, mood?:string}>} lines
 * @returns {Promise<boolean>} false when interrupted
 */
export async function narrate(can, lines) {
  hush()
  const mine = turn
  for (const { text, mood = 'happy' } of lines) {
    can.setMood(mood)
    can.talking = true
    hud.say(text)
    await speak(text)
    can.talking = false
    if (mine !== turn) return false
    await new Promise(resolve => setTimeout(resolve, 250))
    if (mine !== turn) return false
  }
  hud.say('')
  return true
}
