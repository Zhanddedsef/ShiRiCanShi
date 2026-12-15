import * as T from 'three'
import { V, pi, tau, group, mat, flat, ball, cyl, mesh, glow, bake, texture } from './art'
const { sin, cos, abs, pow } = Math
// Parametric fabric panels share the same UV grid for woven folds and moving hems.
function panel(parent, material, cols, rows, shape) {
  const geo = new T.PlaneGeometry(1, 1, cols, rows)
  const pos = geo.attributes.position
  const obj = mesh(parent, geo, material)
  function update(t = 0, run = 0) {
    let i = 0
    for (let j = 0; j <= rows; j++)
      for (let k = 0; k <= cols; k++) {
        const [x, y, z] = shape(k / cols, j / rows, t, run)
        pos.setXYZ(i++, x, y, z)
      }
    pos.needsUpdate = true
    geo.computeVertexNormals()
  }
  update()
  obj.frustumCulled = false
  return update
}
function cord(p, m, points, w) {
  const curve = new T.CatmullRomCurve3(points.map((x) => V(...x)))
  return mesh(p, new T.TubeGeometry(curve, 26, w, 6), m)
}
export const marshalSize = 2.64
// Sculpt the two halves around a real eye opening. Each gold seam follows the same surface.
function deathMask(face, coal, voidMat) {
  const grain = texture(512, (c, n) => {
    c.fillStyle = '#ededdf'
    c.fillRect(0, 0, n, n)
    let seed = 17
    const rnd = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296
    for (let i = 0; i < 36000; i++) {
      c.fillStyle = i % 3 ? '#4a281a33' : '#7753421c'
      c.fillRect(n * rnd(), n * rnd(), 1 + rnd() * 3, 1 + rnd() * 4)
    }
    for (let i = 0; i < 80; i++) {
      let x = n * rnd(),
        y = n * rnd()
      c.beginPath()
      c.moveTo(x, y)
      for (let k = 0; k < 12; k++) c.lineTo((x += rnd() * 16 - 7), (y += rnd() * 9))
      c.lineWidth = 0.25 + rnd()
      c.strokeStyle = '#4f391f77'
      c.stroke()
    }
  })
  const bone = mat(0xe2d3b8, 0.15, 0.51, {
    map: grain,
    bumpMap: grain,
    bumpScale: 0.0018,
    side: T.DoubleSide,
  })
  const gilt = mat(0xebba64, 0.6, 0.35, { emissive: 0x351905, side: T.DoubleSide })
  const dark = mat(0x291b18, 0.25, 0.52, { side: T.DoubleSide })
  const sq = (x) => x * x,
    gauss = (x) => Math.exp(-x * x)
  function surface(x, y, bias = 0) {
    const w = abs(x)
    const depth =
      0.178 -
      0.057 * sq(w / 0.14) -
      0.019 * sq(y / 0.18) +
      0.036 * gauss(w / 0.021) * gauss((y + 0.027) / 0.081) +
      0.016 * gauss((w - 0.069) / 0.04) * gauss((y + 0.026) / 0.028) +
      0.016 * gauss((y - 0.045 - 0.26 * w) / 0.028) -
      0.017 * gauss((w - 0.061) / 0.041) * gauss((y - 0.02) / 0.024)
    return [x, y, -depth - bias]
  }
  for (const s of [-1, 1]) {
    const eye = (u) => 0.002 + u * 0.034
    const gap = (u) => 0.016 * sin(pi * Math.max(0, Math.min(1, (u - 0.12) / 0.72))) ** 0.78
    const upper = (u) => 0.187 - 0.083 * pow(u, 2.8)
    const lower = (u) => -0.184 + 0.053 * u + 0.125 * pow(u, 3.75)
    const side = (u, v) => 0.141 * u * (1 - 0.077 * v ** 3)
    for (let j of [1, -1]) {
      function shape(u, v, bias = 0) {
        let y = eye(u) + j * gap(u)
        return surface(s * side(u, v), y + v * ((j === 1 ? upper(u) : lower(u)) - y), bias)
      }
      panel(face, bone, 78, 46, shape)
      const line = (fn, m, w) =>
        cord(
          face,
          m,
          Array.from({ length: 21 }, (_, i) => fn(i / 20)),
          w,
        )
      line((f) => shape(f, 1, 0.002), gilt, 0.003)
      line((f) => shape(0.115 + 0.73 * f, 0, 0.002), dark, 0.0036)
      line((f) => shape(0.115 + 0.73 * f, 0.037, 0.002), gilt, 0.00155)
      line((f) => shape(0.989, f, 0.002), gilt, 0.0025)
    }
    const pupil = ball(face, coal, s * 0.061, 0.017, -0.148, 0.035, 0.0048, 0.006)
    pupil.rotation.z = 0.24 * s
    ball(face, flat(0xffe4a2), s * 0.059, 0.017, -0.155, 0.0032, 0.009, 0.003)
    // Broken vanes, inlaid beneath the brow.
    for (let i = 0; i < 4; i++) {
      panel(face, i % 2 ? dark : gilt, 4, 36, (u, v) => {
        const x =
          0.014 +
          0.014 * i +
          v * (0.113 - 0.014 * i) +
          0.009 * sin(pi * v) +
          (u - 0.5) * (0.004 + 0.007 * sin(pi * v))
        return surface(s * x, 0.026 + 0.006 * i + (0.128 - 0.014 * i) * v - 0.04 * v * v, 0.003)
      })
    }
    for (let i = 0; i < 5; i++) {
      panel(face, i % 2 ? gilt : dark, 4, 32, (u, v) => {
        const x = 0.027 + 0.017 * i - 0.021 * v + 0.007 * sin(v * pi) + (u - 0.5) * (0.009 - 0.008 * v)
        return surface(s * x, -0.011 + 0.0015 * i - (0.159 - i * 0.014) * v, 0.0025)
      })
    }
    cord(
      face,
      gilt,
      [
        [0.002, 0.165],
        [0.026, 0.114],
        [0.004, 0.034],
        [0, -0.051],
        [0.017, -0.062],
        [0, -0.079],
      ].map(([x, y]) => surface(s * x, y, 0.003)),
      0.002,
    )
    for (let i = 0; i < 4; i++)
      ball(face, gilt, ...surface(s * (0.085 + i * 0.012), -0.049 + 0.012 * i, 0.003), 0.0029)
  }
  const gem = mesh(face, new T.OctahedronGeometry(0.012), coal, ...surface(0, 0.111, 0.008))
  gem.scale.set(0.78, 2.05, 0.48)
}

