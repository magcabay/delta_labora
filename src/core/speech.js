import clips from 'voice-clips'
import lines from '../assets/voice/lines.json'
import { hud } from './hud.js'

const synth = window.speechSynthesis
const plain = text => text.toLocaleLowerCase('tr').replace(/[^\p{L}\p{N}%]+/gu, ' ').trim()
const recorded = new Map(Object.keys(clips).map(id => [plain(lines[id]), id]))
/** The recording of a sentence, also when it starts with the name of the student: "Elif, bence…". */
const clipOf = text => recorded.get(plain(text)) ?? recorded.get(plain(text.slice(text.indexOf(',') + 1)))
let turn = 0, stopAudio = null
let live = location.protocol !== 'file:'
const RATES = [1, 1.25, 1.5, 2]
let rate = +localStorage.getItem('labora-rate') || 1

/** "Yavaş konuşma" of core/ease.js makes every speed slower. */
const pace = () => rate * (document.documentElement.classList.contains('ease-slow') ? .78 : 1)
/** How fast Can talks: 1, 1.25, 1.5 or 2. Kept between visits. */
export const voiceRate = () => rate
/** Moves to the next speed and returns it. */
export function nextVoiceRate() {
  rate = RATES[(RATES.indexOf(rate) + 1) % RATES.length]
  localStorage.setItem('labora-rate', rate)
  return rate
}

async function turkishVoice() {
  if (!synth) return null
  if (!synth.getVoices().length) {
    await Promise.race([
      new Promise(resolve => synth.addEventListener('voiceschanged', resolve, { once: true })),
      new Promise(resolve => setTimeout(resolve, 600))
    ])
  }
  return synth.getVoices().find(voice => voice.lang.replace('_', '-').startsWith('tr'))
}

/** Resolves true at the end, or false if the sound could not be played. */
function play(url) {
  return new Promise(resolve => {
    const audio = new Audio(url)
    audio.playbackRate = pace()
    const finish = played => {
      stopAudio = null
      resolve(played)
    }
    stopAudio = () => {
      audio.pause()
      finish(true)
    }
    audio.onended = () => finish(true)
    audio.onerror = () => finish(false)
    audio.play().catch(() => finish(false))
  })
}

/** Natural voice from the local server. Empty when no key is set up. */
async function download(text) {
  if (!live) return null
  try {
    const response = await fetch('/api/speech', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }), signal: AbortSignal.timeout(13000)
    })
    if (response.status === 200) return URL.createObjectURL(await response.blob())
    live = false
  } catch { /* Offline for now: use the built-in voice. */ }
  return null
}

async function speakLocally(text, mine, pitch) {
  const voice = await turkishVoice()
  const reading = (1200 + text.length * 62) / pace()
  if (mine !== turn) return
  return new Promise(resolve => {
    let timer = setTimeout(resolve, reading), heard = false
    if (!voice) return
    const speech = new SpeechSynthesisUtterance(text)
    Object.assign(speech, { voice, lang: voice.lang, rate: 1.06 * pace(), pitch })
    speech.onstart = () => {
      heard = true
      clearTimeout(timer)
      timer = setTimeout(resolve, reading * 2.5) // Chrome sometimes loses the end event.
    }
    speech.onend = speech.onerror = () => {
      // No audio output: the caption stays for its reading time.
      if (!heard && mine === turn) return
      clearTimeout(timer)
      resolve()
    }
    synth.speak(speech)
  })
}

/**
 * Speaks Turkish text: the recording of the line, else the live voice, else the
 * computer's own voice, else silence for the reading time.
 * Browsers allow sound only after a click or key press.
 * @param {string} text
 * @param {string} [id] Line in src/assets/voice/lines.json
 * @param {number} [pitch] Can is 1.2; a lower number sounds like somebody else
 */
export async function speak(text, id, pitch = 1.2) {
  // Can talks only inside an experiment; the entrance and the catalog stay silent.
  if (document.body.dataset.scene === 'hub') return
  const mine = turn
  id ??= clipOf(text)
  if (clips[id] && await play(clips[id])) return
  if (!id && mine === turn) {
    const url = await download(text)
    if (mine !== turn) return
    const played = url && await play(url)
    if (url) URL.revokeObjectURL(url)
    if (played) return
  }
  if (mine === turn) await speakLocally(text, mine, pitch)
}

/** Reads a text of the page aloud, on every page. Resolves false when something else stopped it. */
export async function readAloud(text) {
  const mine = turn, id = clipOf(text)
  if (!(id && await play(clips[id])) && mine === turn) await speakLocally(text, mine, 1)
  return mine === turn
}

/** Stops the voice and hides the caption. */
export function hush() {
  turn++
  stopAudio?.()
  synth?.cancel()
  hud.say('')
}

/**
 * Can says the lines one after another with captions, mood and mouth movement.
 * A new call or hush() interrupts it.
 * @param {ReturnType<typeof import('./can.js').createCan>} can
 * @param {Array<{id?:string, text?:string, mood?:string}>} list Give an id from lines.json, a text, or both
 * @returns {Promise<boolean>} false when interrupted
 */
export async function narrate(can, list) {
  hush()
  const mine = turn
  for (const { id, text = lines[id], mood = 'happy' } of list) {
    can.setMood(mood)
    can.talking = true
    hud.say(text)
    await speak(text, id)
    if (mine !== turn) {
      // Whoever interrupted us may already be talking through the same Can.
      return false
    }
    can.talking = false
    await new Promise(resolve => setTimeout(resolve, 250))
    if (mine !== turn) return false
  }
  hud.say('')
  return true
}
