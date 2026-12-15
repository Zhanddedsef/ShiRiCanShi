import * as T from 'three'
import { V, pi } from './art'
import { warning, duration } from './inferno'
import { chase } from './camera'
import { journey } from './journey'
import { ready } from './pbr'
import { world } from './world'
import { warrior } from './warrior'
const $ = (id) => document.getElementById(id)
let renderer
try {
  renderer = new T.WebGLRenderer({
    canvas: $('view'),
    antialias: true,
    powerPreference: 'high-performance',
  })
} catch (err) {
  document.body.innerHTML =
    '<div class="screen modal"><div><h2>无法启动 3D 画面</h2><p>请使用支持 WebGL 2 的桌面版 Edge 或 Chrome，开启图形加速后重新打开游戏。</p></div></div>'
  throw err
}
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
renderer.toneMapping = T.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.03
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(51, 1, 0.06, 760)
import { finishing } from './finish'
const renderFrame = finishing(renderer, scene, camera)
let quality = 1
$('detail').onclick = () => {
  quality = (quality + 1) % 3
  $('detail').textContent = ['画质 · 流畅', '画质 · 高', '画质 · 极高'][quality]
  resize()
}
function resize() {
  renderer.setPixelRatio(
    Math.min(
      [0.82, Math.max(1.15, devicePixelRatio), Math.max(1.52, devicePixelRatio)][quality],
      [1600, 2880, 4096][quality] / innerWidth,
    ),
  )
  renderer.setSize(innerWidth, innerHeight)
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
}
window.onresize = resize
resize()
let env = world(scene, renderer),
  player = warrior(scene, false),
  king = warrior(scene, true)

import { fight } from './combat'
import { music, mute, sound, scoreScene, sceneSound, cutScene } from './sound'
import { effects } from './effects'
let fx = effects(scene, player, king)
let game,
  mode = 'title',
  pausedFrom = '',
  elapsed = 0,
  prev = 0,
  shake = 0,
  stop = 0,
  red = 0,
  note = 0,
  lens = 0,
  rage = 0,
  keys = new Set(),
  frozen = false
const rig = chase(keys)
import { oath } from './oath'
const road = journey(scene, camera, player, king, fx, keys, rig),
  royalFx = fx
let path = road,
  war = null
try {
  $('resumeTower').hidden = localStorage.getItem('eclipse-summit') !== '1'
} catch {}
$('resumeTower').onclick = () => returnTower(false)
function switchPath(next) {
  cutScene()
  path.hideLift()
  path = next
  fx = path === road ? royalFx : path.fx
  $('area').firstChild.textContent = next === road ? '沉 灰 圣 堂' : '千 刃 原'
  shake = stop = note = red = lens = rage = 0
}
function returnTower(dead = true) {
  switchPath(road)
  game = fight(event)
  king.root.visible = false
  screen('play')
  path.enter(game, 'top')
  if (dead) {
    game.p.pos.set(-12.94, 78, -34)
    game.p.yaw = pi / 2
    rig.reset(pi / 2, 0.33)
  }
}
function cross() {
  if (path !== road) return
  war ??= oath(scene, camera, player, keys, rig)
  switchPath(war)
  game = fight(event, true)
  king.root.visible = false
  path.enter(game, 'intro')
  screen('play')
  prev = performance.now()
}
$('skip').onclick = () => path.skip(game)
const show = (id, b) => ($(id).hidden = !b),
  bar = (id, r) => ($(id).style.transform = 'scaleX(' + Math.max(0, r) + ')')