export function reaper(scene) {
  const root = group(scene),
    pivot = group(root, 0, 0.91, 0),
    body = group(pivot),
    head = group(body, 0, 0.729, -0.036)
  root.scale.setScalar(marshalSize)
  body.scale.set(1.135, 1, 1.08)
  const weave = texture(256, (c, n) => {
    c.fillStyle = '#aaa6a5'
    c.fillRect(0, 0, n, n)
    for (let i = 0; i < n; i++) {
      c.fillStyle = i % 2 ? '#ffffff42' : '#10081778'
      c.fillRect(i, 0, 1, n)
      c.fillRect(0, i, n, 1)
    }
    for (let i = 0; i < 7500; i++) {
      c.fillStyle = i % 2 ? '#28202666' : '#fff7ed55'
      c.fillRect((i * 13) % n, Math.floor(i * i * 1.713) % n, 1, 2 + (i % 9))
    }
  })
  weave.wrapS = weave.wrapT = T.RepeatWrapping
  weave.repeat.set(2, 2)
  const cloth = (c) =>
    mat(c, 0.015, 0.87, { map: weave, side: T.DoubleSide, bumpMap: weave, bumpScale: 0.004 })
  const velvet = cloth(0x393744),
    ash = cloth(0x514b50),
    sable = cloth(0x201e29),
    wine = cloth(0x632226),
    skin = mat(0x343036, 0.01, 0.94),
    voidMat = flat(0x060409),
    coal = flat(0xff5622)
  const chest = group(body)
  panel(chest, velvet, 72, 24, (u, v) => {
    const a = tau * u,
      k =
        0.186 + 0.083 * Math.exp(-((v - 0.21) ** 2) / 0.054) + 0.041 * v ** 6 + 0.012 * sin(15 * a + v * 3)
    return [k * sin(a), 0.552 - 0.66 * v, 0.67 * k * cos(a)]
  })
  // Layered travelling shawl, folded diagonally under the hood.
  for (let i = 0; i < 6; i++) {
    panel(chest, i % 2 ? velvet : ash, 96, 8, (u, v) => {
      const a = tau * u,
        x = sin(a),
        z = cos(a)
      const r = 0.184 + 0.037 * i + 0.043 * v + 0.008 * sin(17 * a + i) + 0.016 * sin(v * pi)
      return [
        x * r,
        0.647 - 0.032 * i - 0.089 * v - 0.12 * Math.max(0, -z) + (0.045 - 0.018 * i) * x,
        z * (r * 0.58 + 0.016),
      ]
    })
  }
  for (let i = 0; i < 4; i++) {
    panel(chest, i === 2 ? wine : sable, 60, 6, (u, v) => {
      const a = tau * u,
        r = 0.21 - 0.006 * i + 0.012 * sin(pi * v) + 0.007 * sin(17 * a + v)
      return [r * sin(a), -0.073 + i * 0.043 + v * 0.063 + 0.041 * sin(a + i * 0.61), 0.72 * r * cos(a)]
    })
  }
  for (let i = 0; i < 3; i++) {
    cord(
      chest,
      i === 2 ? wine : ash,
      [
        [-0.29, 0.48, -0.123],
        [-0.18, 0.37 - i * 0.027, -0.21],
        [0.038, 0.26 - i * 0.045, -0.21],
        [0.225, 0.4 - i * 0.025, -0.16],
        [0.31, 0.47, -0.087],
      ],
      0.007,
    )
  }
  bake(chest, true)
  const face = group(head)
  ball(face, voidMat, 0, -0.012, -0.036, 0.131, 0.171, 0.122)
  // The hood runs from a peaked, open front rim to a gathered knot behind the head.
  panel(face, velvet, 96, 38, (u, v) => {
    const a = u * tau,
      x = sin(a),
      y = cos(a),
      f = 1 - v ** 2
    const r =
      (0.167 + 0.027 * sin(pi * v) + 0.009 * sin(a * 11 + v * 3) + 0.005 * cos(17 * a)) * Math.sqrt(f)
    return [
      x * r,
      y * r * 1.29 + 0.058 * v - 0.067 * v * v + 0.061 * Math.max(0, y) ** 14 * (1 - v) ** 4,
      -0.14 - 0.103 * Math.max(0, y) ** 4 * (1 - v) ** 3 + 0.35 * v - 0.017 * sin(4 * a + v),
    ]
  })
  for (let i = 0; i < 2; i++)
    panel(face, i ? ash : sable, 96, 5, (u, v) => {
      const a = u * tau,
        x = sin(a),
        y = cos(a),
        r = 0.169 + 0.009 * sin(a * 11) + 0.005 * cos(17 * a) + 0.003 * sin(pi * v) - i * 0.006
      return [
        x * r,
        y * r * 1.29 + 0.061 * Math.max(0, y) ** 14,
        -0.142 - 0.103 * Math.max(0, y) ** 4 - 0.017 * sin(4 * a) + v * 0.029 - 0.003 * i,
      ]
    })
  deathMask(face, coal, voidMat)
  bake(face, true)
  for (let s of [-1, 1]) glow(head, 0xff3000, s * 0.061, 0.017, -0.171, 0.083, 0.79)
  const tails = []
  for (let i = 0; i < 2; i++) {
    tails.push(
      panel(pivot, i ? sable : velvet, 112, 27, (u, v, t, run) => {
        const a = (u - 0.5) * (tau - 0.48 * v ** 2) + i * 0.16
        const pleat = sin(17 * a + 0.6 * v) + 0.33 * sin(28 * a - v)
        const r = 0.211 + (0.23 + 0.035 * i) * v + 0.022 * pleat * (0.5 + v) + 0.067 * run * v
        const h = (i ? 0.57 : 0.79) - 0.085 * abs(sin(7.5 * a)) - 0.083 * abs(sin(19 * a)) ** 10
        return [
          r * sin(a) + 0.035 * sin(t * 2 + 3 * u) * v,
          0.052 - v * h,
          r * cos(a) * 0.85 + v * v * (0.06 + 0.15 * run),
        ]
      }),
    )
  }
  for (let j = 0; j < 2; j++) {
    tails.push(
      panel(body, j ? velvet : sable, 124, 38, (u, v, t, run) => {
        const s = 2 * u - 1,
          a = s * (2.01 - 0.91 * v),
          f = v * v
        const wind = sin(3.13 * t - 6 * v + 2 * s) + 0.36 * sin(5 * t - 9 * v - 6 * s)
        const pleat = sin(u * 83 + v * 2 + 0.45 * wind) + 0.32 * sin(u * 151 + v)
        const r = 0.31 + 0.49 * v + 0.046 * pleat * (v + 0.25) + 0.025 * j
        const length =
          (j ? 1.18 : 1.49) -
          0.12 * s * s -
          0.092 * abs(sin(u * 32)) -
          0.16 * abs(sin(u * 68)) ** 15 -
          0.17 * run * f
        return [
          r * sin(a) + f * (0.12 * wind + 0.14),
          0.536 - v * length + 0.06 * f * wind - 0.019 * pleat,
          r * 0.69 * cos(a) + 0.056 + 0.047 * j + v * (0.104 + 0.54 * run) + 0.13 * f * wind,
        ]
      }),
    )
  }
  for (let s of [-1, 1]) {
    tails.push(
      panel(body, wine, 8, 26, (u, v, t, run) => [
        s * (0.12 + 0.13 * v + 0.044 * sin(t * 3.5 - v * 6) * v + 0.066 * (u - 0.5)),
        0.043 - v * (0.61 + s * 0.112 - 0.1 * u),
        -0.154 - v * (0.17 + 0.079 * sin(4 * t - v * 8)) + 0.05 * run * v,
      ]),
    )
  }
  const arms = [],
    legs = []
  for (let s of [-1, 1]) {
    const thigh = group(pivot, s * 0.109, -0.024, 0),
      shin = group(thigh, 0, -0.424, 0),
      foot = group(shin, 0, -0.422, 0)
    cyl(thigh, sable, 0, -0.198, 0, 0.123, 0.087, 0.48)
    cyl(shin, velvet, 0, -0.216, 0, 0.09, 0.058, 0.442)
    for (let j = 0; j < 8; j++)
      cyl(
        shin,
        j % 2 ? sable : ash,
        0,
        -0.32 + 0.032 * j,
        0,
        0.075 + 0.003 * j,
        0.072 + 0.003 * j,
        0.032,
      ).rotation.z = 0.12 * sin(j)
    ball(foot, sable, 0, 0.023, -0.043, 0.079, 0.081, 0.146)
    ball(foot, skin, 0, -0.014, -0.081, 0.086, 0.041, 0.149)
    bake(shin, true)
    legs.push({ s, thigh, shin, foot })
    const shoulder = group(body, s * 0.248, 0.466, 0),
      upper = group(body),
      lower = group(body),
      hand = group(body)
    ball(shoulder, velvet, 0, 0, 0, 0.112, 0.109, 0.124)
    panel(upper, velvet, 42, 16, (u, v) => {
      const a = tau * u,
        r = 0.106 + 0.026 * sin(pi * v) + 0.009 * cos(11 * a + v) + 0.005 * sin(v * 32)
      return [r * sin(a), v * 1.19 - 0.085, r * cos(a)]
    })
    ball(lower, sable, 0, 0.2, 0, 0.106, 0.42, 0.108)
    cyl(lower, skin, 0, 0.58, 0, 0.053, 0.096, 0.87)
    for (let i = 0; i < 10; i++)
      cyl(
        lower,
        i % 3 ? velvet : ash,
        0,
        0.27 + i * 0.071,
        0,
        0.099 - 0.004 * i,
        0.106 - 0.004 * i,
        0.083,
        18,
      ).rotation.z = 0.31 * sin(i)
    ball(hand, skin, 0, 0, 0, 0.063, 0.084, 0.055)
    for (let i = 0; i < 4; i++) {
      const finger = group(hand, 0, 0.051 - i * 0.033, -0.032)
      finger.rotation.z = s < 0 ? -0.82 : 0
      ball(finger, skin, 0.016, 0, -0.016, 0.057, 0.018, 0.021)
      ball(finger, skin, -0.04, 0, 0.005, 0.021, 0.017, 0.04)
    }
    bake(lower, true)
    bake(hand, true)
    arms.push({ s, shoulder, upper, lower, hand })
  }
  const left = arms[0].hand,
    right = arms[1].hand,
    shield = group(left),
    sword = group(right)
  const base = group(sword, 0, 0.2, 0),
    tip = group(sword, 0.16, 2.34, 0)
  const blade = mat(0x26202a, 0.69, 0.43),
    edge = mat(0x99909b, 0.78, 0.3)
  cyl(sword, skin, 0, -0.03, 0, 0.029, 0.03, 0.65)
  for (let i = 0; i < 19; i++)
    cyl(sword, wine, 0, -0.314 + 0.031 * i, 0, 0.034, 0.034, 0.013).rotation.z = 0.24
  cord(
    sword,
    blade,
    [
      [-0.22, 0.34, 0],
      [-0.134, 0.214, 0],
      [0, 0.186, 0],
      [0.122, 0.212, 0],
      [0.219, 0.131, 0],
    ],
    0.036,
  )
  const shape = new T.Shape()
  shape.moveTo(-0.049, 0.184)
  shape.lineTo(-0.13, 0.37)
  shape.quadraticCurveTo(-0.052, 1.34, -0.234, 2.47)
  shape.quadraticCurveTo(0.162, 2.26, 0.174, 1.89)
  shape.lineTo(0.141, 0.68)
  shape.lineTo(0.177, 0.48)
  shape.lineTo(0.052, 0.184)
  shape.closePath()
  mesh(
    sword,
    new T.ExtrudeGeometry(shape, {
      depth: 0.055,
      bevelSegments: 3,
      bevelSize: 0.012,
      bevelThickness: 0.011,
      curveSegments: 28,
    }),
    blade,
    0,
    0,
    -0.0275,
  )
  tip.position.set(-0.234, 2.47, 0)
  for (let s of [-1, 1]) {
    let z = s * 0.04
    cord(
      sword,
      edge,
      [
        [0.144, 0.7, z],
        [0.176, 1.87, z],
        [0.141, 2.07, z],
        [0.044, 2.26, z],
        [-0.22, 2.464, z],
      ],
      0.01,
    )
    const fissure = Array.from({ length: 21 }, (_, i) => [
      0.023 * sin(17 * i) + 0.018 - 0.123 * (i / 20) ** 6,
      0.35 + i * 0.098,
      z,
    ])
    cord(sword, coal, fissure, 0.0065)
    for (let i = 2; i < 19; i += 4) {
      const [x, y] = fissure[i]
      cord(
        sword,
        coal,
        [
          [x, y, z],
          [x - 0.042, y + 0.06, z],
          [x - 0.032, y + 0.08, z],
          [x - 0.091, y + 0.14, z],
        ],
        0.003,
      )
    }
  }
  bake(sword, true)
  return {
    root,
    pivot,
    body,
    head,
    arms,
    legs,
    left,
    right,
    sword,
    shield,
    tip,
    base,
    blade,
    cape: (t, speed) => {
      for (const update of tails) update(t, speed)
    },
  }
}
