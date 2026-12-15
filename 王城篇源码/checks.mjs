import { fight } from './combat.js'
import assert from 'node:assert/strict'
let g, p, b, log
const dt = 1 / 120
function reset() {
  log = []
  g = fight((e, n) => log.push([g.stats.time.toFixed(2), e, n]))
  p = g.p
  b = g.b
}
function tick(z = 0, x = 0) {
  g.step(dt, { z, x })
}
function wait(fn, seconds = 12) {
  for (let n = 0; n < seconds / dt; n++) {
    if (fn()) return
    tick()
  }
  throw Error('timeout at ' + g.stats.time + JSON.stringify(log.slice(-6)))
}
function advance(t) {
  for (let i = 0; i < Math.round(t / dt); i++) tick()
}
function warning() {
  wait(() => b.state === 'swing' && b.hitAt - b.time <= 0.105)
}
function parry() {
  warning()
  g.press('guard')
  advance(0.04)
  g.release()
  advance(0.12)
}
function confirm(s) {
  console.log('OK', s)
}
for (const hz of [30, 60, 120]) {
  for (const [key, marks] of [
    ['strike', { cut: 0, slice: 0.133, wound: 0.305 }],
    ['heavy', { cut: 0, slice: 0.518, wound: 0.69 }],
    ['roll', { roll: 0, rollContact: 0.3125 }],
    ['drink', { sip: 0, gulp: 0.21, heal: 0.38 }],
  ]) {
    reset()
    const seen = []
    g = fight((e) => seen.push([e, g.p.time]))
    g.p.pos.z = g.b.pos.z + 2.6
    g.p.hp = 62
    g.press(key)
    for (let i = 0; i < 0.8 * hz; i++) g.step(1 / hz, { x: 0, z: 0 })
    for (const [e, time] of Object.entries(marks)) {
      const times = seen.filter(([s]) => s === e)
      assert.equal(times.length, 1, key + ' ' + e + ' at ' + hz)
      assert(times[0][1] >= time - 1e-6 && times[0][1] <= time + 1 / hz + 1e-6, JSON.stringify(times))
    }
  }
  for (const ancient of [false, true]) {
    const seen = []
    g = fight(
      (e) => seen.push([e, g.b.time - g.b.hitAt]),
      ancient,
      () => 1,
    )
    g.p.pos.z = g.b.pos.z + 2.6
    for (let i = 0; i < 1.7 * hz; i++) g.step(1 / hz, { x: 0, z: 0 })
    for (const [e, offset] of Object.entries({ warn: -0.3, bossArc: -0.172, impact: 0, damage: 0 })) {
      const marks = seen.filter(([name]) => name === e)
      assert.equal(marks.length, 1, e + ' at ' + hz)
      assert(Math.abs(marks[0][1] - offset) < 1 / hz + 1e-6, JSON.stringify(marks))
    }
  }
}
confirm('player and boss audio cues coincide with action markers at 30/60/120 Hz')
reset()
p.sp = 0
advance(0.5)
assert(Math.abs(p.sp - 41) < 0.01)
p.sp = 0
for (let i = 0; i < 60; i++) tick(0, 1)
assert(Math.abs(p.sp - 6) < 0.01)
reset()
warning()
p.sp = 15
parry()
assert.equal(p.sp, 100)
confirm('rest, walk, full stamina after parry')
reset()
p.hp = 25
g.press('drink')
for (let i = 0; i < 45; i++) tick(0, 1)
assert.equal(p.hp, 25)
for (let i = 0; i < 3; i++) tick(0, 1)
assert.equal(p.hp, 76)
assert(p.pos.x > 1)
advance(0.39)
assert.equal(p.state, 'idle')
assert.equal(g.stats.flasks, 3)
confirm('moving drink and shortened recovery')
reset()
p.pos.z = b.pos.z + 2.5
g.press('strike')
advance(0.34)
assert.equal(b.sp, 91)
wait(() => b.kind === 'pierce')
wait(() => b.kind === 'spin')
parry()
assert.equal(b.state, 'stun')
confirm('light strike poise, king thrust and spinning attack')
reset()
wait(() => b.state === 'swing')
g.press('guard')
wait(() => b.done)
assert.equal(p.hp, 100)
assert(p.sp < 75)
confirm('shield absorbs hit and drains stamina')
wait(() => log.some((e) => e[1] === 'crush'))
assert(p.hp < 100)
assert.equal(p.sp, 0)
confirm('guard break')
reset()
parry()
assert.equal(p.hp, 100)
assert.equal(b.state, 'stun')
assert.equal(b.sp, 59)
assert.equal(g.stats.parries, 1)
parry()
parry()
assert.equal(b.state, 'broken')
assert.equal(b.sp, 0)
g.press('execute')
advance(0.93)
assert.equal(b.hp, b.max - 460)
assert.equal(b.sp, 100)
confirm('3 timed parries → broken → execution')
reset()
warning()
g.press('roll')
advance(0.43)
assert.equal(p.hp, 100)
assert.equal(p.sp, 78)
confirm('dodge')
reset()
wait(() => p.hp < 100)
wait(() => p.state === 'idle')
g.press('drink')
advance(0.84)
assert.equal(p.hp, 100)
assert.equal(g.stats.flasks, 3)
confirm('heal')
reset()
wait(() => p.hp < 100)
warning()
g.press('drink')
advance(0.85)
assert.equal(g.stats.flasks, 4)
confirm('interrupted heal retains flask')
reset()
for (let i = 0; i < 4; i++) {
  g.press('strike')
  advance(0.65)
}
assert(p.sp < 50)
confirm('attacks consume stamina')
reset()
wait(() => g.ready, 45)
assert.equal(g.ended, 'loss')
confirm('defeat')
reset()
for (let i = 0; i < 120 * 90 && !g.ended; i++) {
  if (p.state === 'idle') {
    if (b.state === 'broken' && g.dist <= 3.32) g.press('execute')
    else if (b.state === 'swing' && b.hitAt - b.time < 0.14 && !p.guard) {
      g.press('guard')
      g.release()
    } else if (b.state === 'stun' && b.duration - b.time > 0.75 && g.dist < 3.39 && p.sp >= 31)
      g.press('heavy')
    else if (g.waves.some((w) => !w.used && w.origin.distanceTo(p.pos) - w.radius < 1.19)) g.press('roll')
  }
  tick(g.dist > 2.4 ? 1 : 0)
}
console.log(log.map(([t, e]) => t + ' ' + e).join(' | '), g.stats, p.hp, b.hp)
assert.equal(g.phase, 2)
assert.equal(g.ended, 'win')
assert(g.stats.exec >= 1)
confirm('full fight')
reset()
for (let i = 0; i < 36000; i++) {
  if (i % 31 === 0) {
    g.release()
    g.press(['roll', 'heavy', 'strike', 'drink', 'guard', 'execute'][Math.floor(Math.random() * 6)])
  }
  tick(Math.sin(i * 0.005), Math.cos(i * 0.01))
  for (let a of [p, b]) {
    assert(a.pos.length() <= 14.801 && a.sp >= 0 && a.sp <= 100 && a.hp >= 0 && a.hp <= a.max)
  }
  if (g.ended) reset()
}
confirm('36,000 random simulation steps')

