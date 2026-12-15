import * as T from 'three'
import { V, pi, tau, group, box, cyl, rod, mesh, bake, mat, flat, halo } from './art'
import { blocks } from './pbr'

const lerp = T.MathUtils.lerp,
  smooth = T.MathUtils.smoothstep
const hash = (x, z) => {
  let n = Math.imul(x, 374761393) + Math.imul(z, 668265263)
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}
function noise(x, z) {
  const i = Math.floor(x),
    j = Math.floor(z),
    u = smooth(x - i, 0, 1),
    v = smooth(z - j, 0, 1)
  return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v)
}
function crag(x, z) {
  let sum = 0,
    w = 0.55
  for (let i = 0; i < 6; i++) {
    sum += w * (1 - Math.abs(noise(x, z) * 2 - 1))
    const a = x * 1.91 + z * 0.82 + 13
    z = z * 1.91 - x * 0.82 + 28
    x = a
    w *= 0.53
  }
  return sum
}
function ground(x, z) {
  const r = Math.hypot(x, z - 36)
  return -24.3 + smooth(r, 113, 167) * (crag(x / 38, z / 38) * 22 - 6) + noise(x / 12, z / 12) * 1.1
}
export function mountains(scene) {
  // Non-uniform radial sampling puts more vertices at the silhouette and on steep scree slopes.
  let rock = new T.ShaderMaterial({
    uniforms: { dawn: { value: 0 } },
    side: T.DoubleSide,
    vertexShader: `varying vec3 wp;varying vec3 norm;
    void main(){wp=position;norm=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float dawn;varying vec3 wp;varying vec3 norm;
    float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
    float grain(vec2 p){vec2 i=floor(p),v=fract(p);v=v*v*(3.-2.*v);return mix(mix(hash(i),hash(i+vec2(1,0)),v.x),mix(hash(i+vec2(0,1)),hash(i+1.),v.x),v.y);}
    void main(){
      vec3 n=normalize(norm);if(n.y<0.)n=-n;
      vec2 uv=wp.xz*.43+vec2(wp.y*.084,wp.y*.12);
      float fleck=.58*grain(uv)+.28*grain(uv*3.4)+.14*grain(uv*10.);
      float light=max(0.,dot(n,normalize(vec3(.74,.34,-.57)))+fleck*.42-.19);
      float snow=smoothstep(55.,103.,wp.y+fleck*43.-18.)*smoothstep(.13,.81,n.y+fleck*.43-.2);
      vec3 color=mix(vec3(.014,.016,.027),vec3(.163,.157,.185),snow)*(.36+fleck);
      color+=vec3(.125,.052,.038)*light*(.44+fleck+snow*1.76);
      float distanceFog=1.-exp(-length(cameraPosition-wp)*.00208);
      float drift=grain(wp.xz*.016+wp.y*.047);
      float mist=(1.-smoothstep(-31.,52.,wp.y+drift*36.-14.))*.69;
      vec3 haze=mix(vec3(.18,.103,.1),vec3(.36,.129,.094),smoothstep(10.,125.,wp.y));
      color=mix(color,haze,clamp(.71*distanceFog+mist*.54,0.,.89));
      vec3 dayRock=vec3(.087,.117,.158)*(.51+fleck*.8+light*1.23)+vec3(.61,.69,.78)*snow;
      color=mix(color,mix(dayRock,vec3(.55,.72,.89),.31+.28*distanceFog+.34*mist),dawn);
      gl_FragColor=vec4(color,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  })
  for (let band = 0; band < 2; band++) {
    let nx = 720,
      nz = 68,
      g = new T.PlaneGeometry(1, 1, nx, nz),
      p = g.attributes.position
    for (let j = 0; j <= nz; j++)
      for (let i = 0; i <= nx; i++) {
        let a = (tau * (i % nx)) / nx,
          u = j / nz
        let s = Math.sin(a),
          c = Math.cos(a)
        const r =
          (band ? 287 : 204) +
          u * (band ? 219 : 138) +
          14 * Math.cos(a * 7 + band) +
          7 * Math.sin(a * 16) +
          noise(s * 7, c * 7) * 16
        let x = r * s,
          z = 36 + r * c,
          ridge = crag(x / 115 + 8 * band, z / 104)
        let skyline = Math.sin(pi * u) ** 1.36
        let lowPass = smooth(-c, 0.875, 1)
        let height =
          (band ? 153 : 86) *
          skyline *
          (0.24 + 0.78 * ridge * ridge + 0.26 * noise(s * 12, c * 12 + band)) *
          (1 - lowPass * (band ? 0.45 : 0.76))
        p.setXYZ(j * (nx + 1) + i, x, height - 43 + ridge * 18, z)
      }
    g.computeVertexNormals()
    mesh(scene, g, rock).castShadow = false
  }
  return rock.uniforms.dawn
}
export function battlefield(scene) {
  mountains(scene)
  let seed = 4905
  const rand = () => hash(123, seed++)
  const land = new T.PlaneGeometry(595, 595, 244, 244).rotateX(-pi / 2),
    p = land.attributes.position
  let colors = []
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i),
      z = p.getZ(i) + 36,
      y = ground(x, z)
    p.setXYZ(i, x, y, z)
    let ash = crag(x / 15, z / 15),
      rut = noise(x * 0.019, z * 0.019)
    let c = new T.Color(0x353033).lerp(new T.Color(0x73543a), ash * 0.7).multiplyScalar(0.32 + rut ** 2)
    colors.push(c.r, c.g, c.b)
  }
  land.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  land.computeVertexNormals()
  const soil = mesh(scene, land, mat(0xeeeeee, 0, 0.95, { vertexColors: true }))
  soil.castShadow = false
  const stone = blocks(0x8e8078),
    ridge = blocks(0xb5a189),
    black = mat(0x281e23),
    red = mat(0x7d1418, 0.08, 0.9, { side: T.DoubleSide }),
    ember = flat(0xff761b)
  const ruins = group(scene)
  // Interrupted spans of the old causeway cross the field between watchtowers.
  for (let [x, z, az, n] of [
    [-142, -75, 0, 17],
    [-116, 202, 0.17, 15],
    [139, -44, -1.54, 15],
    [-141, -38, -1.6, 13],
  ]) {
    let g = group(ruins, x, 0, z)
    g.rotation.y = az
    for (let i = 0; i < n; i++) {
      let q = group(g, 16 * i, 0, 0),
        h = rand() < 0.34 ? rand() * 16 : 25
      box(q, stone, 0, h / 2 - 25, 0, 4.6, h + 4, 5.2)
      for (let y of [0, -1.1, -4]) box(q, ridge, 0, h + y - 23, 0, 5.3, 0.54, 5.9)
      if (h < 25) {
        for (let k = 0; k < 8; k++)
          box(q, stone, rand() * 3 - 1.5, h - 22, rand() * 3 - 1.5, 1.4, rand() * 4, 1.5).rotation.z =
            rand() - 0.5
        continue
      }
      if (i % 4 === 0) {
        cyl(q, stone, 0, -3, 0, 4, 5.9, 47, 10)
        for (let y of [14, 15, 20]) cyl(q, ridge, 0, y, 0, 4.8, 4.55, 0.72, 10)
        for (let k = 0; k < 9; k++) {
          let a = (tau * k) / 10
          box(q, stone, 4 * Math.sin(a), 21, 4 * Math.cos(a), 1.3, rand() * 3.2, 1.4)
        }
      }
      if (i === n - 1) continue
      let broken = rand() < 0.38
      for (let j = 0; j < (broken ? 4 : 18); j++) {
        let a = (pi * (j + 0.5)) / 18
        box(q, stone, 8 - 6.24 * Math.cos(a), -7 + 7 * Math.sin(a), 0, 1.61, 2.02, 4.23).rotation.z = -a
      }
      if (!broken) {
        box(q, stone, 8, 1, 0, 16, 3.3, 4.5)
        box(q, ridge, 8, 2.7, 0, 16, 0.44, 5.3)
      }
    }
  }
  // The remains of the northern triumphal gate rise above the ash basin.
  let fires = [],
    smoke = []
  const flags = []
  function pennant(u, h) {
    let geo = new T.PlaneGeometry(1, 1, 24, 8)
    let node = mesh(u, geo, red, 0, 44 + h, 8)
    node.userData.dynamic = true
    node.castShadow = false
    flags.push(geo.attributes.position)
  }
  for (let side of [-1, 1]) {
    let q = group(ruins, side * 47, -24, -131)
    q.rotation.y = -side * 0.29
    cyl(q, stone, 0, 19, 0, 11.4, 19.7, 38, 10)
    for (let h of [30, 34, 37, 38]) cyl(q, ridge, 0, h, 0, 12.6, 13.4, 0.82, 10)
    for (let i = 0; i < 10; i++) {
      let a = (tau * i) / 10,
        h = 15 + rand() * 27
      let u = group(q)
      u.rotation.y = a
      box(u, stone, 0, 37 + h / 2, 9, 4.82, h, 4.1)
      box(u, ridge, 0, 37 + h, 9, 5.14, 1.25, 4.86)
      for (let b of [0, 1.25, h - 2, h - 3.61]) box(u, ridge, 0, 37 + b, 9, 5.37, 0.56, 4.63)
      for (let dx of [-1.87, 1.87]) {
        cyl(u, ridge, dx, 37 + h * 0.49, 11.21, 0.31, 0.45, h * 0.98, 8)
        cyl(u, ridge, dx, 39 + h, 11.21, 0.04, 0.59, 3.71, 6)
      }
      for (let dx of [-1.45, 0, 1.45]) {
        box(u, stone, dx, 38 + h, 10.68, 1.13, 1.36 + 0.73 * Math.sin(i + dx), 1.22)
        box(u, black, dx, 31, 12.95, 0.62, 5, 0.51)
      }
      if (i % 2 === 1) {
        for (let s of [-1, 1]) box(u, black, s * 0.72, 37 + h * 0.5, 11.07, 0.85, h * 0.78, 0.24)
      }
      if (i % 2 === 0) {
        box(u, red, 0, 34 + h * 0.73, 11.15, 3.4, 17, 0.1)
        cyl(u, black, 0, 39 + h, 8, 0.1, 0.32, 15, 7)
        pennant(u, h)
        for (let s of [-1, 1])
          box(u, ridge, s * 0.73, 36 + h * 0.73, 11.26, 0.14, 3.76, 0.13).rotation.z = -s * 0.41
        for (let k = 0; k < 9; k++)
          box(
            u,
            red,
            k * 0.37 - 1.48,
            25.41 + h * 0.73,
            11.15,
            0.39,
            1.16 + 0.94 * Math.sin(k * 2.61),
            0.16,
          )
      }
    }
    for (let k = 0; k < 4; k++) {
      let u = group(q, side * (14 + k * 14), 0, 0),
        h = 22 + rand() * 15
      box(u, stone, 0, h / 2, 0, 4, h, 7)
      box(u, ridge, 0, h, 0, 6, 1.5, 8)
      box(u, stone, 0, h + 2, 0, 10, 3, 7)
      for (let j = 0; j < 3; j++) box(u, ridge, 0, h - 1.74 - j * 0.81, 0, 5.66 - j * 0.56, 0.45, 7.55)
      for (let j = -2; j <= 2; j++)
        box(u, stone, j * 2, h + 3.51, 2.85, 1.18, 2.42 + 0.76 * Math.cos(k + j), 1.11)
    }
    for (let k = 0; k < 11; k++) {
      let a = k * 0.089
      box(q, ridge, -side * 44 * (1 - Math.cos(a)), 30 + 25 * Math.sin(a), 0, 6, 4, 7.1).rotation.z =
        side * a
    }
    fires.push(side * 47, 21, -131)
    for (let k = 0; k < 28; k++) smoke.push(side * 47 + k * 0.81, 24 + 1.75 * k, -131 + rand() * 3)
  }
  for (let j = 0; j < 77; j++) {
    const a = (tau * (j + rand())) / 77,
      r = 150 + rand() * 54,
      x = r * Math.sin(a),
      z = 35 + r * Math.cos(a)
    if (Math.abs(x) < 120 && z > -96 && z < 175) continue
    let q = group(ruins, x, ground(x, z) - 0.32, z)
    q.rotation.y = rand() * tau
    for (let i = 0; i < 15; i++) {
      let b = box(
        q,
        stone,
        rand() * 17 - 8,
        0.1,
        rand() * 14 - 7,
        0.6 + rand() * 2,
        rand() * 2.3,
        rand() * 3,
      )
      b.rotation.set(rand(), rand(), rand())
    }
    // Charred standards and shredded banners.
    for (let i = 0; i < 4; i++) {
      let flag = group(q, rand() * 9 - 5, 0, rand() * 10 - 5)
      flag.rotation.z = rand() * 0.72 - 0.36
      let h = 4 + rand() * 10
      cyl(flag, black, 0, h * 0.5, 0, 0.085, 0.16, h, 5)
      if (i < 2) {
        for (let k = 0; k < 6; k++) {
          let len = rand() * 2.4 + 1.7
          box(
            flag,
            red,
            0.51 * k + 0.24,
            h - 0.4 - len / 2,
            0.24 * Math.sin(k),
            0.55,
            len,
            0.09,
          ).rotation.y = -0.36 * Math.cos(k)
        }
      }
    }
    if (j % 3 === 0) {
      let y = ground(x, z)
      for (let k = 0; k < 6; k++) box(q, ember, rand() * 3, 0.7, rand() * 2, 1, 0.3 + rand() * 1.8, 0.75)
      fires.push(x, y + 2, z)
      for (let k = 0; k < 16; k++) smoke.push(x + k * 0.57 + rand() * 2, y + 1.8 * k + 2, z + rand() * 3)
    }
  }
  bake(ruins)
  function motes(coords, size, color, opacity, blending) {
    let g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
    let a = new T.Points(
      g,
      new T.PointsMaterial({
        map: halo,
        size,
        color,
        opacity,
        transparent: true,
        blending,
        depthWrite: false,
        fog: false,
      }),
    )
    scene.add(a)
    return a
  }
  let flames = motes(fires, 21, 0xff4814, 1.5, T.AdditiveBlending)
  let plumes = motes(smoke, 37, 0x251e29, 0.37, T.NormalBlending)
  return (t, cam) => {
    let v = smooth(cam.position.y, 2, 61)
    flames.material.opacity = (0.24 + v) * (0.91 + 0.14 * Math.sin(t * 11))
    plumes.material.opacity = 0.09 + 0.17 * v
    for (let [j, p] of flags.entries()) {
      for (let i = 0; i < p.count; i++) {
        const x = (i % 25) / 24,
          y = Math.floor(i / 25) / 8
        const edge = 1 - x ** 6 * (0.17 + 0.28 * Math.sin(y * pi) + 0.07 * Math.sin(i * 11))
        p.setXYZ(
          i,
          x * 10 * edge,
          3.74 * (0.5 - y) * (1 - 0.23 * x) - x * 0.66 + x * Math.sin(x * 6.1 - t * 3 + j + y) * 0.62,
          x * Math.sin(x * 8 - t * 4 + j + y * 0.32) * 1.29,
        )
      }
      p.needsUpdate = true
    }
    plumes.position.x = 0.86 * Math.sin(t * 0.45)
  }
}
