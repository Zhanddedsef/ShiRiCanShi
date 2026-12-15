import * as T from 'three'
import { V, group, glow } from './art'
const smooth = T.MathUtils.smoothstep
export const horizon = V(-79, 96, -119)
const sunward = V(0, 0.224, -1).normalize()

// A vortex at a fixed world position beyond the north parapet. The layers move at different depths.
export function rift(scene, camera) {
  const root = group(scene)
  root.name = 'PassageToBarrow'
  const time = { value: 0 },
    burst = { value: 0 }
  const disc = new T.Mesh(
    new T.PlaneGeometry(54, 54),
    new T.ShaderMaterial({
      uniforms: { time, burst },
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 p;
    void main(){p=(uv-.5)*3.42;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 p; uniform float time,burst;
    float hash(vec2 v){vec3 q=fract(v.xyx*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    float noise2(vec2 p){vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
    float fb(vec2 q){float v=0.,a=.53;for(int i=0;i<5;i++){v+=a*noise2(q);q=mat2(1.61,1.27,-1.27,1.61)*q+7.;a*=.49;}return v;}
    void main(){
      float r=length(p);if(r>1.64)discard;
      float a=atan(p.y,p.x);
      vec2 tang=vec2(cos(a),sin(a));
      float edge=fb(tang*3.9+time*.23+p*1.7);
      float d=r-.96-.122*(edge-.47);
      float l=log(max(.06,r));
      float w=a+l*3.7-time*.66;
      vec2 spun=vec2(cos(w),sin(w));
      float cloud=fb(spun*4.3+vec2(l*10.+time*1.6,l*2.7)+edge);
      float silk=fb(spun*9.+l*23.+cloud*2.5+time*.75);
      float wave=.5+.5*sin(l*31.+cloud*8.+time*4.);
      float veins=pow(max(.0,cloud+.43*silk-.41),2.)*(wave+.21);
      float ring=exp(-abs(d)*38.)+1.1*exp(-abs(d-.053*(silk-.45))*131.);
      float flame=pow(max(0.,cloud*1.4+silk*.62-.67),2.)*exp(-3.7*abs(d));
      float sky=1.-smoothstep(.01,.53,d+.2*(.5-cloud));
      vec3 col=vec3(.004,.0007,.008)+vec3(1.29,.021,.012)*veins*smoothstep(.12,.84,r);
      col+=vec3(1.,.024,.003)*(flame*3.8+ring*.83+exp(-abs(d)*9.)*.26);
      col+=vec3(1.,.32,.038)*ring*max(.0,cloud*1.9-.53);
      col+=vec3(1.,.31,.074)*burst*exp(-r*1.7);
      gl_FragColor=vec4(col,sky);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
    }),
  )
  disc.position.copy(horizon)
  disc.name = 'CrimsonRift'
  root.add(disc)
  const crown = glow(root, 0xff6225, 0, 0, 0, 190, 0),
    flash = glow(root, 0xffde92, 0, 0, 0, 290, 0)
  const arrival = glow(root, 0xffb349, ...horizon, 57, 0)
  const line = new T.Group()
  root.add(line)
  for (const [r, col, opacity] of [
    [0.26, 0xfff2c4, 1],
    [0.64, 0xffba4c, 0.74],
    [1.43, 0xff5f14, 0.32],
    [3.72, 0xff3110, 0.1],
  ]) {
    const mesh = new T.Mesh(
      new T.CylinderGeometry(r * 0.32, r, 1, 18),
      new T.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    )
    mesh.userData.alpha = opacity
    line.add(mesh)
  }
  const head = glow(root, 0xffffa2, 0, 0, 0, 16, 1)
  const sparks = new T.BufferGeometry(),
    count = 820
  const positions = new T.BufferAttribute(new Float32Array(count * 3), 3)
  sparks.setAttribute('position', positions)
  const sparksObj = new T.Points(
    sparks,
    new T.PointsMaterial({
      size: 0.23,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      color: 0xff4724,
    }),
  )
  sparksObj.frustumCulled = false
  disc.add(sparksObj)
  let clock = 0
  root.visible = false
  function paint(dt, t = 20) {
    root.visible = true
    clock += dt
    time.value = clock
    const sun = camera.position.clone().addScaledVector(sunward, 216)
    crown.position.copy(sun)
    flash.position.copy(sun)
    crown.material.opacity = 1.65 * smooth(t, 6.65, 8.35) * (1 - smooth(t, 8.6, 11.56))
    flash.material.opacity = 2.6 * smooth(t, 7.61, 8.4) * (1 - smooth(t, 8.4, 9.64))
    const f = smooth(t, 8.37, 9.61),
      fade = 1 - smooth(t, 9.67, 10.87)
    const end = sun.clone().lerp(horizon, f)
    line.visible = head.visible = f > 0 && fade > 0
    if (line.visible) {
      head.position.copy(end)
      head.material.opacity = fade * 2
      line.position.lerpVectors(sun, end, 0.5)
      line.scale.y = end.distanceTo(sun)
      line.quaternion.setFromUnitVectors(V(0, 1, 0), sun.clone().sub(end).normalize())
      for (const m of line.children) m.material.opacity = m.userData.alpha * fade
    }
    disc.visible = t >= 9.49
    if (disc.visible) {
      disc.lookAt(camera.position)
      disc.scale.setScalar(
        0.004 + smooth(t, 9.49, 11.83) + 0.123 * Math.sin(Math.PI * smooth(t, 10.75, 12.03)),
      )
      for (let j = 0; j < count; j++) {
        const v = (clock * 0.23 + j * 0.61803) % 1,
          r = 24.5 - 10 * v,
          a = j * 2.399 + clock * 0.42 + 2 * v * v
        positions.setXYZ(j, r * Math.cos(a), r * Math.sin(a), Math.sin(j * 37) * 4)
      }
      positions.needsUpdate = true
    }
    burst.value = smooth(t, 9.42, 9.71) * (1 - smooth(t, 9.71, 11.7)) * 3
    arrival.material.opacity = burst.value * 0.85
  }
  return {
    paint,
    hide() {
      root.visible = false
    },
  }
}

// Freeze the fallen king's last pose and emit particles directly from the world-space mesh.
export function remnant(scene, camera, king) {
  const n = 6100,
    points = new T.BufferGeometry(),
    pos = new T.BufferAttribute(new Float32Array(n * 3), 3)
  const light = new T.BufferAttribute(new Float32Array(n), 1)
  points.setAttribute('position', pos)
  points.setAttribute('power', light)
  const dust = new T.Points(
    points,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `attribute float power;varying float v;void main(){
   v=power;vec4 p=modelViewMatrix*vec4(position,1.);
   gl_PointSize=clamp(87./max(1.,-p.z),3.,15.)*(.48+power*.53);
   gl_Position=projectionMatrix*p;}`,
      fragmentShader: `varying float v;void main(){
   float r=length(gl_PointCoord-.5)*2.;
   float a=exp(-r*r*6.);
   gl_FragColor=vec4(1.,.46+.51*a,.075+.64*a,v*a);}`,
    }),
  )
  dust.frustumCulled = false
  dust.visible = false
  dust.name = 'KingsEmbers'
  scene.add(dust)
  const origin = [],
    replaced = [],
    height = { value: -1 },
    temp = V(),
    seed = new Float32Array(n)
  function restore() {
    for (const [o, m] of replaced) {
      o.material.dispose()
      o.material = m
    }
    replaced.length = 0
    dust.visible = false
    origin.length = 0
  }
  function begin() {
    restore()
    king.root.updateWorldMatrix(true, true)
    let count = 0
    const surfaces = []
    king.root.traverseVisible((o) => {
      if (
        !o.isMesh ||
        !o.geometry.attributes.position ||
        (o.material.transparent && o.material.opacity < 0.04)
      )
        return
      const vertices = o.geometry.attributes.position
      count += vertices.count
      surfaces.push({ o, vertices, count })
      const m = o.material.clone()
      replaced.push([o, o.material])
      o.material = m
      m.onBeforeCompile = (shader) => {
        shader.uniforms.ashLevel = height
        shader.vertexShader =
          'varying vec3 ashPoint;\n' +
          shader.vertexShader.replace(
            '#include <project_vertex>',
            '#include <project_vertex>\nashPoint=(modelMatrix*vec4(transformed,1.)).xyz;',
          )
        shader.fragmentShader =
          'varying vec3 ashPoint;uniform float ashLevel;\n' +
          shader.fragmentShader.replace(
            '#include <opaque_fragment>',
            `
         float edge=ashPoint.y-ashLevel+.11*sin(ashPoint.x*21.+ashPoint.z*44.)+.032*sin(ashPoint.z*119.);
         if(edge<0.)discard;
         outgoingLight+=vec3(6.,1.8,.21)*exp(-edge*19.);
         #include <opaque_fragment>`,
          )
      }
      m.customProgramCacheKey = () => 'ashLevel'
    })
    for (let i = 0; i < n; i++) {
      const index = Math.floor(Math.random() * count)
      const { o, vertices, count: sum } = surfaces.find((s) => index < s.count)
      origin.push(
        V()
          .fromBufferAttribute(vertices, index + vertices.count - sum)
          .applyMatrix4(o.matrixWorld),
      )
      seed[i] = Math.random()
    }
    dust.visible = true
  }
  function paint(t) {
    height.value = (t - 0.62) * 0.58
    king.root.visible = t < 3.72
    dust.visible = t < 8.48
    if (!dust.visible) return
    const sun = camera.position.clone().addScaledVector(sunward, 216)
    for (let i = 0; i < n; i++) {
      const v = origin[i],
        s = seed[i],
        a = i * 2.4
      let k
      if (t < 4.18) {
        const age = Math.max(0, t - (0.36 + Math.max(0, v.y) * 1.61 + s * 0.44)),
          rise = age * age * (0.39 + 0.48 * s)
        temp.copy(v)
        temp.y += rise + 0.25 * age
        temp.x += age * (0.54 * Math.sin(a + age) + 0.35 * s)
        temp.z += age * (0.58 * Math.cos(a + 0.7 * age) - 0.29)
        k = smooth(age, 0, 0.24) * (0.34 + 0.8 * s)
      } else {
        const f = (t - 4.18) * 0.45 - s * 0.91
        const u = Math.min(1, Math.max(0, f)),
          r = (1 - u) * (0.27 + (i % 43) * 0.052)
        const angle = a + u * 9.1 + t * 0.71
        temp
          .copy(camera.position)
          .add(V(-3.3 + Math.sin(u * 6) * 2.24, -5.4, -8.9))
          .lerp(sun, u ** 2)
        temp.y += Math.sin(u * Math.PI) * 9.7 + r * Math.sin(angle)
        temp.x += r * Math.cos(angle) - Math.sin(Math.PI * u) * 6
        k = smooth(f, 0, 0.11) * (1 - smooth(f, 0.78, 1)) * (0.48 + s * 0.9)
      }
      pos.setXYZ(i, temp.x, temp.y, temp.z)
      light.setX(i, k * (0.78 + 0.22 * Math.sin(t * 14 + i)))
    }
    pos.needsUpdate = light.needsUpdate = true
  }
  return { begin, paint, restore }
}
