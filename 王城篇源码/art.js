import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
export const pi = Math.PI,
  tau = pi * 2,
  V = (...a) => new T.Vector3(...a)
let seed = 4732
export function rng() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296
}
export function group(p, x = 0, y = 0, z = 0) {
  let g = new T.Group()
  g.position.set(x, y, z)
  p.add(g)
  return g
}
export const mat = (color, metalness = 0.1, roughness = 0.7, opts = {}) =>
    new T.MeshStandardMaterial({ color, metalness, roughness, ...opts }),
  flat = (color) => new T.MeshBasicMaterial({ color })
export function mesh(p, g, m, x = 0, y = 0, z = 0) {
  let o = new T.Mesh(g, m)
  o.position.set(x, y, z)
  p.add(o)
  o.castShadow = o.receiveShadow = true
  return o
}
const cube = new T.BoxGeometry(),
  sphere = new T.SphereGeometry(1, 12, 9),
  cache = {}
export function box(p, m, x, y, z, w, h, d) {
  let o = mesh(p, cube, m, x, y, z)
  o.scale.set(w, h, d)
  return o
}
export function ball(p, m, x, y, z, w, h = w, d = w) {
  let o = mesh(p, sphere, m, x, y, z)
  o.scale.set(w, h, d)
  return o
}
export function cyl(p, m, x, y, z, r, b, h, n = 12) {
  let k = [r, b, h, n].join()
  return mesh(p, (cache[k] ??= new T.CylinderGeometry(r, b, h, n)), m, x, y, z)
}
export function rod(p, m, a, b, w, tip = w, n = 7) {
  let A = V(...a),
    B = V(...b),
    o = cyl(p, m, 0, 0, 0, tip, w, A.distanceTo(B), n)
  o.position.lerpVectors(A, B, 0.5)
  o.quaternion.setFromUnitVectors(V(0, 1, 0), B.sub(A).normalize())
  return o
}
export function tor(p, m, x, y, z, r, w, n = 48) {
  return mesh(p, new T.TorusGeometry(r, w, 6, n), m, x, y, z)
}
export function bake(p, shadow = false) {
  p.updateWorldMatrix(true, true)
  let inv = p.matrixWorld.clone().invert(),
    ms = new Map(),
    remove = []
  p.traverse((o) => {
    if (!o.isMesh || o.userData.dynamic) return
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
    g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld))
    let scale = o.material.userData.units
    if (scale) {
      let { position: q, normal: n, uv } = g.attributes
      for (let i = 0; i < q.count; i++) {
        let a = Math.abs(n.getX(i)),
          b = Math.abs(n.getY(i)),
          c = Math.abs(n.getZ(i))
        uv.setXY(
          i,
          (a > c && a > b ? q.getZ(i) : q.getX(i)) / scale,
          (b > a && b > c ? q.getZ(i) : q.getY(i)) / scale,
        )
      }
    }
    if (!ms.has(o.material)) ms.set(o.material, [])
    ms.get(o.material).push(g)
    remove.push(o)
  })
  remove.forEach((o) => o.removeFromParent())
  for (let [m, gs] of ms) {
    let o = mesh(p, mergeGeometries(gs), m)
    o.castShadow = shadow
  }
}
export function texture(size, fn) {
  let cv = document.createElement('canvas')
  cv.width = cv.height = size
  fn(cv.getContext('2d'), size)
  let t = new T.CanvasTexture(cv)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 8
  return t
}
export const halo = texture(128, (c) => {
  let g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (let [a, b] of [
    [0, 1],
    [0.1, 0.68],
    [0.28, 0.29],
    [0.56, 0.09],
    [1, 0],
  ])
    g.addColorStop(a, 'rgba(255,255,255,' + b + ')')
  c.fillStyle = g
  c.fillRect(0, 0, 128, 128)
})
export function glow(p, color, x, y, z, size, intensity = 1) {
  let s = new T.Sprite(
    new T.SpriteMaterial({
      map: halo,
      color,
      opacity: intensity,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  s.position.set(x, y, z)
  s.scale.setScalar(size)
  p.add(s)
  return s
}
export function shade(p, w) {
  let o = mesh(
    p,
    new T.PlaneGeometry(w, w),
    new T.MeshBasicMaterial({
      map: halo,
      color: 0x000000,
      transparent: true,
      opacity: 0.98,
      depthWrite: false,
    }),
    0,
    0.024,
    0,
  )
  o.rotation.x = -pi / 2
  o.castShadow = false
}
export function cloth(p, m, x, y, z, w, h, back = 0.1, tatter = 0.14) {
  let geo = new T.PlaneGeometry(w, h, 48, 32),
    pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    let u = pos.getX(i) / w,
      v = 0.5 - pos.getY(i) / h
    pos.setXYZ(
      i,
      w * u * (0.75 + 0.42 * v),
      -v * h + tatter * v ** 7 * (0.57 + 0.4 * Math.cos(27 * u) + rng() * 0.9),
      v * back +
        0.036 * Math.sin(35 * u + v * 3) +
        0.014 * Math.sin(71 * u - v * 5) +
        0.007 * Math.sin(102 * u + v) +
        0.06 * Math.sin(v * 8 + u * 9) * v,
    )
  }
  geo.computeVertexNormals()
  let o = mesh(p, geo, m, x, y, z)
  o.userData.dynamic = true
  let a = pos.array.slice()
  return (t, speed) => {
    for (let i = 0; i < pos.count; i++) {
      let v = -a[3 * i + 1] / h
      pos.setZ(
        i,
        a[i * 3 + 2] +
          v *
            (speed * 0.58 +
              0.086 * Math.sin(v * 8 + t * 4 + (i % 49) * 0.12) +
              0.056 * Math.sin(v * 4 - t * 2)),
      )
      pos.setX(i, a[i * 3] + v * v * (0.06 - 0.037 * Math.min(speed, 1)) * Math.sin(t * 2 + v * 4))
      pos.setY(i, a[i * 3 + 1] + speed * 0.26 * v * v)
    }
    pos.needsUpdate = true
    geo.computeVertexNormals()
  }
}
