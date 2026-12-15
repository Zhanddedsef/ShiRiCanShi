import { arcLead, tellLead, liftOff, landing, flaskAtMouth, gaitClock } from './motion.js'
import { sound } from './sound'
import * as T from 'three'
import { reaper } from './reaper'
import { suit } from './armour'
import { pi, tau, V, glow, group, ball, cyl, flat } from './art'
const clamp = (x) => Math.max(0, Math.min(1, x)),
  ease = (x) => ((x = clamp(x)), x * x * (3 - 2 * x))
export function warrior(scene, boss) {
  const rig = boss === 'marshal' ? reaper(scene) : suit(scene, boss),
    { root, pivot, body, head, legs, arms, shield, sword, cape, base, tip, blade, left, right } = rig
  let ward = glow(left, 0xffd375, 0, 0, -0.341, 1.4, 0),
    tell = glow(body, 0xffb232, 0, 0.406, -0.34, 1.52, 0),
    flare = glow(body, 0xffecc4, 0, 0.408, -0.37, 2.4, 0),
    flash = glow(sword, 0xff994a, 0, 1.19, 0, 1.12, 0)
  flare.scale.y = 0.1
  let flask = group(left)
  ball(flask, flat(0xffbb48), 0, 0, -0.065, 0.086, 0.11, 0.082)
  cyl(flask, flat(0xbe8f58), 0, 0.125, -0.064, 0.04, 0.038, 0.07)
  glow(flask, 0xff9912, 0, 0, -0.1, 0.72)
  let aura = Array.from({ length: boss === true ? 28 : 0 }, (_, i) =>
    i < 14
      ? glow(head, 0xff5309, Math.sin(i * 0.45) * 0.202, 0.25, Math.cos(i * 0.45) * 0.2, 0.42)
      : glow(sword, 0xff5a16, 0, 0.29 + (i - 14) * 0.109, 0, 0.46),
  )
  function ignite(t, v) {
    aura.forEach((s, i) => {
      let p = (t * 1.33 + i * 0.387) % 1
      s.visible = v > 0.02
      s.material.opacity = v * (i < 14 ? 1.47 * (1 - p) : 0.53 + 0.21 * Math.sin(i + t * 9))
      if (i < 14) {
        s.position.y = 0.197 + p * 0.41
        s.scale.set(0.37 - p * 0.24, 0.79 - p * 0.52, 1)
      }
    })
    blade.emissive.setRGB(v * 0.53, v * 0.055, v * 0.007)
  }
  const actor = boss === 'marshal' ? 'marshal' : boss ? 'king' : 'player'
  let guarding = false,
    gait = gaitClock(),
    run = 0,
    block = 0,
    prev = V(),
    forward = 1,
    lateral = 0,
    blend = {},
    lastYaw = 0,
    sway = 0
  function pose(a, t, dt) {
    let k = a.state,
      d = a.duration || 1,
      u = a.time,
      p = clamp(u / d),
      h = a.hitAt,
      s = a.side || 1
    const spring = (key, v, rate = 25) =>
      (blend[key] = (blend[key] ?? v) + (v - (blend[key] ?? v)) * (1 - Math.exp(-dt * rate)))
    let delta = root.position.clone().sub(prev)
    prev.copy(root.position)
    delta.y = 0
    delta.applyAxisAngle(V(0, 1, 0), -root.rotation.y)
    let travel = delta.length() / root.scale.y,
      step = a.speed > 0 && travel < 1 && dt > 0.0001 && travel > dt * 0.085,
      vel = step ? Math.min(7.6, travel / dt) : 0
    if (step && travel > 0.00001) {
      forward = spring('fz', -delta.z / travel, 14)
      lateral = spring('fx', delta.x / travel, 14)
    }
    // Match the supporting foot's backward travel to the character's movement in world space.
    const pace = spring('pace', vel, 19)
    const rate = boss ? Math.min(7.5, pace * 3.76 + 1.55) : Math.min(15.8, 5.48 + pace * 1.71)
    const stride = Math.min(0.376, 0.115 + pace * (boss ? 0.134 : 0.066))
    const stance = T.MathUtils.clamp((stride * rate) / (pi * Math.max(0.1, pace)), 0.235, 0.54)
    run = Math.min(1, pace / 1.16)
    let yawDiff = root.rotation.y - lastYaw
    lastYaw = root.rotation.y
    let swivel = spring(
      'swivel',
      k === 'idle' && dt > 0.0001
        ? T.MathUtils.clamp((Math.sin(yawDiff) / dt) * 0.47, -1, 1) * (1 - run)
        : 0,
      15,
    )
    const { phase, contact } = gait(step, (travel * rate) / Math.max(1.16, vel), dt * Math.abs(swivel) * 8)
    if (contact && root.visible) {
      if (step) sound('step', a.speed, actor)
      else if (Math.abs(swivel) > 0.3 && k === 'idle') sound('shift', 0, actor)
    }
    if (guarding && !a.guard && !a.grace && k === 'idle') sound('lower')
    guarding = !!a.guard
    sway = spring(
      'sway',
      dt > 0 ? T.MathUtils.clamp((Math.sin(yawDiff) * 0.016) / dt, -0.065, 0.065) : 0,
      12,
    )
    block = spring('guard', a.guard ? 1 : 0, 26)
    let breath = Math.sin(t * 2.42) * 0.009,
      opp = Math.cos(phase) * run * 0.54,
      bob = -0.017 * run * Math.cos(2 * phase),
      weight = Math.sin(phase) * run * 0.45
    // Opposite arm and leg lead together. The shoulder leads the wrist slightly.
    const walking = !boss && (k === 'idle' || k === 'drink')
    const free = walking ? run : 0
    const armDrive = free * (0.74 + 0.26 * ease(pace / 6.7)) * (forward + 0.36 * lateral)
    const rightFree = armDrive * (1 - 0.58 * block) * (k === 'drink' ? 0.47 : 1)
    const leftFree = k === 'drink' ? 0 : armDrive * (1 - block)
    const swingR = Math.cos(phase + 0.12) * rightFree
    const swingL = -Math.cos(phase + 0.08) * leftFree
    const load = free * (1 - block)
    let bend = 0.086 + run * (boss ? 0.058 : 0.084),
      yaw = -0.183 + 0.066 * opp * forward,
      lean = sway * 0.42,
      low = 0.005,
      fly = 0,
      plant = 0,
      turnArc = 0
    let hx = 0.368 + 0.008 * weight,
      hy = -0.028 + breath + 0.046 * weight,
      hz = -0.207 + (boss ? 0.155 * opp : 0.085 * load + 0.267 * swingR),
      rx = boss ? -2.08 : 0.56,
      ry = 0,
      rz = boss ? -0.77 : -0.32
    let lx = -0.42 + block * 0.239,
      ly = -0.027 + block * 0.39,
      lz = -0.137 - block * 0.416 + (boss ? -opp * 0.163 : 0.222 * swingL)
    if (walking) {
      // Pendulum arcs rise toward either end. Keep the shield outside the hip.
      hx += 0.024 * free + 0.013 * swingR
      hy += -0.048 * load + 0.064 * swingR * swingR - 0.041 * swingR - 0.046 * weight
      rx += 0.145 * Math.cos(phase - 0.17) * rightFree
      rz -= 0.052 * free
      if (k !== 'drink') {
        lx -= 0.048 * load
        ly += -0.041 * load + 0.054 * swingL * swingL - 0.035 * swingL
      }
    }
    if (['swing', 'execute', 'heavy', 'strike'].includes(k)) {
      const linger = a.kind === 'delayed' || a.delayed,
        snap = a.kind === 'quick'
      let w = ease(u / (h * (linger ? 0.36 : 0.64))),
        arc = ease((u - h + arcLead(snap ? 'quick' : k)) / (snap ? 0.205 : 0.282)),
        follow = 1 - ease((u - h - 0.112) / (d - h - 0.112)),
        A = w * follow,
        B = arc * follow
      plant = 0.16 * A + 0.224 * B
      if (a.kind === 'pierce' || a.kind === 'rush') {
        const reach = ease((u - h + arcLead(a.kind)) / 0.35) * follow
        hx -= 0.21 * reach
        hy += 0.27 * A + 0.08 * reach
        hz += 0.45 * A - 1.06 * reach
        rx += (-pi / 2 - rx) * A
        rz += (-0.045 - rz) * A
        yaw += -0.57 * A + 0.93 * reach
        bend += 0.36 * reach
        low += 0.18 * A - 0.09 * reach
        lx -= 0.24 * reach
        lz += 0.46 * reach
      } else if (a.kind === 'slam' || k === 'heavy' || k === 'execute') {
        hx -= 0.213 * A
        hy += 0.886 * A - 0.83 * B
        hz += 0.229 * A - 0.639 * B
        rx += (0.7 - rx) * A - 2.87 * B
        rz += (-0.071 - rz) * A
        bend += -0.39 * A + 0.96 * B
        yaw += 0.44 * A - 0.62 * B
        low += 0.178 * B
        if (a.kind === 'slam') fly = 0.82 * Math.sin(pi * clamp((u - 0.16) / (h - 0.16)))
      } else {
        hx += (s > 0 ? 0.12 : -0.69) * A - 0.81 * s * B
        hy += 0.364 * A - 0.202 * B
        hz += (s > 0 ? 0.265 : -0.182) * A - (s > 0 ? 0.59 : 0.028) * B - 0.28 * Math.sin(pi * arc) * follow
        rx += (-1.584 - rx) * A
        ry -= pi * 0.52 * s * (A - 2 * B)
        rz += (-0.11 - rz) * A
        yaw += (-0.664 * A + 1.43 * B) * s
        bend += 0.21 * B
        lean += (-0.164 * A + 0.31 * B) * s
        low += 0.096 * B
      }
      if (a.kind === 'spin') {
        turnArc = tau * ease((u - h + arcLead(a.kind)) / 0.74)
        low += 0.135 * A
        hy += 0.11 * B
      }
      if (a.kind === 'reap') {
        hy += -0.48 * A + 0.89 * B
        rx += -0.63 * A + 1.19 * B
        low += 0.22 * (A - B)
        bend += 0.37 * A - 0.69 * B
      }
      if (boss === 'marshal') {
        const torque = Math.sin(pi * arc) * follow
        low += 0.079 * A + 0.051 * torque
        lean += s * 0.13 * torque
        yaw += s * (0.29 * B - 0.12 * A)
        if (linger) {
          hy += 0.144 * A
          rx += 0.36 * A
          lean -= Math.sin(u * 4.1) * 0.114 * A
        }
        if (a.kind === 'slam') {
          lx += 0.39 * A
          ly += 0.27 * A
          lz -= 0.24 * B
        }
      }
      lx -= 0.096 * A
      ly += 0.112 * A
      lz += 0.15 * B
    }
    if (k === 'retreat' || k === 'evade' || k === 'flank') {
      const air = Math.sin(pi * clamp((p - liftOff) / (landing - liftOff)))
      const side = k === 'retreat' ? 0 : s
      fly += (k === 'retreat' ? 0.68 : k === 'evade' ? 0.11 : 0) * air
      low += (k === 'retreat' ? 0.18 : 0.24) * Math.sin(pi * p)
      bend += air * (k === 'retreat' ? -0.26 : 0.38)
      lean += side * 0.34 * air
      yaw -= side * 0.63 * air
      hy += 0.27 * air
      ly += 0.37 * air
      hz += 0.36 * air
      lx -= 0.22 * air
      rz -= 0.63 * air
      plant += 0.2 * air
    }
    if (k === 'stun' || k === 'hurt') {
      let v = Math.sin(pi * Math.sqrt(p))
      bend -= (boss ? 0.69 : 0.41) * v
      yaw += 0.61 * v
      lean += 0.21 * v
      hy += 0.31 * v
      hz += 0.47 * v
      rz -= 0.66 * v
      low += 0.141 * v
    }
    if (k === 'broken' || k === 'dead' || k === 'kneel') {
      let v =
        k === 'kneel'
          ? 1 - ease((p - 0.38) / 0.62)
          : ease(u / 0.38) * (k === 'dead' ? 1 : 1 - ease((p - 0.89) / 0.11))
      low += 0.413 * v
      bend += 0.72 * v
      hx += 0.173 * v
      rz -= 0.41 * v
      ly -= 0.17 * v
      if (k === 'kneel') {
        rx = -1.92
        rz = -0.63
        hy += 0.14 * v
      }
    }
    if (k === 'salute') {
      let lift = ease(p / 0.46),
        settle = ease((p - 0.61) / 0.39),
        v = lift - settle
      hx -= 0.23 * v
      hy += 0.53 * v
      hz -= 0.26 * v
      rx += 1.98 * v
      rz += 0.81 * v
      yaw -= 0.31 * v
      bend -= 0.14 * v
      lx -= 0.09 * v
      ly += 0.12 * v
    }
    if (k === 'awaken') {
      let reach = ease(p / 0.24) * (1 - ease((p - 0.31) / 0.22)),
        release = ease((p - 0.46) / 0.21) * (1 - ease((p - 0.72) / 0.28))
      lx += 0.48 * reach
      lz -= 0.22 * reach
      ly += 0.2 * reach
      yaw += 0.28 * reach - 0.25 * release
      rx += 0.68 * release
      hy += 0.26 * release
      low += 0.096 * reach
    }
    // The helmet lifts first, followed by a shift onto the front foot and a slow rise.
    let bowed = 0
    if (k === 'wake') {
      const sleep = 1 - ease((u - 2.24) / 2.36)
      const rest = 1 - ease((u - 4.67) / 2.98)
      const push = Math.sin(Math.PI * ease((u - 4.23) / 2.16))
      low += rest * 0.523 + 0.045 * push
      bend += 0.31 * sleep + 0.24 * rest + 0.31 * push
      lean -= 0.076 * rest
      yaw += 0.14 * rest
      bowed = -0.54 * sleep + 0.13 * (rest - sleep)
      hx -= 0.1 * rest
      hy += 0.144 * rest + 0.088 * push
      hz -= 0.17 * rest
      rx -= 0.46 * rest
      rz -= 0.42 * rest
      lx += 0.059 * rest
      ly += 0.076 * rest
      lz -= 0.18 * rest
    }
    if (k === 'roar' || k === 'awaken') {
      let f = Math.sin(pi * p)
      bend -= 0.48 * f
      hx += 0.238 * f
      hy += 0.503 * f
      lx -= 0.243 * f
      ly += 0.36 * f
      rz -= f * 0.55
      rx += f * 1.22
    }
    if (k === 'drink') {
      let v = ease(u / flaskAtMouth) * ease((d - u) / 0.24)
      lx += 0.394 * v
      ly += 0.72 * v
      lz -= 0.194 * v
      lx -= 0.045 * v
      bend -= 0.21 * v
    }
    if (k === 'roll') {
      low = 0.294 * Math.sin(pi * p)
      bend += 0.8 * Math.sin(pi * p)
      hx -= 0.166
      rx = 0.867
      ly = 0.275
    }
    let fall = k === 'dead' ? ease(u / 1.18) : 0
    if (fall) bend *= 1 - fall
    low = spring('low', low, 29)
    pivot.position.set(0, 0.919 + bob + breath - low + fly - 0.284 * fall, -plant * 0.26)
    pivot.rotation.set(
      k === 'roll' ? -tau * ease(p) : fall * 1.535,
      k === 'roll' ? a.rollYaw - a.yaw : -opp * 0.037 * forward + turnArc,
      0,
      'YXZ',
    )
    body.rotation.set(-spring('bend', bend), spring('yaw', yaw, 33), spring('lean', lean), 'YXZ')
    head.rotation.set(
      spring('neck', bowed + bend * 0.64 + 0.037 + 0.033 * Math.sin(t * 1.7), 16),
      spring('look', -yaw * 0.81 + opp * 0.023 * forward - sway, 26),
      -lean * 0.62,
    )
    // Solve ankle contacts independently, carrying the swing foot forward on a lifted arc.
    for (let { s, thigh, shin, foot } of legs) {
      let j = (phase / tau + (s > 0 ? 0 : 0.5)) % 1,
        q = clamp((j - stance) / (1 - stance))
      let z = (j < stance ? 1 - (2 * j) / stance : 2 * ease(q) - 1) * stride * run,
        up = Math.sin(q * pi) * (0.074 + 0.138 * ease(pace / (boss ? 2.6 : 5.8))) * run
      up += Math.abs(swivel) * 0.093 * Math.max(0, Math.sin(j * tau))
      let dx = s * (0.073 - 0.032 * run) + z * lateral * 0.66,
        dz = -z * forward + s * (0.131 * (1 - run) + plant * 0.59) + low * s * 0.62
      let dy = Math.min(0.833, Math.max(0.23, pivot.position.y - 0.119 - up - fly * 1.25 + 0.25 * fall))
      let len = Math.min(0.846, Math.hypot(dy, dz, dx))
      let knee = 2 * Math.acos(len / 0.846)
      thigh.rotation.set(Math.atan2(-dz, dy) + knee * 0.5, 0, Math.atan2(dx, dy), 'ZXY')
      shin.rotation.x = -knee
      foot.rotation.set(
        knee - thigh.rotation.x - up * 1.64,
        s * 0.11 + swivel * 0.33 * Math.cos(j * tau),
        -thigh.rotation.z,
      )
      if (fall && boss === true) {
        const settled = ease((fall - 0.42) / 0.58)
        thigh.rotation.x += (0.08 + 0.09 * s - thigh.rotation.x) * settled
        thigh.rotation.z += (s * 0.21 - thigh.rotation.z) * settled
        shin.rotation.x += (-0.24 - 0.14 * s - shin.rotation.x) * settled
        foot.rotation.x += (0.27 - foot.rotation.x) * settled
        foot.rotation.y += s * 0.46 * settled
      }
    }
    for (let { s, hand, shoulder, upper, lower } of arms) {
      const drive = s > 0 ? rightFree : leftFree
      const shoulderArc = s * Math.cos(phase + 0.33) * drive
      shoulder.position.z = 0.034 * shoulderArc
      shoulder.position.y = 0.466 + 0.009 * shoulderArc * shoulderArc
      shoulder.rotation.x = -0.235 * shoulderArc
      let start = shoulder.position,
        goal = s > 0 ? V(hx, hy, hz) : V(lx, ly, lz)
      goal.sub(start).clampLength(0.151, 0.649).add(start)
      hand.position.lerp(goal, 1 - Math.exp(-dt * 36))
      let diff = hand.position.clone().sub(start),
        mid = start.clone().lerp(hand.position, 0.494),
        l = Math.sqrt(Math.max(0.00012, 0.326 ** 2 - diff.lengthSq() * 0.25))
      diff.normalize()
      const relaxed = free * (s > 0 ? 1 : 1 - block) * (k === 'drink' ? 0 : 1)
      let outer = V(s * (0.62 - 0.22 * relaxed), -0.62 + 0.23 * relaxed, 0.67 + 0.35 * relaxed)
      outer.addScaledVector(diff, -diff.dot(outer)).normalize()
      mid.addScaledVector(outer, l)
      function link(o, x, y) {
        let dir = y.clone().sub(x)
        o.position.copy(x)
        o.scale.y = dir.length()
        o.quaternion.setFromUnitVectors(V(0, 1, 0), dir.normalize())
      }
      link(upper, start, mid)
      link(lower, mid, hand.position)
      shoulder.rotation.z = s * (0.089 + Math.max(0, hand.position.y - 0.16) * 0.89)
    }
    right.rotation.set(
      spring('rx', rx + 0.09 * weight, 42),
      spring('ry', ry, 46),
      spring('rz', rz, 38),
      'YXZ',
    )
    left.rotation.set(
      -0.21 * block + 0.119 * Math.cos(phase - 0.17) * leftFree,
      2.78 - 2.66 * block + 0.061 * swingL,
      0.09 + 0.071 * opp * (1 - block),
    )
    shield.visible = k !== 'drink'
    flask.visible = k === 'drink'
    let warn = k === 'swing' ? ease((u - h + tellLead) / 0.073) * ease((h - u) / 0.124) : 0
    tell.material.opacity = warn * 2.3 + (boss ? 0.29 : 0)
    flare.material.opacity = warn * 2.55
    flash.material.opacity = warn * 3.2
    ward.material.opacity = a.parry > 0 ? 1.52 : 0
    cape(t, spring('cloth', run * 0.81 + Math.abs(lean) * 0.52 + plant + fly, 6))
  }
  return { ...rig, pose, ignite }
}