function resetBarrow(chance) {
  log = []
  g = fight(
    (e, n) => log.push([g.stats.time.toFixed(2), e, n]),
    true,
    () => chance,
  )
  p = g.p
  b = g.b
}
resetBarrow(0)
p.pos.z = 2.7
g.press('strike')
wait(() => b.state === 'evade')
advance(0.35)
assert.equal(b.hp, b.max)
wait(() => b.kind === 'reap')
resetBarrow(1)
wait(() => b.state === 'flank')
const startAngle = g.angle
wait(() => b.kind === 'reap')
assert(Math.cos(startAngle - g.angle) < 0.45)
confirm('marshal sidestep, flank and rising counter')
for (const dragon of [false, true])
  for (const rim of [false, true]) {
    resetBarrow(1)
    p.pos.z = 2.5
    if (dragon) {
      b.hp = 1
      g.press('strike')
      wait(() => g.story === 'shed')
      g.resume()
    }
    if (rim) {
      b.pos.z = -14.47
      p.pos.z = b.pos.z + (dragon ? 3.35 : 2.53)
    }
    b.state = 'stun'
    b.time = 0
    b.duration = 2.13
    p.yaw = g.angle
    for (let i = 0; i < 3; i++) {
      g.press('strike')
      advance(0.66)
    }
    assert.equal(b.state, 'stun')
    wait(() => b.state === 'retreat')
    wait(() => b.kind === (dragon ? 'dive' : 'rush'))
    assert(g.dist > 8 && b.pos.length() <= 14.8)
    parry()
    assert.equal(b.state, 'stun')
    assert(log.some(([, e]) => e === 'dash'))
    assert.equal(p.sp, 100)
  }
