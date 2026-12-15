import * as T from 'three'
import { V, pi, tau, group, box, cyl, rod, tor, bake, glow, flat, mat } from './art'
import { blocks, iron, roadmap } from './pbr'
export const dock = V(0, 0, -12.65),
  summit = V(-15, 78, -34),
  landing = V(-6.46, 78, -34),
  rideDuration = 10.6
const ease = (time, a, b) => T.MathUtils.smoothstep(time, a, b)
export function ridePosition(t) {
  // The deck first clears the arches, traverses to the tower, then climbs the guides.
  let p = dock.clone().lerp(landing, ease(t, 3.14, 6.12))
  p.y = 24 * ease(t, 0.82, 3.91) + 54 * ease(t, 5.65, rideDuration)
  return p
}
export function onDeck(v) {
  const cap = (o, r) => v.clone().sub(o).clampLength(0, r).add(o)
  const candidates = [
    cap(summit, 5.92),
    cap(landing, 2.09),
    V(T.MathUtils.clamp(v.x, summit.x, landing.x), 78, T.MathUtils.clamp(v.z, -34.88, -33.12)),
  ]
  v.copy(candidates.sort((a, b) => a.distanceToSquared(v) - b.distanceToSquared(v))[0])
}
export function buildLift(scene) {
  const bronze = iron(0xab7040),
    gold = iron(0xf8bf67),
    basalt = blocks(0x514849),
    face = blocks(0xcab69b, 2, roadmap),
    lit = flat(0xffb14f),
    night = mat(0x261a1a)
  let station = group(scene, ...dock),
    platform = group(scene, ...dock),
    head = group(scene, ...summit)
  platform.name = 'RoyalLift'
  cyl(platform, basalt, 0, -0.43, 0, 2.43, 2.11, 0.78, 32)
  cyl(platform, face, 0, -0.063, 0, 2.31, 2.43, 0.18, 48)
  for (let [y, r, m] of [
    [-0.072, 2.42, gold],
    [-0.29, 2.36, bronze],
    [-0.51, 2.3, lit],
    [-0.75, 2.23, bronze],
    [-1.01, 1.77, gold],
  ]) {
    cyl(platform, m, 0, y, 0, r + 0.016, r, 0.088, 48)
  }
  cyl(platform, night, 0, -0.94, 0, 2.12, 0.9, 0.78, 24)
  for (let i = 0; i < 32; i++) {
    let g = group(platform)
    g.rotation.y = (i * tau) / 32
    box(g, bronze, 0, -0.43, 2.31, 0.162, 0.69, 0.28).rotation.x = 0.34
    box(g, lit, 0, 0.033, 1.63, 0.027, 0.015, 1.08)
    for (let s of [-1, 1]) box(g, gold, s * 0.079, 0.039, 1.18, 0.048, 0.015, 0.49).rotation.y = s * 0.39
    if (i % 4 === 0 && i !== 24) {
      cyl(g, bronze, 0, 0.2, 2.28, 0.105, 0.17, 0.38, 8)
      cyl(g, lit, 0, 0.435, 2.28, 0.06, 0.118, 0.13, 8)
    }
    if (i % 2 === 0) rod(g, bronze, [0, -0.78, 2.04], [0, -1.45, 0.83], 0.085, 0.061)
  }
  for (let r of [0.45, 0.53, 0.83, 1.22, 1.95, 2.14, 2.28]) {
    tor(platform, r === 0.53 || r === 2.14 ? lit : gold, 0, 0.037, 0, r, 0.022, 80).rotation.x = pi / 2
  }
  bake(platform, true)
  glow(platform, 0xff7d19, 0, -1.23, 0, 4.41, 1.8)
  for (let r of [2.55, 2.68]) tor(station, gold, 0, 0.023, 0, r, 0.026, 64).rotation.x = pi / 2
  bake(station)
  let signal = glow(station, 0xffbb57, 0, 1.42, 0, 2.91, 1.3)
  signal.scale.y = 5.1
  // Two bronze rails and bands on the east face of the tower.
  for (let s of [-1, 1]) {
    let rail = group(head, 6.87, -27.4, s * 1.95)
    box(rail, basalt, 0, 0, 0, 0.81, 55, 0.53)
    box(rail, bronze, 0.39, 0, 0, 0.27, 55, 0.31)
    for (let j = 0; j < 18; j++) {
      box(rail, gold, 0.32, 26 - j * 3, 0, 0.62, 0.23, 0.68)
      box(rail, lit, 0.534, 25 - j * 3, 0, 0.04, 1.21, 0.09)
    }
  }
  box(head, face, 6.03, -0.128, 0, 1.46, 0.26, 2.24)
  bake(head)
  return (stage, t) => {
    head.visible = stage !== 'title'
    station.visible = stage === 'after' || stage === 'ascend'
    signal.visible = stage === 'after'
    platform.visible = station.visible || stage === 'top'
    if (platform.visible)
      platform.position.copy(stage === 'top' ? landing : ridePosition(stage === 'ascend' ? t : 0))
  }
}
