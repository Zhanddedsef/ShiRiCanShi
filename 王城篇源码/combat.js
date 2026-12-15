import { arcLead, tellLead, landing, flaskAtMouth } from './motion.js'
import { formation, warning, duration } from './inferno.js'
import { Vector3 } from 'three'
const V = (...a) => new Vector3(...a),
  pi = Math.PI
const maxHP = 2100
const unit = (angle) => V(-Math.sin(angle), 0, -Math.cos(angle))
export function fight(event, ancient = false, random = Math.random) {
  let breathSpent = false,
    fire = null,
    story = '',
    nextMoves = [],
    route = null,
    counterHits = [],
    pendingJump = false,
    evadeReady = 0,
    lastFlank = -1
  const dragon = () => ancient && phase === 2
  const reach = () => (dragon() ? 1.67 : ancient ? 0.42 : 0)
  function actor(z, hp) {
    return {
      pos: V(0, 0, z),
      yaw: z > 0 ? 0 : pi,
      state: 'idle',
      time: 0,
      hp,
      max: hp,
      sp: 100,
      regen: 0,
      duration: 0,
      speed: 0,
      guard: false,
      parry: 0,
      delay: 0,
      side: 1,
      kind: '',
      hitAt: 0,
      done: false,
    }
  }
  let p = actor(ancient ? 11 : 6, 100),
    b = actor(ancient ? 0 : -5, ancient ? 1320 : maxHP),
    stats = { time: 0, parries: 0, exec: 0, flasks: 4 },
    waves = [],
    ended = '',
    phase = 1
  let dist = 11,
    angle = 0,
    cd = 0.46,
    ai = 0,
    chain = 0,
    clock = 0,
    velocity = V(),
    lastAttack = -2,
    queue = {},
    block = false,
    rollDir = V(),
    fatal = 0,
    seq = 0,
    ready = false
  function sceneBreak(which) {
    story = which
    pendingJump = false
    counterHits = []
    route = null
    lastFlank = -1
    queue = {}
    block = false
    chain = 0
    nextMoves = []
    state(p, 'idle')
    state(b, 'idle')
    p.yaw = angle
    b.yaw = angle + pi
    if (which === 'breath') {
      fire = formation(p.pos)
      b.pos.copy(fire.local(0, 0, -8))
      p.yaw = fire.yaw
      b.yaw = fire.yaw + pi
    }
    event(which)
  }
  function burn(dt) {
    fire.elapsed += dt
    if (fire.elapsed >= duration) {
      stats.fireResolved = true
      stats.rescued = !stats.burns
      fire = null
      state(b, 'stun', 2.15)
      return
    }
    if (fire.elapsed < fire.next) return
    if (fire.next === warning) event('flame', duration - warning)
    fire.next += 0.28
    if (fire.covers(p.pos)) return
    stats.burns = (stats.burns || 0) + 1
    p.hp = Math.max(0, p.hp - 14)
    event('scorch')
    if (!p.hp) {
      state(p, 'dead', 2)
      ended = 'loss'
      event('death')
    }
  }
  function resume() {
    if (!story) return
    if (story === 'shed') {
      phase = 2
      b.hp = b.max = 1720
      b.sp = 100
      ai = 0
    }
    if (story === 'breath') {
      state(b, 'breath', duration)
      story = ''
      measure()
      event('flame', warning)
      return
    }
    story = ''
    cd = 0.91
    measure()
    p.yaw = angle
    b.yaw = angle + pi
  }
  function state(a, k, duration = 0, hitAt = 0) {
    if (a === b && k !== 'swing') nextMoves = []
    a.state = k
    a.read = false
    a.duration = duration
    a.hitAt = hitAt
    a.time = 0
    a.done = false
    if (a === b) a.launched = false
    a.speed = 0
    a.guard = false
    a.parry = 0
  }
  function measure() {
    let x = p.pos.x - b.pos.x,
      z = p.pos.z - b.pos.z
    dist = Math.hypot(x, z)
    if (dist > 0.001) angle = Math.atan2(x, z)
  }
  function move(a, dir, amount) {
    a.pos.addScaledVector(dir, amount)
    a.pos.clampLength(0, 14.8)
  }
  function spend(cost) {
    p.sp = Math.max(0, p.sp - cost)
    p.regen = 0.32
  }
  function press(key) {
    if (key === 'guard') {
      if (!block && p.state === 'idle' && p.delay <= 0 && p.sp >= 7) {
        p.parry = 0.24
        p.delay = 0.53
        spend(4)
      }
      block = true
    } else queue = { key, until: clock + (key === 'execute' ? 0.54 : 0.215) }
  }
  function release() {
    block = false
  }
  function hurtBoss(dmg, poise, source) {
    if (b.hp <= 0 || fire) return
    if (source === 'wound' && ['retreat', 'evade'].includes(b.state) && b.time / b.duration < 0.86) return
    b.hp = Math.max(0, b.hp - dmg)
    b.sp = Math.max(0, b.sp - poise)
    b.regen = 5.7
    event(source, dmg)
    if (ancient && !b.hp && phase === 1) {
      sceneBreak('shed')
      return
    }
    if (dragon() && !breathSpent && b.hp <= b.max * 0.5) {
      breathSpent = true
      sceneBreak('breath')
      return
    }
    if (!b.hp) {
      state(b, 'dead', 2.15)
      waves.length = 0
      ended = 'win'
      event('slain')
      return
    }
    if (!b.sp && b.state !== 'broken') {
      state(b, 'broken', 4.55)
      b.yaw = angle + pi
      chain = 0
      waves.length = 0
      pendingJump = false
      counterHits = []
      event('break')
    } else if (ancient && source === 'wound' && b.state !== 'broken') {
      counterHits = counterHits.filter((at) => stats.time - at <= 2.8)
      counterHits.push(stats.time)
      if (counterHits.length >= 3) {
        pendingJump = true
        counterHits = []
      }
    }
  }
  function canHit() {
    return !ended && p.state !== 'execute' && !(p.state === 'roll' && p.time >= 0.027 && p.time < 0.405)
  }
  // Contact is scored by hit(). A missed heavy swing can still strike the floor.
  function impact(heavy, connected) {
    event('impact', heavy)
    if (heavy && (!connected || !canHit())) event('ground')
  }
  function hit(dmg, force, ring = false) {
    if (!canHit()) return
    if (!ring && p.parry > 0 && p.guard) {
      stats.parries++
      p.sp = 100
      p.regen = 0
      p.grace = 0.15
      state(b, 'stun', 2.13)
      chain = 0
      p.parry = 0
      hurtBoss(36, 41, 'parry')
      return
    }
    if (p.guard && p.sp >= force) {
      spend(force)
      move(p, unit(angle), -0.33)
      event('block')
      return
    }
    let broke = p.guard
    if (broke) spend(100)
    p.hp = Math.max(0, p.hp - dmg)
    move(p, unit(angle), ring ? -0.42 : -0.65)
    event(broke ? 'crush' : 'damage', dmg)
    if (!p.hp) {
      state(p, 'dead', 2)
      ended = 'loss'
      event('death')
      return
    }
    state(p, 'hurt', broke ? 1.09 : 0.43)
    p.regen = 0.57
  }
  // Share animation timing, action buffering and stamina. Exploration has its own map bounds and no hit targets.
  function resetActions(refill = false) {
    queue = {}
    block = false
    velocity.setScalar(0)
    lastAttack = clock - 2
    state(p, 'idle')
    p.delay = 0
    if (refill) {
      p.sp = 100
      p.regen = 0
    }
  }
  function explore(dt, keys, scale = 1) {
    const input = {
      x: +keys.has('KeyD') - keys.has('KeyA'),
      z: +keys.has('KeyW') - keys.has('KeyS'),
      sprint: keys.has('ShiftLeft') || keys.has('ShiftRight'),
    }
    const count = Math.ceil(dt * 120)
    for (let j = 0; j < count; j++) {
      p.time += dt / count
      actions(dt / count, input, scale)
    }
  }
  function actions(dt, input, travel = 0) {
    clock += dt
    const advance = (dir, d) => (travel ? p.pos.addScaledVector(dir, d * travel) : move(p, dir, d))
    const held = p.guard
    p.speed = 0
    p.guard = false
    p.regen -= dt
    p.grace = Math.max(0, (p.grace || 0) - dt)
    p.parry -= dt
    p.delay -= dt
    let forward = unit(p.yaw),
      right = V(-forward.z, 0, forward.x),
      dir = forward.clone().multiplyScalar(input.z).addScaledVector(right, input.x).normalize()
    if (p.duration && p.time >= p.duration) {
      state(p, 'idle')
    }
    if (p.state === 'idle' && queue.until >= clock) {
      let k = queue.key
      queue = {}
      if (k === 'execute' && b.state === 'broken' && dist <= 3.32 + reach()) {
        state(p, 'execute', 1.67, 0.853)
        stats.exec++
        b.time = 0.53
        event('execute')
      } else if (k === 'drink') {
        if (!stats.flasks) event('msg', '露滴已耗尽')
        else if (p.hp >= 100) event('msg', '生命已满')
        else {
          state(p, 'drink', 0.77, 0.38)
          event('sip')
        }
      } else if (k === 'roll' || k === 'strike' || k === 'heavy') {
        let cost = k === 'roll' ? 22 : k === 'heavy' ? 31 : 17
        if (p.sp < cost) event('msg', '精力不足')
        else {
          spend(cost)
          if (k === 'roll') {
            rollDir = dir.lengthSq() ? dir : travel ? forward : forward.clone().negate()
            p.rollYaw = Math.atan2(-rollDir.x, -rollDir.z)
            state(p, k, 0.625)
            event('roll')
          } else {
            p.side = clock - lastAttack < 1.24 ? -p.side : 1
            lastAttack = clock
            if (k === 'heavy') state(p, k, 1.15, 0.69)
            else state(p, k, 0.645, 0.305)
            event('cut', p.hitAt)
          }
        }
      }
    }
    let k = p.state,
      t = p.time
    const crossed = (time) => t >= time && t - dt < time
    if (travel && k !== 'idle') velocity.setScalar(0)
    if (k === 'idle') {
      p.guard = (block || p.parry > 0) && p.sp > 0
      if (p.guard) {
        if (!held) event('raise')
        if (!p.grace) spend(3.4 * dt)
        if (p.sp === 0) {
          state(p, 'hurt', 0.76)
          event('msg', '精力耗尽 · 破防')
        }
      }
      if (travel) {
        const speed = p.guard ? 2.19 : input.sprint ? 7.52 : 4.65
        velocity.lerp(dir.multiplyScalar(speed), 1 - Math.exp(-14 * dt))
        p.speed = (velocity.length() * travel) / 7
        advance(velocity, dt)
      } else if (dir.lengthSq()) {
        let fast = input.sprint && !p.guard && p.sp > 2
        if (fast) spend(12 * dt)
        p.speed = fast ? 1 : p.guard ? 0.39 : 0.76
        move(p, dir, dt * (fast ? 6.77 : p.guard ? 2.19 : 4.35))
      }
    } else if (k === 'roll') {
      if (crossed(p.duration * 0.5)) event('rollContact')
      advance(rollDir, dt * 10.65 * Math.sin((Math.PI * t) / 0.625))
    } else if (k === 'drink') {
      if (crossed(flaskAtMouth)) event('gulp')
      if (dir.lengthSq()) {
        p.speed = 0.52
        advance(dir, 2.91 * dt)
      }
      if (!p.done && t >= p.hitAt) {
        p.done = true
        stats.flasks--
        p.hp = Math.min(100, p.hp + 51)
        event('heal')
      }
    } else if (k === 'heavy' || k === 'strike' || k === 'execute') {
      let ex = k === 'execute',
        heavy = k === 'heavy'
      if (crossed(p.hitAt - arcLead(k))) event('slice', p.hitAt)
      if (ex && t < 0.6) move(p, unit(angle), (dist - 1.49 - reach()) * (1 - Math.exp(-10 * dt)))
      if (!ex && t < p.hitAt && t > p.hitAt - 0.21 && (travel || dist > 1.79 + reach()))
        advance(forward, dt * (heavy ? 4.3 : 3.28))
      if (travel) return
      measure()
      if (!p.done && t >= p.hitAt) {
        p.done = true
        if (ex) {
          b.sp = 100
          state(b, 'stun', 1.53)
          hurtBoss(352, 0, 'finish')
          if (!story) move(b, unit(angle), 1.14)
        } else if (Math.cos(p.yaw - angle) > 0.03 && dist <= (heavy ? 3.4 : 3.06) + reach()) {
          hurtBoss(heavy ? 98 : 53, heavy ? 23 : 9, 'wound')
        }
      }
    }
    if (!p.guard && p.regen <= 0 && ['idle', 'drink', 'execute'].includes(p.state))
      p.sp = Math.min(100, p.sp + (p.speed > 0.045 ? 12 : 82) * dt)
  }
  function swing(kind, combo = false) {
    let slam = kind === 'slam',
      fast = kind === 'quick'
    let t =
      (kind === 'pierce' ? 0.93 : kind === 'spin' ? 1.39 : slam ? 1.33 : fast ? 0.73 : 1.076) *
      (phase === 2 ? 0.89 : 1)
    state(b, 'swing', t + (combo ? 0.32 : slam ? 1.27 : 0.88), t)
    b.kind = kind
    b.side = fast ? -1 : 1
    b.yaw = angle + pi
    b.warn = false
    b.delayed = phase === 2 && ai % 6 === 4 && kind === 'slash'
    if (b.delayed) {
      b.hitAt += 0.39
      b.duration += 0.39
      t += 0.39
    }
    event('wind', t)
  }
  function ancientSwing(kind) {
    const h = {
      slash: 0.94,
      quick: 0.51,
      delayed: 1.39,
      slam: 1.24,
      claw: 0.88,
      tail: 1.29,
      reap: 0.87,
      rush: 0.99,
      dive: 1.13,
    }[kind]
    state(
      b,
      'swing',
      h + (nextMoves.length ? 0.24 : kind === 'slam' ? 1.17 : kind === 'tail' ? 0.96 : 0.82),
      h,
    )
    b.kind = kind
    b.side = kind === 'reap' ? -1 : kind === 'quick' ? -1 : kind === 'claw' && ai % 3 === 0 ? -1 : 1
    b.yaw = angle + pi
    b.warn = false
    event('wind', h)
  }
  // The battlefield boss uses curved paths around the player. At the rim, choose the side with room to land.
  const ease01 = (x) => {
    x = Math.min(1, Math.max(0, x))
    return x * x * (3 - 2 * x)
  }
  function reposition(kind) {
    const leap = kind === 'retreat',
      short = kind === 'evade'
    const origin = p.pos.clone()
    const radial = b.pos.clone().sub(origin).normalize()
    const duration = leap ? 0.89 : short ? 0.48 : 1.19
    const radius = leap
      ? dragon()
        ? 12.4
        : 10.72
      : short
        ? Math.max(dist + 0.81, dragon() ? 5.51 : 4.23)
        : dragon()
          ? 6.2
          : 5.18
    let arc = short ? 0.89 : 1.42
    const side = ai % 2 ? 1 : -1
    const options = leap
      ? [0, 0.52, -0.52, 1.02, -1.02, 1.55, -1.55, 2.06, -2.06, 2.65, -2.65, pi]
      : [arc, -arc, arc * 1.24, -arc * 1.24]
    let best = -Infinity,
      chosen = 0
    for (const value of options) {
      const theta = value * side
      const pos = origin.clone().addScaledVector(radial.clone().applyAxisAngle(V(0, 1, 0), theta), radius)
      const score = -Math.max(0, pos.length() - 14.41) * 4 - Math.abs(theta) * 0.53
      if (score > best) {
        chosen = theta
        best = score
      }
    }
    route = { origin, radial, radius, theta: chosen, start: dist }
    state(b, kind, duration)
    b.kind = kind
    b.side = chosen < 0 ? -1 : 1
    b.yaw = angle + pi
    counterHits = []
    evadeReady = stats.time + 3.85
    event(kind)
  }
  function routeStep() {
    const { origin, radial, radius, theta, start } = route
    const f = ease01((b.time / b.duration - 0.05) / 0.89)
    const r = start + (radius - start) * f + (b.state === 'flank' ? 1.21 : 0) * Math.sin(pi * f)
    b.pos
      .copy(origin)
      .addScaledVector(radial.clone().applyAxisAngle(V(0, 1, 0), theta * f), r)
      .clampLength(0, 14.65)
    measure()
    b.yaw = angle + pi
    b.speed = b.state === 'flank' ? 0.94 : 0
    if (b.time >= b.duration * landing && !b.done) {
      b.done = true
      event('land')
    }
  }
  function answerPressure() {
    if (!pendingJump || b.state === 'stun') return
    pendingJump = false
    if (b.hp <= 0 || ['dead', 'broken'].includes(b.state) || story || fire) return
    reposition('retreat')
  }
  function drive(dt, rem, limit) {
    // The last part of the lunge has a fixed heading, so a sidestep can make it miss.
    if (rem <= 0.49 && !b.launched) {
      b.launched = true
      event('dash')
    }
    if (rem > 0 && rem < 0.49 && dist > limit) {
      const amount = (dragon() ? 34 : 30) * Math.sin((pi * rem) / 0.49) * dt
      move(b, unit(b.yaw), Math.min(amount, dist - limit))
    }
  }
  function ancientAI(dt) {
    let desired = angle + pi
    const turn = () =>
      (b.yaw += Math.atan2(Math.sin(desired - b.yaw), Math.cos(desired - b.yaw)) * (1 - Math.exp(-dt * 13)))
    answerPressure()
    if (['evade', 'flank', 'retreat'].includes(b.state)) {
      routeStep()
      return
    }
    if (b.state === 'idle') {
      turn()
      if (
        stats.time >= evadeReady &&
        ['strike', 'heavy'].includes(p.state) &&
        !p.read &&
        dist < 4.32 + reach() &&
        p.hitAt - p.time > 0.11
      ) {
        p.read = true
        if (random() < 0.46) {
          reposition('evade')
          return
        }
      }
      cd -= dt
      if (cd <= 0 && dist <= (dragon() ? 6.45 : 5.28)) {
        if (ai % 3 === 2 && ai !== lastFlank) {
          lastFlank = ai
          reposition('flank')
          return
        }
        let kind
        if (dragon()) kind = ai % 2 ? 'tail' : 'claw'
        else {
          kind = ai % 3 === 1 ? 'slam' : 'slash'
          if (kind === 'slash' && random() < 0.62) nextMoves = ['quick', 'delayed']
        }
        ai++
        ancientSwing(kind)
      } else {
        // Straight approach and a stopping band. Only deliberate flanks move sideways.
        const target = dragon() ? 4.68 : 3.43
        const gap = dist - target
        const pace = dragon() ? 4.15 : 3.72
        const stride =
          gap > 0 ? Math.min(pace, gap * 9) : Math.max(-0.19 * pace, Math.min(0, (gap + 0.42) * 6))
        if (Math.abs(stride) > 0.12) {
          b.speed = Math.abs(stride) / pace
          move(b, unit(angle), -stride * dt)
        }
      }
      return
    }
    if (b.state !== 'swing') return
    let rem = b.hitAt - b.time,
      dash = ['rush', 'dive'].includes(b.kind),
      reap = b.kind === 'reap',
      tail = b.kind === 'tail',
      slam = b.kind === 'slam',
      fast = b.kind === 'quick'
    if (!dash && rem <= arcLead(b.kind) && rem + dt > arcLead(b.kind)) event('bossArc')
    if (rem > (dash ? 0.38 : fast ? 0.16 : 0.29)) turn()
    if (!b.warn && rem <= tellLead) {
      b.warn = true
      event('warn')
    }
    if (dash) drive(dt, rem, dragon() ? 3.95 : 2.3)
    else if (rem > 0 && rem < 0.41 && dist > (dragon() ? 3.96 : 2.37)) {
      let stride = Math.sin((pi * rem) / 0.41) * (slam ? 10 : dragon() ? 6.4 : 7.2)
      move(b, unit(b.yaw), stride * dt)
    }
    if (!b.done && rem <= 0) {
      b.done = true
      measure()
      let reach = dash
        ? dragon()
          ? 6.15
          : 5.31
        : reap
          ? 5.46
          : tail
            ? 7.16
            : dragon()
              ? 6.19
              : slam
                ? 4.61
                : 4.95
      const connected =
        dist <= reach && (tail || Math.cos(b.yaw - angle - pi) > (dash ? 0.57 : slam ? 0.5 : -0.19))
      impact(slam || tail || dash, connected)
      if (connected)
        hit(
          dash ? 34 : reap ? 27 : tail ? 32 : slam ? 36 : fast ? 16 : dragon() ? 26 : 23,
          dash ? 40 : tail ? 37 : slam ? 42 : fast ? 17 : 26,
        )
    }
  }
  function bossAI(dt) {
    b.regen -= dt
    b.speed = 0
    if (b.regen <= 0 && b.state === 'idle') b.sp = Math.min(100, b.sp + 3.5 * dt)
    if (b.duration && b.time >= b.duration) {
      if (ancient && ['retreat', 'flank', 'evade'].includes(b.state)) {
        const back = b.state === 'retreat'
        if (b.state === 'flank') ai++
        route = null
        ancientSwing(back ? (dragon() ? 'dive' : 'rush') : dragon() ? 'dive' : 'reap')
        return
      }
      if (ancient && b.state === 'swing' && nextMoves.length) {
        ancientSwing(nextMoves.shift())
        return
      }
      if (b.state === 'swing' && chain) {
        chain--
        swing('quick')
        return
      }
      if (b.state === 'broken') b.sp = 100
      cd = b.state === 'stun' ? 0.46 : phase === 1 ? 0.6 : 0.36
      state(b, 'idle')
    }
    if (ancient) {
      ancientAI(dt)
      return
    }
    let k = b.state,
      t = b.time
    if (k === 'idle') {
      b.yaw = angle + pi
      if (b.hp <= maxHP * 0.5 && phase === 1) {
        state(b, 'roar', 2.68, 1.61)
        phase = 2
        event('phase')
        return
      }
      let leap = ai % 6 === 2 || (dist > 6 && cd < -1.77)
      const thrust = ai % 6 === 1 || ai % 6 === 5,
        spin = ai % 6 === 3
      cd -= dt
      if (cd <= 0 && dist <= (leap ? 8.4 : thrust ? 6.62 : spin ? 5.3 : 4.11)) {
        let kind = leap ? 'slam' : thrust ? 'pierce' : spin ? 'spin' : 'slash'
        chain = kind === 'slash' && (ai % 6 === 4 || phase === 2) ? 1 : 0
        swing(kind, chain > 0)
        ai++
      } else if (dist > 3.14) {
        b.speed = dist > 6 ? 0.95 : 0.64
        move(b, unit(angle), -dt * (dist > 6 ? 2.83 : 1.92) * (phase === 2 ? 1.24 : 1))
      }
    } else if (k === 'swing') {
      let slam = b.kind === 'slam',
        rem = b.hitAt - t
      if (rem > 0.31) b.yaw = angle + pi
      let aim = unit(b.yaw),
        thrust = b.kind === 'pierce',
        spin = b.kind === 'spin',
        reach = thrust ? 5.65 : spin ? 5.49 : slam ? 4.66 : 4.98
      if (thrust) drive(dt, rem, 2.47)
      else if (rem > 0 && rem < (slam ? 0.85 : 0.31) && dist > 2.36) move(b, aim, dt * (slam ? 7.62 : 3.45))
      if (rem <= arcLead(b.kind) && rem + dt > arcLead(b.kind)) event('bossArc')
      if (!b.warn && rem <= tellLead) {
        b.warn = true
        event('warn')
      }
      if (!b.done && rem <= 0) {
        b.done = true
        measure()
        let dot = aim.dot(unit(angle).negate())
        const connected = dist < reach && (spin || dot > (thrust ? 0.68 : slam ? 0.24 : -0.31))
        impact(slam || spin, connected)
        if (connected)
          hit(
            thrust ? 29 : spin ? 31 : slam ? 35 : phase === 2 ? 28 : 24,
            thrust ? 31 : spin ? 36 : slam ? 39 : 27,
          )
        if (phase === 2 && slam && b.state === 'swing') makeWave()
      }
    } else if (k === 'roar' && !b.done && t >= b.hitAt) {
      b.done = true
      makeWave()
      impact(true, false)
    }
  }
  function makeWave() {
    waves.push({ origin: b.pos.clone(), radius: 0.3, used: false, id: seq++ })
  }
  function step(dt, input) {
    if (story) return
    if (ended) {
      fatal += dt
      if (fatal >= 0.69 && fatal - dt < 0.69) event('fall')
      b.time += dt
      p.time += dt
      b.speed = p.speed = 0
      if (fatal > 2.28) ready = true
      return
    }
    stats.time += dt
    p.time += dt
    b.time += dt
    measure()
    p.yaw = p.state === 'execute' ? angle : (input.yaw ?? p.yaw)
    actions(dt, input)
    measure()
    if (story) return
    if (fire) {
      burn(dt)
      return
    }
    if (!ended) bossAI(dt)
    if (story) return
    for (let wave of waves) {
      wave.radius += dt * 7.45
      if (!wave.used && wave.radius >= p.pos.distanceTo(wave.origin) - 0.23) {
        wave.used = true
        hit(21, 30, true)
      }
    }
    while (waves[0]?.radius > 33) waves.shift()
    measure()
    const gap = 1.59 + reach()
    if (dist < gap) {
      let n = unit(angle)
      move(p, n, -(gap - dist))
      measure()
      if (dist < gap) {
        move(b, n, gap - dist)
        measure()
      }
    }
    if (p.state === 'execute') p.yaw = angle
  }
  return {
    p,
    b,
    press,
    release,
    explore,
    resetActions,
    step,
    waves,
    stats,
    ancient,
    resume,
    get fire() {
      return fire
    },
    get story() {
      return story
    },
    get executionRange() {
      return 3.32 + reach()
    },
    get phase() {
      return phase
    },
    get ready() {
      return ready
    },
    get ended() {
      return ended
    },
    get angle() {
      return angle
    },
    get dist() {
      return dist
    },
  }
}
