import * as T from 'three'
import { group, mesh, pi, tau, box, cyl, ball, rod, tor, bake, flat, mat } from './art'
import { blocks, slab, iron, roadmap } from './pbr'
export function districts(parent, repeat, { stone, trim, dark, gold, blue, roof, lit, black }) {
  const copper = blocks(0x4b8880, 2.2, { map: slab }),
    brick = blocks(0xb34f33, 2.6, { map: slab }),
    slate = blocks(0x495271, 3, { map: slab }),
    sand = blocks(0xe4c3a0),
    wine = mat(0x8c1723),
    bronze = iron(0xbe8843),
    glow = flat(0xe69445)
  const sites = []
  function landmark(x, z, r) {
    sites.push([x, z, r])
    return group(parent, x, 0, z)
  }
  const reserved = (x, z) => sites.some(([a, b, r]) => Math.hypot(x - a, z - b) < r + 5.3)
  function spokes(g, n, fn) {
    for (let i = 0; i < n; i++) {
      const q = group(g)
      q.rotation.y = (i * tau) / n
      fn(q, i)
    }
  }
  function dome(g, x, y, z, r, m) {
    let q = group(g, x, y, z)
    cyl(q, trim, 0, -0.22, 0, r * 1.07, r, 0.54, 32)
    let shell = mesh(q, new T.SphereGeometry(r, 32, 16, 0, tau, 0, pi / 2), m)
    shell.scale.y = 1.12
    for (let i = 0; i < 16; i++) {
      let rib = group(q)
      rib.rotation.y = (tau * i) / 16
      mesh(rib, new T.TorusGeometry(r, 0.083, 5, 16, pi / 2), gold).scale.y = 1.12
    }
    for (let i of [0.16, 0.35]) cyl(q, gold, 0, i, 0, r + 0.037, r + 0.077, 0.09, 48)
    cyl(q, trim, 0, 1.18 * r, 0, r * 0.128, r * 0.16, 0.28 * r, 12)
    cyl(q, gold, 0, 1.44 * r, 0, 0.008, r * 0.21, 0.36 * r, 12)
    ball(q, gold, 0, r * 1.63, 0, 0.19 * r ** 0.5)
  }
  function drum(g, r, h, y = 0) {
    cyl(g, stone, 0, y + h / 2, 0, r, r + 0.33, h, 24)
    for (let j of [0, 0.57, h - 0.84, h - 0.22]) cyl(g, trim, 0, y + j, 0, r + 0.74, r + 0.63, 0.31, 24)
    spokes(g, 24, (q, i) => {
      box(q, i % 5 === 0 ? glow : blue, 0, y + h * 0.5, r + 0.19, r * 0.111, h * 0.64, 0.22)
      cyl(q, trim, r * 0.107, y + h * 0.5, r + 0.19, 0.16, 0.21, h, 7)
      box(q, gold, 0, y + h * 0.5, r + 0.32, 0.062, h * 0.66, 0.09)
    })
  }
  // The river basilica has a copper dome, a drum of lancets and four side chapels.
  for (let [x, z, az, s] of [
    [-44, 52, 0.28, 1],
    [63, 118, -0.42, 0.87],
    [64, -49, 0.65, 1.13],
  ]) {
    const g = landmark(x, z, 21 * s)
    g.rotation.y = az
    g.scale.setScalar(s)
    box(g, stone, 0, -11, 0, 23, 40, 23)
    for (let h of [-5, 0, 6.88, 8.72]) box(g, trim, 0, h, 0, 24, 0.49, 24)
    drum(g, 9.43, 7.2, 9)
    dome(g, 0, 16.25, 0, 9.81, copper)
    spokes(g, 4, (q, i) => {
      for (let j = -3; j <= 3; j++) {
        box(q, blue, j * 2.8, 1, 11.61, 1.79, 10, 0.24)
        box(q, gold, j * 2.8, 1, 11.78, 0.14, 10, 0.17)
        cyl(q, trim, j * 2.8 + 1.34, 1.21, 11.81, 0.28, 0.45, 13, 9)
      }
      let c = group(q, 10.54, 0, 10.54)
      cyl(c, sand, 0, -6, 0, 3.57, 4.12, 35, 16)
      dome(c, 0, 11.58, 0, 3.8, bronze)
      for (let h of [6, 9, 10, 11]) cyl(c, trim, 0, h, 0, 3.95, 3.97, 0.31, 16)
      cyl(q, stone, 0, -9, 14.4, 4.7, 5.9, 25, 12)
      dome(q, 0, 3.55, 14.4, 4.73, copper)
    })
    bake(g)
  }
  function merlons(g, r, y) {
    spokes(g, 4, (q) => {
      for (let i = -r + 1; i < r; i += 2) box(q, stone, i, y + 0.67, r - 0.41, 1.16, 1.48, 0.89)
      box(q, trim, 0, y - 0.3, r - 0.06, r * 2 + 0.26, 0.62, 0.62)
      for (let i = -r + 2; i < r; i += 3) {
        box(q, black, i, y - 3.41, r, 0.61, 3.4, 0.38)
        box(q, trim, i, y - 1.59, r + 0.2, 0.97, 0.17, 0.47)
      }
    })
  }
  // Castellated hill forts on the edge of the basin.
  for (let [x, z, a] of [
    [-81, -27, -0.18],
    [-76, 131, 0.33],
    [83, 62, 0.38],
    [30, 165, -0.15],
  ]) {
    const g = landmark(x, z, 21)
    g.rotation.y = a
    box(g, dark, 0, -10, 0, 31, 37, 31)
    merlons(g, 15.5, 8.5)
    box(g, stone, 0, 14, 0, 15, 15, 15)
    merlons(g, 7.5, 21.5)
    for (let y of [10, 11, 15, 20]) box(g, trim, 0, y, 0, 15.63, 0.46, 15.63)
    spokes(g, 4, (q) => {
      let turret = group(q, 13, 0, 13)
      let height = 13.4
      cyl(turret, stone, 0, -7, 0, 3.95, 5.1, 41, 16)
      for (let y of [2.2, 9, 11, 12, 13.48]) cyl(turret, trim, 0, y, 0, 4.49, 4.36, 0.38, 16)
      spokes(turret, 12, (u, i) => {
        box(u, stone, 0, height + 0.77, 3.82, 1.27, 1.49, 1.26)
        box(u, blue, 0, 6, 4.21, 0.59, 4.2, 0.19)
      })
      box(q, wine, 0, 0.4, 15.76, 3.8, 13, 0.13)
      box(q, gold, 0, 1.5, 15.91, 0.17, 11, 0.15)
      tor(q, gold, 0, 3, 15.96, 1.37, 0.12, 16)
      cyl(q, bronze, 7, 24.9, 7, 0.086, 0.16, 7.5, 7)
      box(q, wine, 9.5, 27.2, 7, 5, 2.28, 0.11)
    })
    bake(g)
  }
  // Celestial clock and open armillary on the eastern terraces.
  for (let [x, z, s] of [
    [37, 39, 1],
    [-52, 98, 0.79],
    [-42, -61, 0.96],
  ]) {
    const g = landmark(x, z, 15 * s)
    g.scale.setScalar(s)
    cyl(g, dark, 0, -10, 0, 10.48, 12, 37, 16)
    drum(g, 9, 9, 7)
    for (let y of [16, 16.6, 17.2]) cyl(g, y === 16.6 ? gold : trim, 0, y, 0, 10, 10.6, 0.36, 32)
    spokes(g, 8, (q) => {
      cyl(q, stone, 0, -4, 10.3, 1.01, 2.14, 40, 8)
      cyl(q, gold, 0, 17.98, 10.3, 0.022, 1.32, 4.7, 8)
      box(q, blue, 0, 2, 10.16, 3.2, 8, 1.01)
    })
    let arm = group(g, 0, 25, 0)
    arm.rotation.z = -0.44
    for (let j = 0; j < 4; j++) {
      let r = 7.51 - 0.72 * j
      let ring = group(arm)
      ring.rotation.set(j * 0.54, j * 0.91, 0)
      tor(ring, j === 2 ? bronze : gold, 0, 0, 0, r, 0.25, 64)
      for (let k = 0; k < 24; k++) {
        let a = (k * tau) / 24
        box(ring, gold, r * Math.sin(a), r * Math.cos(a), 0, 0.134, k % 3 ? 0.72 : 1.05, 0.43).rotation.z =
          -a
      }
    }
    ball(arm, bronze, 0, 0, 0, 2.64)
    tor(arm, lit, 0, 0, 0, 2.73, 0.16)
    cyl(arm, gold, 0, 0, 0, 0.14, 0.14, 21)
    bake(g)
  }
  // An abbey with twin bell towers, a high slate nave and flying buttresses.
  for (let [x, z, a, s] of [
    [38, 82, -0.19, 1],
    [-39, 135, 0.23, 0.92],
    [-38, 5, -0.54, 0.94],
    [78, 7, 0.48, 0.96],
  ]) {
    let g = landmark(x, z, 19 * s)
    g.rotation.y = a
    g.scale.setScalar(s)
    box(g, stone, 0, -8, 0, 12, 44, 27)
    for (let sign of [-1, 1]) {
      box(g, slate, sign * 3.39, 17, 0, 9.6, 0.49, 28.9).rotation.z = -sign * 0.785
      for (let z = -12; z <= 12; z += 4) {
        box(g, trim, sign * 9, -10, z, 1.28, 33, 1.3)
        box(g, trim, sign * 7.5, 8.39, z, 1, 7, 1.18).rotation.z = sign * 0.53
        box(g, trim, sign * 6, 5.84, z, 0.94, 17, 1)
        cyl(g, gold, sign * 9, 8.1, z, 0, 0.81, 4, 6)
        if (z !== 12) {
          box(g, blue, sign * 6, 6.7, z + 2, 0.28, 11, 2.11)
          box(g, gold, sign * 6.2, 6.7, z + 2, 0.16, 11, 0.12)
        }
      }
      let b = group(g, sign * 6.21, 0, 12.44)
      box(b, stone, 0, -2, 0, 5.44, 51, 5.62)
      for (let y of [4, 12, 16.3, 22, 23.43]) box(b, trim, 0, y, 0, 6.22, 0.48, 6.31)
      spokes(b, 4, (q) => {
        for (let dx of [-0.82, 0.82]) box(q, blue, dx, 19, 2.82, 1.14, 4.44, 0.24)
        cyl(q, gold, 2.6, 25.8, 2.6, 0, 0.53, 5, 6)
      })
      cyl(b, slate, 0, 29.3, 0, 0, 3.76, 12, 8)
      cyl(b, gold, 0, 35, 0, 0, 0.3, 3.5, 7)
    }
    for (let z of [-13.66, 13.66]) {
      cyl(g, stone, 0, 14, z, 0, 9, 12, 4).rotation.y = pi / 4
      let w = group(g, 0, 12, z + Math.sign(z) * 0.41)
      cyl(w, blue, 0, 0, 0, 3.14, 3.14, 0.25, 24).rotation.x = pi / 2
      for (let r of [1.14, 2.85, 3.22]) tor(w, gold, 0, 0, 0, r, 0.148, 24)
      for (let i = 0; i < 8; i++) box(w, trim, 0, 0, 0.05, 0.09, 6.1, 0.44).rotation.z = (i * pi) / 8
    }
    for (let s of [-1, 1])
      for (let j = -13; j <= 13; j += 3.25) {
        box(g, bronze, s * 3.39, 17.25, j, 9.8, 0.16, 0.18).rotation.z = -s * 0.785
      }
    bake(g)
  }
  // Low, narrow gables form a winding residential quarter. Build each roof family once.
  let lanes = [[], [], []]
  let seed = 43090
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  // Break up rows by aligning each parish to the curve of its road.
  for (let s of [-1, 1])
    for (let i = 0; i < 10; i++)
      for (let j = 0; j < 25; j++) {
        const x = s * (20 + i * 9.97 + Math.sin(j * 0.43) * 3.2),
          z = -80 + j * 9.89 + 2.55 * Math.sin(i * 0.8) + rand() * 1.32
        if (
          !residential(x, z) ||
          reserved(x, z) ||
          Math.hypot(x, z) < 34 ||
          Math.hypot(x + 15, z + 34) < 12
        )
          continue
        let v = rand()
        lanes[v < 0.56 ? 0 : v < 0.69 ? 1 : 2].push([
          x,
          -9 + rand() * 5 + 1.46 * Math.cos((j + i) * 0.87),
          z,
          0.8 + rand() * 0.13,
          1,
          0.2 * Math.cos(j * 0.4) + rand() * 0.17,
          0.59 + 0.52 * rand(),
        ])
      }
  function residential(x, z) {
    return z > 102 || x > 52 || x < -59 || z < -33
  }
  const foundation = group(parent)
  const cobbles = blocks(0x93887e, 4, roadmap)
  for (let [x, z, r] of sites) {
    let q = group(foundation, x, 0, z)
    cyl(q, dark, 0, -18.6, 0, r + 1, r + 4, 18, 24)
    for (let y of [-13, -11, -10]) cyl(q, trim, 0, y, 0, r + 1.35, r + 1.45, 0.43, 24)
    cyl(q, cobbles, 0, -9.63, 0, r + 1.2, r + 1.2, 0.43, 24)
    spokes(q, 24, (f, j) => {
      box(f, stone, 0, -16, r + 1.6, 1, 14, 1.6)
      if (j % 2 === 0) {
        cyl(f, bronze, 0, -7.4, r + 0.67, 0.049, 0.21, 3.8, 6)
        ball(f, glow, 0, -5.48, r + 0.67, 0.28)
      }
    })
  }
  // High retaining walls, wall walks and turreted gatehouses surround the old districts.
  function rampart(x, z, len, angle) {
    let g = group(foundation, x, 0, z)
    g.rotation.y = angle
    box(g, dark, 0, -16, 0, len, 23, 4.3)
    for (let y of [-4.45, -5.7, -11]) box(g, stone, 0, y, 0, len, 0.44, 5)
    for (let i = -len / 2; i < len / 2; i += 2.7) {
      for (let s of [-1, 1]) box(g, stone, i, -3.96, s * 1.81, 1.31, 1.5, 0.82)
    }
    for (let i = -len / 2; i < len / 2; i += 27) {
      let u = group(g, i, 0, 0)
      cyl(u, dark, 0, -10.3, 0, 4.56, 5.6, 33, 12)
      for (let y of [-4, 1, 5.5, 6.25]) cyl(u, trim, 0, y, 0, 5.02, 5.22, 0.56, 12)
      spokes(u, 12, (t) => {
        box(t, stone, 0, 7.25, 4.43, 1.48, 1.95, 1.32)
        box(t, black, 0, 3.13, 4.5, 0.62, 3, 0.33)
      })
    }
  }
  for (let s of [-1, 1]) {
    rampart(s * 118, 39, 270, pi / 2)
    rampart(s * 65.5, -95, 105, 0)
  }
  rampart(0, 174, 236, 0)
  // Branching stone walks give every terraced precinct a way into the central nave.
  for (let [x, z, r] of sites) {
    let link = group(foundation, x * 0.5, 0, z)
    box(link, cobbles, 0, -11.3, 0, Math.abs(x), 2.6, 5.3)
    for (let s of [-1, 1]) box(link, trim, 0, -9.68, s * 2.6, Math.abs(x), 0.68, 0.39)
    for (let i = 0; i < Math.abs(x) / 9; i++) box(link, stone, i * 9 - Math.abs(x) / 2, -18, 0, 1.81, 15, 5)
  }
  for (let x of [-62, 62]) {
    box(foundation, dark, x, -23.24, 39, 108, 9.1, 256)
    for (let i = 0; i <= 10; i++) box(foundation, cobbles, x - 50 + i * 10, -18.61, 39, 1.94, 0.18, 254)
  }
  bake(foundation)
  for (let [i, tiles] of [brick, copper, slate].entries()) {
    let h = new T.Group()
    for (let side of [-1, 1]) {
      let q = group(h, side * 2.39, i === 0 ? 0 : i * 1.5, side * 1.04)
      box(q, sand, 0, -8, 0, 4.62, 16, 8)
      for (let y of [-0.13, -3.1, -6.1]) box(q, dark, 0, y, 0, 4.87, 0.27, 8.39)
      for (let sign of [-1, 1]) {
        box(q, tiles, sign * 1.24, 1.58, 0, 4.47, 0.35, 9).rotation.z = -sign * 0.97
        for (let x of [-1.32, 0, 1.32]) {
          box(q, dark, x, -3, 4.03 * sign, 0.17, 6.1, 0.21)
          box(q, x === 0 && sign === side ? glow : blue, x, -1.61, 4.14 * sign, 0.76, 1.55, 0.2)
        }
        box(q, black, sign * 2.31, -1.68, 0, 0.13, 1.51, 6.1)
        let shape = new T.Shape()
        shape.moveTo(-2.4, 0)
        shape.lineTo(0, 3.4)
        shape.lineTo(2.4, 0)
        shape.closePath()
        mesh(
          q,
          new T.ExtrudeGeometry(shape, { depth: 0.24, bevelEnabled: false }),
          sand,
          0,
          0,
          sign * 4 - 0.12,
        )
      }
      for (let s of [-1, 1]) {
        box(q, dark, 0, 1.47, s * 4.26, 0.21, 3.14, 0.19)
        for (let dir of [-1, 1])
          box(q, dark, dir * 1.09, 1.61, s * 4.28, 0.19, 4, 0.21).rotation.z = dir * 0.596
      }
      box(q, dark, 0, 3.41, 0, 0.28, 0.34, 9.14)
      box(q, stone, 0.96, 2.3, side * 2, 0.66, 4.51, 0.84)
    }
    if (lanes[i].length) repeat(h, lanes[i])
  }
  return (x, z) => reserved(x, z) || residential(x, z)
}
