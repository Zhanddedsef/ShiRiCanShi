const tracks = ['score', 'kingTheme', 'legionTheme'].map((id) => document.getElementById(id))
const levels = [0.265, 0.292, 0.28]
let ctx,
  bus,
  noise,
  master,
  muted = false,
  playing = false,
  active = 0
const gains = [1, 0, 0]
function sync() {
  tracks.forEach((m, i) => {
    m.volume = gains[i] * levels[i]
    if (playing && !muted && (active === i || gains[i] > 0.001)) {
      if (m.paused) m.play().catch(() => {})
    } else if (!m.paused) m.pause()
  })
}
export function scoreScene(dt, stage, ancient) {
  field = ancient
  const next = ['intro', 'phase', 'battle', 'charge', 'breath'].includes(stage) ? (ancient ? 2 : 1) : 0
  if (next !== active) {
    active = next
    if (next) tracks[next].currentTime = 0
    sync()
  }
  if (gains[active] === 1) return
  const f = dt * 1.25
  for (let i = 0; i < 3; i++)
    gains[i] = i === active ? Math.min(1, gains[i] + f) : Math.max(0, gains[i] - f)
  sync()
}
// One impact, one buffer and one start time. Short, inharmonic resonances share
// the same strike envelope so the high edge doesn't turn into a second chime.
const clashes = {}
function forgeClash(name, duration, pitch, edge, body) {
  const rate = ctx.sampleRate
  const buffer = ctx.createBuffer(1, Math.ceil(rate * duration), rate)
  const data = buffer.getChannelData(0)
  const modes = [
    [392, 0.48 * body, 0.48],
    [751, 0.52 * body, 0.66],
    [1154, 0.48, 0.71],
    [1571, 0.51, 0.9],
    [1889, 0.45, 1],
    [2378, 0.38, 0.88],
    [3065, 0.43 * edge, 0.86],
    [3691, 0.31 * edge, 0.6],
    [4673, 0.28 * edge, 0.53],
    [5310, 0.18 * edge, 0.39],
    [6390, 0.14 * edge, 0.35],
    [7352, 0.11 * edge, 0.28],
  ]
  for (const [freq, gain, decay] of modes) {
    const omega = (2 * Math.PI * freq * pitch) / rate
    const phase = freq * 1.731
    const damp = 5.8 / (duration * decay * rate)
    for (let i = 0; i < data.length; i++)
      data[i] += gain * Math.sin(omega * i + phase) * Math.exp(-i * damp)
  }
  let last = 0
  for (let i = 0; i < data.length; i++) {
    const t = i / rate,
      noise = Math.random() * 2 - 1
    const edgeNoise = (noise - 0.55 * last) * 1.15 * edge * Math.exp(-t * 285)
    const envelope = Math.min(1, t / 0.00053, (duration - t) / 0.009)
    data[i] = (data[i] + edgeNoise) * envelope
    last = noise
  }
  clashes[name] = buffer
}
// A single, bright contact note. The brittle upper modes fade before the clear pitch.
function swordDing() {
  const rate = ctx.sampleRate,
    duration = 0.136
  const sample = ctx.createBuffer(1, Math.ceil(rate * duration), rate)
  const y = sample.getChannelData(0)
  for (let i = 0; i < y.length; i++) {
    const t = i / rate,
      w = 2 * Math.PI * t
    const note = 0.77 * Math.sin(w * 2380) * Math.exp(-30 * t)
    const sheen =
      0.27 * Math.sin(w * 2441) * Math.exp(-67 * t) + 0.34 * Math.sin(w * 4572) * Math.exp(-68 * t)
    const edge =
      (0.47 * Math.sin(w * 6463) + 0.36 * Math.sin(w * 3557) + 0.26 * Math.sin(w * 1139)) *
      Math.exp(-243 * t)
    y[i] = (note + sheen + edge) * Math.min(1, t / 0.00038, (duration - t) / 0.017)
  }
  return sample
}
export function music(on) {
  playing = on
  if (!ctx && on) {
    ctx = new AudioContext({ latencyHint: 0 })
    clashes.ding = swordDing()
    forgeClash('blade', 0.115, 1.02, 1.07, 0.82)
    forgeClash('shield', 0.099, 0.83, 0.84, 1.23)
    forgeClash('deflect', 0.139, 1.18, 1.39, 0.39)
    bus = ctx.createGain()
    bus.connect(ctx.destination)
    master = ctx.createGain()
    master.gain.value = 0.74
    const low = ctx.createBiquadFilter()
    low.type = 'lowpass'
    low.frequency.value = 9100
    low.Q.value = -2
    // A static soft knee needs no compressor look-ahead or delayed reflections.
    // Reserve headroom for the separately mixed music, even on simultaneous impact and parry.
    const limiter = ctx.createWaveShaper()
    limiter.curve = Float32Array.from({ length: 4097 }, (_, i) => {
      const x = (i - 2048) / 2048
      return Math.abs(x) < 0.39 ? x : Math.sign(x) * (0.39 + 0.29 * Math.tanh((Math.abs(x) - 0.39) / 0.29))
    })
    master.connect(low).connect(limiter).connect(bus)
    noise = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate)
    const samples = noise.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  }
  if (!ctx) return
  bus.gain.value = muted ? 0 : 0.85
  if (on) ctx.resume()
  else ctx.suspend()
  sync()
}
export function mute() {
  muted = !muted
  music(playing)
  return muted
}
// Cinematic tails fade on cuts and skips. Combat transients use a separate, immediate path.
let filmBus,
  field = false