function message(txt, d = 1.13) {
  $('note').textContent = txt
  note = d
}
function event(e, n) {
  const foe = game.ancient ? (game.phase === 2 ? 'dragon' : 'marshal') : 'king'
  const bossAction =
    [
      'wind',
      'bossArc',
      'warn',
      'ground',
      'wound',
      'evade',
      'retreat',
      'land',
      'dash',
      'flank',
      'slain',
    ].includes(e) ||
    (e === 'fall' && game.ended === 'win')
  if (e !== 'impact' && e !== 'break') sound(e, n, bossAction ? foe : 'player', game.b.kind)
  let { p, b } = game,
    f = p.pos.clone().sub(b.pos).normalize(),
    center = b.pos.clone().addScaledVector(f, 0.66)
  center.y = 1.58
  let front = p.pos.clone().addScaledVector(f, -0.59)
  front.y = 1.26
  function impact(pos, c, count, s, pause, power) {
    fx.burst(pos, c, count, s)
    shake = power
    stop = pause
  }
  switch (e) {
    case 'retreat':
      message('后跃　·　留意突进', 1.18)
      break
    case 'flank':
      message('迂回　·　C 对准', 1.13)
      break
    case 'land':
      center.y = 0.15
      fx.burst(center, 0xc49a64, 36, 0.84)
      if (b.kind === 'retreat') shake = 0.094
      break
    case 'wound':
      impact(center, 0xff6b26, 37, 0.89, 0.052, 0.11)
      break
    case 'parry':
      impact(front, 0xffda65, 130, 1.6, 0.158, 0.24)
      message('弹 反　·　精力回满　·　−41')
      break
    case 'break':
      message('破 势　·　靠近处决', 1.6)
      impact(center, 0xffaf36, 132, 1.78, 0.18, 0.25)
      break
    case 'finish':
      impact(center, 0xff752a, 183, 2.06, 0.23, 0.36)
      message('处 决　·　−352')
      break
    case 'heal':
      fx.burst(front, 0xffad26, 71, 0.85, true)
      message('余火复燃', 0.85)
      break
    case 'block':
      impact(front, 0xffb636, 47, 0.86, 0.052, 0.12)
      break
    case 'scorch':
      fx.burst(front, 0xff6717, 26, 0.93, true)
      red = 0.78
      shake = 0.095
      break
    case 'damage':
    case 'crush':
      impact(front, 0xd33518, 43, 0.81, 0.069, 0.23)
      red = 0.88
      if (e === 'crush') message('破 防')
      break
    case 'slain':
      impact(center, 0xffb02d, 178, 1.92, 0.2, 0.39)
      break
    case 'shed':
      path.enter(game, 'phase')
      break
    case 'breath':
      path.enter(game, 'charge')
      break
    case 'phase':
      path.enter(game, 'phase')
      message('余烬苏醒　·　翻滚避开火环', 2.45)
      shake = 0.18
      break
    case 'impact':
      if (n) {
        center.addScaledVector(f, 2.3)
        center.y = 0.15
        impact(center, 0xff971a, 80, 1.19, 0, 0.17)
      }
      break
    case 'msg':
      message(n, 0.83)
      break
  }
}
// Browsers without Pointer Lock still deliver ordinary hover movement.
function capture() {
  if (!document.pointerLockElement && navigator.userActivation?.isActive) {
    try {
      $('view')
        .requestPointerLock?.()
        ?.catch(() => {})
    } catch {}
  }
}
let captured = false
document.addEventListener('pointerlockchange', () => {
  const was = captured
  captured = !!document.pointerLockElement
  rig.clear()
  if (captured && mode !== 'play') document.exitPointerLock()
  if (was && !captured && mode === 'play') menu()
})
function screen(k) {
  if (k !== 'play' && document.pointerLockElement) document.exitPointerLock()
  mode = k
  show('title', k === 'title')
  show('hud', k === 'play')
  show('menu', k === 'menu')
  show('result', k === 'result')
  show('pause', k === 'play')
  show('tools', k !== 'result' && k !== 'menu')
  keys.clear()
  rig.clear()
  game?.release()
  document.activeElement.blur()
  path.ui(k === 'play')
  if (k === 'title' || k === 'menu') show('tools', true)
  if (k === 'play') capture()
  music(k === 'play' || k === 'result')
  document.body.style.cursor = k === 'play' ? 'crosshair' : 'default'
}
function start(dead = false) {
  switchPath(road)
  game = fight(event)
  path.spawn(game, dead === true)
  shake = stop = note = red = lens = rage = 0
  screen('play')
  sceneSound(dead === true ? 'rebirth' : 'bonfire')
  $('area').style.opacity = 1
  $('score').currentTime = 0
}
function title() {
  switchPath(road)
  game = null
  king.root.visible = player.root.visible = true
  red = rage = 0
  screen('title')
}
function menu() {
  if (mode === 'menu') {
    screen(pausedFrom)
    return
  }
  if (mode === 'result' || (path.stage === 'battle' && game?.ended && mode === 'play')) return
  pausedFrom = mode
  screen('menu')
  show('exit', pausedFrom === 'play')
  $('menuName').textContent = pausedFrom === 'title' ? '战斗指引' : '旅程暂停'
  $('resume').textContent = pausedFrom === 'title' ? '返回' : '继续挑战'
}
$('start').onclick = $('again').onclick = start
$('exit').onclick = $('back').onclick = title
$('pause').onclick = $('help').onclick = $('resume').onclick = menu
$('mute').onclick = () => {
  $('mute').textContent = mute() ? '♪　声音 关' : '♪　声音 开'
}
$('full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {}
}
document.onfullscreenchange = () => {
  $('full').textContent = document.fullscreenElement ? '窗口' : '全屏'
}
const map = { KeyJ: 'strike', KeyK: 'guard', KeyF: 'execute', KeyR: 'drink', KeyE: 'heavy', Space: 'roll' }
window.addEventListener('keydown', (e) => {
  let k = e.code
  if (
    mode === 'play' &&
    (k.startsWith('Arrow') ||
      k.startsWith('Control') ||
      (e.ctrlKey &&
        [
          'KeyW',
          'KeyA',
          'KeyS',
          'KeyD',
          'KeyC',
          'KeyV',
          'KeyF',
          'KeyJ',
          'KeyK',
          'KeyE',
          'KeyR',
          'KeyP',
          'Space',
        ].includes(k)))
  )
    e.preventDefault()
  if (e.repeat) return
  if (
    mode === 'play' &&
    ['intro', 'phase', 'wake', 'passage'].includes(path.stage) &&
    ['Space', 'Enter', 'Escape'].includes(k)
  ) {
    e.preventDefault()
    path.skip(game)
    return
  }
  if (k === 'Escape' || k === 'KeyP') {
    menu()
    return
  }
  if (k === 'Enter' && mode !== 'play') {
    e.preventDefault()
    mode === 'menu' ? menu() : start()
    return
  }
  if (mode !== 'play') return
  if (e.ctrlKey && !rig.held() && !k.startsWith('Control')) return
  keys.add(k)
  if (k === 'KeyC' && path.stage === 'battle' && !rig.held()) {
    game.p.yaw = game.fire?.yaw ?? game.angle
    rig.reset(game.p.yaw)
    return
  }
  if (path.exploring && ['strike', 'heavy', 'guard', 'roll'].includes(map[k])) {
    e.preventDefault()
    game.press(map[k])
    return
  }
  let handled = path.press(game, k)
  if (handled === 'cross') cross()
  if (handled === 'tower') returnTower(false)
  if (handled) {
    e.preventDefault()
    return
  }
  if (map[k]) {
    e.preventDefault()
    game.press(map[k])
  }
})
window.addEventListener('keyup', (e) => {
  keys.delete(e.code)
  if (e.code === 'KeyK') game?.release()
})
$('view').onpointerdown = (e) => {
  if (
    mode === 'play' &&
    document.pointerLockElement &&
    ['intro', 'phase', 'wake', 'passage'].includes(path.stage) &&
    e.button === 0 &&
    path.time > 0.35
  ) {
    path.skip(game)
    return
  }
  if (mode === 'play' && !document.pointerLockElement) capture()
  if (mode === 'play' && (path.stage === 'battle' || path.exploring) && (e.button === 0 || e.button === 2))
    game.press(e.button === 0 ? 'strike' : 'guard')
}
window.addEventListener('pointerup', (e) => {
  if (e.button === 2) game?.release()
})
window.oncontextmenu = (e) => e.preventDefault()
window.onblur = () => {
  if (mode === 'play') menu()
}

