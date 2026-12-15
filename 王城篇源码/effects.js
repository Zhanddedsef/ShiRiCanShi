import * as T from 'three'
import { V, mesh, halo, glow, tau, pi } from './art'
export function effects(scene, player, king) {
  let pool = [],
    waves = [],
    ribbons = [],
    L = new T.PointLight(0xffbb55, 0, 7)
  scene.add(L)
  for (let w of [player, king]) {
    let geo = new T.BufferGeometry(),
      n = 19
    let pos = new T.BufferAttribute(new Float32Array(n * 6), 3),
      colors = new T.BufferAttribute(new Float32Array(n * 6), 3)
    geo.setAttribute('position', pos)
    geo.setAttribute('color', colors)
    let idx = []
    for (let i = 0; i < n; i++) {
      let col = new T.Color(w === king ? 0xff5a0a : 0xffe6b1).multiplyScalar((1 - i / n) ** 2)
      colors.setXYZ(i * 2, 0.015, 0.007, 0)
      colors.setXYZ(i * 2 + 1, col.r, col.g, col.b)
      if (i) {
        let j = 2 * i
        idx.push(j - 2, j - 1, j, j, j - 1, j + 1)
      }
    }
    geo.setIndex(idx)
    let o = mesh(
      scene,
      geo,
      new T.MeshBasicMaterial({
        transparent: true,
        vertexColors: true,
        side: T.DoubleSide,
        depthWrite: false,
        blending: T.AdditiveBlending,
        opacity: 0.83,
      }),
    )
    o.frustumCulled = false
    o.castShadow = false
    ribbons.push({ w, o, pos, history: [] })
  }
  for (let i = 0; i < 3; i++) {
    let g = new T.Group()
    scene.add(g)
    for (let j = 0; j < 3; j++) {
      let o = mesh(
        g,
        new T.RingGeometry(0.69 + j * 0.115, 1, 128),
        new T.MeshBasicMaterial({
          color: [0xfa2604, 0xff6f0a, 0xffde65][j],
          transparent: true,
          opacity: [0.21, 0.43, 0.91][j],
          side: T.DoubleSide,
          depthWrite: false,
          blending: T.AdditiveBlending,
        }),
      )
      o.rotation.x = -pi / 2
      o.position.y = 0.05 + j * 0.03
      o.castShadow = false
    }
    g.visible = false
    waves.push(g)
  }
  let cursor = 0
  for (let j = 0; j < 215; j++) {
    let o = glow(scene, 0xffb538, 0, 0, 0, 0.14, 1.7)
    o.visible = false
    pool.push({ o, v: V(), life: 0, max: 0 })
  }
  function burst(pos, c, count, strength = 1, up = false) {
    L.position.copy(pos)
    L.color.set(c)
    L.intensity = strength * 31
    for (let j = 0; j < count; j++) {
      let a = pool[cursor++ % pool.length],
        s = a.o,
        u = Math.random() * tau,
        f = (0.25 + Math.random()) * strength
      s.position.copy(pos)
      s.visible = true
      s.material.color.set(j % 4 ? c : 0xffefb4)
      a.v.set(Math.cos(u) * f * 4, Math.random() * 5 * f, Math.sin(u) * f * 4)
      if (up) {
        a.v.x *= 0.27
        a.v.z *= 0.27
        s.position.y -= 0.82
      }
      a.life = a.max = 0.22 + Math.random() * 0.59
      a.size = 0.08 + Math.random() * 0.21
      a.up = up
    }
  }
  function update(dt, game) {
    L.intensity *= Math.exp(-dt * 9)
    for (let a of pool)
      if (a.life > 0) {
        a.life -= dt
        a.v.y -= dt * (a.up ? 1 : 10)
        let s = a.o
        s.position.addScaledVector(a.v, dt)
        s.visible = a.life > 0 && s.position.y > 0.013
        let z = (a.size * a.life) / a.max
        s.scale.set(z, z * 1.49, 1)
      }
    waves.forEach((g, i) => {
      let w = game?.waves[i]
      g.visible = !!w
      if (w) {
        g.position.copy(w.origin)
        g.scale.set(w.radius, 1, w.radius)
        for (let j = 0; j < g.children.length; j++) {
          let a = g.children[j]
          a.material.opacity = [0.21, 0.43, 0.91][j] * Math.min(1, 3 / w.radius + 0.34)
        }
      }
    })
    for (let { w, o, pos, history: h } of ribbons) {
      let a = w === player ? game?.p : game?.b
      if (
        !a ||
        (w !== player && (!w.root.visible || (game?.ancient && game.phase === 2))) ||
        !['strike', 'swing', 'execute', 'heavy'].includes(a.state) ||
        a.time < a.hitAt - 0.19 ||
        a.time > a.hitAt + 0.31
      ) {
        o.visible = false
        h.length = 0
        continue
      }
      let pt = w.tip.getWorldPosition(V()),
        base = w.base.getWorldPosition(V())
      h.unshift({ pt, base, t: a.time })
      while (h.length > 19 || h.at(-1).t < a.time - 0.183) h.pop()
      for (let j = 0; j < 19; j++) {
        let { pt, base } = h[Math.min(j, h.length - 1)]
        pos.setXYZ(j * 2, ...base)
        pos.setXYZ(j * 2 + 1, ...pt)
      }
      pos.needsUpdate = true
      o.visible = true
      o.material.opacity = 0.94 * Math.min(1, (a.hitAt + 0.31 - a.time) * 7)
    }
  }
  return { burst, update }
}
