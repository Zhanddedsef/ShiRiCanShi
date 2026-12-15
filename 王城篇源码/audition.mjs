// Render a music-free demo with the same signal path, levels and cue spacing as the game.
import { chromium } from 'playwright-core'
import fs from 'node:fs'
const browser = await chromium.launch({ channel: 'msedge', headless: true })
try {
  const page = await browser.newPage()
  const out = await page.evaluate(
    async (code) => {
      const rate = 44100
      let seed = 76
      Math.random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
      for (const id of ['score', 'kingTheme', 'legionTheme']) {
        const track = document.createElement('audio')
        track.id = id
        track.play = async () => {}
        document.body.appendChild(track)
      }
      const ctx = new OfflineAudioContext(2, rate * 21, rate)
      let marker = 0
      window.AudioContext = class {
        constructor() {
          ctx.resume = () => {}
          Object.defineProperty(ctx, 'currentTime', { get: () => marker })
          return ctx
        }
      }
      const api = await import(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })))
      api.music(true)
      const play = (time, key, n, actor, kind) => {
        marker = time
        api.sound(key, n, actor, kind)
      }
      const scene = (time, key) => {
        marker = time
        api.sceneSound(key)
      }
      for (let j = 0; j < 6; j++) play(0.14 + 0.285 * j, 'step', 0.63)
      play(2.0, 'cut', 0.305)
      play(2.133, 'slice', 0.305)
      play(2.305, 'wound', 53, 'king')
      play(2.88, 'cut', 0.69)
      play(3.398, 'slice', 0.69)
      play(3.57, 'wound', 98, 'king')
      play(4.29, 'raise')
      play(4.84, 'bossArc', 0, 'king', 'slash')
      play(5.012, 'block')
      play(5.51, 'lower')
      play(5.88, 'wind', 1.076, 'king', 'slash')
      play(6.656, 'warn', 0, 'king')
      play(6.784, 'bossArc', 0, 'king', 'slash')
      play(6.84, 'raise')
      play(6.956, 'parry')
      scene(8, 'bonfire')
      scene(10.6, 'lever')
      scene(11.42, 'hoist')
      for (let i = 0; i < 7; i++) scene(11.54 + i * 0.39, 'chain')
      marker = 14.25
      api.cutScene()
      scene(14.25, 'dock')
      scene(15, 'tear')
      scene(15.41, 'unfurl')
      scene(16.56, 'roar')
      scene(18.65, 'specters')
      scene(19.73, 'shieldWall')
      const wav = await ctx.startRendering()
      const pcm = new Int16Array(wav.length * 2)
      for (let c = 0; c < 2; c++) {
        const data = wav.getChannelData(c)
        for (let j = 0; j < data.length; j++) pcm[j * 2 + c] = Math.round(data[j] * 32767)
      }
      let raw = ''
      const b = new Uint8Array(pcm.buffer)
      for (let j = 0; j < b.length; j += 16384) raw += String.fromCharCode(...b.subarray(j, j + 16384))
      return btoa(raw)
    },
    fs.readFileSync('sound.js', 'utf8'),
  )
  const pcm = Buffer.from(out, 'base64')
  const h = Buffer.alloc(44)
  h.write('RIFF')
  h.writeUInt32LE(36 + pcm.length, 4)
  h.write('WAVEfmt ', 8)
  h.writeUInt32LE(16, 16)
  h.writeUInt16LE(1, 20)
  h.writeUInt16LE(2, 22)
  h.writeUInt32LE(44100, 24)
  h.writeUInt32LE(176400, 28)
  h.writeUInt16LE(4, 32)
  h.writeUInt16LE(16, 34)
  h.write('data', 36)
  h.writeUInt32LE(pcm.length, 40)
  fs.mkdirSync('../预览', { recursive: true })
  fs.writeFileSync('../预览/音效试听.wav', Buffer.concat([h, pcm]))
  console.log('OK 21s stereo, 44100 Hz', pcm.length)
} finally {
  await browser.close()
}
