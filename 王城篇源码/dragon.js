import { arcLead, tellLead, landing, liftOff, gaitClock } from './motion.js'
import { sound } from './sound'
import * as T from 'three'
import { V, pi, tau, mesh, group, cyl, ball, box, rod, bake, mat, flat, glow, shade } from './art'
import { iron, rockmap } from './pbr'
const ease = T.MathUtils.smoothstep,
  clamp = (x) => Math.min(1, Math.max(0, x))
const up = V(0, 1, 0)
function horn(g, m, points, r) {
  for (let i = 1; i < points.length; i++) {
    const f = (i - 1) / (points.length - 1),
      n = i / (points.length - 1)
    rod(g, m, points[i - 1], points[i], r * (1 - f) ** 0.81, r * (1 - n) ** 0.81, 11)
  }
}
function loft(g, m, rows) {
  const n = 26,
    geo = new T.PlaneGeometry(1, 1, n, rows.length - 1),
    p = geo.attributes.position
  rows.forEach(([z, y, w, d], i) => {
    for (let j = 0; j <= n; j++) {
      let a = (tau * j) / n,
        r = 1 + 0.042 * Math.cos(a * 10)
      p.setXYZ(i * (n + 1) + j, w * Math.sin(a) * r, y + d * Math.cos(a) * r, z)
    }
  })
  geo.computeVertexNormals()
  mesh(g, geo, m)
}
function wing(chest, s, hide, bone, web) {
  let root = group(chest, 0.68 * s, 0.36, -0.37)
  root.scale.x = s
  const wrist = [3.02, 2.02, -0.46],
    elbow = [1.56, 0.84, 0.54]
  rod(root, hide, [0, 0, 0], elbow, 0.33, 0.194, 13)
  rod(root, bone, elbow, wrist, 0.244, 0.131, 14)
  for (let i = 0; i < 6; i++)
    horn(
      root,
      bone,
      [
        [0.43 + i * 0.18, 0.32 + i * 0.1, 0.06 + i * 0.071],
        [0.49 + i * 0.18, 0.91 + i * 0.091, 0.29 + i * 0.079],
      ],
      0.087,
    )
  horn(root, bone, [wrist, [3.27, 2.54, -0.63], [3.21, 2.94, -0.62]], 0.155)
  let fingers = [
    [7.56, 1.51, 1.27],
    [6.38, 0.47, 2.85],
    [4.54, -0.18, 3.78],
    [2.49, -0.56, 4.06],
    [0.39, -0.57, 2.63],
    [0, 0, 0],
  ]
  function digit(j, v) {
    let tip = V(...fingers[j]),
      a = V(...wrist).lerp(tip, v)
    a.y += Math.sin(v * pi) * (j === 5 ? -0.37 : 0.42)
    a.z += Math.sin(v * pi) * (j === 5 ? 0.67 : -0.28)
    return a
  }
  for (let j = 0; j < 5; j++) {
    for (let k = 0; k < 8; k++)
      rod(
        root,
        bone,
        digit(j, k / 8).toArray(),
        digit(j, (k + 1) / 8).toArray(),
        0.115 - 0.012 * k,
        0.103 - 0.012 * k,
        8,
      )
    let geom = new T.PlaneGeometry(1, 1, 18, 16),
      p = geom.attributes.position
    for (let k = 0; k <= 16; k++)
      for (let l = 0; l <= 18; l++) {
        let v = k / 16,
          u = l / 18,
          a = digit(j, v).lerp(digit(j + 1, v), u)
        const scallop = Math.sin(u * pi)
        a.lerp(V(...wrist), scallop * v ** 5 * (0.195 + 0.024 * Math.sin(l * 4.7 + j)))
        a.y -= 0.34 * scallop * v + 0.028 * Math.sin(u * 39) * v
        p.setXYZ(k * 19 + l, ...a)
      }
    geom.computeVertexNormals()
    mesh(root, geom, web)
  }
  bake(root, true)
  return root
}
export function dragon(parent) {
  let root = group(parent),
    body = group(root),
    chest = group(body),
    head = group(body),
    jaw = group(head, 0, -0.13, -0.09)
  let hide = mat(0x58545c, 0.28, 0.62, { ...rockmap, side: T.DoubleSide }),
    bone = iron(0x524c52, 0.62, 0.6),
    ivory = iron(0xb4a289, 0.62, 0.41),
    scale = iron(0x50515c, 0.54, 0.56)
  const eye = flat(0xff711d),
    coal = mat(0x351012, 0.3, 0.72, { emissive: 0xff4104 }),
    web = mat(0x873837, 0.12, 0.64, { ...rockmap, side: T.DoubleSide })
  shade(root, 6.92)
  loft(chest, hide, [
    [-1.41, 0.18, 0.29, 0.41],
    [-1.07, 0.06, 0.81, 0.82],
    [-0.57, 0, 1.04, 1.1],
    [0.12, 0, 1.19, 1.13],
    [0.87, -0.07, 1.05, 0.91],
    [1.63, -0.23, 0.89, 0.81],
    [2.21, -0.37, 0.63, 0.54],
  ])
  for (let i = 0; i < 13; i++) {
    let z = i * 0.254 - 1.05,
      h = 1.16 - 0.26 * Math.abs(z + 0.21)
    horn(
      chest,
      bone,
      [
        [0, h - 0.2, z],
        [0, h + 0.19, z + 0.1],
        [0, h + 0.63 - i * 0.022, z + 0.44],
      ],
      0.175,
    )
    for (let j of [-1, 1]) {
      let q = group(chest, j * (0.93 - 0.14 * Math.abs(z)), 0.29 - 0.17 * z, z)
      q.rotation.z = -j * 0.61
      ball(q, scale, 0, 0, 0, 0.21, 0.56, 0.39)
      horn(
        q,
        bone,
        [
          [0, 0.22, 0],
          [j * 0.24, 0.6, 0.44],
        ],
        0.134,
      )
      ball(chest, bone, 0, -h * 0.75 - 0.17, z, 0.69, 0.141, 0.28)
    }
  }
  bake(chest, true)
  // Skull, nasal bridge, cheek plates, upper and lower rows of teeth.
  loft(head, hide, [
    [0.56, 0.08, 0.17, 0.13],
    [0.25, 0.06, 0.61, 0.51],
    [-0.12, 0, 0.63, 0.46],
    [-0.54, -0.02, 0.46, 0.32],
    [-0.84, -0.032, 0.31, 0.23],
    [-1.23, -0.083, 0.36, 0.18],
    [-1.38, -0.11, 0.23, 0.122],
  ])
  loft(jaw, bone, [
    [0.29, -0.05, 0.43, 0.22],
    [-0.31, -0.19, 0.437, 0.17],
    [-0.86, -0.18, 0.286, 0.098],
    [-1.25, -0.136, 0.264, 0.089],
    [-1.36, -0.089, 0.16, 0.031],
  ])
  ball(jaw, coal, 0, -0.083, -0.52, 0.326, 0.075, 0.68)
  for (let s of [-1, 1]) {
    horn(
      head,
      bone,
      [
        [0.4 * s, 0.29, 0.02],
        [0.65 * s, 0.54, 0.34],
        [0.88 * s, 0.74, 0.79],
        [0.95 * s, 1.05, 1.22],
        [0.75 * s, 1.49, 1.53],
      ],
      0.243,
    )
    horn(
      head,
      ivory,
      [
        [0.84 * s, 0.72, 0.78],
        [0.95 * s, 1.05, 1.22],
        [0.75 * s, 1.49, 1.53],
      ],
      0.128,
    )
    for (let i = 0; i < 6; i++) {
      let y = 0.28 - 0.11 * i
      horn(
        head,
        bone,
        [
          [s * 0.36, y, -0.26],
          [s * 0.68, y + 0.03, 0.04],
          [s * (1.11 - i * 0.07), y + 0.17, 0.89 - 0.056 * i],
        ],
        0.129,
      )
    }
    let socket = group(head, s * 0.454, 0.111, -0.51)
    socket.rotation.y = -s * 0.69
    socket.rotation.z = s * 0.37
    ball(socket, eye, 0, 0, -0.037, 0.157, 0.049, 0.068)
    ball(socket, scale, 0, 0.103, -0.022, 0.289, 0.087, 0.133)
    ball(socket, scale, 0, 0, -0.106, 0.023, 0.051, 0.008)
    glow(socket, 0xff3606, 0, 0, -0.09, 0.51, 1.31)
    ball(head, scale, s * 0.21, 0.021, -1.23, 0.093, 0.034, 0.131)
    for (let j = 0; j < 10; j++) {
      let z = -1.29 + j * 0.091,
        w = 0.257 + 0.012 * j
      cyl(head, ivory, w * s, -0.272, z, 0.047, 0.001, j % 4 === 0 ? 0.276 : 0.136, 7)
      cyl(jaw, ivory, w * s, -0.052, z + 0.105, 0.001, 0.036, 0.118, 7)
    }
  }
  for (let i = 0; i < 7; i++)
    horn(
      head,
      bone,
      [
        [0, 0.104 + i * 0.054, -1.11 + i * 0.21],
        [0, 0.29 + i * 0.082, -0.98 + i * 0.21],
      ],
      0.085 + i * 0.012,
    )
  bake(jaw, true)
  jaw.removeFromParent()
  bake(head, true)
  head.add(jaw)
  const mouth = group(head, 0, -0.34, -1.39),
    flash = glow(head, 0xff6b16, 0, -0.29, -1.26, 1.6)
  const wings = [-1, 1].map((s) => wing(chest, s, hide, bone, web))
  let spine = [],
    tail = []
  for (let i = 0; i < 10; i++) {
    let q = group(body),
      k = i / 10,
      r = 0.596 - 0.174 * k
    ball(q, hide, 0, 0, 0, r, r, 0.41)
    ball(q, scale, 0, -0.29, 0, r * 0.82, r * 0.57, 0.31)
    horn(
      q,
      bone,
      [
        [0, r * 0.74, 0],
        [0, r + 0.414, 0.266],
      ],
      0.132,
    )
    for (let s of [-1, 1])
      horn(
        q,
        scale,
        [
          [s * r * 0.72, 0.18, 0],
          [s * (r + 0.21), 0.45, 0.33],
        ],
        0.146,
      )
    bake(q, true)
    spine.push(q)
  }
  let last = body
  for (let i = 0; i < 18; i++) {
    let q = group(last, 0, i === 0 ? -0.39 : 0, i === 0 ? 2.04 : 0.306),
      r = 0.574 * (1 - i / 19)
    ball(q, hide, 0, 0, 0, r, r, 0.332)
    horn(
      q,
      bone,
      [
        [0, r * 0.67, 0],
        [0, r + 0.44 - i * 0.015, 0.34],
      ],
      r * 0.38,
    )
    for (let s of [-1, 1])
      horn(
        q,
        scale,
        [
          [s * r * 0.75, 0, 0],
          [s * (r + 0.23), 0.074, 0.37],
        ],
        0.117,
      )
    if (i === 17)
      horn(
        q,
        ivory,
        [
          [0, 0, -0.15],
          [0, 0, 0.68],
        ],
        0.16,
      )
    bake(q, true)
    tail.push(q)
    last = q
  }
  const legs = []
  for (let s of [-1, 1])
    for (let front of [true, false]) {
      let upper = group(body),
        fore = group(body),
        paw = group(body)
      for (let [boneGroup, r] of [
        [upper, front ? 0.39 : 0.548],
        [fore, 0.322],
      ]) {
        ball(boneGroup, hide, 0, 0.45, 0, r, 0.68, r * 0.83)
        for (let j = 0; j < 4; j++)
          ball(boneGroup, scale, 0, 0.15 + j * 0.22, -0.071, r * 0.987, 0.206, r * 0.83)
        bake(boneGroup, true)
      }
      ball(paw, hide, 0, 0.05, -0.16, 0.386, 0.218, 0.483)
      for (let j = -1; j <= 1; j++) {
        let q = group(paw, j * 0.221, 0, -0.31)
        q.rotation.y = -j * 0.26
        ball(q, bone, 0, 0.081, -0.18, 0.156, 0.164, 0.31)
        horn(
          q,
          ivory,
          [
            [0, 0.15, -0.295],
            [0, 0.068, -0.522],
            [0, -0.118, -0.706],
          ],
          0.105,
        )
      }
      bake(paw, true)
      legs.push({ s, front, upper, fore, paw })
    }
  // Follow the actual paw or tail tip for a short-lived streak at the strike.
  const strip = new T.PlaneGeometry(1, 1, 1, 13)
  const trail = mesh(
    parent,
    strip,
    new T.MeshBasicMaterial({
      color: 0xff9641,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
    }),
  )
  trail.castShadow = trail.receiveShadow = trail.frustumCulled = false
  let track = []
  const warn = glow(body, 0xffb346, 0, 0.55, -1.5, 1.8)
  const link = (o, a, b) => {
    let dir = b.clone().sub(a)
    o.position.copy(a)
    o.scale.y = dir.length()
    o.quaternion.setFromUnitVectors(up, dir.normalize())
  }
  let slash = 0,
    coil = 0,
    strikeSide = 1
  let prior = '',
    cycle = gaitClock(),
    forward = 1,
    lateral = 0,
    run = 0,
    previous = V(),
    strength = 0,
    spin = 0,
    wind = 0
  function pose(a, t, dt) {
    const k = a.state,
      u = a.time,
      hit = a.hitAt || 1,
      tailing = k === 'swing' && a.kind === 'tail',
      swipe = k === 'swing' && a.kind === 'claw'
    const charging = k === 'breath',
      birth = k === 'birth',
      dead = k === 'dead'
    const dive = k === 'swing' && a.kind === 'dive'
    const leap = k === 'retreat' || k === 'evade'
    const airborne = leap
      ? Math.sin(pi * clamp((u / a.duration - liftOff) / (landing - liftOff))) *
        (k === 'retreat' ? 1.85 : 0.41)
      : dive
        ? 1.36 * Math.sin(pi * clamp((u - hit + 0.62) / 0.62))
        : 0
    const lunge = dive
      ? ease(u, hit - arcLead(a.kind), hit - 0.05) * (1 - ease(u, hit + 0.08, hit + 0.72))
      : 0
    const action = dive ? 'dive' : k
    if (prior !== action) {
      if (leap || charging) sound('wing', 0, 'dragon')
      prior = action
    }
    const inhale = charging ? ease(u, 0.26, 1.76) * (1 - ease(u, 1.79, 2.49)) : 0
    const brace = charging ? Math.sin(pi * ease(u, 0, 0.79)) : 0
    if (dive && u >= hit - 0.62 && u - dt < hit - 0.62) sound('wing', 0, 'dragon')
    const delta = root.position.clone().sub(previous).applyAxisAngle(up, -root.rotation.y)
    previous.copy(root.position)
    const stride = Math.hypot(delta.x, delta.z)
    const moving = a.speed > 0 && dt > 0.0001 && stride > dt * 0.085 && stride < 1.35
    const blend = 1 - Math.exp(-dt * 16)
    if (moving) {
      forward += (-delta.z / stride - forward) * blend
      lateral += (delta.x / stride - lateral) * blend
    }
    run += ((moving ? Math.min(1, stride / (2 * dt)) : 0) - run) * blend
    const { phase: gait, contact } = cycle(moving, 2.22 * stride)
    if (contact) sound('step', a.speed, 'dragon')
    const surge = ease(u, hit - arcLead('claw'), hit + 0.12),
      rest = 1 - ease(u, hit + 0.14, hit + 0.75)
    let crouch = k === 'stun' || k === 'broken' ? Math.sin(pi * clamp(u / a.duration)) : 0
    strength += (crouch - strength) * (1 - Math.exp(-dt * 17))
    let down = dead ? ease(u, 0, 1.95) : 0
    let lift = birth
      ? Math.sin(pi * clamp(u / a.duration))
      : charging
        ? ease(u, 0.3, 1.77) * (1 - ease(u, 4.92, 6.26))
        : 0
    if (swipe) strikeSide = a.side
    slash += ((swipe ? ease(u, 0, 0.58) * rest : 0) - slash) * (1 - Math.exp(-dt * (swipe ? 32 : 9)))
    coil += ((tailing ? ease(u, 0.06, 0.78) * rest : 0) - coil) * (1 - Math.exp(-dt * 15))
    // Rotate the hips first. Trailing links carry angular momentum past contact.
    let twirl = tailing ? -tau * ease(u, hit - arcLead('tail'), hit + 0.391) : 0
    let target = twirl + 0.72 * coil + (a.side || 1) * slash * (0.46 - 1.06 * surge)
    const diff = Math.atan2(Math.sin(target - spin), Math.cos(target - spin))
    spin += T.MathUtils.clamp(diff * (1 - Math.exp(-dt * 29)), -dt * 11, dt * 11)
    if (birth) {
      spin = 0
      slash = coil = wind = strength = 0
    }
    wind +=
      ((tailing ? Math.sin(pi * ease(u, hit - 0.61, hit + 0.55)) : 0) - wind) * (1 - Math.exp(-dt * 15))
    body.rotation.set(0, spin, -0.096 * slash * strikeSide + 0.32 * down)
    body.position.y =
      1.76 +
      airborne -
      0.32 * lunge +
      0.056 * Math.sin(t * 2.57) -
      0.042 * run * Math.cos(2 * gait) +
      lift * 0.36 +
      inhale * 0.21 -
      brace * 0.39 -
      0.89 * strength -
      0.32 * coil -
      1.12 * down
    chest.rotation.x =
      0.16 * airborne -
      0.23 * lunge +
      0.32 * lift +
      0.18 * inhale -
      0.24 * brace -
      0.143 * strength +
      0.034 * Math.sin(t * 2.5)
    chest.scale.set(1 + inhale * 0.155, 1 + inhale * 0.1, 1 + inhale * 0.06)
    chest.scale.x += 0.037 * Math.sin(t * 2.57)
    let breath = charging ? ease(u, 1.79, 2.44) * (1 - ease(u, 4.71, 5.18)) : 0
    let end = V(
      0.048 * Math.sin(t * 1.93) + 0.51 * slash * strikeSide * (1 - 2 * surge),
      1.05 +
        -0.79 * lunge +
        0.12 * Math.sin(t * 2.78) +
        lift * 1.38 +
        inhale * 0.39 -
        brace * 0.46 -
        breath * 1.84 -
        0.98 * strength -
        0.58 * down -
        0.65 * slash * surge,
      -2.42 - 0.7 * lunge - 0.63 * slash * surge + 0.69 * lift + inhale * 0.52 - 0.84 * breath,
    )
    const curve = new T.CubicBezierCurve3(
      V(0, 0.26, -0.68),
      V(0.085 * Math.sin(t), 0.54, -1.56),
      end.clone().add(V(0, 0.37, 0.75)),
      end,
    )
    spine.forEach((q, i) => {
      let f = i / 10
      q.position.copy(curve.getPoint(f))
      q.rotation.x = curve.getTangent(f).y * 0.68
    })
    head.position.copy(end)
    head.rotation.set(
      0.27 * lift + inhale * 0.23 - 0.54 * breath - 0.21 + 0.058 * Math.cos(t * 2.5),
      0.042 * Math.sin(t * 1.83) + 0.27 * coil,
      0.026 * Math.sin(t * 2.16) + 0.27 * down,
    )
    jaw.rotation.x =
      -0.079 - 0.46 * lunge - inhale * 0.18 - 0.64 * lift - 0.173 * slash - 0.056 * Math.sin(t * 3.41)
    coal.emissiveIntensity = 0.16 + 5.2 * inhale + 2.4 * breath
    flash.material.opacity = inhale * inhale * (2.54 + 0.24 * Math.sin(t * 21)) + breath * 2.84
    wings.forEach((q, i) => {
      let s = i ? 1 : -1
      q.rotation.set(
        -0.23 + 0.12 * Math.cos(t * 2.12) - 0.14 * wind,
        -s * (0.36 - 0.28 * lift + 0.24 * coil + 0.21 * down),
        s *
          (0.23 +
            0.42 * airborne -
            0.18 * lunge +
            0.086 * Math.sin(t * 2.53 + i * 0.17) +
            0.062 * run * Math.cos(2 * gait) +
            0.32 * lift -
            0.27 * down +
            0.24 * slash * s * strikeSide +
            0.24 * wind * s +
            0.13 * lift * Math.sin(5.7 * u)),
        'YZX',
      )
    })
    tail.forEach((q, i) => {
      q.rotation.y =
        0.069 * Math.sin(t * 2.7 - i * 0.29) +
        0.072 * coil -
        0.078 * wind +
        0.036 * wind * Math.sin((u - hit) * 11 - i * 0.32)
      q.rotation.x =
        (i === 0 ? 0.177 - 0.15 * down : i < 7 ? 0.01 : -0.024) +
        0.019 * Math.sin(t * 2.58 - i * 0.32) -
        0.011 * wind
    })
    for (let { s, front, upper, fore, paw } of legs) {
      let phase = gait + (s > 0 === front ? pi : 0),
        strike = front && s === strikeSide ? slash : 0
      const base = V(s * 0.783, front ? 0.13 : -0.29, front ? -0.67 - 0.78 * strike * surge : 1.38)
      // Diagonal paws support the body for 53% of the gait and swing forward while lifted.
      const j = (phase / tau) % 1,
        q = clamp((j - 0.53) / 0.47)
      const slide = 0.75 * run * (j < 0.53 ? (2 * j) / 0.53 - 1 : 1 - 2 * ease(q, 0, 1))
      let point = V(
        s * 1.24 - lateral * slide,
        0.193 - body.position.y + 0.32 * run * Math.sin(pi * q),
        (front ? -1.52 : 1.27) + forward * slide,
      )
      point.y += airborne * (front ? 1.42 : 1.17)
      if (front) {
        point.z -= 1.56 * lunge
        point.x += s * 0.36 * lunge
      }
      point.x += s * strike * (0.92 - 2.89 * surge)
      point.z -= strike * (0.12 + 2.39 * surge)
      point.y +=
        strike * (2.6 - 1.8 * surge) +
        lift * (front ? 0.49 : 0) +
        coil * Math.max(0, Math.sin(9 * u + s)) * 0.32
      // Bend the elbow in its anatomical plane, keeping the planted foot on the ground.
      const axis = point.clone().sub(base),
        len = axis.length(),
        reach = front ? 1.355 : 1.113
      axis.normalize()
      const bend = V(s * 0.66, 0.32, front ? 0.95 : -1)
      bend.addScaledVector(axis, -axis.dot(bend)).normalize()
      const elbow = base
        .clone()
        .lerp(point, 0.5)
        .addScaledVector(bend, Math.sqrt(Math.max(0.018, reach * reach - len * len * 0.25)))
      link(upper, base, elbow)
      link(fore, elbow, point)
      paw.position.copy(point)
      paw.rotation.y = -s * 0.21 + strike * s * 1.39 * surge
      paw.rotation.x = -0.57 * strike
    }
    trail.visible = (tailing || swipe) && u > hit - 0.26 && u < hit + 0.34
    if (trail.visible) {
      let limb = tailing ? tail.at(-1) : legs.find((l) => l.front && l.s === strikeSide).paw
      let tip = limb.localToWorld(V(0, 0, tailing ? 0.54 : -0.97))
      let base = tailing ? tail[6].getWorldPosition(V()) : limb.getWorldPosition(V())
      track.unshift({ tip, base, t })
      track = track.filter((v) => t - v.t < 0.106).slice(0, 14)
      for (let j = 0; j < 14; j++) {
        let v = track[Math.min(j, track.length - 1)]
        let end = v.tip.clone().lerp(v.base, j / 14)
        strip.attributes.position.setXYZ(j * 2, ...v.tip)
        strip.attributes.position.setXYZ(j * 2 + 1, ...end)
      }
      strip.attributes.position.needsUpdate = true
      trail.material.opacity = 0.26 * (1 - ease(u, hit + 0.05, hit + 0.34))
    } else track.length = 0
    warn.material.opacity =
      k === 'swing' ? ease(u, hit - tellLead, hit - 0.23) * (1 - ease(u, hit - 0.12, hit)) * 3 : 0
    warn.position.set(0, 0.63, -1.84).applyAxisAngle(up, -spin)
  }
  return { root, pose, mouth, head }
}
