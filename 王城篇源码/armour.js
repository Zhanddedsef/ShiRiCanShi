import * as T from 'three'
import {
  box,
  ball,
  cyl,
  mesh,
  rod,
  tor,
  V,
  tau,
  pi,
  group,
  bake,
  mat,
  rng,
  texture,
  flat,
  glow,
  shade,
  cloth,
} from './art'
import { iron } from './pbr'
function forge(p, m, rows, flutes = 0, wrap = 1, n = 48) {
  let g = new T.PlaneGeometry(1, 1, n, rows.length - 1),
    { position, uv } = g.attributes
  for (let i = 0; i < rows.length; i++) {
    let [y, w, d, z = 0, ridge = 0, drop = 0] = rows[i]
    for (let j = 0; j <= n; j++) {
      let a = (j / n - 0.5) * tau * wrap,
        v = Math.cos(a),
        u = Math.sin(a),
        f = 1 + flutes * (Math.cos(a * 20) * 0.026 + Math.cos(a * 40) * 0.006)
      let k = j + (n + 1) * i
      position.setXYZ(
        k,
        w * u * f,
        y - drop * Math.pow(Math.abs(v), 4),
        z - d * v * f - ridge * Math.exp(-Math.abs(a) * 6),
      )
      uv.setXY(k, j / n, i / (rows.length - 1))
    }
  }
  let a = g.index.array
  for (let i = 0; i < a.length; i += 3) {
    let k = a[i]
    a[i] = a[i + 2]
    a[i + 2] = k
  }
  g.computeVertexNormals()
  return mesh(p, g, m)
}
function wire(p, m, r, pts) {
  return mesh(
    p,
    new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((a) => V(...a))), Math.max(8, pts.length * 2), r, 5),
    m,
  )
}
function border(p, m, y, w, d, drop = 0, th = 0.005, z = 0) {
  let pts = []
  for (let i = 0; i <= 32; i++) {
    let a = (tau * i) / 32
    pts.push([w * Math.sin(a), y - drop * Math.cos(a) ** 4, z + d * Math.cos(a)])
  }
  wire(p, m, th, pts)
}
function row(p, m, y, w, d, count, size, drop = 0) {
  for (let i = 0; i < count; i++) {
    let a = ((i + 0.5) * tau) / count
    mesh(p, stud, m, w * Math.sin(a), y - drop * Math.cos(a) ** 4, d * Math.cos(a)).scale.setScalar(size)
  }
}
const stud = new T.SphereGeometry(1, 7, 5)
export function damask(boss) {
  return texture(1024, (c, s) => {
    c.fillStyle = boss ? '#481817' : '#262331'
    c.fillRect(0, 0, s, s)
    c.translate(s / 2, 0)
    let line = (x, y, X, Y) => {
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(X, Y)
      c.stroke()
    }
    c.fillStyle = boss ? '#371117' : '#681a13'
    c.fillRect(-119, 0, 238, s)
    c.strokeStyle = '#c09452'
    function curl(x, y, a, l, n) {
      let X = x + Math.sin(a) * l,
        Y = y + Math.cos(a) * l
      c.beginPath()
      c.moveTo(x, y)
      c.quadraticCurveTo(x + Math.sin(a - 0.4) * l * 0.71, y + Math.cos(a - 0.4) * l * 0.71, X, Y)
      c.lineWidth = 0.65 + n * 0.61
      c.stroke()
      if (n > 0) {
        curl(X, Y, a + 0.84, l * 0.83, n - 1)
        curl(X, Y, a - 0.61, l * 0.71, n - 1)
      } else {
        c.beginPath()
        c.ellipse(X, Y, 1.65, 5, -a, 0, tau)
        c.fill()
      }
    }
    c.fillStyle = '#c09558'
    for (let s of [-1, 1]) {
      c.save()
      c.scale(s, 1)
      for (let x of [96, 101, 116, 126, 129, 439, 450, 462, 483]) {
        c.lineWidth = x === 116 ? 6 : 1.9
        line(x, 0, x, 1010)
      }
      for (let y = 14; y < 1000; y += 22) {
        c.save()
        c.translate(111, y)
        c.rotate(0.785)
        c.strokeRect(-5, -5, 10, 10)
        c.restore()
      }
      for (let y of [210, 324, 450, 600, 778, 866]) {
        curl(0, y, 0.65, 36, 4)
        curl(94, y, -2.7, 21, 4)
      }
      for (let i = 0; i < 6; i++) {
        let y = 206 + i * 22
        c.beginPath()
        c.moveTo(42, y + 44)
        c.bezierCurveTo(161, y + 5, 196 - i * 13, y - 92, 264 - i * 14, y - 86)
        c.quadraticCurveTo(164, y + 48, 42, y + 44)
        c.stroke()
      }
      for (let y of [856, 861, 872]) {
        c.beginPath()
        c.moveTo(120, y + 83)
        c.lineTo(344, y)
        c.lineTo(441, y)
        c.stroke()
      }
      c.restore()
    }
    for (let [y, r] of [
      [256, 115],
      [256, 108],
      [256, 68],
      [547, 70],
      [547, 64],
      [734, 45],
    ]) {
      c.beginPath()
      c.arc(0, y, r, 0, tau)
      c.stroke()
    }
    c.beginPath()
    c.moveTo(0, 125)
    c.lineTo(26, 239)
    c.lineTo(0, 727)
    c.lineTo(-26, 239)
    c.fill()
    c.globalAlpha = 0.14
    for (let i = -512; i < 1024; i += 2) {
      c.fillStyle = '#000'
      c.fillRect(i, 0, 1, 1024)
      c.fillStyle = '#ffc88d'
      c.fillRect(-512, i, 1024, 1)
    }
    for (let i = 0; i < 82000; i++) {
      c.fillStyle = i % 3 ? '#1c1110' : '#d1a688'
      c.fillRect(rng() * 1024 - 512, rng() * 1024, 1 + rng() * 3, rng() * 10)
    }
    c.globalAlpha = 1
    let g = c.createLinearGradient(0, 0, 0, s)
    g.addColorStop(0, '#0c0808aa')
    g.addColorStop(0.26, '#0f080700')
    g.addColorStop(0.77, '#09080918')
    g.addColorStop(1, '#0a0705dc')
    c.fillStyle = g
    c.fillRect(-512, 0, 1024, s)
  })
}
export function suit(scene, boss) {
  const steel = iron(boss ? 0x95918d : 0xe5e7e6, 0.63, 0.74),
    gold = iron(0xffc774, 0.61, 0.71),
    edge = iron(boss ? 0xcfa571 : 0xffdda1, 0.55, 0.77),
    black = iron(0x484143, 0.95, 0.37),
    leather = iron(0x65392b, 1, 0.1),
    fabric = mat(boss ? 0x481010 : 0x471615, 0.05, 0.91, { side: T.DoubleSide }),
    blade = iron(0xd1d1d1, 0.49),
    hot = flat(boss ? 0xff6827 : 0x906340)
  const root = group(scene),
    pivot = group(root, 0, 0.91, 0),
    body = group(pivot),
    g = group(body),
    h = group(body, 0, 0.719, -0.032)
  root.scale.setScalar(boss ? 2.15 : 1)
  shade(root, 2.65)
  const cape = cloth(
    body,
    mat(0xffffff, 0.07, 0.84, {
      map: damask(boss),
      bumpMap: steel.roughnessMap,
      bumpScale: 0.016,
      side: T.DoubleSide,
    }),
    0,
    0.54,
    0.181,
    boss ? 1.21 : 0.72,
    1.409,
    0.292,
    boss ? 0.19 : 0.09,
  )
  forge(
    g,
    black,
    [
      [0.64, 0.103, 0.103],
      [0.56, 0.15, 0.132],
      [0.49, 0.235, 0.135],
      [0.25, 0.196, 0.151],
      [-0.093, 0.205, 0.152],
    ],
    1,
  )
  for (let j = 0; j < 4; j++) {
    let y = 0.23 - j * 0.056,
      w = 0.198 - j * 0.006,
      d = 0.153 - j * 0.004
    forge(
      g,
      steel,
      [
        [y + 0.09, w + 0.01, d + 0.011],
        [y + 0.032, w - 0.003, d],
        [y, w, d, 0, 0.022, 0.022],
        [y - 0.006, w - 0.006, d - 0.003, 0, 0.022, 0.021],
      ],
      0.58,
    )
    border(g, edge, y, w + 0.002, d + 0.004, 0.023, 0.004)
  }
  forge(
    g,
    steel,
    [
      [0.599, 0.115, 0.097],
      [0.562, 0.194, 0.116],
      [0.527, 0.259, 0.135],
      [0.448, 0.263, 0.167, 0, 0.028],
      [0.39, 0.246, 0.187, 0, 0.037],
      [0.31, 0.218, 0.177, 0, 0.031, 0.018],
      [0.235, 0.206, 0.159, 0, 0.039, 0.046],
      [0.235, 0.189, 0.147, 0, 0, 0.045],
    ],
    0.34,
  )
  for (let s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      let x = s * (0.19 - i * 0.021)
      wire(g, i % 2 ? edge : gold, 0.0036, [
        [x, 0.506, -0.108 - i * 0.008],
        [x * 0.98, 0.432, -0.129 - i * 0.013],
        [x * 0.61, 0.334, -0.159 - i * 0.008],
        [x * 0.13, 0.215, -0.189],
      ])
    }
    wire(g, edge, 0.007, [
      [s * 0.188, 0.563, -0.079],
      [s * 0.142, 0.507, -0.137],
      [s * 0.077, 0.466, -0.167],
      [0, 0.426, -0.212],
    ])
    for (let i = 0; i < 9; i++)
      ball(g, gold, s * (0.021 + i * 0.019), 0.437 + i * 0.012, -0.201 + i * 0.012, 0.006)
    let pin = group(g, s * 0.186, 0.482, -0.139)
    pin.rotation.y = -s * 0.54
    ball(pin, gold, 0, 0, 0, 0.048, 0.052, 0.018)
    tor(pin, black, 0, 0, -0.012, 0.033, 0.006, 18)
    for (let k = 0; k < 9; k++)
      ball(pin, edge, 0.023 * Math.sin((k * tau) / 9), 0.023 * Math.cos((k * tau) / 9), -0.018, 0.007)
  }
  for (let j = 0; j < 5; j++)
    border(g, j === 3 ? edge : black, 0.55 + j * 0.014, 0.165 - j * 0.011, 0.148 - j * 0.009, 0.028, 0.016)
  forge(
    g,
    leather,
    [
      [0.073, 0.198, 0.167],
      [0.006, 0.204, 0.168],
    ],
    0,
  )
  border(g, gold, 0.066, 0.201, 0.169)
  border(g, gold, 0.012, 0.206, 0.17)
  row(g, gold, 0.041, 0.208, 0.172, 18, 0.007)
  box(g, gold, 0, 0.036, -0.174, 0.09, 0.061, 0.017)
  box(g, leather, 0, 0.037, -0.187, 0.065, 0.035, 0.009)
  for (let i = 0; i < 4; i++) {
    let w = 0.221 + i * 0.019,
      d = 0.169 + i * 0.011,
      y = -i * 0.051
    forge(
      g,
      steel,
      [
        [y + 0.021, w - 0.012, d - 0.007],
        [y - 0.024, w, d],
        [y - 0.04, w + 0.007, d + 0.011, 0, 0, 0.02],
      ],
      0.44,
    )
    border(g, edge, y - 0.038, w + 0.008, d + 0.012, 0.019, 0.004)
    row(g, gold, y - 0.018, w + 0.003, d + 0.008, 16, 0.005, 0.014)
  }
  let tab = group(g, 0, -0.058, -0.169)
  tab.rotation.x = 0.19
  forge(
    tab,
    fabric,
    [
      [0, 0.106, 0.02],
      [-0.17, 0.125, 0.031],
      [-0.32, 0.116, 0.038],
      [-(boss ? 0.54 : 0.39), 0.085, 0.041, 0, 0, 0.092],
    ],
    1.25,
    0.42,
  )
  for (let s of [-1, 1])
    wire(tab, gold, 0.004, [
      [s * 0.087, 0, -0.014],
      [s * 0.103, -0.18, -0.022],
      [s * 0.078, -(boss ? 0.54 : 0.39), -0.026],
      [0, -(boss ? 0.628 : 0.48), -0.044],
    ])
  if (boss) {
    // Layered mantle of scorched black feathers
    let fur = mat(0x231e1b, 0.17, 0.68, {
      side: T.DoubleSide,
      bumpMap: steel.roughnessMap,
      bumpScale: 0.015,
    })
    for (let i = 0; i < 680; i++) {
      let a = i * 2.39996,
        x = Math.sin(a),
        z = Math.cos(a),
        layer = rng(),
        w = 0.004 + rng() * 0.017
      if (Math.abs((a % tau) - pi) < 0.22) continue
      let shaft = group(g, 0.174 * x, 0.577 + layer * 0.032, 0.121 * z)
      shaft.rotation.y = a
      let geo = new T.PlaneGeometry(1, 1, 2, 6),
        pos = geo.attributes.position
      let len = 0.149 + rng() * 0.143 - 0.052 * layer,
        bias = (rng() - 0.5) * 0.091
      for (let j = 0; j < pos.count; j++) {
        let v = Math.floor(j / 3) / 6,
          m = (j % 3) - 1
        pos.setXYZ(
          j,
          w * m * (1 - v ** 3) + v * bias,
          -len * v * v + 0.066 * Math.sin(pi * v),
          (0.142 + layer * 0.043) * (1 - (1 - v) ** 3) - Math.abs(m) * 0.009,
        )
      }
      geo.computeVertexNormals()
      mesh(shaft, geo, i % 31 === 0 ? edge : fur)
    }
    for (let i = 0; i < 3; i++) {
      let R = 0.155 + i * 0.036
      let pts = []
      for (let k = -16; k <= 16; k++) {
        let a = k * 0.071
        pts.push([Math.sin(a) * 0.345, 0.543 - (0.191 + i * 0.026) * Math.cos(a), -0.288 * Math.cos(a)])
      }
      wire(g, gold, 0.004, pts)
    }

    for (let r of [0.076, 0.055]) tor(g, gold, 0, 0.4, -0.287, r, 0.007)
    for (let i = 0; i < 16; i++) {
      let a = (tau * i) / 16
      rod(
        g,
        edge,
        [0.052 * Math.sin(a), 0.4 + 0.052 * Math.cos(a), -0.289],
        [0.087 * Math.sin(a), 0.4 + 0.087 * Math.cos(a), -0.29],
        0.006,
        0.001,
      )
    }
    ball(g, hot, 0, 0.4, -0.288, 0.039)
  }
  bake(g, true)
  forge(
    h,
    black,
    [
      [0.152, 0.076, 0.108],
      [0.067, 0.116, 0.14],
      [-0.104, 0.116, 0.127],
      [-0.161, 0.102, 0.11],
    ],
    0.45,
  )
  forge(
    h,
    steel,
    [
      [0.223, 0.002, 0.012, 0.032],
      [0.195, 0.061, 0.085, 0.026],
      [0.158, 0.102, 0.122, 0.011],
      [0.11, 0.12, 0.141],
      [0.057, 0.129, 0.151, 0, 0.012, 0.016],
      [0.051, 0.124, 0.146, 0, 0.013, 0.016],
    ],
    0.3,
  )
  for (let j = 0; j < 3; j++)
    border(h, j === 1 ? black : edge, 0.053 + j * 0.007, 0.132, 0.153, 0.013, 0.003)
  row(h, gold, 0.082, 0.129, 0.151, 24, 0.004, 0.017)
  forge(
    h,
    steel,
    [
      [0.033, 0.123, 0.148, 0, 0.039, 0.021],
      [-0.034, 0.12, 0.135, 0, 0.044],
      [-0.086, 0.108, 0.124, -0.006, 0.028, 0.02],
      [-0.106, 0.094, 0.102, 0, 0.023, 0.021],
    ],
    0.23,
    0.72,
  )
  for (let j = 0; j < 3; j++) {
    let y = -0.066 - j * 0.029
    forge(
      h,
      j === 2 ? edge : steel,
      [
        [y + 0.026, 0.109, 0.132],
        [y, 0.127, 0.153],
      ],
      0.2,
      0.62,
    ).rotation.y = pi
  }
  for (let s of [-1, 1]) {
    wire(h, edge, 0.004, [
      [s * 0.126, 0.04, 0],
      [s * 0.1, 0.033, -0.094],
      [s * 0.061, 0.019, -0.133],
      [0, 0.011, -0.19],
    ])
    wire(h, hot, boss ? 0.006 : 0.002, [
      [s * 0.016, 0.026, -0.159],
      [s * 0.052, 0.031, -0.139],
      [s * 0.1, 0.042, -0.087],
    ])
    for (let j = 0; j < 6; j++) {
      let x = (0.028 + 0.013 * j) * s
      wire(h, black, 0.003, [
        [x, -0.006, -0.146 + 0.006 * j],
        [x * 0.93, -0.057, -0.138 + 0.006 * j],
      ])
    }
    for (let j = 0; j < 4; j++) ball(h, gold, s * 0.116, 0.013 - j * 0.024, -0.041, 0.004)
    ball(h, edge, 0.126 * s, 0.057, 0, 0.015, 0.027, 0.027)
  }
  wire(h, gold, 0.006, [
    [0, -0.122, -0.15],
    [0, -0.034, -0.18],
    [0, 0.013, -0.191],
    [0, 0.071, -0.164],
    [0, 0.156, -0.122],
    [0, 0.218, 0.021],
    [0, 0.141, 0.137],
    [0, 0.043, 0.149],
  ])
  if (boss) {
    for (let j = 0; j < 3; j++) border(h, gold, 0.103 + j * 0.019, 0.141, 0.163, 0.02, 0.009)
    for (let i = 0; i < 19; i++) {
      let a = (i * tau) / 19,
        l = 0.19 + 0.119 * Math.cos(5 * a) ** 2 + 0.08 * rng(),
        x = Math.sin(a),
        z = Math.cos(a),
        m = group(h, x * 0.123, 0.114, z * 0.151)
      m.rotation.y = a
      m.rotation.x = 0.27 + 0.28 * rng()
      forge(
        m,
        i % 2 ? edge : gold,
        [
          [l, 0.001, 0.001, 0.055],
          [l * 0.58, 0.009, 0.012, 0.017],
          [l * 0.31, 0.019, 0.014, 0.007],
          [0.036, 0.025, 0.015],
          [0, 0.022, 0.021],
        ],
        0,
        1,
        14,
      )
      wire(m, black, 0.002, [
        [0, 0.015, 0.019],
        [0, l * 0.38, 0.022],
        [0, l * 0.8, 0.047],
      ])
    }
    glow(h, 0xff3404, 0, 0.034, -0.177, 0.33, 0.94)
  }
  bake(h, true)
  let legs = [],
    arms = []
  for (let s of [-1, 1]) {
    let thigh = group(pivot, 0.109 * s, -0.024, 0),
      shin = group(thigh, 0, -0.424, 0),
      foot = group(shin, 0, -0.422, 0)
    forge(
      thigh,
      black,
      [
        [0.014, 0.113, 0.118],
        [-0.175, 0.105, 0.114],
        [-0.42, 0.072, 0.073],
      ],
      0.78,
    )
    forge(
      thigh,
      steel,
      [
        [-0.091, 0.113, 0.119],
        [-0.19, 0.11, 0.121],
        [-0.311, 0.091, 0.103],
        [-0.37, 0.085, 0.098],
      ],
      0.88,
    )
    for (let i = 0; i < 4; i++)
      border(
        thigh,
        i % 2 ? gold : black,
        -0.277 - i * 0.022,
        0.102 - i * 0.004,
        0.112 - i * 0.004,
        0.02,
        0.006,
      )
    bake(thigh, true)
    forge(
      shin,
      steel,
      [
        [-0.049, 0.081, 0.087],
        [-0.124, 0.087, 0.097, 0.014, 0.03],
        [-0.193, 0.081, 0.096, 0.022, 0.036],
        [-0.28, 0.061, 0.069, 0.015, 0.024],
        [-0.371, 0.058, 0.069, 0, 0.014],
        [-0.395, 0.073, 0.081],
      ],
      0.71,
    )
    forge(
      shin,
      steel,
      [
        [0.074, 0.077, 0.101],
        [0.002, 0.098, 0.123, 0, 0.018],
        [-0.065, 0.093, 0.111, 0, 0.015, 0.027],
        [-0.071, 0.083, 0.094],
      ],
      0.56,
    )
    for (let i of [0.053, -0.061, -0.114, -0.334, -0.388])
      border(shin, edge, i, i < -0.3 ? 0.067 : 0.094, i < -0.3 ? 0.079 : 0.111, 0.012, 0.005)
    bake(shin, true)
    box(foot, black, 0, -0.058, -0.047, 0.139, 0.056, 0.254)
    ball(foot, leather, 0, -0.014, -0.054, 0.078, 0.074, 0.16)
    for (let i = 0; i < 6; i++) {
      let plate = group(foot, 0, 0.019 - i * 0.009, -0.015 - i * 0.031)
      plate.rotation.x = 0.27
      forge(
        plate,
        steel,
        [
          [0.048, 0.061, 0.045],
          [0.012, 0.078, 0.051],
          [-0.032, 0.079, 0.05],
        ],
        0.18,
        1,
        20,
      )
    }
    bake(foot, true)
    legs.push({ s, thigh, shin, foot })
    let shoulder = group(body, s * 0.248, 0.466, 0),
      upper = group(body),
      lower = group(body),
      hand = group(body)
    shoulder.scale.setScalar(boss ? 1.22 : 1)
    for (let i = 0; i < 4; i++) {
      let y = 0.002 - i * 0.045,
        w = 0.159 - i * 0.011,
        d = 0.182 - i * 0.013
      let pad = group(shoulder, s * i * 0.008, 0, 0)
      pad.rotation.z = -s * (0.11 + i * 0.09)
      forge(
        pad,
        steel,
        [
          [y + 0.119, 0.001, 0.001],
          [y + 0.109, 0.058, 0.074],
          [y + 0.082, w * 0.75, d * 0.71],
          [y + 0.042, w * 0.948, d * 0.95],
          [y, w, d],
          [y - 0.014, w + 0.003, d + 0.004],
          [y - 0.018, w - 0.016, d - 0.005],
        ],
        0.69,
      )
      border(pad, edge, y - 0.011, w + 0.005, d + 0.006, 0, 0.004)
      row(pad, gold, y + 0.006, w + 0.002, d + 0.003, 20, 0.004)
    }
    if (boss)
      for (let j = 0; j < 9; j++) {
        let a = group(shoulder, s * 0.06, 0.04, j * 0.033 - 0.134)
        a.rotation.z = -s * (0.99 - j * 0.051)
        a.rotation.x = (j - 4) * 0.144
        forge(
          a,
          j % 2 ? gold : steel,
          [
            [0.22 + rng() * 0.123, 0.001, 0.001, 0.048],
            [0.178, 0.013, 0.009, 0.018],
            [0.106, 0.026, 0.017, 0.008],
            [0.039, 0.051, 0.025],
            [0, 0.056, 0.031],
          ],
          0.35,
          1,
          18,
        )
      }
    for (let j = 0; j < 20; j++) {
      let a = (j * tau) / 20,
        points = []
      for (let k = 0; k < 6; k++) {
        let b = a + Math.sin(k * 0.75) * 0.081
        let r = [0.45, 0.62, 0.773, 0.886, 0.948, 1.012][k]
        points.push([
          r * 0.159 * Math.sin(b),
          [0.108, 0.098, 0.082, 0.063, 0.043, 0.014][k],
          r * 0.182 * Math.cos(b),
        ])
      }
      wire(shoulder, j % 2 ? black : edge, 0.00193, points)
    }
    bake(shoulder, true)
    forge(
      upper,
      black,
      [
        [1, 0.07, 0.074],
        [0.67, 0.088, 0.09],
        [0.32, 0.081, 0.085],
        [0, 0.077, 0.078],
      ],
      0.71,
    )
    for (let i = 0; i < 6; i++)
      cyl(upper, i % 2 ? black : steel, 0, 0.48 + i * 0.072, 0, 0.084, 0.089, 0.081, 22)
    bake(upper, true)
    forge(
      lower,
      steel,
      [
        [1, 0.058, 0.058],
        [0.89, 0.06, 0.059],
        [0.6, 0.063, 0.067],
        [0.31, 0.078, 0.081],
        [0.14, 0.071, 0.079],
        [0, 0.076, 0.08],
      ],
      1,
    )
    for (let y of [0.1, 0.18, 0.82, 0.89])
      cyl(lower, edge, 0, y, 0, y > 0.5 ? 0.064 : 0.083, y > 0.5 ? 0.064 : 0.083, 0.028, 26)
    ball(lower, steel, 0, 0.01, 0, 0.085, 0.243, 0.091)
    bake(lower, true)
    ball(hand, black, 0, 0, 0, 0.069, 0.078, 0.072)
    for (let k = 0; k < 4; k++) {
      let x = (k - 0.5) * 0.032
      ball(hand, steel, x, 0.004, 0.061 - 0.012 * Math.abs(k - 1.5), 0.023, 0.072, 0.022)
      ball(hand, gold, x, 0.039, 0.076 - 0.012 * Math.abs(k - 1.5), 0.007)
    }
    for (let j = 0; j < 4; j++)
      for (let k = 0; k < 3; k++)
        ball(
          hand,
          k === 1 ? edge : steel,
          s * (0.056 - 0.012 * k * k),
          0.052 - j * 0.036,
          -0.021 - k * 0.024,
          0.03,
          0.018,
          0.03,
        )
    ball(hand, steel, -s * 0.052, 0.013, -0.035, 0.029, 0.048, 0.033)
    bake(hand, true)
    arms.push({ s, hand, upper, lower, shoulder })
  }
  let left = arms[0].hand,
    right = arms[1].hand,
    shield = group(left, 0, 0.04, -0.123),
    sword = group(right),
    L = boss ? 1.85 : 1.56
  if (!boss) {
    for (let i = 0; i < 3; i++) {
      let a = forge(
        shield,
        [edge, steel, black][i],
        [
          [0.48, 0.28, 0.09, 0, 0, -0.08],
          [0.34, 0.378, 0.133],
          [-0.121, 0.302, 0.161],
          [-0.37, 0.208, 0.098],
          [-0.6, 0.01, 0.02],
        ],
        0.18,
        0.5,
      )
      a.scale.setScalar(0.94 - i * 0.047)
      a.position.z = -0.018 * i
    }
    for (let i = 0; i < 26; i++) {
      let a = (tau * i) / 26
      ball(shield, gold, 0.145 * Math.cos(a), 0.078 + 0.145 * Math.sin(a), -0.207, 0.006)
    }
    for (let j of [-1, 1])
      for (let i = 0; i < 7; i++)
        wire(shield, gold, 0.005, [
          [0, 0.012 - i * 0.032, -0.204],
          [j * 0.12, 0.104 - i * 0.03, -0.185],
          [j * (0.271 - i * 0.021), 0.274 - i * 0.047, -0.12],
        ])
    tor(shield, edge, 0, 0.078, -0.196, 0.14, 0.009)
    rod(shield, gold, [0, -0.42, -0.128], [0, 0.38, -0.183], 0.014, 0.004)
    ball(shield, gold, 0, 0.073, -0.197, 0.059, 0.075, 0.032)
    bake(shield, true)
  }
  cyl(sword, leather, 0, -0.041, 0, 0.025, 0.029, 0.489)
  for (let i = 0; i < 12; i++) cyl(sword, edge, 0, -0.255 + i * 0.036, 0, 0.03, 0.03, 0.004)
  ball(sword, gold, 0, -0.31, 0, 0.047, 0.074, 0.047)
  for (let s of [-1, 1])
    wire(sword, gold, 0.022, [
      [0, 0.17, 0],
      [s * 0.146, 0.218, 0],
      [s * 0.207, 0.209, 0],
      [s * 0.313, 0.151, 0],
    ])
  let w = boss ? 0.094 : 0.061
  forge(
    sword,
    blade,
    [
      [L, 0.001, 0.001],
      [L - 0.23, w * 0.83, 0.016],
      [0.29, w, 0.024],
      [0.175, w, 0.022],
    ],
    0,
    1,
    8,
  )
  for (let s of [-1, 1]) {
    rod(sword, boss ? hot : gold, [0, 0.189, s * 0.025], [0, L - 0.183, s * 0.016], 0.007, 0.002)
    rod(sword, edge, [s * w, 0.22, 0], [s * w * 0.83, L - 0.22, 0], 0.005, 0.002)
  }
  bake(sword, true)
  let base = group(sword, 0, 0.2, 0),
    tip = group(sword, 0, L, 0)
  return { root, pivot, body, head: h, arms, legs, shield, sword, cape, base, tip, blade, left, right }
}
