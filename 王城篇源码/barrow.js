import { firelight } from './firelight'
import * as T from 'three'
import {
  V,
  pi,
  tau,
  mesh,
  group,
  cyl,
  rod,
  ball,
  box,
  tor,
  bake,
  mat,
  flat,
  glow,
  halo,
  texture,
  cloth,
} from './art'
import { blocks, iron, rockmap, roadmap } from './pbr'
import { mountains } from './battlefield'
const ease = T.MathUtils.smoothstep
export function beacon(scene, pos) {
  const g = group(scene, ...pos),
    base = group(g)
  const iron = mat(0x382724),
    gold = mat(0xb78645, 0.61, 0.48)
  cyl(base, iron, 0, 0.115, 0, 0.83, 0.94, 0.22, 16)
  cyl(base, gold, 0, 0.23, 0, 0.86, 0.84, 0.043, 16)
  for (let i = 0; i < 12; i++) {
    let q = group(base)
    q.rotation.y = (tau * i) / 12
    box(q, iron, 0, 0.28, 0.78, 0.398, 0.21, 0.26)
    rod(q, iron, [0, 0.22, 0.61], [0.12, 0.72, -0.2], 0.088, 0.034)
  }
  bake(base, true)
  const light = new T.PointLight(0xff8527, 12, 8)
  light.position.y = 1.13
  g.add(light)
  const fire = Array.from({ length: 42 }, (_, i) => glow(g, i % 3 ? 0xff6b09 : 0xffdc65, 0, 0, 0, 0.47))
  glow(g, 0xff770b, 0, 0.9, 0, 4.4, 0.72)
  return (visible, t) => {
    g.visible = visible
    if (!visible) return
    light.intensity = 17 + 2 * Math.sin(t * 15)
    fire.forEach((o, i) => {
      let f = (i * 0.635 + t * (0.8 + (i % 4) * 0.12)) % 1
      o.position.set(
        0.48 * (1 - f) * Math.sin(i * 8 + t),
        0.34 + f * 1.54,
        0.46 * (1 - f) * Math.cos(i * 8 + t),
      )
      o.scale.set(0.51 - 0.41 * f, 0.93 - 0.59 * f, 1)
      o.material.opacity = 2.2 * (1 - f)
    })
  }
}
export function barrow(scene) {
  const skyline = mountains(scene)
  let seed = 9021
  const r = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const rust = iron(0x786051, 0.83, 0.54),
    steel = iron(0x949596, 0.59, 0.66),
    dark = iron(0x34313a, 0.72, 0.53),
    gold = iron(0xb89153),
    maroon = mat(0x631b1e, 0.13, 0.88, { side: T.DoubleSide }),
    rock = blocks(0x968985),
    coal = mat(0x382921)
  let ground = blocks(0x86746e, 4.42, roadmap)
  const earth = new T.PlaneGeometry(512, 512, 208, 208).rotateX(-pi / 2),
    p = earth.attributes.position
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i),
      z = p.getZ(i),
      d = Math.hypot(x, z)
    p.setY(
      i,
      -0.018 +
        ease(d, 19, 71) *
          (1.61 * Math.sin(x * 0.14) +
            2.71 * Math.cos(z * 0.095) +
            r() * 1.5 +
            Math.sin(0.31 * z + 0.08 * x)),
    )
    earth.attributes.uv.setXY(i, x / 5, z / 5)
  }
  earth.computeVertexNormals()
  mesh(scene, earth, ground).castShadow = false
  const ring = group(scene)
  for (let i = 0; i < 96; i++) {
    let g = group(ring)
    g.rotation.y = (tau * i) / 96
    if (r() < 0.12) continue
    box(g, rust, 0, 0.002, 14.86, 0.941, 0.027, 0.169)
    box(g, gold, 0, 0.007, 14.56, 0.937, 0.02, 0.04)
    if (i % 4 === 0) box(g, rust, 0, 0.006, 14.2, 0.19, 0.014, 0.6)
  }
  for (let i = 0; i < 1270; i++) {
    let a = r() * tau,
      d = 4 + r() * 25
    box(
      ring,
      i % 5 ? rock : coal,
      d * Math.sin(a),
      0.008,
      d * Math.cos(a),
      r() * 0.25,
      0.012 + r() * 0.12,
      r() * 0.15,
    ).rotation.set(r(), a, 0.42)
  }
  const flags = []
  for (let j = 0; j < 38; j++) {
    const a = (tau * (j + 0.31)) / 38
    const g = group(ring)
    g.rotation.y = a
    let h = j === 18 || j === 19 ? 4.2 : 7 + 3.6 * Math.sin(j * 0.74) + r() * 3.9
    cyl(g, rock, 0, h * 0.5 - 4, 39, 1.15, 1.95, h + 8, 10)
    for (let y of [h, h - 0.39, h - 1.18, 1]) cyl(g, rust, 0, y, 39, 1.53, 1.53, 0.23, 10)
    if (j % 3 === 0) {
      cyl(g, dark, 0, h + 2, 39, 0.065, 0.17, 5)
      rod(g, rust, [-1.72, h + 4, 39], [1.72, h + 4, 39], 0.08)
      flags.push(cloth(g, maroon, 0, h + 3.91, 38.7, 3.1, 6.8, -0.61, 1.38))
    }
    for (let i = 0; i < 5; i++) {
      const s = group(g, r() * 4 - 2, -3, 56 + r() * 17)
      let size = 1 + r() * 3.17,
        ht = 4 + r() * 11
      s.rotation.set(r() * 0.36, r() * 0.36, r() * 0.31)
      cyl(s, rock, 0, ht * 0.5, 0, size * 0.64, size, ht, 8)
      for (let k of [ht - 0.5, ht, 0.87]) cyl(s, rust, 0, k, 0, size * 0.81, size * 0.87, 0.36, 8)
      for (let j = 0; j < 6; j++) {
        let a = (tau * j) / 6
        box(s, rock, size * 0.55 * Math.sin(a), ht + 0.57, size * 0.55 * Math.cos(a), 0.76, r() * 3, 0.85)
      }
    }
    if (j % 4 !== 1 && j !== 18 && j !== 19) {
      if (h >= 8) {
        cyl(g, rock, 6.4, (h - 5) / 2, 38.49, 0.74, 0.925, h + 1, 10)
        cyl(g, rust, 6.4, h - 2.19, 38.49, 0.99, 0.938, 0.45, 10)
      }
      for (let k = 0; k < 12; k++) {
        let a = ((k + 0.5) * pi) / 12
        if (h < 8 && k > 3) break
        box(
          g,
          k % 3 ? rock : rust,
          3.18 * (1 - Math.cos(a)),
          h - 2.05 + 3.18 * Math.sin(a),
          39,
          0.99,
          1.29,
          1.48,
        ).rotation.z = -a
      }
    }
  }
  bake(ring, true)
  // Place loose relics in clusters. Their tilt, height and spacing vary across the burial ground.
  function populate(make, count, lower) {
    const proto = new T.Group()
    make(proto)
    bake(proto)
    let matrices = []
    for (let j = 0; j < count; j++) {
      let a = r() * tau,
        d = lower + r() ** 1.45 * 22
      if (j < 9) d = lower - 2
      if (d < 19 && Math.cos(a) > 0.86) continue
      let m = new T.Matrix4().compose(
        V(d * Math.sin(a), -0.035, d * Math.cos(a)),
        new T.Quaternion().setFromEuler(new T.Euler((r() - 0.5) * 0.37, r() * tau, (r() - 0.5) * 0.67)),
        V(1, 0.67 + r() * 0.63, 1),
      )
      matrices.push(m)
    }
    for (let o of proto.children.filter((q) => q.isMesh)) {
      let n = new T.InstancedMesh(o.geometry, o.material, matrices.length)
      matrices.forEach((m, i) => {
        n.setMatrixAt(i, m)
        n.setColorAt(i, new T.Color(0.45 + r() * 0.62, 0.48 + r() * 0.47, 0.43 + r() * 0.43))
      })
      n.receiveShadow = n.castShadow = true
      scene.add(n)
    }
  }
  populate(
    (g) => {
      box(g, steel, 0, 0.48, 0, 0.147, 1.71, 0.032)
      box(g, dark, 0, 0.61, 0.022, 0.037, 1.41, 0.014)
      box(g, gold, 0, 1.31, 0, 0.61, 0.072, 0.088)
      box(g, coal, 0, 1.54, 0, 0.074, 0.46, 0.075)
      cyl(g, rust, 0, 1.82, 0, 0.096, 0.074, 0.121, 6)
    },
    410,
    16.65,
  )
  populate(
    (g) => {
      let q = group(g, 0, 0.386, 0)
      q.rotation.x = pi * 0.42
      cyl(q, dark, 0, 0, 0, 0.6, 0.57, 0.095, 18)
      cyl(q, gold, 0, 0.06, 0, 0.59, 0.59, 0.025, 18)
      cyl(q, maroon, 0, 0.084, 0, 0.526, 0.526, 0.034, 18)
      box(q, rust, 0, 0.112, 0, 1.08, 0.041, 0.096)
      box(q, rust, 0, 0.112, 0, 0.087, 0.038, 1.04)
      cyl(q, steel, 0, 0.156, 0, 0.102, 0.195, 0.119, 10)
    },
    184,
    16.3,
  )
  populate(
    (g) => {
      let q = group(g, 0, 0.16, 0)
      q.rotation.z = 0.29
      cyl(q, steel, 0, 0.12, 0, 0.184, 0.207, 0.253, 10)
      cyl(q, dark, 0, 0.086, 0, 0.216, 0.216, 0.047, 10)
      cyl(q, rust, 0, 0.296, 0, 0.068, 0.184, 0.14, 10)
      box(q, gold, 0, 0.136, 0.218, 0.04, 0.197, 0.042)
      let h = group(g, 0.57, 0.24, -0.29)
      h.rotation.x = 1.27
      cyl(h, dark, 0, 0, 0, 0.365, 0.22, 0.61, 10).scale.z = 0.71
      for (let i = 0; i < 3; i++)
        cyl(h, rust, 0, -0.21 - i * 0.09, 0, 0.222 + i * 0.018, 0.252 + i * 0.016, 0.112, 10)
      for (let s of [-1, 1]) cyl(h, steel, s * 0.37, 0.24, 0, 0.14, 0.206, 0.204, 9)
    },
    116,
    14.91,
  )
  let stones = group(scene)
  for (let i = 0; i < 225; i++) {
    let a = r() * tau,
      d = 20 + r() * 23
    const q = group(stones, d * Math.sin(a), -0.23, d * Math.cos(a))
    q.rotation.set(0.37, r() * pi, r() - 0.5)
    let h = r() * 2.21 + 0.34
    box(q, rock, 0, 0.33 * h, 0, 1, h, 0.72)
    box(q, dark, 0, 0.67 * h, 0, 0.81, 0.29, 0.77)
  }
  bake(stones)
  return (t, dawn) => {
    skyline.value = dawn
    flags.forEach((f) => f(t, 0.32))
  }
}
function spirit(player) {
  let g = new T.Group(),
    upper = group(g, 0, 0.954, 0)
  let ice = mat(0x6b99aa, 0.59, 0.44, { emissive: 0x194b60 }),
    trim = mat(0xa8ddef, 0.36, 0.52, { emissive: 0x57a6bf }),
    core = mat(0x122f46, 0.34, 0.58, { emissive: 0x0a2439 })
  // Share the player's engraved plate meshes while keeping independent pose pivots.
  function copy(attachment, src, x, y, z) {
    let layer = group(attachment, x, y, z)
    for (let o of src.children)
      if (o.isMesh && !o.userData.dynamic) {
        let c = o.material.color
        let m = c.r > c.b * 1.35 && c.r > 0.42 ? trim : c.r > 0.53 ? ice : core
        let p = mesh(layer, o.geometry, m)
        p.castShadow = false
      }
    return layer
  }
  copy(upper, player.body.children[0], 0, 0, 0)
  let head = copy(upper, player.head, 0, 0.719, -0.032)
  let shield = copy(upper, player.shield, 0, 0.3, -0.6)
  shield.scale.set(1.28, 1.12, 1.1)
  const arms = []
  for (let { s, shoulder } of player.arms) {
    let pad = copy(upper, shoulder, s * 0.26, 0.483, 0)
    pad.rotation.z = s * 0.1
    const arm = cyl(upper, core, 0, 0, 0, 0.089, 0.106, 1, 10)
    const forearm = cyl(upper, ice, 0, 0, 0, 0.083, 0.1, 1, 10)
    const glove = ball(upper, core, 0, 0, 0, 0.085)
    arms.push({ s, arm, forearm, glove })
    let leg = player.legs.find((l) => l.s === s)
    copy(g, leg.thigh, s * 0.135, 0.92, 0)
    copy(g, leg.shin, s * 0.135, 0.495, 0)
    copy(g, leg.foot, s * 0.135, 0.079, 0)
  }
  for (let m of [ice, core, trim]) m.transparent = true
  const light = glow(g, 0x45bcff, 0, 1.21, 0, 2.83, 0.76)
  return (parent, x, z, yaw, show, raise, bow) => {
    if (!g.parent) parent.add(g)
    g.visible = show > 0.01
    if (!g.visible) return
    g.position.set(x, -1.69 * (1 - show), z)
    g.rotation.y = yaw
    for (let m of [ice, core, trim]) m.opacity = 0.77 * show
    upper.rotation.x = -0.54 * bow - 0.13 * raise
    head.rotation.x = -0.53 * bow
    shield.position.set(-0.41 * (1 - raise), 0.01 + 0.32 * raise, -0.322 - 0.34 * raise)
    shield.rotation.set(0.17 * raise, 1.07 * (1 - raise), 0)
    for (let { s, arm, forearm, glove } of arms) {
      let base = V(s * 0.275, 0.463, 0)
      let wrist =
        s < 0
          ? shield.position.clone().add(V(-0.07, 0.022, 0.063))
          : V(0.287 - 0.12 * raise, 0.234 + 0.079 * raise, -0.38 - 0.21 * raise)
      let elbow = V(s * 0.36, 0.149, -0.058 - 0.21 * raise)
      glove.position.copy(wrist)
      for (let [o, a, b] of [
        [arm, base, elbow],
        [forearm, elbow, wrist],
      ]) {
        o.position.copy(a).lerp(b, 0.5)
        o.scale.y = a.distanceTo(b)
        o.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize())
      }
    }
    light.material.opacity = 0.76 * show
  }
}
export function legion(parent, knight) {
  let soldiers = Array.from({ length: 11 }, () => spirit(knight))
  const force = group(parent)
  let fire = group(parent),
    base = group(parent)
  const flames = firelight(base)
  const coals = Array.from({ length: 185 }, (_, i) =>
    glow(fire, i % 4 === 0 ? 0xff3d03 : i % 5 === 0 ? 0xffdf83 : 0xff8e0a, 0, 0, 0, 0.7, 1),
  )
  let light = new T.PointLight(0xff5a11, 0, 12)
  parent.add(light)
  return (mode, t, dragon, player, ward) => {
    const guard = mode === 'breath',
      thanks = mode === 'thanks'
    force.visible = guard || thanks
    fire.visible = base.visible = guard
    light.intensity = 0
    if (!force.visible) return
    let power = ease(t, 2.05, 2.57)
    let origin = player.root.position
    force.position.set(0, 0, 0)
    force.rotation.y = 0
    if (guard) {
      let muzzle = dragon.mouth.getWorldPosition(V())
      base.position.copy(ward.center)
      base.rotation.y = ward.yaw
      force.position.copy(ward.center)
      force.rotation.y = ward.yaw
      base.visible = t > 1.35
      flames(t, ward.elapsed)
      light.position.copy(ward.local(0, 1.52, -1.49))
      light.intensity = 119 * power
      for (let i = 0; i < coals.length; i++) {
        let o = coals[i],
          p = (t * 1.71 + i * 0.618) % 1,
          a = i * 2.4 + t * 2.6,
          w = (0.04 + ((i * 17) % 31) / 31) * p * 1.34
        let v = ward.local(0, 1.51, -0.87)
        o.position.lerpVectors(muzzle, v, Math.min(1, p * 1.39))
        o.position.x += Math.cos(a) * w
        o.position.y += Math.sin(a) * w
        if (p > 0.72) {
          let f = (p - 0.72) / 0.28
          const splash = (i % 2 ? 1 : -1) * f * 4.31
          o.position.x += Math.cos(ward.yaw) * splash
          o.position.z -= Math.sin(ward.yaw) * splash
          o.position.y += f * (1 + 0.96 * Math.sin(a))
        }
        o.scale.setScalar(0.47 + 1.33 * p)
        o.material.opacity = power * (0.38 + 0.76 * Math.sin(pi * p)) * (0.82 + 0.18 * Math.sin(t * 34 + i))
      }
    }
    soldiers.forEach((f, i) => {
      let a = (i - 5) * (guard ? 0.306 : 0.488)
      let show =
        ease(t, (guard ? 0.37 : 0.32) + Math.abs(i - 5) * 0.09, 1.54 + Math.abs(i - 5) * 0.113) *
        (guard ? 1 : 1 - ease(t, 6.94, 9.78))
      let rad = guard ? 2.49 : 5.35
      f(
        force,
        guard ? (i - 5) * 0.63 : origin.x + rad * Math.sin(a),
        guard ? 0 : origin.z - rad * Math.cos(a),
        guard ? 0 : pi - a,
        show,
        guard ? ease(t, 1.03, 2.17) : 0,
        thanks ? ease(t, 2.63, 4.31) * (1 - ease(t, 5.66, 7.34)) : 0,
      )
    })
  }
}
