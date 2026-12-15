import * as T from 'three'
import {
  V,
  pi,
  tau,
  rng,
  group,
  mesh,
  box,
  ball,
  cyl,
  tor,
  rod,
  mat,
  flat,
  bake,
  glow,
  cloth,
  texture,
  halo,
} from './art'
import { blocks, rockmap, roadmap, slab, iron } from './pbr'
import { damask } from './armour'
import { districts } from './districts'
import { summit } from './lift'
export const firePos = V(-1.52, -9, 122)
export const height = (z) =>
  -Math.min(4.5, Math.max(0, z - 29) * 0.375) - Math.min(4.5, Math.max(0, z - 95) * 0.375)
export function city(scene) {
  let stone = blocks(0xc6c5c1),
    trim = blocks(0xe3d8bb, 2.1),
    dark = blocks(0x756f69, 3),
    pave = blocks(0xe1dcd4, 3.18, roadmap),
    roof = blocks(0x9f8561, 3, { map: slab }),
    gold = iron(0xffbc64, 0.74, 0.61),
    black = mat(0x161615),
    lit = flat(0xffcb72),
    blue = mat(0x12181c, 0.32, 0.22, { emissive: 0x1b130b }),
    shadow = flat(0x181615),
    velvet = mat(0xe5c4ad, 0.05, 0.87, { map: damask(true), side: T.DoubleSide })
  gold.color.multiplyScalar(1.6)
  let animated = [],
    stat = group(scene),
    street = group(scene),
    city = group(scene)
  const arches = (g, w, bottom, rise, z, wide, m, depth) => {
    let path = new T.Shape(),
      points = []
    for (let s of [-1, 1])
      for (let j = 0; j <= 16; j++) {
        let a = ((s < 0 ? j : 16 - j) * pi) / 48
        points.push([s * w * (2 * Math.cos(a) - 1), bottom + (rise * Math.sin(a)) / 0.866])
      }
    for (let s of [1, -1])
      for (let j = 0; j <= 16; j++) {
        let a = ((s > 0 ? j : 16 - j) * pi) / 48
        points.push([
          s * (w + wide) * (2 * Math.cos(a) - 1),
          bottom + ((rise + wide * 1.35) * Math.sin(a)) / 0.866,
        ])
      }
    points.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)))
    path.closePath()
    mesh(g, new T.ExtrudeGeometry(path, { depth, bevelEnabled: false }), m, 0, 0, z - depth / 2)
  }
  function rose(p, x, y, z, r) {
    let g = group(p, x, y, z)
    for (let j of [1, 0.92, 0.85, 0.37, 0.21])
      tor(g, j === 0.92 || j === 0.21 ? gold : trim, 0, 0, 0, j * r, r * 0.026)
    for (let j = 0; j < 12; j++) {
      let q = group(g)
      q.rotation.z = (j * pi) / 6
      tor(q, trim, 0, r * 0.632, 0, r * 0.164, r * 0.018, 16).scale.y = 1.36
      rod(q, gold, [0, r * 0.22, 0], [0, r * 0.91, 0], r * 0.013)
      tor(q, gold, 0, r * 0.616, 0, r * 0.081, r * 0.011, 12)
    }
  }
  function fluted(g, x, y, z, h, r) {
    cyl(g, stone, x, y + h / 2, z, r * 0.82, r, h, 16)
    for (let j = 0; j < 10; j++) {
      let a = (j * tau) / 10
      cyl(
        g,
        trim,
        x + r * 0.944 * Math.sin(a),
        y + h / 2,
        z + r * 0.944 * Math.cos(a),
        r * 0.11,
        r * 0.17,
        h,
        8,
      )
    }
    for (let i of [0, 0.19, 0.28, 0.82, h - 0.78, h - 0.43, h - 0.24, h]) {
      let w = r * (1.26 + (i < 0.25 || i >= h - 0.24 ? 0.25 : 0))
      cyl(g, trim, x, y + i, z, w, w + 0.043, 0.18, 16)
      cyl(g, gold, x, y + i + 0.116, z, w + 0.02, w + 0.043, 0.05, 16)
    }
  }
  function peak(g, x, y, z, h, r) {
    cyl(g, stone, x, y + h * 0.2, z, r * 0.87, r, h * 0.4, 8)
    cyl(g, trim, x, y + h * 0.4, z, r * 1.09, r, 0.23, 8)
    cyl(g, gold, x, y + h * 0.665, z, 0.022, r * 0.99, h * 0.53, 8)
    rod(g, gold, [x, y + h * 0.88, z], [x, y + h * 1.051, z], r * 0.089, 0.009)
  }
  // A reusable city block and belfry. Draw each material across the whole city in one batch.
  function repeat(model, places) {
    bake(model)
    for (let obj of model.children.filter((o) => o.isMesh)) {
      let inst = new T.InstancedMesh(obj.geometry, obj.material, places.length)
      places.forEach(([x, y, z, w, h, a, c], i) => {
        inst.setMatrixAt(
          i,
          new T.Matrix4().compose(
            V(x, y, z),
            new T.Quaternion().setFromAxisAngle(V(0, 1, 0), a),
            V(w, h, w),
          ),
        )
        inst.setColorAt(i, new T.Color(c, c * 0.982, c * 0.951))
      })
      inst.receiveShadow = true
      city.add(inst)
    }
  }
  const occupied = districts(city, repeat, { stone, trim, dark, gold, blue, roof, lit, black })
  for (let tower of [false, true]) {
    let house = new T.Group(),
      places = []
    if (!tower) {
      box(house, stone, 0, -13, 0, 11, 26, 9)
      box(house, trim, 0, 2.85, 0, 11.8, 0.19, 0.48)
      for (let y of [-0.13, -0.58, -4.34, -8.36, -12.33, -16.26])
        box(house, trim, 0, y, 0, 11.83, 0.25, 9.62)
      for (let s of [-1, 1]) {
        let tile = box(house, roof, 0, 1.34, s * 2.46, 11.76, 0.32, 5.83)
        tile.rotation.x = s * 0.52
        for (let k of [-4, -1.28, 1.28, 4]) {
          box(house, trim, k, 1.59, s * 2.87, 0.91, 1.31, 0.94)
          box(house, blue, k, 1.71, s * 3.35, 0.49, 0.72, 0.08)
          cyl(house, roof, k, 2.42, s * 2.87, 0, 0.88, 0.65, 4).rotation.y = pi * 0.25
        }
        for (let i = -2; i <= 2; i++) {
          for (let j = 0; j < 4; j++) {
            box(house, blue, i * 2.1, -2.31 - 4 * j, s * 4.55, 0.91, 2.6, 0.14)
            box(house, trim, i * 2.1, -0.96 - 4 * j, s * 4.61, 1.29, 0.15, 0.21)
            box(house, j === 1 && i === 1 ? lit : dark, i * 2.1, -2.31 - 4 * j, s * 4.65, 0.08, 2.57, 0.067)
          }
          box(house, trim, i * 2.1 + 0.92, -8.45, s * 4.56, 0.26, 16.41, 0.47)
        }
        for (let j = -1; j <= 1; j++)
          for (let k = 0; k < 3; k++) {
            box(house, blue, s * 5.526, -2.34 - k * 4, j * 2.32 + 1.06, 0.13, 2.67, 0.93)
            box(house, trim, s * 5.613, -1.05 - k * 4, j * 2.32 + 1.06, 0.28, 0.216, 1.31)
          }
        for (let j = -1; j <= 1; j++) box(house, dark, s * 5.53, -7.66, j * 2.33, 0.25, 14, 0.45)
      }
    } else {
      cyl(house, stone, 0, -16, 0, 3.91, 4.48, 32, 12)
      for (let i = 0; i < 12; i++) {
        let g = group(house)
        g.rotation.y = (tau * i) / 12
        box(g, blue, 0, -3.52, 3.87, 1.07, 4.3, 0.25)
        box(g, trim, 0.95, -6.94, 3.86, 0.34, 13.85, 0.45)
        box(g, gold, 0, -3.61, 4.02, 0.075, 4.44, 0.061)
        peak(g, 0.97, 0, 3.9, 4.6, 0.39)
      }
      for (let y of [-0.14, -1, -6.3, -7.05, -14]) cyl(house, trim, 0, y, 0, 4.51, 4.4, 0.34, 12)
      cyl(house, roof, 0, 4.81, 0, 0.08, 4.15, 9.8, 12)
      cyl(house, gold, 0, 9.61, 0, 0.03, 0.4, 3.19, 8)
    }
    for (let s of [-1, 1])
      for (let i = 0; i < 7; i++)
        for (let j = -6; j <= 12; j++) {
          let x = s * (22 + i * 14 + rng() * 2.4),
            z = j * 13.5 + rng() * 1.9
          if (Math.hypot(x, z) < 32 || Math.hypot(x + 15, z + 34) < 15) continue
          if (occupied(x, z) || (tower && (rng() > 0.25 || occupied(x + s * 6.61, z + 6.21)))) continue
          let y = -14 + rng() * 15 + i * 1.49
          if (tower) {
            x += s * 6.61
            z += 6.21
            y += 6 + rng() * 19
          }
          places.push([
            x,
            y,
            z,
            0.89 + rng() * 0.31,
            1 + rng() * 0.79,
            (rng() - 0.5) * 0.28,
            0.48 + rng() * 0.56,
          ])
        }
    repeat(house, places)
  }
  // Terraces, the two flights of stairs and the processional path.
  for (let [a, b] of [
    [15, 29],
    [41, 95],
    [107, 132],
  ]) {
    let y = height((a + b) / 2),
      z = (a + b) / 2
    box(street, pave, 0, y - 0.47, z, 11, 0.94, b - a)
    box(street, dark, 0, y - 19, z, 10.6, 37, b - a)
    for (let s of [-1, 1]) {
      for (let x of [2.68, 2.81, 4.51]) box(street, gold, x * s, y + 0.008, z, 0.047, 0.019, b - a)
      for (let k = a; k < b; k += 2) {
        box(street, trim, s * 5.14, y + 0.116, k + 1, 0.69, 0.25, 1.991)
        box(street, trim, s * 5.14, y + 0.791, k + 1, 0.63, 0.172, 2)
        for (let i of [0.25, 0.74, 1.25, 1.76])
          cyl(street, stone, s * 5.14, y + 0.46, k + i, 0.114, 0.153, 0.59, 8)
      }
    }
  }
  for (let a of [29, 95]) {
    for (let i = 0; i < 30; i++) {
      let y = height(a + i * 0.4),
        z = a + i * 0.4 + 0.2
      box(street, pave, 0, y - 0.53, z, 10.73, 1.06, 0.42)
      box(street, trim, 0, y - 0.054, z + 0.199, 10.82, 0.087, 0.061)
      for (let s of [-1, 1]) box(street, stone, s * 5.15, y + 0.184, z, 0.82, 0.47, 0.407)
    }
    box(street, dark, 0, height(a) - 23.55, a + 6, 10.4, 36.2, 12)
  }
  for (let z = 23; z < 132; z += 6)
    for (let s of [-1, 1]) {
      let y = height(z)
      box(street, stone, 5.13 * s, y + 0.61, z, 0.84, 1.4, 0.86)
      box(street, trim, 5.13 * s, y + 1.33, z, 0.96, 0.18, 0.96)
      cyl(street, gold, s * 5.13, y + 1.57, z, 0.08, 0.218, 0.33, 8)
      if (z > 47 && z < 97) continue
      peak(street, 5.13 * s, y + 1.54, z, 1.76, 0.237)
    }
  for (let i = 0; i < 1470; i++) {
    let z = 18 + rng() * 113,
      x = (rng() < 0.5 ? -1 : 1) * (1.3 + rng() ** 0.38 * 3.58),
      y = height(z)
    if ((z > 29 && z < 41) || (z > 95 && z < 107)) continue
    let o = box(
      street,
      i % 5 ? roof : gold,
      x,
      y + 0.023,
      z,
      0.034 + rng() * 0.081,
      0.013,
      0.04 + rng() * 0.14,
    )
    o.rotation.set(0.14, rng() * pi, 0.18)
  }
  bake(street, true)
  // Soaring open nave, inner ribs, upper galleries and rose tracery.
  for (let k = 0; k < 7; k++) {
    let z = 46 + 8 * k,
      y = -4.5,
      g = group(stat, 0, y, z)
    for (let s of [-1, 1]) {
      fluted(g, s * 6.51, 0, 0, 12.77, 0.896)
      fluted(g, s * 10.67, -0.2, 0, 19.55, 1.25)
      peak(g, s * 10.67, 19.44, 0, 10.2, 0.93)
      box(g, stone, s * 8.73, -13, 0, 7.61, 25.97, 7.997)
      for (let i = 0; i < 4; i++) {
        let q = group(g, s * 6.64, 11.5 + i * 0.27, 0)
        q.rotation.z = s * 0.42
        box(q, trim, 0, 0, 0, 2.55, 0.291, 1.74)
      }
      if (k < 6) {
        let side = group(g, s * 6.46, 0, 4)
        side.rotation.y = pi / 2
        arches(side, 3.61, 7.62, 4.66, 0, 0.55, stone, 0.96)
        arches(side, 3.44, 7.62, 4.41, 0, 0.13, gold, 1.03)
        box(side, trim, 0, 12.59, 0, 8, 0.45, 1.25)
        for (let j of [-2.68, 0, 2.68]) {
          cyl(side, stone, j, 14.08, 0, 0.185, 0.238, 3.07, 8)
          arches(Object.assign(group(side, j + 1.32, 0, 0), {}), 1.2, 15.49, 1.85, 0, 0.124, trim, 0.44)
        }
        box(side, stone, 0, 17.97, 0, 8, 1.44, 1.42)
        box(side, trim, 0, 18.81, 0, 8, 0.26, 1.81)
      }
      if (k % 2 === 0) {
        rod(g, gold, [s * 4.96 - 1.15, 11.6, 0], [s * 4.96 + 1.15, 11.6, 0], 0.086)
        animated.push(cloth(g, velvet, s * 4.96, 11.56, 0.05, 2.24, 8.69, 0.11, 0.47))
      }
    }
    arches(g, 6.38, 12.77, 8.64, 0, 0.78, stone, 1.28)
    for (let j of [-1, 1]) arches(g, 6.12, 12.77, 8.45, j * 0.61, 0.18, trim, 0.31)
    arches(g, 5.94, 12.77, 8.27, 0, 0.08, gold, 0.23)
    if (k === 0 || k === 6) {
      rose(g, 0, 14.56, 0, 3.81)
      arches(g, 4.89, 6.41, 4.8, 0, 0.42, trim, 0.8)
      for (let s of [-1, 1]) fluted(g, s * 5.12, 0, 0, 6.42, 0.34)
    } else if (k === 3) {
      rose(g, 0, 16, 0, 2.52)
    }
  }
  // Exterior buttresses and clerestory
  for (let side of [-1, 1]) {
    let cl = group(stat, side * 12.89, 0, 70)
    cl.rotation.y = (side * pi) / 2
    for (let k = -3; k <= 3; k++) {
      let q = group(cl, 8 * k, 0, 0)
      box(q, stone, 0, -5, 0.09, 1.87, 39, 2.14)
      for (let y of [-16, -9, -5, 1, 11.8, 13]) box(q, trim, 0, y, 0.09, 2.05, 0.45, 2.58)
      peak(q, 0, 13.2, 0.09, 8.4, 0.79)
      if (k === 3) continue
      for (let i of [2, 4, 6]) {
        let a = group(q, i, 0, 0.08)
        box(a, blue, 0, 3.62, 0, 1.43, 14.33, 0.295)
        box(a, gold, 0, 3.62, 0.175, 0.086, 14.33, 0.15)
        box(a, trim, 0.926, 3.62, 0.147, 0.173, 15, 0.47)
        arches(a, 0.72, 8.43, 2.18, 0.29, 0.16, trim, 0.37)
      }
    }
    for (let y of [-4, -3.1, -2, 10.85, 11.57, 12.68]) box(cl, trim, 0, y, 0.164, 53, 0.234, 0.67)
  }
  for (let s of [-1, 1]) {
    box(stat, stone, s * 11.8, 2, 70, 2, 22, 53)
    for (let z = 46; z <= 94; z += 8) {
      box(stat, blue, s * 10.734, 2.47, z + 3.88, 0.31, 13, 3.77)
      for (let i of [-1, 0, 1]) box(stat, gold, s * 10.53, 2.47, z + 3.88 + i, 0.18, 13, 0.084)
    }
    box(stat, roof, s * 8.98, 14.55, 70, 6.47, 0.45, 49)
  }
  let gate = group(stat, 0, 0, 22)
  for (let s of [-1, 1]) {
    fluted(gate, s * 4.66, 0, 0, 8.51, 0.68)
    peak(gate, s * 4.66, 8.54, 0, 10, 0.77)
  }
  arches(gate, 4.31, 8.51, 6.51, 0, 0.69, trim, 1.21)
  arches(gate, 4.11, 8.51, 6.31, 0.61, 0.14, gold, 0.21)
  rose(gate, 0, 10.27, 0, 2.23)
  bake(stat, true)
  let flamePools = []
  for (let s of [-1, 1])
    for (let z of [44, 54, 62, 70, 78, 86, 94, 110, 116]) {
      let y = height(z),
        lamp = group(scene, 4.7 * s, y, z)
      cyl(lamp, dark, 0, 0.8, 0, 0.176, 0.33, 1.6, 8)
      cyl(lamp, gold, 0, 1.63, 0, 0.425, 0.131, 0.328)
      cyl(lamp, lit, 0, 1.78, 0, 0.384, 0.423, 0.066)
      for (let j = 0; j < 8; j++) {
        let a = (tau * j) / 8
        rod(
          lamp,
          gold,
          [0.36 * Math.sin(a), 1.76, 0.36 * Math.cos(a)],
          [0.462 * Math.sin(a), 2.12, 0.462 * Math.cos(a)],
          0.042,
          0.008,
        )
      }
      bake(lamp)
      glow(lamp, 0xff9034, 0, 1.98, 0, 2.71, 0.84)
      for (let j = 0; j < 4; j++)
        flamePools.push(glow(lamp, 0xffad37, rng() * 0.37 - 0.2, 1.94, rng() * 0.38 - 0.2, 0.54, 1.23))
    }
  let mist = mesh(
    scene,
    new T.PlaneGeometry(7.88, 8.84, 1, 1),
    new T.ShaderMaterial({
      uniforms: { t: { value: 0 } },
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 v;uniform float t;
 void main(){float x=v.x+.026*sin(v.y*8.-t*1.52+v.x*12.)+.004*sin(v.y*27.-t*3.);
 float a=.49+.11*sin(x*88.+t)+.13*sin(257.*x-t)+.09*cos(530.*x);
 gl_FragColor=vec4(1.,.808,.431,a*(1.-smoothstep(.61,1.,v.y)));}`,
    }),
    0,
    4.41,
    21.93,
  )
  mist.castShadow = false
  // Ascension tower and open parapet
  // Fortified foundations support the ring, apses and columns over the water.
  let fort = group(scene)
  cyl(fort, dark, 0, -17.1, 0, 17.38, 21.24, 29.8, 64)
  for (let i = 0; i < 20; i++) {
    let a = (tau * (i + 0.5)) / 20 + (i === 9 ? -0.107 : i === 10 ? 0.107 : 0)
    let q = group(fort)
    q.rotation.y = a
    if (i !== 0 && i !== 19) {
      cyl(q, stone, 0, -16.6, 21.3, 1.46, 2.06, 28, 12)
      for (let y of [-3.25, -6, -14, -15]) cyl(q, trim, 0, y, 21.3, 1.77, 1.86, 0.46)
      box(q, dark, 0, -14.8, 18.6, 2.18, 22.86, 5.5)
    }
    box(q, blue, 0, -9.86, 17.96, 2, 12.56, 0.37)
  }
  for (let y of [-1.7, -2.2, -7, -12])
    cyl(fort, trim, 0, y, 0, 18.1 - y * 0.102, 18.1 - y * 0.102, 0.372, 64)
  bake(fort)
  let tower = group(scene, summit.x, summit.y, summit.z)
  cyl(tower, stone, 0, -57, 0, 6, 7.8, 113.68, 32)
  for (let i = 0; i < 24; i++) {
    let t = group(tower)
    t.rotation.y = (i * tau) / 24
    box(t, trim, 0, -41, 6.076, 0.38, 81, 0.643)
    box(t, black, 0.778, -8, 5.95, 0.68, 9, 0.27)
    if (i > 2 && i < 23 && Math.abs(i - 6) > 1) box(t, trim, 0, 0.212, 6.11, 0.58, 0.56, 0.61)
    if (i > 2 && i < 23 && Math.abs(i - 6) > 1) box(t, trim, 0, 0.081, 6.13, 1.69, 0.22, 0.37)
    for (let j = 0; j < 4; j++) box(t, blue, 0.74, -18 - 13 * j, 6.35, 0.81, 9, 0.31)
  }
  for (let y of [-1, -2, -13, -14, -27, -55, -67, -78]) cyl(tower, trim, 0, y, 0, 6.85, 6.33, 0.61, 36)
  cyl(tower, pave, 0, -0.15, 0, 6.41, 6.6, 0.3, 64)
  for (let r of [1.68, 1.8, 5.27, 5.39]) tor(tower, gold, 0, 0.014, 0, r, 0.036, 64).rotation.x = pi / 2
  // Buttress tiers, inset split windows and bands beneath the tower crown.
  for (let i = 0; i < 12; i++) {
    const u = group(tower)
    u.rotation.y = (i * tau) / 12
    if (i === 3) continue
    for (let j = 0; j < 5; j++) {
      let y = -10 - 13 * j
      const q = group(u, 0, y, 6.72 + j * 0.14)
      for (let s of [-1, 1]) {
        box(q, blue, s * 0.49, 0, 0, 0.69, 8.5, 0.23)
        box(q, trim, s * 0.92, 0, 0, 0.26, 11, 0.5)
        box(q, gold, s * 0.49, 0.05, 0.13, 0.063, 8.44, 0.09)
        box(q, trim, s * 0.46, 4.78, 0.02, 0.17, 1.65, 0.37).rotation.z = s * 0.67
      }
      for (let h of [-4.6, -4.89, 5.77]) box(q, trim, 0, h, 0, 2.58, 0.16, 0.51)
    }
  }
  bake(tower)
  let ember = group(scene, ...firePos),
    fire = []
  for (let i = 0; i < 24; i++) {
    let a = i * 2.4
    let o = box(
      ember,
      dark,
      0.624 * Math.sin(a),
      0.121,
      0.624 * Math.cos(a),
      0.243,
      0.17 + rng() * 0.19,
      0.212,
    )
    o.rotation.set(rng() * 0.3, a, rng() * 0.31)
    rod(
      ember,
      black,
      [0.53 * Math.sin(a), 0.036, 0.53 * Math.cos(a)],
      [0, 0.31 + rng() * 0.29, 0],
      0.061,
      0.025,
    )
  }
  bake(ember, true)
  for (let j = 0; j < 42; j++) {
    let a = j * 2.37,
      r = 0.36 * rng()
    fire.push(glow(ember, j % 2 ? 0xff8212 : 0xffcc51, r * Math.cos(a), 0.6, r * Math.sin(a), 0.34, 1.6))
  }
  glow(ember, 0xff6b0d, 0, 0.5, 0, 3.88, 0.76)
  let light = new T.PointLight(0xff741e, 13, 8)
  light.position.set(0, 0.82, 0)
  ember.add(light)
  return (t, stage) => {
    flamePools.forEach((s, i) => {
      s.scale.y = 1.09 + 0.45 * Math.sin(i + 12 * t) + 0.27 * Math.sin(17 * t + i * 3)
      s.position.y = 1.78 + s.scale.y * 0.184
    })
    mist.visible = stage === 'road'
    mist.material.uniforms.t.value = t
    light.intensity = 12 + Math.sin(t * 17) * 2 + Math.cos(t * 11) * 1.4
    fire.forEach((s, i) => {
      let q = (t * (0.89 + (i % 5) * 0.19) + i * 0.391) % 1
      s.position.y = 0.223 + q * (1.01 + 0.33 * Math.sin(i))
      s.scale.set(0.53 - q * 0.37, 0.56 + q * 0.78, 1)
      s.material.opacity = (1 - q) * 1.91
    })
    for (let f of animated) f(t, 0)
  }
}