confirm('three hits → leap → parryable charge in both forms')
resetBarrow(0.2)
wait(() => b.kind === 'slash')
wait(() => b.kind === 'quick')
let fast = b.hitAt
wait(() => b.kind === 'delayed')
assert(fast < 0.6 && b.hitAt > 1.2)
wait(() => b.kind === 'slam')
confirm('human combo: fast, held strike, then overhead')
resetBarrow(0.98)
wait(() => b.kind === 'slash')
wait(() => b.kind !== 'slash')
assert.equal(b.kind, 'slam')
confirm('single swing without combo')
resetBarrow(0.21)
parry()
assert.equal(b.state, 'stun')
wait(() => b.state === 'swing')
assert.equal(b.kind, 'slam')
confirm('parry interrupts follow-ups')
resetBarrow(1)
p.pos.z = 2
b.hp = 1
g.press('strike')
wait(() => g.story === 'shed')
assert.equal(g.ended, '')
assert.equal(b.hp, 0)
g.resume()
assert.equal(g.phase, 2)
assert.equal(b.hp, 1720)
wait(() => b.kind === 'claw')
wait(() => b.kind === 'tail')
confirm('dragon has separate health, claw and tail')
b.state = 'idle'
b.duration = 0
p.state = 'idle'
p.duration = 0
p.pos.copy(b.pos)
p.pos.z += 3.5
b.hp = 879
g.press('strike')
wait(() => g.story === 'breath')
const health = p.hp
assert(!g.fire.covers(p.pos))
const wall = g.fire,
  origin = wall.center.clone()
g.resume()
for (let i = 0; i < 133; i++) tick(1, 1)
assert(g.fire.covers(p.pos))
assert(wall.center.equals(origin))
wait(() => g.stats.fireResolved)
assert.equal(p.hp, health)
assert.equal(g.stats.rescued, true)
p.sp = 100
g.press('strike')
advance(0.51)
assert.equal(g.story, '')
assert.equal(log.filter((item) => item[1] === 'breath').length, 1)
confirm('move into fixed shelter and survive one half-health fire')
function startBreath() {
  resetBarrow(1)
  p.pos.z = 2
  b.hp = 1
  g.press('strike')
  wait(() => g.story === 'shed')
  g.resume()
  p.pos.z = 3.5
  b.hp = 879
  g.press('strike')
  wait(() => g.story === 'breath')
  g.resume()
}
startBreath()
g.press('guard')
advance(3.4)
assert.equal(p.hp, 100)
wait(() => g.ended === 'loss')
assert(!g.stats.rescued)
confirm('staying put with shield is fatal')
startBreath()
for (let i = 0; i < 130; i++) tick(1, 1)
advance(3.2)
assert.equal(p.hp, 100)
for (let i = 0; i < 160; i++) tick(0, -1)
assert(p.hp < 100 && p.hp > 0)
for (let i = 0; i < 148; i++) tick(0, 1)
const remaining = p.hp
wait(() => !g.fire)
assert.equal(p.hp, remaining)
confirm('leaving shelter burns, re-entering stops damage')
