import * as T from 'three'
import { mesh, box, group, flat, pi, tor } from './art'
import { width, front, back, warning, duration } from './inferno'
const ease = T.MathUtils.smoothstep
export function firelight(parent) {
  const uniforms = {
    clock: { value: 0 },
    heat: { value: 0 },
    limits: { value: new T.Vector3(width, front, back) },
  }
  const noise = `
 float hash(vec2 v){vec3 q=fract(v.xyx*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float noise2(vec2 p){
 vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
 return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+vec2(1,1)),b.x),b.y);
 }
 `
  const shared =
    `
 uniform float clock,heat;
 uniform vec3 limits;
 varying vec2 at;
 ` + noise
  const pool = mesh(
    parent,
    new T.PlaneGeometry(54, 54),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      vertexShader: `varying vec2 at;
 void main(){at=vec2(position.x,-position.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:
        shared +
        `
 void main(){
 vec2 q=vec2(abs(at.x)-limits.x,max(limits.y-at.y,at.y-limits.z));
 float edge=max(q.x,q.y);
 float p=noise2(at*1.3-vec2(.4,2.)*clock);
 float n=.52*noise2(at*2.+p*2.)+.31*noise2(at*5.-vec2(.2,3.)*clock)+.17*noise2(at*10.+clock);
 if(edge<0.){
 gl_FragColor=vec4(.04,.68,.97,.17+.53*exp(6.*edge)+.17*n);
 }else{
 float a=smoothstep(.26,.8,n);
 gl_FragColor=vec4(1.,.055+.65*a*a,.018+.1*a*a,heat*(.41+.55*a));}
 }`,
    }),
    0,
    0.045,
    0,
  )
  pool.rotation.x = -pi / 2
  pool.castShadow = false
  const ice = flat(0x90faff)
  const mid = (back + front) * 0.5,
    depth = back - front
  for (let sign of [-1, 1]) {
    box(parent, ice, width * sign, 0.057, mid, 0.052, 0.02, depth)
    box(parent, ice, 0, 0.057, mid + (sign * depth) / 2, width * 2, 0.02, 0.05)
  }
  for (let r of [1.8, 1.9, 2.46]) tor(parent, ice, 0, 0.06, mid, r, 0.015, 72).rotation.x = pi / 2
  for (let i = 0; i < 32; i++) {
    let a = (i * pi) / 16
    box(
      parent,
      ice,
      2.2 * Math.sin(a),
      0.06,
      mid + 2.2 * Math.cos(a),
      0.025,
      0.015,
      i % 4 ? 0.14 : 0.43,
    ).rotation.y = a
  }
  const wall = mesh(
    parent,
    new T.PlaneGeometry(2 * width, 2.6),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec2 at;void main(){at=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:
        shared +
        `void main(){
 float k=noise2(vec2(at.x*32.,at.y*3.-clock*3.));
 gl_FragColor=vec4(.08,.71,1.,(.13+.4*k*k+pow(abs(2.*at.x-1.),26.))*(1.-smoothstep(.65,1.,at.y)));
 }`,
    }),
    0,
    1.31,
    -0.51,
  )
  wall.castShadow = false
  const geo = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1, 1))
  const offsets = []
  let seed = 511
  const rnd = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296
  for (let i = 0; i < 4100; i++) {
    const x = (rnd() - 0.5) * 46,
      z = (rnd() - 0.5) * 46
    if (Math.abs(x) < width + 0.25 && z > front - 0.22 && z < back + 0.22) continue
    offsets.push(x, z, rnd())
  }
  geo.instanceCount = offsets.length / 3
  geo.setAttribute('spread', new T.InstancedBufferAttribute(new Float32Array(offsets), 3))
  const fire = mesh(
    parent,
    geo,
    new T.ShaderMaterial({
      uniforms,
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending,
      vertexShader: `attribute vec3 spread; varying vec2 at;varying float seed;uniform float clock,heat;
 void main(){
 at=uv;seed=spread.z;
 vec4 p=modelViewMatrix*vec4(spread.x,0.,spread.y,1.);
 float rise=fract(seed*5.23+clock*(.62+seed*.5));
 float height=(.4+seed*1.74)*(.82+.18*sin(37.*seed+clock*12.));
 p.xy+=vec2((uv.x-.5)*1.14+uv.y*.19*sin(clock*5.+seed*149.),(uv.y+rise*.24)*height*heat);
 gl_Position=projectionMatrix*p;}`,
      fragmentShader:
        shared +
        `
 varying float seed;
 void main(){
 vec2 uv=at*vec2(3.,4.)+vec2(seed*126.,seed*7.-clock*4.);
 float f=noise2(uv)+noise2(uv*2.)*.42;
 float flame=1.-smoothstep(.48,1.,at.y+.63*abs(at.x*2.-1.)+.44-.64*f);
 float fade=sin(3.14159*at.x)*smoothstep(0.,.12,at.y)*(1.-at.y);
 gl_FragColor=vec4(1.,.14+.57*flame*flame,.034,heat*fade*flame*.92);
 }`,
    }),
  )
  fire.frustumCulled = false
  fire.castShadow = false
  return (t, u) => {
    uniforms.clock.value = t
    uniforms.heat.value =
      (0.16 * ease(u, 0, warning) + 0.84 * ease(u, warning - 0.5, warning)) *
      (1 - ease(u, duration - 0.3, duration))
    fire.visible = u > 0
    wall.scale.y = ease(t, 0.85, 2)
  }
}
