import fs from 'node:fs'
import { Mp3Encoder } from '@breezystack/lamejs'
const royal = process.argv.includes('--king'),
  legion = process.argv.includes('--legion')
const S = 32000,
  B = royal ? 3.2 : legion ? 2.16 : 2.5,
  N = S * B * 32,
  T = Math.PI * 2,
  channels = [new Float32Array(N), new Float32Array(N)]
let seed = 53
function rand() {
  seed = Math.imul(seed, 16807) >>> 0
  return seed / 4294967296
}
let tables = {}
function voice(at, midi, dur, level, type, pan = 0) {
  const freq = 440 * 2 ** ((midi - 69) / 12),
    ch = type === 'choir',
    ho = type === 'horn',
    sp = type === 'spicc',
    n = ch ? 7 : sp ? 3 : 5
  let key = type + midi
  if (!tables[key]) {
    let table = new Float32Array(4096)
    for (let k = 1; k < 48 && k * freq < (royal || legion ? 4100 : 9700); k++) {
      let f = freq * k,
        g = (m, w) => Math.exp(-(((m - f) / w) ** 2))
      let a = ch
        ? (0.22 + 2 * g(615, 130) + 1.5 * g(1030, 165) + 0.8 * g(2460, 235)) / k ** 1.15
        : ho
          ? (1.6 * g(450, 480) + 0.35 * g(1150, 400)) / k ** 0.8
          : (1 + 0.85 * g(470, 285) + 0.6 * g(2600, 450)) / k ** 1.18
      let p = rand() * T
      for (let j = 0; j < 4096; j++) table[j] += a * Math.sin(p + (T * k * j) / 4096)
    }
    tables[key] = table
  }
  let table = tables[key],
    on = ch ? 0.46 : ho ? 0.17 : sp ? 0.023 : 0.24,
    tail = sp ? 0.13 : ch ? 0.62 : 0.28
  for (let h = 0; h < n; h++) {
    let i0 = Math.round((at + rand() * (sp ? 0.017 : 0.067)) * S),
      phase = rand() * 4096,
      step = ((4096 * freq) / S) * (1 + (rand() - 0.5) * 0.017)
    let l = level / Math.sqrt(n),
      p = pan + (rand() - 0.5) * 0.64,
      L = l * (1 - p),
      R = l * (1 + p),
      v = rand() * T,
      vs = (T * (4.6 + rand() * 1.3)) / S
    for (let i = 0; i < (dur + tail) * S; i++) {
      let t = i / S
      phase += step * (1 + 0.0038 * Math.sin(v + i * vs))
      let y =
        table[phase & 4095] *
        Math.min(1, t / on) *
        Math.min(1, (dur + tail - t) / tail) *
        (sp ? 1 - 0.62 * Math.min(1, t / dur) : 0.8 + 0.2 * Math.sin(t * 3 + v))
      let j = (i0 + i) % N
      channels[0][j] += y * L
      channels[1][j] += y * R
    }
  }
}
function drum(at, amp, f = 49) {
  for (let k = 0; k < 3; k++) {
    let pos = ((at + rand() * 0.034) * S) | 0,
      x = 0,
      F = f * (1 + k * 0.51),
      w = 0
    for (let i = 0; i < S * 2; i++) {
      let t = i / S
      x += (T * F * (1 + 1.9 * Math.exp(-t * 37))) / S
      w += 0.26 * (rand() * 2 - 1 - w)
      let y =
        amp *
        ((Math.sin(x) * Math.exp(-t * (3 + k * 2)) * 0.8) / (k + 1) + w * Math.exp(-t * 12)) *
        Math.min(t * 290, 1)
      for (let c of channels) c[(pos + i) % N] += y
    }
  }
}
function cym(at, amp) {
  let last = 0
  for (let i = -S; i < 3 * S; i++) {
    let t = i / S,
      x = rand() - 0.5,
      y = (x - 0.85 * last) * amp * (t < 0 ? 0.35 * (1 + t) ** 3 : Math.exp(-t * 1.7))
    last = x
    channels[0][(((at * S) | 0) + i + N) % N] += y
    channels[1][(((at * S) | 0) + i + N + 451) % N] += y
  }
}
if (royal) {
  // The Ashen Crown: stately 4/4 brass procession. A descending fourth answers a minor second.
  const ground = [
    36, 36, 32, 31, 36, 37, 32, 31, 29, 32, 36, 34, 32, 29, 31, 31, 36, 34, 32, 31, 29, 36, 37, 31, 32, 34,
    36, 29, 37, 32, 31, 31,
  ]
  const call = [60, 61, 60, 55, 56, 55, 51, 50, 53, 56, 55, 58, 60, 53, 55, 59]
  for (let b = 0; b < 32; b++) {
    const t = b * B,
      root = ground[b],
      third = [29, 36].includes(root) ? 3 : 4
    const force = b < 8 ? 0.76 : b < 16 ? 0.9 : b < 24 ? 1.1 : 0.94
    const motif = call[b % 16]
    voice(t, root, B * 0.98, 0.24, 'horn', -0.22)
    voice(t, root + 7, B * 0.97, 0.15, 'strings', 0.22)
    for (const [i, interval] of [12, 12 + third, 19, 24].entries())
      voice(t, root + interval, B * 0.98, (i === 3 ? 0.09 : 0.17) * force, 'choir', i * 0.19 - 0.29)
    voice(t, motif, B * 0.68, 0.235 * force, 'horn', 0.12)
    voice(t + B * 0.74, call[(b + 1) % 16], B * 0.22, 0.15, 'horn', -0.24)
    if (b >= 8) {
      voice(t, motif + (b >= 16 ? 12 : 0), B * 0.9, 0.117, 'strings', 0.28)
      for (let j = 0; j < 8; j++)
        voice(
          t + j * 0.4,
          root + [0, 7, 12, 7, third + 12, 7, 12, 7][j],
          0.19,
          (j % 2 ? 0.09 : 0.16) * force,
          'spicc',
          -0.25,
        )
    }
    drum(t, 1.16 * force, 46)
    drum(t + 1.6, 0.83 * force, 54)
    if (b % 2 || b >= 16) {
      drum(t + 2.4, 0.6, 61)
      drum(t + 2.8, 0.45, 52)
    }
    if (b % 4 === 3) for (let j = 0; j < 4; j++) drum(t + 2.8 + 0.09 * j, 0.24 + 0.065 * j, 68)
  }
} else if (legion) {
  // The Hollow Host: dissonant 6/8 pursuit in E, low string ostinato, antiphonal horns and uneven war drums.
  const bass = [
    28, 28, 29, 28, 31, 29, 28, 35, 28, 29, 33, 31, 29, 36, 35, 35, 28, 31, 29, 28, 36, 33, 29, 35, 28, 29,
    31, 33, 36, 29, 35, 35,
  ]
  const phrase = [64, 65, 59, 64, 67, 65, 62, 59, 64, 65, 69, 67, 65, 64, 59, 63]
  for (let b = 0; b < 32; b++) {
    const t = b * B,
      root = bass[b],
      v = b < 8 ? 0.85 : b < 16 ? 1 : b < 24 ? 1.12 : 0.92
    const pulse = B / 12,
      third = [28, 33].includes(root) ? 3 : 4
    voice(t, root, B, 0.225, 'strings', 0.15)
    voice(t, root + 7, B, 0.13, 'horn', -0.31)
    voice(t, root + 12, B, 0.19, 'choir', 0.35)
    voice(t, root + third + 12, B, 0.13, 'choir', -0.26)
    const line = phrase[b % 16]
    voice(t, line - 12, 0.88, 0.245, 'horn', -0.16)
    voice(t + 1.08, line - 12 + (b % 2 ? 1 : -5), 0.84, 0.17, 'horn', 0.25)
    if (b >= 4) voice(t, line, B * 0.97, 0.152, 'strings', 0.21)
    if (b >= 12) voice(t, line, B * 0.9, 0.157, 'choir', -0.22)
    for (let j = 0; j < 12; j++) {
      const a = [12, 19, 12, 13, 19, 12, 7, 19, 12, 13, 19, 7][j]
      voice(t + j * pulse, root + a, 0.101, (j % 3 ? 0.099 : 0.218) * v, 'spicc', j % 2 ? 0.34 : -0.34)
      if (b >= 16 && j % 2 === 0) voice(t + j * pulse, root + a + 12, 0.139, 0.079, 'spicc', 0.18)
    }
    for (const j of b % 4 === 3 ? [0, 2, 3, 6, 7, 9, 10, 11] : [0, 3, 5, 6, 9])
      drum(
        t + j * pulse,
        (j === 0 ? 1.19 : j === 6 ? 0.9 : j % 3 ? 0.31 : 0.52) * v,
        j % 3 ? 76 : j === 0 ? 43 : 57,
      )
  }
} else {
  const chords = [
    [38, 45, 53, 57, 62],
    [34, 41, 50, 53, 58],
    [31, 43, 50, 55, 58],
    [33, 40, 49, 52, 57],
    [36, 43, 52, 55, 60],
    [29, 41, 48, 53, 57],
    [39, 46, 51, 55, 58],
  ]
  let prog = [
    0, 0, 1, 3, 0, 2, 6, 3, 0, 1, 5, 4, 2, 1, 6, 3, 0, 1, 4, 3, 0, 2, 1, 3, 1, 4, 0, 0, 6, 2, 3, 3,
  ]
  let melody = [
    69, 65, 67, 64, 65, 62, 63, 61, 74, 72, 69, 67, 70, 69, 67, 64, 77, 76, 72, 73, 74, 70, 69, 76, 77, 79,
    81, 77, 75, 74, 73, 69,
  ]
  for (let b = 0; b < 32; b++) {
    let t = b * B,
      c = chords[prog[b]],
      v = b < 8 ? 0.76 : b < 16 ? 0.91 : 1
    for (let j = 0; j < c.length; j++) {
      voice(t, c[j], B, 0.129 * v, 'strings', j * 0.14 - 0.3)
      if (j > 1) voice(t, c[j] + (b >= 16 ? 12 : 0), B, 0.22 * v, 'choir', 0.26 - j * 0.07)
    }
    voice(t, c[0], B * 0.91, 0.19, 'horn', -0.1)
    voice(t, melody[b] - 12, B * 0.88, 0.146, 'horn', 0.19)
    if (b >= 8) voice(t, melody[b], B, 0.11, 'strings', -0.3)
    if (b >= 16) voice(t, melody[b], B, 0.23, 'choir', 0.18)
    if (b % 4 === 0) cym(t, 0.146)
    drum(t, 1.1 * v)
    if (b % 2 || b >= 8) drum(t + B * 0.5, 0.69, 64)
    if (b % 4 === 3 || b >= 16) {
      drum(t + (B * 5) / 6, 0.6, 72)
      drum(t + (B * 4) / 6, 0.43, 60)
    }
    if (b >= 4)
      for (let j = 0; j < 12; j++) {
        if (b < 8 && j % 2) continue
        voice(t + (j * B) / 12, c[[0, 1, 2, 1, 3, 1][j % 6]], 0.119, j % 3 ? 0.117 : 0.21, 'spicc', -0.32)
        if (b >= 12)
          voice(t + (j * B) / 12, c[[2, 3, 4, 3][j % 4]] + 12, 0.123, j % 2 ? 0.068 : 0.097, 'spicc', 0.35)
      }
  }
}
for (let c of channels) {
  let wet = new Float32Array(N)
  for (let len of [1169, 1871, 2069, 2393, 2767, 3331, 3929, 4861, 5189]) {
    let a = new Float32Array(len),
      k = 0,
      lp = 0
    for (let i = -3 * S; i < N; i++) {
      let j = i < 0 ? N + i : i
      lp += 0.62 * (a[k] - lp)
      a[k] = c[j] + lp * 0.72
      if (++k === len) k = 0
      if (i >= 0) wet[j] += 0.158 * lp
    }
  }
  for (let i = 0; i < N; i++) c[i] = Math.tanh((c[i] + wet[i]) * 0.77) * 29000
}
let enc = new Mp3Encoder(2, S, 160),
  out = []
for (let i = 0; i < N; i += 1152)
  out.push(Buffer.from(enc.encodeBuffer(...channels.map((c) => Int16Array.from(c.subarray(i, i + 1152))))))
out.push(Buffer.from(enc.flush()))
fs.mkdirSync('music', { recursive: true })
fs.writeFileSync(
  'music/' + (royal ? 'crown.mp3' : legion ? 'legion.mp3' : 'requiem.mp3'),
  Buffer.concat(out),
)