function hud(dt) {
  let { p, b, stats, phase } = game
  bar('hp', p.hp / 100)
  bar('lastHp', p.hp / 100)
  bar('sp', p.sp / 100)
  bar('bhp', b.hp / b.max)
  bar('lastBoss', b.hp / b.max)
  bar('bp', b.sp / 100)
  $('stats').textContent = p.hp + ' / 100　　' + Math.ceil(p.sp) + ' 精力'
  $('bossName').textContent = game.ancient
    ? phase === 1
      ? '葬军之主 · 维萨恩'
      : '噬日黑龙 · 维萨恩'
    : phase === 1
      ? '灰烬王 · 瑟洛斯'
      : '燃冕之王 · 瑟洛斯'
  $('bossNum').textContent = b.hp + ' / ' + b.max
  $('qty').textContent = '× ' + stats.flasks
  show('prompt', b.state === 'broken' && p.state !== 'execute' && !game.ended)
  if (b.state === 'broken')
    $('prompt').firstElementChild.textContent =
      game.dist <= game.executionRange ? (p.state === 'idle' ? 'F　处 决' : '破 势') : '靠近敌人'
  const fire = game.fire
  $('shelter').hidden = !fire || !!game.ended
  if (fire && !game.ended) {
    const safe = fire.covers(p.pos),
      soon = fire.elapsed < warning
    const time = ((soon ? warning : duration) - fire.elapsed).toFixed(1)
    $('shelter').style.color = safe ? '#92faff' : '#ffe7ab'
    const target = fire.local(0, 0, 3).sub(p.pos)
    const azimuth = Math.atan2(-target.x, -target.z) - p.yaw
    const bearing = ['前', '左前', '左', '左后', '后', '右后', '右', '右前'][
      ((Math.round((azimuth * 4) / pi) % 8) + 8) % 8
    ]
    $('shelter').textContent =
      (safe
        ? '盾墙庇护中　·　留在蓝光内'
        : soon
          ? '向' + bearing + '方移动　·　躲进盾后蓝光'
          : '龙焰灼烧　·　向' + bearing + '方躲进蓝光') +
      '　｜　' +
      (soon ? '烈焰降临 ' : '龙焰消退 ') +
      time +
      ' 秒'
    note = 0
  }
  note -= dt
  $('note').style.opacity = Math.min(1, Math.max(0, note * 4))
  $('area').style.opacity = stats.time < 1.85 && note <= 0 ? 1 : 0
}
const idle = { state: 'idle', time: 0 }
function preview(t) {
  camera.fov = Math.min(78, Math.max(51, (2 * Math.atan(0.824 / camera.aspect) * 180) / pi))
  camera.updateProjectionMatrix()
  player.root.position.set(-1.34, 0, 5.65)
  king.root.position.set(1.95, 0, -1.67)
  king.root.rotation.y = pi + 0.36
  player.root.rotation.y = -0.2
  camera.position.set(0.12 + 0.23 * Math.sin(t * 0.18), 1.26, 9.54)
  camera.lookAt(-3.61, 2.21, 0)
  player.pose(idle, t, 0.016)
  king.pose(idle, t, 0.016)
}
function combatCamera(dt) {
  const big = game.ancient && game.phase === 2
  const giant = game.ancient && !big
  const fieldOfView = big ? 60 : giant ? 57 : 51
  if (camera.fov !== fieldOfView) {
    camera.fov = fieldOfView
    camera.updateProjectionMatrix()
  }
  let { p } = game
  let view = rig.follow(dt, p.yaw)
  let a = view.yaw
  lens += ((p.state === 'execute' ? 1 : 0) - lens) * (1 - Math.exp(-dt * 5.3))
  const dir = V(Math.sin(a), 0, Math.cos(a)),
    side = V(Math.cos(a), 0, -Math.sin(a))
  const near = 1.75,
    d = 5.32 + (big ? 2.15 : giant ? 1.12 : 0) + near * 0.32 - lens * 0.74 + (camera.aspect < 1.3 ? 1.2 : 0)
  let at = p.pos.clone().addScaledVector(dir, -2.65).addScaledVector(side, 0.68)
  at.y = (big ? 1.96 : giant ? 2.18 : 1.67) + near * 0.075
  camera.position
    .copy(p.pos)
    .addScaledVector(dir, d * Math.cos(view.pitch))
    .addScaledVector(side, 1.38)
  camera.position.y = Math.max(
    0.68,
    (big ? 3.65 : 2.6) + near * 0.254 - lens * 0.61 + d * Math.sin(view.pitch),
  )
  // Pitch around the character, with a shoulder offset that leaves the boss visible.
  at.y -= Math.sin(view.pitch) * 2.42
  at.addScaledVector(dir, Math.max(0, 1 - Math.cos(view.pitch)) * 2.65)
  if (shake > 0.001) {
    camera.position.add(
      V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(shake),
    )
  }
  shake *= Math.exp(-dt * 9)
  camera.lookAt(at)
}
function draw(dt) {
  if (mode === 'menu' || mode === 'result') dt = 0
  if (stop > 0) {
    stop -= dt
    dt *= 0.065
  }
  elapsed += dt
  scoreScene(dt, game ? path.stage : 'title', !!game?.ancient)
  if (!game) preview(elapsed)
  else if (path.stage !== 'battle') {
    let result = path.update(game, dt)
    if (result === 'respawn') start(true)
    else if (result === 'cross') cross()
    else if (result === 'tower') returnTower()
    if (path.stage === 'phase') rage = T.MathUtils.smoothstep(path.time, 1.42, 4.75)
    if (path.stage === 'after' || path.stage === 'ascend' || path.stage === 'top')
      rage = Math.max(0, rage - dt * 0.38)
  } else {
    let { p, b } = game
    const turn = rig.steer(dt)
    if (!game.ended) p.yaw += turn
    let input = {
      yaw: p.yaw,
      x: +keys.has('KeyD') - keys.has('KeyA'),
      z: +keys.has('KeyW') - keys.has('KeyS'),
      sprint: keys.has('ShiftLeft') || keys.has('ShiftRight'),
    }
    let steps = Math.ceil(dt * 120)
    for (let j = 0; j < steps && path.stage === 'battle'; j++) game.step(dt / steps, input)
    if (path.stage !== 'battle') return
    if (game.ready && mode === 'play') {
      path.enter(game, game.ended === 'win' ? (game.ancient ? 'thanks' : 'passage') : 'defeat')
      path.ui(true)
    }
    rage += ((game.phase === 2 ? 1 : 0) - rage) * (1 - Math.exp(-dt * 2))
    for (let [w, a] of game.ancient
      ? [[player, p]]
      : [
          [player, p],
          [king, b],
        ]) {
      w.root.position.copy(a.pos)
      w.root.rotation.y = a.yaw
      w.pose(a, elapsed, dt)
    }
    if (game.ancient) path.battle(game, dt)
    combatCamera(dt)
    hud(dt)
    path.ui(true)
  }
  red = Math.max(0, red - dt * 1.88)
  $('hit').style.opacity = red
  if (game?.ancient) path.frame(dt)
  else king.ignite(elapsed, game && path.stage === 'passage' ? Math.max(0, 1 - path.time / 1.63) : rage)
  env(dt, elapsed, camera, rage, game ? path.stage : 'title', !!game?.ancient, path.dawn || 0)
  const roaming = game && mode === 'play' && path.exploring
  $('hud').classList.toggle('exploring', !!roaming)
  if (roaming) {
    $('hud').hidden = false
    hud(dt)
  }
  fx.update(dt, game && (roaming || path.stage === 'battle') ? game : null)
  renderFrame(quality)
}
window.addEventListener('resize', () => {
  if (mode === 'menu' || mode === 'result') draw(0)
})
function frame(now) {
  let dt = Math.max(0, Math.min(0.075, (now - prev) / 1000))
  prev = now
  if (!frozen && mode !== 'menu' && mode !== 'result') draw(dt)
  requestAnimationFrame(frame)
}
if (TEST)
  window.inspectGame = {
    draw,
    start,
    get game() {
      return game
    },
    freeze: () => {
      frozen = true
    },
    thaw: () => {
      frozen = false
    },
    info: () => renderer.info.render,
    get path() {
      return path
    },
    cross,
    returnTower,
    scene,
    camera,
    player,
    king,
  }
requestAnimationFrame(frame)
