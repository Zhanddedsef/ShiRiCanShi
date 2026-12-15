import { chromium } from 'playwright-core'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'msedge', headless: true })
try {
  const page = await browser.newPage()
  const samples = await page.evaluate(
    async ({ code, music }) => {
      let seed = 847
      Math.random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
      const report = {}
      const meter = (name, data, volume = 1) => {
        let peak = 0,
          power = 0,
          high = 0,
          last = 0
        for (const value of data) {
          const s = value * volume
          peak = Math.max(peak, Math.abs(s))
          power += s * s
          high += (s - last) ** 2
          last = s
        }
        report[name] = {
          onsetMs: +((data.findIndex((v) => Math.abs(v * volume) > 0.015) * 1000) / 44100).toFixed(2),
          attackMs: +((data.findIndex((v) => Math.abs(v * volume) >= peak * 0.45) * 1000) / 44100).toFixed(
            2,
          ),
          peak: +peak.toFixed(3),
          rms: +Math.sqrt(power / data.length).toFixed(4),
          brightness: power ? +Math.sqrt(high / power).toFixed(3) : 0,
        }
      }
      let sources = 0
      for (const type of [AudioBufferSourceNode, OscillatorNode]) {
        const start = type.prototype.start
        type.prototype.start = function (...args) {
          sources++
          return start.apply(this, args)
        }
      }
      let context
      window.AudioContext = class {
        constructor() {
          context = new OfflineAudioContext(1, 44100, 44100)
          context.resume = () => {}
          return context
        }
      }
      for (const id of ['score', 'kingTheme', 'legionTheme']) {
        const track = document.createElement('audio')
        track.id = id
        track.play = async () => {}
        document.body.appendChild(track)
      }
      const create = async () => {
        const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))
        const api = await import(url)
        URL.revokeObjectURL(url)
        api.music(true)
        return api
      }
      for (const [name, actor, events] of [
        ...['cut', 'raise', 'lower', 'sip', 'roll', 'execute', 'shift', 'heal', 'gulp', 'rollContact'].map(
          (e) => [e, 'player', [e]],
        ),
        ...[
          'wind',
          'evade',
          'flank',
          'retreat',
          'land',
          'ground',
          'crush',
          'damage',
          'finish',
          'bossArc',
          'fall',
        ].map((e) => [e, 'marshal', [e]]),
        ['walk', 'player', ['step']],
        ['bossWalk', 'king', ['step']],
        ['wing', 'dragon', ['wing']],
        ['attack', 'player', ['slice']],
        ['guard', 'player', ['block']],
        ['hit', 'king', ['wound']],
        ['parry', 'player', ['parry']],
        ['charge', 'marshal', ['dash']],
        ['fire', 'dragon', ['flame']],
        ['roar', 'dragon', ['roar']],
        ['warning', 'king', ['warn']],
        ['dodge', 'player', ['roll']],
        ['dragonWalk', 'dragon', ['step']],
        ['mute', 'king', ['wound']],
      ]) {
        const api = await create()
        if (name === 'mute') api.mute()
        sources = 0
        for (const e of events) api.sound(e, 1, actor)
        const rendered = await context.startRendering()
        const data = rendered.getChannelData(0)
        if (['hit', 'guard', 'parry', 'damage', 'crush', 'finish'].includes(name)) {
          if (sources !== 1 || data.subarray(Math.floor(0.15 * 44100)).some((s) => Math.abs(s) > 0.0001))
            throw Error(name + ' should be one short sound')
        }
        if (name === 'hit' || name === 'finish') {
          // Count positive crossings in the pitched tail after the short attack.
          let cycles = 0
          for (let i = 882; i < 3528; i++) if (data[i] <= 0 && data[i + 1] > 0) cycles++
          const hz = cycles / 0.06
          if (hz < 2150 || hz > 2500) throw Error('Unexpected sword note ' + hz)
        }
        meter(name, data)
      }
      const scenes = [
        'bonfire',
        'rebirth',
        'stir',
        'rise',
        'ready',
        'mist',
        'kingRise',
        'kingSalute',
        'crown',
        'ignite',
        'sunburst',
        'ashes',
        'ascent',
        'ray',
        'rift',
        'lever',
        'chain',
        'hoist',
        'dock',
        'summit',
        'crossing',
        'shroud',
        'reaperBlade',
        'fracture',
        'tear',
        'unfurl',
        'specters',
        'shieldWall',
        'farewell',
        'bow',
        'dawn',
        'jet',
        'inhale',
      ]
      for (const id of scenes) {
        const scene = await create()
        scene.sceneSound(id)
        const data = (await context.startRendering()).getChannelData(0)
        if (
          !data.some((x) => Math.abs(x) > 0.006) ||
          data.some((x) => !Number.isFinite(x) || Math.abs(x) > 0.69)
        )
          throw Error('Invalid cinematic sound ' + id)
      }
      const api = await create()
      for (const [i, id] of ['kingTheme', 'legionTheme'].entries()) {
        api.scoreScene(1, 'battle', i === 1)
        const buffer = await context.decodeAudioData(
          Uint8Array.from(atob(music[i]), (c) => c.charCodeAt(0)).buffer,
        )
        if (buffer.numberOfChannels !== 2) throw Error(id)
        meter(id, buffer.getChannelData(0), document.getElementById(id).volume)
      }
      return report
    },
    {
      code: fs.readFileSync('sound.js', 'utf8'),
      music: ['crown', 'legion'].map((n) => fs.readFileSync('music/' + n + '.mp3', 'base64')),
    },
  )
  console.table(samples)
  for (const [k, s] of Object.entries(samples)) {
    if (k === 'mute') assert.equal(s.peak, 0)
    else {
      assert(s.rms > 0.001 && s.peak < 0.58, k)
      if (!k.endsWith('Theme')) {
        assert(s.onsetMs >= 0 && s.onsetMs < 5, k + ' onset ' + s.onsetMs)
        assert(s.attackMs < 16, k + ' transient ' + s.attackMs)
      }
    }
  }
  assert(samples.hit.brightness > samples.walk.brightness * 1.22)
  assert(samples.parry.brightness > samples.guard.brightness * 1.15)
  assert(samples.parry.rms > samples.hit.rms && samples.hit.rms > samples.walk.rms * 1.8)
  console.log('OK single-source contact sounds under 150 ms')
  console.log('OK metal, shield and step contrast, cinematic and interaction cues')
  console.log('OK offline sound levels, silence when muted, both stereo tracks decoded')
} finally {
  await browser.close()
}