const feet = new Map()
export function cutScene() {
  if (!filmBus) return
  const t = ctx.currentTime
  filmBus.gain.setTargetAtTime(0, t, 0.023)
  filmBus = null
}
export function sceneSound(e, n = 0) {
  if (!ctx || muted || !playing) return
  if (!filmBus) {
    filmBus = ctx.createGain()
    filmBus.connect(master)
  }
  sound(e, n, 'scene')
}
export function sound(e, n = 0, actor = 'player', kind = '') {
  if (!ctx || muted || !playing) return
  const start = ctx.currentTime,
    output = actor === 'scene' ? filmBus : master
  const rnd = (a, b) => a + (b - a) * Math.random()
  const dragon = actor === 'dragon',
    king = actor === 'king',
    marshal = actor === 'marshal'
  const pitch = (dragon ? 0.66 : king ? 0.82 : marshal ? 0.9 : 1) * rnd(0.96, 1.04)
  function clash(name, level, tuning = 1) {
    const src = ctx.createBufferSource(),
      volume = ctx.createGain()
    src.buffer = clashes[name]
    src.playbackRate.value = tuning * rnd(0.978, 1.022)
    volume.gain.value = level
    src.connect(volume).connect(output)
    src.start(start)
  }
  // Durations describe the complete decay. Each component shares one sample-clock onset.
  function voice(from, to, d, g, delay = 0, rise = 0.001, filter = '', q = 0.7, pan = 0, hold = 0) {
    const at = start + delay,
      amp = ctx.createGain()
    const src = filter ? ctx.createBufferSource() : ctx.createOscillator()
    let filterNode
    if (filter) {
      src.buffer = noise
      filterNode = ctx.createBiquadFilter()
      filterNode.type = filter
      filterNode.Q.value = q
      src.connect(filterNode)
    }
    const node = filterNode || src
    node.frequency.setValueAtTime(from, at)
    if (from !== to) node.frequency.exponentialRampToValueAtTime(to, at + d)
    amp.gain.setValueAtTime(0.00001, at)
    amp.gain.linearRampToValueAtTime(g, at + rise)
    if (hold) amp.gain.setValueAtTime(g, at + rise + hold)
    amp.gain.exponentialRampToValueAtTime(0.00001 + g * 0.001, at + d)
    node.connect(amp)
    if (pan) {
      const pos = ctx.createStereoPanner()
      pos.pan.value = pan
      amp.connect(pos).connect(output)
    } else amp.connect(output)
    if (filter) src.start(at, rnd(0, Math.max(0.01, noise.duration - d - 0.01)))
    else src.start(at)
    src.stop(at + d + 0.002)
  }
  const band = (a, b, d, g, t = 0, r = 0.001, q = 0.88, pan = 0, hold = 0) =>
    voice(a, b, d, g, t, r, 'bandpass', q, pan, hold)
  const low = (a, b, d, g, t = 0, r = 0.001, hold = 0) => voice(a, b, d, g, t, r, 'lowpass', 0.5, 0, hold)
  const tone = (hz, d, g, t = 0, r = 0.001, pan = 0) => voice(hz, hz, d, g, t, r, '', 0, pan)
  // Inharmonic modes decay separately. The bright edge dies first, with no sustained bell note.
  function steel(g, ratio = 1, length = 1, delay = 0, pan = 0) {
    const f = ratio * rnd(0.96, 1.04)
    band(6040 * f, 2020 * f, 0.082, g * 0.79, delay, 0.00055, 0.63, pan)
    band(2270 * f, 730 * f, 0.134, g * 0.69, delay, 0.0007, 1.1, pan)
    for (const [hz, d, amp] of [
      [426, 0.19, 0.18],
      [816, 0.26, 0.22],
      [1279, 0.33, 0.19],
      [1637, 0.49, 0.245],
      [2134, 0.37, 0.14],
      [2976, 0.28, 0.14],
      [3821, 0.22, 0.092],
      [4983, 0.115, 0.068],
      [6372, 0.091, 0.045],
    ]) {
      const h = hz * f * rnd(0.992, 1.008)
      tone(h, d * length, g * amp, delay + rnd(0.0002, 0.002), 0.0006, pan)
      if (d > 0.3) tone(h + rnd(9, 24), d * length * 0.87, g * amp * 0.54, delay + 0.004, 0.001, -pan)
    }
  }
  function gear(g, scale = 1, t = 0) {
    band(3650 * scale, 1440, 0.067, g, t, 0.0007)
    tone(1135 * scale, 0.079, g * 0.32, t)
    tone(1942 * scale, 0.092, g * 0.23, t + 0.001)
    band(2300 * scale, 980, 0.11, g * 0.71, t + 0.026, 0.001, 1.48)
  }
  function scrape(g, t = 0, d = 0.23) {
    band(2640, 473, d, g, t, 0.002, 1.1)
    band(4760, 1780, d * 0.68, g * 0.62, t, 0.004, 2.6)
    voice(1834, 934, d * 0.75, g * 0.09, t, 0.003)
  }
  function cloth(g, d = 0.28, t = 0) {
    band(1020, 235, d, g, t, 0.002, 0.67)
    band(2900, 1170, d * 0.8, g * 0.27, t + 0.018, 0.026)
  }
  function wind(g, d = 1, t = 0, r = 0.08, pan = 0) {
    band(332, 172, d, g, t, r, 0.91, pan, d * 0.33)
    band(1251, 420, d, g * 0.32, t, r, 1.6, -pan, d * 0.35)
  }
  function arc(g, d = 0.35, f = 1) {
    band(1570 * f, 216 * f, d, g * 1.22, 0, 0.003, 0.68)
    band(3260 * f, 940 * f, d * 0.74, g * 0.41, 0, 0.004, 1.16)
    band(620 * f, 145, d, g * 0.86, 0, 0.012, 1.75)
  }
  function stone(g, t = 0) {
    low(730, 85, 0.39, g * 1.22, t)
    band(1310, 348, 0.18, g, t)
    for (let i = 0; i < 6; i++)
      band(
        rnd(1400, 3450),
        620,
        0.075,
        g * rnd(0.12, 0.37),
        t + rnd(0.025, 0.23),
        0.001,
        1.6,
        rnd(-0.4, 0.4),
      )
  }
  function crackle(g, d, t = 0) {
    for (let i = 0; i < Math.ceil(10 * d); i++) {
      const delay = t + (i + Math.random()) * 0.098
      band(
        rnd(1900, 4900),
        440,
        rnd(0.033, 0.129),
        g * rnd(0.09, 0.54),
        delay,
        0.00065,
        1.2,
        rnd(-0.67, 0.67),
      )
    }
  }
  function flame(g, d, t = 0) {
    low(1180, 340, d, g, t, 0.015, d * 0.49)
    band(1630, 427, d, g * 0.49, t, 0.041, 0.87, 0.15, d * 0.5)
    crackle(g * 0.8, d * 0.88, t)
  }
  function veil(notes, g, d) {
    notes.forEach((v, i) => {
      const pan = i % 2 ? 0.47 : -0.47
      const t = 0.069 * i
      voice(v * 0.978, v, d, g, t, d * 0.17, '', 0.7, pan, d * 0.22)
      voice(v * 1.013, v * 0.997, d, g * 0.64, t, d * 0.21, '', 0.7, -pan, d * 0.19)
      band(v * 3.1, v * 2, d, g * 2.4, t, d * 0.15, 4.6, pan, d * 0.2)
    })
  }
  function growl(g, d) {
    // Rough, moving formants under the exhalation.
    for (let i = 0; i < 3; i++)
      band(
        [337, 684, 1230][i],
        [89, 201, 415][i],
        d,
        g * [1.3, 0.87, 0.48][i],
        0,
        0.004,
        2.5 + i,
        0,
        d * 0.31,
      )
    for (let i = 1; i <= 10; i++)
      voice(62 * i, 31 * i, d, (g * 0.27) / Math.pow(i, 0.63), rnd(0, 0.022), 0.019, '', 0, 0, d * 0.27)
    band(119, 89, d, g * 1.17, 0, 0.008, 0.88, 0, d * 0.32)
  }
  switch (e) {
    case 'step': {
      const side = -(feet.get(actor) || 1)
      feet.set(actor, side)
      const f = pitch * (1 + side * 0.047),
        g = (dragon ? 1.89 : king ? 1.83 : marshal ? 1.62 : 1.57) * (0.8 + 0.22 * Math.min(n || 0.8, 1))
      // Short heel click, resonant sole, then the toe. Gravel replaces stone on the field.
      const gravel = field || dragon || marshal
      const pan = side * 0.12
      band((gravel ? 986 : 1460) * f, 516 * f, 0.076, g * 0.87, 0, 0.00065, 1.1, pan)
      band(542 * f, 270 * f, 0.135, g * 1.53, 0, 0.0009, 1.36, pan)
      tone(231 * f, 0.116, g * 0.215, 0, 0.00075, pan)
      band(810 * f, 320 * f, 0.098, g * 0.79, 0.032, 0.001, 1.38, -pan)
      if (gravel) band(2430, 681, 0.16, g * 0.37, 0.009, 0.002, 0.89, pan)
      if (dragon) stone(0.62)
      else if (king) gear(0.132, 0.69, 0.013)
      break
    }
    case 'shift':
      cloth(0.48, 0.145)
      band(780, 450, 0.16, 0.29)
      break
    case 'raise':
      gear(0.58, 0.84)
      band(614, 315, 0.16, 0.62)
      break
    case 'lower':
      band(716, 415, 0.13, 0.78)
      gear(0.36, 0.68, 0.012)
      break
    case 'cut':
      cloth(n > 0.5 ? 0.43 : 0.29, 0.112)
      break
    case 'slice':
      arc(n > 0.5 ? 0.93 : 0.75, n > 0.5 ? 0.182 : 0.15, n > 0.5 ? 0.88 : 1.12)
      break
    case 'execute':
      scrape(0.51, 0, 0.14)
      break
    case 'wound':
      clash('ding', n >= 90 ? 1.19 : 1.08, n >= 90 ? 0.96 : 1)
      break
    case 'block':
      clash('shield', 0.98)
      break
    case 'parry':
      clash('deflect', 1.34)
      break
    case 'finish':
      clash('ding', 1.22, 0.95)
      break
    case 'damage':
      clash('blade', 0.81, 0.87)
      break
    case 'crush':
      clash('shield', 1.17, 0.81)
      break
    case 'death':
      cloth(0.74, 0.56)
      voice(144, 45, 1.6, 0.19, 0, 0.038)
      break
    case 'slain':
      if (dragon) growl(0.95, 1.48)
      else scrape(0.81, 0, 0.68)
      break
    case 'fall':
      stone(0.86)
      if (!dragon) gear(0.61, 0.52, 0.019)
      break
    case 'roll':
      cloth(1.13, 0.38)
      gear(0.3, 0.82)
      break
    case 'rollContact':
      band(436, 144, 0.21, 1.26)
      cloth(0.78, 0.3)
      gear(0.42, 0.73, 0.007)
      break
    case 'sip':
      band(1930, 610, 0.11, 0.39)
      voice(698, 1100, 0.092, 0.138)
      cloth(0.39)
      break
    case 'gulp':
      voice(316, 651, 0.108, 0.19)
      voice(193, 416, 0.109, 0.157, 0.064)
      band(609, 158, 0.21, 0.64)
      break
    case 'heal':
      band(1213, 435, 0.36, 0.53)
      voice(261, 392, 0.36, 0.132)
      voice(392, 523, 0.42, 0.077, 0.031, 0.051)
      break
    case 'wind':
      if (dragon) {
        growl(0.53, 0.49)
        band(620, 187, 0.27, 0.78)
      } else if (marshal) {
        cloth(0.95, 0.39)
        scrape(0.36)
      } else {
        gear(0.57, 0.68)
        scrape(0.57)
      }
      break
    case 'bossArc':
      if (dragon) {
        arc(1.28, kind === 'tail' ? 0.59 : 0.26, 0.62)
        if (kind === 'claw') scrape(0.69)
      } else {
        arc(0.95, kind === 'spin' ? 0.48 : kind === 'quick' ? 0.121 : 0.17, pitch)
      }
      break
    case 'warn':
      band(1430, 480, 0.146, 0.79)
      voice(373, 192, 0.137, 0.098)
      break
    case 'ground':
      low(820, 154, 0.148, 0.98)
      band(1350, 440, 0.092, 0.53)
      break
    case 'evade':
      cloth(1.32, 0.32)
      band(2190, 655, 0.16, 0.38)
      break
    case 'flank':
      band(1260, 386, 0.22, 0.61)
      cloth(0.71, 0.52)
      break
    case 'retreat':
      band(812, 169, 0.19, 1.18)
      wind(0.9, 0.57, 0, 0.011)
      break
    case 'land':
      stone(dragon ? 1.1 : 0.79)
      cloth(0.67, 0.29)
      break
    case 'dash':
      arc(1.46, 0.54, 0.83)
      wind(0.77, 0.55, 0, 0.012)
      break
    case 'wing':
      band(770, 89, 0.48, 1.27)
      cloth(1.1, 0.54)
      wind(1.04, 0.66, 0, 0.022, 0.47)
      break
    case 'roar':
      growl(0.83, 2.16)
      band(1120, 320, 0.09, 0.62)
      band(642, 312, 0.26, 0.87)
      break
    case 'inhale':
      band(163, 1350, 2.93, 0.8, 0, 2.49)
      band(583, 2125, 2.8, 0.54, 0, 2.23, 1.67)
      break
    case 'jet':
      arc(0.87, 0.52, 0.7)
      flame(1, 1.56)
      break
    case 'flame':
      band(520, 145, 0.41, 0.94)
      flame(1.06, n || 3.58)
      break
    case 'scorch':
      band(3350, 610, 0.24, 0.75)
      crackle(0.67, 0.22)
      break
    // Story and interaction cues follow visible events, not subtitle changes.
    case 'embers':
      flame(n * 0.5, 1.84)
      break
    case 'bonfire':
      flame(0.46, 3.82)
      break
    case 'rebirth':
      veil([147, 220, 294], 0.06, 1.67)
      crackle(0.7, 1.32)
      break
    case 'stir':
      cloth(0.41, 0.49)
      gear(0.17, 0.85, 0.05)
      break
    case 'rise':
      gear(0.38, 0.76)
      cloth(0.68, 0.54)
      scrape(0.17, 0.11, 0.51)
      break
    case 'ready':
      gear(0.41, 0.86)
      gear(0.23, 1.12, 0.122)
      break
    case 'mist':
      wind(0.88, 2.53, 0, 0.27, -0.34)
      band(840, 2380, 1.46, 0.22, 0, 0.29, 1.8, 0.36)
      break
    case 'kingRise':
      gear(0.49, 0.61)
      scrape(0.46, 0.12, 0.61)
      gear(0.38, 0.73, 0.41)
      break
    case 'kingSalute':
      steel(0.58, 0.83, 1)
      scrape(0.46, 0.061, 0.71)
      break
    case 'crown':
      crackle(0.59, 1.94)
      band(241, 690, 2.29, 0.51, 0, 1.32)
      break
    case 'ignite':
      flame(0.82, 2.79)
      wind(0.65, 2.2)
      break
    case 'sunburst':
      arc(0.92, 0.85, 0.68)
      flame(0.65, 1.45)
      break
    case 'ashes':
      crackle(0.63, 2.68)
      wind(0.53, 3.57, 0, 0.43, 0.34)
      break
    case 'ascent':
      veil([146.8, 220, 330], 0.066, 3.48)
      band(426, 2390, 3.37, 0.31, 0, 2.19, 1.34, -0.36)
      break
    case 'ray':
      voice(132, 529, 0.95, 0.087, 0, 0.17)
      band(542, 4190, 1.25, 0.38, 0, 0.42)
      break
    case 'rift':
      wind(0.96, 3.39, 0, 0.19, -0.4)
      veil([82, 123, 169], 0.076, 3.16)
      break
    case 'lever':
      gear(0.59, 0.64)
      gear(0.45, 0.47, 0.093)
      band(320, 184, 0.26, 0.92, 0.11)
      break
    case 'chain':
      gear(0.31, rnd(0.39, 0.67))
      band(437, 241, 0.28, 0.54)
      gear(0.2, 0.56, 0.087)
      break
    case 'hoist':
      low(366, 159, 3.49, 0.91, 0, 0.17, 2.1)
      band(308, 412, 3.23, 0.32, 0, 0.37, 3.8, 0.36, 1.81)
      break
    case 'dock':
      band(610, 184, 0.24, 1.15)
      steel(0.36, 0.49, 0.74, 0.033)
      gear(0.37, 0.58, 0.131)
      break
    case 'summit':
      wind(0.73, 3.7, 0, 0.46, 0.54)
      break
    case 'crossing':
      crackle(0.73, 0.68)
      band(3400, 190, 1.69, 0.75, 0, 0.13, 0.7, -0.45)
      wind(0.91, 2.27, 0, 0.24, 0.46)
      break
    case 'shroud':
      wind(0.56, 1.83, 0, 0.22, -0.51)
      cloth(0.59, 0.63)
      break
    case 'reaperBlade':
      scrape(0.67, 0, 0.72)
      steel(0.54, 0.71, 1.05, 0.127)
      break
    case 'fracture':
      crackle(0.7, 1.49)
      growl(0.42, 1.97)
      break
    case 'tear':
      cloth(1.24, 0.7)
      scrape(0.65, 0, 0.54)
      break
    case 'unfurl':
      wind(1.42, 1.2, 0, 0.037, -0.36)
      wind(1.12, 0.93, 0.118, 0.071, 0.6)
      break
    case 'specters':
      veil([110, 164.81, 220], 0.066, 2.36)
      wind(0.53, 1.84)
      break
    case 'shieldWall':
      for (let i = 0; i < 5; i++) {
        const t = i * 0.059
        steel(0.44, rnd(0.51, 0.74), 0.51, t, (i - 2) * 0.37)
        band(565, 173, 0.16, 0.64, t)
      }
      break
    case 'farewell':
      veil([146.83, 220, 293.66, 349.23], 0.052, 3.15)
      break
    case 'bow':
      cloth(0.48, 0.57)
      gear(0.19, 0.81, 0.129)
      break
    case 'dawn':
      veil([196, 246.94, 293.66, 392], 0.055, 3.76)
      wind(0.46, 3.21, 0, 0.47, 0.42)
      break
  }
}
