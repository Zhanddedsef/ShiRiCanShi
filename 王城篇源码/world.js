import * as T from 'three'
import {
  V,
  pi,
  tau,
  rng,
  group,
  box,
  ball,
  cyl,
  rod,
  tor,
  mesh,
  mat,
  flat,
  bake,
  glow,
  halo,
  texture,
  cloth,
} from './art'
import { city as buildCity } from './city'
import { grove } from './grove'
import { blocks, roadmap, iron, ready as importReady } from './pbr'
function sky(scene) {
  const noise = texture(512, (c, s) => {
    let d = c.createImageData(s, s)
    for (let i = 0; i < d.data.length; i++) d.data[i] = rng() * 255
    c.putImageData(d, 0, 0)
  })
  noise.colorSpace = T.NoColorSpace
  noise.wrapS = noise.wrapT = T.RepeatWrapping
  let uniforms = { dawn: { value: 0 }, t: { value: 0 }, noiseMap: { value: noise }, rage: { value: 0 } }
  let dome = mesh(
    scene,
    new T.SphereGeometry(660, 48, 32),
    new T.ShaderMaterial({
      uniforms,
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 dir;
 void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 dir;
 uniform sampler2D noiseMap;uniform float t,rage,dawn;
 float n(vec2 p){vec2 i=floor(p),f=fract(p);return texture2D(noiseMap,(i+f*f*(3.-2.*f)+.5)/512.,-10.).r;}
 float fb(vec2 p){float z=0.,a=.54;for(int i=0;i<7;i++){z+=a*n(p);p=mat2(1.64,-1.25,1.25,1.64)*p+14.2;a*=.5;}return z;}
 void main(){
 vec3 d=normalize(dir);float h=max(d.y,0.);
 vec3 sun=normalize(vec3(.0,.224,-1.));float r=length(d-sun);
 float angle=atan(d.y-sun.y,d.x);
 vec2 uv=d.xz/(max(.042,d.y+.09))*1.9;uv.x+=t*.023;
 float f=fb(uv+fb(uv*1.5+t*.005)*1.8);
 float m=fb(uv*3.1+f);
 float c=smoothstep(.29,.76,f+.16*(m-.5));
 vec3 base=mix(vec3(.86,.43,.34),vec3(.071,.086,.145),1.-exp(-h*4.4));
 vec3 col=mix(base,vec3(.048,.033,.062)+vec3(.17,.09,.113)*m,c);
 col+=vec3(.43,.21,.16)*max(0.,m-.4)*(1.-c*.84);
 vec3 fire=mix(vec3(1.,.113,.046),vec3(1.255,.048,.021),rage);
 vec2 arc=vec2(sin(angle),cos(angle));
 float a=fb(arc*9.+t*.032);
 float e=r-.138*(1.-smoothstep(.04,.82,dawn));
 float veil=fb(arc*31.+r*33.-t*.063);
 col+=vec3(.83,.194,.117)*exp(-r*2.65)*(1.52-c);
 col+=vec3(1.,.58,.27)*max(0.,.61-f)*2.64*exp(-r*1.72);
 col+=fire*(.42+a)*exp(-abs(e)*(12.+35.*m))*(1.6-c);
 col+=fire*(.61+2.37*veil)*exp(-abs(e)*(.48+1.22*a)*82.);
 float disk=1.-smoothstep(-.00085,.00085,e);
 float plasma=fb(d.xy*64.+2.4*fb(d.xy*22.-t*.041)+t*.025);
 vec3 inside=vec3(.029,.016,.032)+fire*(.64*exp(min(0.,e)*39.)*(.25+plasma)+.4*pow(plasma,3.6));
 col=mix(col,inside,disk);
 col+=vec3(1.7,.24,.078)*(.55+1.52*a)*exp(-abs(e+.0031*(veil-.5))*498.);
 col=mix(col,vec3(.18,.124,.17)+fire*.12,smoothstep(.61,.86,f)*.57);
 vec3 mist=mix(vec3(.41,.27,.285),vec3(.77,.393,.302),.26+.47*fb(d.xz*10.+d.y*14.));
 col=mix(col,mist,1.-smoothstep(-.038,.124,d.y));
 col+=vec3(.25,.091,.051)*exp(-r*2.9)*(1.-smoothstep(.01,.12,d.y));
 vec3 blue=mix(vec3(.99,.856,.66),vec3(.19,.51,.93),1.-exp(-h*3.4));
 vec3 day=mix(blue,vec3(.94,.94,.985),smoothstep(.43,.79,f+.13*m)*.83);
 day+=vec3(1.,.87,.54)*(.235*exp(-r*4.)+2.*exp(-r*75.));
 col=mix(col,day,smoothstep(.0,1.,dawn));
 gl_FragColor=vec4(pow(max(col,vec3(0.)),vec3(2.28))*1.35,1.);\n #include <tonemapping_fragment>\n #include <colorspace_fragment>\n}`,
    }),
  )
  dome.castShadow = false
  dome.renderOrder = -9
  return (t, cam, rage, dawn) => {
    uniforms.dawn.value = dawn
    uniforms.t.value = t
    uniforms.rage.value = rage
    dome.position.copy(cam.position)
  }
}
function stoneTex() {
  let tex = texture(1024, (c, s) => {
    c.fillStyle = '#8f939a'
    c.fillRect(0, 0, s, s)
    for (let j = 2; j < 1025; j *= 2) {
      let src = document.createElement('canvas')
      src.width = src.height = j
      let a = src.getContext('2d'),
        im = a.createImageData(j, j)
      for (let k = 0; k < im.data.length; k += 4) {
        let v = rng() * 255
        im.data.set([v, v, v, 255], k)
      }
      a.putImageData(im, 0, 0)
      c.globalAlpha = j < 64 ? 0.24 : 0.17
      c.drawImage(src, 0, 0, s, s)
    }
    c.globalAlpha = 0.35
    for (let i = 0; i < 150; i++) {
      let x = rng() * s,
        y = rng() * s
      c.beginPath()
      c.moveTo(x, y)
      for (let j = 0; j < 16; j++) c.lineTo((x += rng() * 10 - 3), (y += rng() * 14 - 8))
      c.lineWidth = 0.2 + rng() * 1.9
      c.stroke()
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  return tex
}
function pavement() {
  let t = texture(4096, (c, s) => {
    let R = s / 2
    c.translate(R, R)
    c.fillStyle = '#26252a'
    c.fillRect(-R, -R, s, s)
    function ring(r, w, col) {
      c.beginPath()
      c.arc(0, 0, r, 0, tau)
      c.strokeStyle = col
      c.lineWidth = w
      c.stroke()
    }
    for (let k = 0; k < 17; k++) {
      let n = Math.max(6, 6 * k),
        step = tau / n
      for (let i = 0; i < n; i++) {
        let a = step * (i + 0.5 * (k % 2)),
          b = a + step
        c.beginPath()
        c.arc(0, 0, k * 120 + 2, a, b)
        c.arc(0, 0, k * 120 + 118, b, a, true)
        c.closePath()
        let v = 82 + rng() * 44
        c.fillStyle = 'rgb(' + v + ',' + (v + 3) + ',' + (v + 7) + ')'
        c.fill()
        c.strokeStyle = '#b4a897'
        c.lineWidth = 4
        c.stroke()
        c.lineWidth = 2.7
        c.strokeStyle = '#27232a'
        c.stroke()
      }
    }
    for (let r of [238, 598, 1198, 1798, 2018]) {
      ring(r, 24, '#423934')
      ring(r, 18, '#a38252')
      ring(r, 12, '#554938')
      ring(r, 4, '#d3ab73')
      for (let i of [-36, 36]) ring(r + i, 3, '#ccb17e')
      for (let j = 0; j < 96; j++) {
        c.rotate(tau / 96)
        c.fillStyle = '#b19561'
        c.beginPath()
        c.moveTo(0, r - 31)
        c.lineTo(8, r)
        c.lineTo(0, r + 31)
        c.lineTo(-8, r)
        c.fill()
      }
    }
    for (let i = 0; i < 24; i++) {
      c.rotate(tau / 24)
      c.beginPath()
      c.moveTo(-64, 207)
      c.quadraticCurveTo(-32, 426, 0, i % 3 ? 548 : 1120)
      c.quadraticCurveTo(52, 440, 64, 207)
      c.closePath()
      c.fillStyle = '#35241855'
      c.fill()
      c.lineWidth = 5
      c.strokeStyle = '#c2a477'
      c.stroke()
      c.beginPath()
      c.arc(0, 920, 270, 0, tau)
      c.lineWidth = 3
      c.strokeStyle = '#ba9a6666'
      c.stroke()
    }
    for (let i = 0; i < 1900; i++) {
      let x = rng() * s - R,
        y = rng() * s - R,
        a = rng() * tau
      c.beginPath()
      c.moveTo(x, y)
      for (let j = 0; j < 14; j++) {
        a += rng() * 1.8 - 0.9
        c.lineTo((x += Math.cos(a) * 8), (y += Math.sin(a) * 8))
      }
      c.lineWidth = rng() * 3
      c.strokeStyle = '#27222299'
      c.stroke()
    }
    for (let i = 0; i < 190000; i++) {
      let x = rng() * s - R,
        y = rng() * s - R
      c.fillStyle = rng() < 0.5 ? '#1d182244' : '#ccb89633'
      c.fillRect(x, y, rng() * 5, rng() * 3)
    }
  })
  return t
}
export function world(scene, renderer) {
  scene.fog = new T.FogExp2(0x677388, 0.018)
  let updateSky = sky(scene)
  let env = texture(512, (c, s) => {
    let g = c.createLinearGradient(0, 0, 0, s)
    for (let [k, v] of [
      [0, '#101624'],
      [0.27, '#485d77'],
      [0.48, '#ecf5ff'],
      [0.51, '#322c25'],
      [1, '#161924'],
    ])
      g.addColorStop(k, v)
    c.fillStyle = g
    c.fillRect(0, 0, s, s)
    for (let i = 0; i < 40; i++) {
      c.fillStyle = '#0a0e1ccb'
      c.fillRect(rng() * s, 140 + rng() * 100, rng() * 15, 170)
    }
    c.fillStyle = '#ffc680'
    c.fillRect(110, 100, 45, 140)
  })
  env.mapping = T.EquirectangularReflectionMapping
  scene.environment = env
  scene.environmentIntensity = 1.14
  const hemi = new T.HemisphereLight(0xc1d7ff, 0x736254, 1.1)
  scene.add(hemi)
  let key = new T.DirectionalLight(0xffd29a, 3.3)
  key.position.set(6, 14, -22)
  scene.add(key, key.target)
  key.castShadow = true
  Object.assign(key.shadow.camera, { left: -21, right: 21, top: 21, bottom: -21, near: 0.1, far: 115 })
  key.shadow.mapSize.set(3072, 3072)
  key.shadow.bias = -0.00014
  key.shadow.normalBias = 0.025
  let fill = new T.DirectionalLight(0xd1e0ff, 1.86)
  fill.position.set(-6, 9, 6)
  scene.add(fill)
  const fixed = new Set(scene.children)
  let stone = stoneTex(),
    tile = pavement()
  let normal = roadmap.normalMap,
    rough = roadmap.roughnessMap

  let floor = mat(0xa8a39d, 0.23, 0.69, {
    map: tile,
    normalMap: normal,
    normalScale: new T.Vector2(0.48, 0.48),
    roughnessMap: rough,
  })

  stone.repeat.set(8, 8)
  let arena = mesh(scene, new T.CircleGeometry(17.05, 192), floor)
  importReady.then(() => {
    let N = normal.clone(),
      R = rough.clone()
    N.repeat.set(8, 8)
    R.repeat.set(8, 8)
    floor.normalMap = N
    floor.roughnessMap = R
    floor.needsUpdate = true
  })
  arena.rotation.x = -pi / 2
  arena.castShadow = false
  let masonry = stone.clone()
  masonry.repeat.set(1, 3)
  const rock = blocks(0xb0adb2),
    dark = blocks(0x706c71),
    gold = iron(0xcfa562),
    black = mat(0x211e22, 0.64, 0.42),
    red = mat(0x721412, 0.14, 0.77, { side: T.DoubleSide }),
    lit = flat(0xffcd76),
    far = mat(0x263040),
    windows = flat(0xffb763)
  let base = group(scene)
  cyl(base, rock, 0, -2.04, 0, 17.1, 18, 4, 128)
  for (let i = 0; i < 96; i++) {
    let g = group(base)
    g.rotation.y = (tau * i) / 96
    box(g, rock, 0, 0.07, 16.66, 1.06, 0.19, 0.72)
    box(g, gold, 0, 0.159, 16.36, 1.06, 0.035, 0.065)
    for (let j = 0; j < 10; j++) {
      let r = 13.8 + rng() * 3,
        b = box(g, j % 2 ? dark : rock, rng() * 1.1, 0, r, rng() * 0.3, 0.04 + rng() * 0.16, rng() * 0.22)
      b.rotation.set(rng(), rng(), rng())
    }
  }
  bake(base)
  function spire(g, x, y, z, w, h, m) {
    cyl(g, m, x, y + h * 0.29, z, w * 0.73, w, h * 0.58, 8)
    cyl(g, m, x, y + h * 0.58, z, w * 0.95, w * 0.78, h * 0.05, 8)
    cyl(g, m, x, y + h * 0.79, z, 0.01, w * 0.9, h * 0.42, 8)
  }
  let updateCity = buildCity(scene)
  const field = grove(scene)
  let banners = [],
    fires = [],
    pillars = []
  function arch(g, w, y, z, m, depth, th) {
    for (let s of [-1, 1]) {
      let last = [s * w, y, z]
      for (let j = 1; j <= 10; j++) {
        let a = (pi * j) / 30,
          b = [s * w * (2 * Math.cos(a) - 1), y + w * 2 * Math.sin(a), z],
          len = V(...last).distanceTo(V(...b))
        let o = box(g, m, (last[0] + b[0]) / 2, (b[1] + last[1]) / 2, z, th, len + 0.09, depth)
        o.rotation.z = s * a - (s * pi) / 60
        last = b
      }
    }
  }
  for (let i = 1; i < 19; i++) {
    let g = group(scene)
    g.rotation.y = (tau * (i + 0.5)) / 20 + (i === 9 ? -0.107 : i === 10 ? 0.107 : 0)
    pillars.push(g)
    let h = 9 + (i % 5 === 0 || i % 5 === 4 ? 4 : 0),
      r = 21.3
    let broken = [3, 6, 12, 16].includes(i)
    if (broken) h *= 0.47
    cyl(g, rock, 0, h / 2 - 3, r, 1, 1.23, h + 6, 10)
    for (let k = 0; k < 8; k++) {
      let a = (tau * k) / 8,
        x = Math.sin(a) * 1.06,
        z = r + Math.cos(a) * 1.06
      cyl(g, dark, x, h / 2, z, 0.205, 0.27, h, 7)
      spire(g, x, h, z, 0.25, 3 + 2 * rng(), rock)
    }
    for (let y of [0.25, 1.5, 2, h - 0.82, h - 0.3, h]) {
      cyl(g, rock, 0, y, r, 1.44, 1.59, 0.32, 10)
      cyl(g, gold, 0, y + 0.19, r, 1.46, 1.47, 0.08, 10)
    }
    spire(g, 0, h, r, 1.25, broken ? 1 : 5 + rng() * 6, dark)
    if (!broken && ![2, 5, 9, 11, 15, 18].includes(i)) {
      let a = group(g)
      a.rotation.y = pi / 20 - ([8, 10].includes(i) ? 0.0535 : 0)
      if (i === 8 || i === 10) a.scale.x = 0.66
      arch(a, 3.36, 8.4, 21, rock, 1.34, 0.85)
      arch(a, 3.14, 8.35, 20.33, dark, 0.25, 0.24)
      arch(a, 3, 8.3, 20.15, gold, 0.13, 0.07)
      tor(a, rock, 0, 13.6, 21, 1.22, 0.18, 24)
      for (let j = 0; j < 8; j++)
        rod(
          a,
          dark,
          [0, 13.6, 21],
          [1.21 * Math.sin((j * pi) / 4), 13.6 + 1.21 * Math.cos((j * pi) / 4), 21],
          0.065,
        )
      for (let k of [-1, 1]) {
        box(a, dark, k * 2.65, 12.2, 21, 0.45, 6.4, 1.25)
        spire(a, k * 2.65, 15, 21, 0.46, 3, rock)
      }
      box(a, rock, 0, 15.25, 21, 6.85, 0.46, 1.48)
      box(a, dark, 0, 15.62, 21, 6.85, 0.27, 1.57)
    }
    if (!broken && i % 2 === 0) {
      rod(g, gold, [-1.2, h - 0.5, 19.35], [1.2, h - 0.5, 19.35], 0.08)
      banners.push(cloth(g, red, 0, h - 0.5, 19.32, 2, 6, -0.24, 0.7))
    }
    bake(g)
  }
  for (let i = 0; i < 14; i++) {
    let a = (tau * (i + 0.5)) / 14,
      x = 16.23 * Math.sin(a),
      z = 16.23 * Math.cos(a),
      g = group(scene, x, 0, z)
    cyl(g, dark, 0, 0.21, 0, 0.61, 0.71, 0.42, 8)
    cyl(g, black, 0, 0.87, 0, 0.22, 0.41, 1, 8)
    for (let y of [0.54, 0.86, 1.2]) cyl(g, gold, 0, y, 0, 0.37, 0.4, 0.12, 8)
    cyl(g, black, 0, 1.43, 0, 0.65, 0.24, 0.52, 10)
    cyl(g, gold, 0, 1.69, 0, 0.67, 0.64, 0.1, 10)
    cyl(g, lit, 0, 1.74, 0, 0.58, 0.6, 0.04, 10)
    for (let k = 0; k < 10; k++) {
      let b = (k * tau) / 10
      rod(
        g,
        black,
        [Math.sin(b) * 0.59, 1.62, Math.cos(b) * 0.59],
        [Math.sin(b) * 0.78, 2.15, Math.cos(b) * 0.78],
        0.081,
        0,
      )
    }
    bake(g)
    let light = glow(g, 0xff6d16, 0, 2.1, 0, 5, 0.84),
      flames = []
    for (let k = 0; k < 8; k++) {
      let s = glow(g, k % 2 ? 0xffb02f : 0xff5e0c, rng() * 0.72 - 0.36, 2, rng() * 0.7 - 0.35, 0.8, 1.4)
      flames.push(s)
    }
    fires.push({ light, flames, x, z, g })
  }
  const capital = group(scene)
  for (const o of [...scene.children]) if (!fixed.has(o) && o !== capital) capital.add(o)
  // Three dimensional drifting ash and a distant flock silhouetted against the eclipse
  let flock = group(scene),
    birds = []
  let feather = flat(0x17161a)
  for (let j = 0; j < 23; j++) {
    let g = group(flock),
      wings = []
    let f = rng() * 0.45 + 0.32
    g.scale.setScalar(f)
    for (let s of [-1, 1]) {
      let geo = new T.BufferGeometry()
      geo.setAttribute(
        'position',
        new T.Float32BufferAttribute(
          [0, 0, 0.12, 0, 0, -0.18, s * 0.43, 0.07, -0.14, s * 0.82, -0.03, 0.18],
          3,
        ),
      )
      geo.setIndex([0, 1, 2, 0, 2, 3])
      feather.side = T.DoubleSide
      let wing = mesh(g, geo, feather)
      wing.castShadow = false
      wings.push(wing)
    }
    birds.push({ g, wings, angle: rng() * 1.2, r: 33 + rng() * 8, y: 4.2 + rng() * 6.9 })
  }
  let lamps = Array.from({ length: 3 }, () => {
    let o = new T.PointLight(0xff6416, 26, 8)
    scene.add(o)
    return o
  })
  let ashGeo = new T.BufferGeometry(),
    data = new Float32Array(3 * 1450)
  for (let i = 0; i < data.length; i += 3) data.set([rng() * 48 - 24, rng() * 19, rng() * 48 - 24], i)
  let pos = new T.BufferAttribute(data, 3)
  ashGeo.setAttribute('position', pos)
  let ash = new T.Points(
    ashGeo,
    new T.PointsMaterial({
      map: halo,
      size: 0.145,
      color: 0xff8b36,
      blending: T.AdditiveBlending,
      transparent: true,
      opacity: 1.8,
      depthWrite: false,
    }),
  )
  scene.add(ash)
  return (dt, t, cam, rage, stage = 'battle', ancient = false, dawn = 0) => {
    capital.visible = !ancient
    flock.visible = !ancient
    if (!ancient) {
      field(t, cam)
      updateCity(t, stage)
    }
    for (const l of lamps) l.visible = !ancient
    let z = cam.position.z,
      Y = cam.position.y
    let high = T.MathUtils.smoothstep(Y, 8, 68),
      travel = T.MathUtils.smoothstep(z, 14, 45)
    scene.fog.density =
      0.0106 - 0.0014 * travel * (1 - high) - 0.00775 * high - 0.00054 * T.MathUtils.smoothstep(Y, 91, 130)
    let offset = travel * (z - 4)
    ash.position.z = z
    ash.position.y = Y - 2.17
    ash.position.x = cam.position.x
    key.target.position.set(
      cam.position.x * high,
      (Y - 2.56) * Math.max(travel, high),
      offset * (1 - high) + high * z,
    )
    key.position.copy(key.target.position).add(V(31, 43, -28))
    let inside = travel * T.MathUtils.smoothstep(z, 45, 54) * (1 - T.MathUtils.smoothstep(z, 94, 100))
    hemi.intensity = 1.1 - 0.51 * inside
    fill.intensity = 1.78 - 0.61 * inside
    renderer.toneMappingExposure = 1.02 - 0.08 * travel + 0.086 * high

    updateSky(t, cam, rage, dawn)
    key.color.setRGB(1, 0.65 - 0.31 * rage, 0.34 - 0.18 * rage)
    scene.fog.color.setRGB(
      0.237 + 0.075 * rage + 0.045 * travel,
      0.121 - 0.043 * rage + 0.031 * travel,
      0.118 - 0.043 * rage + 0.039 * travel,
    )
    if (high > 0) scene.fog.color.lerp(new T.Color(0xa38180), high)
    if (ancient) {
      key.target.position.set(0, 0, 0)
      key.position.set(25, 36, -38)
      key.color.lerp(new T.Color(0xffe7ba), dawn)
      hemi.intensity = 1.29 + dawn * 0.6
      scene.fog.density = 0.0107 - 0.0041 * dawn
      scene.fog.color.lerp(new T.Color(0xb0cedb), dawn)
      ash.material.color.set(0xff8931).lerp(new T.Color(0xffedae), dawn)
    } else ash.material.color.set(0xff8b36)
    for (let { g, wings, angle, r, y } of birds) {
      let a = t * 0.051 + angle - 0.34
      g.position.set(r * Math.sin(a), y + Math.sin(t * 0.7 + angle * 7), -r * Math.cos(a))
      g.rotation.y = -a - pi / 2
      let q = 0.19 + Math.cos(t * 5 + r) * 0.52
      wings[0].rotation.z = q
      wings[1].rotation.z = -q
    }
    for (let fn of banners) fn(t, 0)
    for (let i = 0; i < data.length; i += 3) {
      data[i + 1] = (data[i + 1] + dt * (0.35 + (i % 7) * 0.17)) % 19
      data[i] += dt * (0.61 + 0.36 * Math.sin(t + i))
      if (data[i] > 24) data[i] -= 48
    }
    pos.needsUpdate = true
    for (let g of pillars) {
      let a = g.rotation.y
      g.visible =
        Math.hypot(cam.position.x - 21.3 * Math.sin(a), cam.position.z - 21.3 * Math.cos(a)) > 3.75
    }
    for (let { light, flames, x, z, g } of fires) {
      g.visible = Math.hypot(cam.position.x - x, cam.position.z - z) > 4.67
      light.material.opacity = 0.79 + 0.16 * Math.sin(t * 14 + x)
      flames.forEach((s, k) => {
        let u = (t * (1.6 + k * 0.1) + k * 0.31 + x + 40) % 1
        s.scale.set(0.86 - u * 0.51, 1.45 + u * 0.7, 1)
        s.position.y = 1.76 + 0.93 * u
        s.material.opacity = 2 * (1 - u)
      })
    }
    fires.sort(
      (a, b) =>
        (a.x - cam.position.x) ** 2 +
        (a.z - cam.position.z) ** 2 -
        ((b.x - cam.position.x) ** 2 + (b.z - cam.position.z) ** 2),
    )
    lamps.forEach((l, i) => l.position.set(fires[i].x, 2.17, fires[i].z))
  }
}
