import * as T from 'three'
import { V, pi, tau, rng, group, mesh, rod, mat, flat, bake, glow, texture, halo } from './art'
import { battlefield } from './battlefield'
export function grove(scene) {
  let bark = mat(0x49372a, 0.13, 0.86),
    sun = mat(0xffd984, 0.29, 0.67, { emissive: 0xffac35, emissiveIntensity: 0.69 }),
    shadow = mat(0x33332c, 0.02, 0.93)
  let leaf = texture(128, (c) => {
    c.fillStyle = 'white'
    for (let j = 0; j < 173; j++) {
      let x = rng() - 0.5,
        y = rng() - 0.5
      if (x * x + y * y > 0.206) continue
      c.beginPath()
      c.ellipse(x * 128 + 64, y * 128 + 64, 2 + rng() * 5, 1 + rng() * 3, rng() * pi, 0, tau)
      c.fill()
    }
  })
  function tree(root, big) {
    let trunk = group(root),
      centers = []
    function grow(p, d, r, h, n) {
      let last = p.clone(),
        v = d.clone(),
        a = rng() * tau
      for (let j = 0; j < 3; j++) {
        v.x += rng() * 0.32 - 0.16
        v.z += rng() * 0.32 - 0.16
        v.y += 0.06
        v.normalize()
        let end = last.clone().addScaledVector(v, h / 3)
        rod(
          trunk,
          big ? sun : bark,
          last.toArray(),
          end.toArray(),
          r * (1.05 - j * 0.12),
          r * (0.91 - j * 0.12),
          n > 3 ? 8 : 4,
        )
        last = end
      }
      if (n < 2) centers.push(last)
      if (n > 0)
        for (let j = 0; j < (n >= 4 ? 4 : 3); j++) {
          let m = a + j * 2.4,
            dir = v
              .clone()
              .multiplyScalar(0.63)
              .add(V(Math.sin(m) * 0.72, rng() * 0.49 - 0.19, Math.cos(m) * 0.72))
              .normalize()
          grow(last, dir, r * (0.44 + rng() * 0.245), h * (0.61 + rng() * 0.29), n - 1)
        }
    }
    grow(V(), V(0.14, 1, 0.04), 0.61, 6.7, big ? 5 : 4)
    bake(trunk)
    let inst = new T.InstancedMesh(
      new T.PlaneGeometry(1, 1),
      new T.MeshBasicMaterial({ map: leaf, alphaTest: 0.37, side: T.DoubleSide }),
      centers.length * 5,
    )
    let n = 0
    for (let p of centers)
      for (let i = 0; i < 5; i++) {
        let a = p.clone().add(V(rng() - 0.5, rng() - 0.5, rng() - 0.5)),
          r = 0.51 + rng() * 0.96
        inst.setMatrixAt(
          n,
          new T.Matrix4().compose(
            a,
            new T.Quaternion().setFromEuler(new T.Euler(rng() * pi, rng() * pi, rng() * pi)),
            V(r * 1.67, r, 1),
          ),
        )
        inst.setColorAt(
          n++,
          new T.Color(big ? 0xffcd5a : 0xb5681d).multiplyScalar(
            big ? 0.91 + rng() * 2 : 0.27 + rng() * 0.84,
          ),
        )
      }
    root.add(inst)
  }
  let crown = group(scene, 87, -23, 26)
  crown.scale.setScalar(6.8)
  tree(crown, true)
  let glowTree = glow(scene, 0xffb438, 87, 53, 26, 111, 0.41)
  let maple = group(scene)
  tree(maple, false)
  for (let i = 0; i < 22; i++) {
    let q = maple.clone()
    scene.add(q)
    q.position.set((i % 2 ? 1 : -1) * (21 + rng() * 9), -18 - rng() * 6, 25 + i * 5.4)
    q.scale.setScalar(0.72 + rng() * 0.59)
    q.rotation.y = rng() * tau
  }
  maple.visible = false
  return battlefield(scene)
}
