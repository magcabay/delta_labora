// ElevenLabs text to speech. Server only: it reads the API key.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { root } from './pages.mjs'

const MODEL = 'eleven_multilingual_v2', LIVE_MODEL = 'eleven_flash_v2_5' // Live talk: faster and cheaper.
const CACHE = root + '.voice-cache/', SPENT = CACHE + 'spent.json'

export const voiceReady = () => Boolean(process.env.ELEVENLABS_API_KEY && process.env.ELEVENLABS_VOICE_ID)

/** @returns {Promise<Buffer>} MP3 audio */
export async function synthesize(text, model = process.env.ELEVENLABS_MODEL || MODEL) {
  const voice = encodeURIComponent(process.env.ELEVENLABS_VOICE_ID)
  const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_64`, {
    method: 'POST',
    headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, model_id: model }),
    signal: AbortSignal.timeout(20000)
  })
  if (!response.ok) throw Error('ElevenLabs ' + response.status + ': ' + (await response.text()).slice(0, 300))
  return Buffer.from(await response.arrayBuffer())
}

const running = new Map()
/**
 * Voice for live talk. Every sentence is paid only once: it stays in .voice-cache. After ELEVENLABS_LIVE_LIMIT
 * characters (2500 without a setting) it returns null and the page uses the voice of the computer.
 * @returns {Promise<Buffer|null>}
 */
export function liveVoice(text) {
  const file = CACHE + createHash('sha256').update(process.env.ELEVENLABS_VOICE_ID + LIVE_MODEL + text).digest('hex').slice(0, 24) + '.mp3'
  if (existsSync(file)) return Promise.resolve(readFileSync(file))
  if (running.has(file)) return running.get(file)
  let spent = 0
  try { spent = JSON.parse(readFileSync(SPENT, 'utf8')).characters } catch { /* Nothing spent yet. */ }
  if (spent + text.length > (Number(process.env.ELEVENLABS_LIVE_LIMIT) || 2500)) return Promise.resolve(null)
  mkdirSync(CACHE, { recursive: true })
  writeFileSync(SPENT, JSON.stringify({ characters: spent + text.length }))
  const job = synthesize(text, LIVE_MODEL).then(audio => { writeFileSync(file, audio); return audio }).finally(() => running.delete(file))
  running.set(file, job)
  return job
}

// Gemini voice for live talk when there is no ElevenLabs voice: the same free key as Can's answers.
const GEMINI_VOICE = process.env.SPEECH_MODEL || 'gemini-3.8-flash-lite-tts'
let today = '', used = 0
export const geminiVoiceReady = () => Boolean(process.env.TEACHER_API_KEY && /^gemini/.test(process.env.TEACHER_MODEL ?? ''))

/**
 * Speaks a sentence that has no recording. Each sentence is made once (.voice-cache); after SPEECH_PER_DAY
 * new sentences a day (150 without a setting), or when Google refuses, it returns null and the page uses the
 * voice of the computer.
 * @returns {Promise<Buffer|null>} WAV audio
 */
export function geminiVoice(text) {
  const file = CACHE + createHash('sha256').update(GEMINI_VOICE + text).digest('hex').slice(0, 24) + '.wav'
  if (existsSync(file)) return Promise.resolve(readFileSync(file))
  if (running.has(file)) return running.get(file)
  const day = new Date().toISOString().slice(0, 10)
  if (day !== today) [today, used] = [day, 0]
  if (++used > (Number(process.env.SPEECH_PER_DAY) || 150)) return Promise.resolve(null)
  const job = fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_VOICE}:generateContent`, {
    method: 'POST',
    headers: { 'x-goog-api-key': process.env.TEACHER_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ contents: [{ parts: [{ text: 'Samimi, enerjik bir genç gibi söyle: ' + text }] }], generationConfig: { responseModalities: ['AUDIO'] } }),
    signal: AbortSignal.timeout(12000)
  }).then(async response => {
    if (!response.ok) return null
    const part = (await response.json()).candidates?.[0]?.content?.parts?.find(item => item.inlineData)?.inlineData
    if (!part || !/wav/.test(part.mimeType)) return null
    const audio = Buffer.from(part.data, 'base64')
    mkdirSync(CACHE, { recursive: true })
    writeFileSync(file, audio)
    return audio
  }).catch(() => null).finally(() => running.delete(file))
  running.set(file, job)
  return job
}
