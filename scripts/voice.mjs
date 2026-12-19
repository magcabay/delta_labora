// ElevenLabs text to speech. Server only: it reads the API key.
const MODEL = 'eleven_multilingual_v2'

export const voiceReady = () => Boolean(process.env.ELEVENLABS_API_KEY && process.env.ELEVENLABS_VOICE_ID)

/** @returns {Promise<Buffer>} MP3 audio */
export async function synthesize(text) {
  const voice = encodeURIComponent(process.env.ELEVENLABS_VOICE_ID)
  const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_64`, {
    method: 'POST',
    headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, model_id: process.env.ELEVENLABS_MODEL || MODEL }),
    signal: AbortSignal.timeout(20000)
  })
  if (!response.ok) throw Error('ElevenLabs ' + response.status + ': ' + (await response.text()).slice(0, 300))
  return Buffer.from(await response.arrayBuffer())
}
