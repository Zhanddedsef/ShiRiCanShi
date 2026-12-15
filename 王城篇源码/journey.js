import * as T from 'three'
import { pi, V, glow } from './art'
import { height, firePos } from './city'
import { dock, landing, summit, buildLift, ridePosition, rideDuration, onDeck } from './lift'
import { beacon } from './barrow'
import { rift, remnant } from './rift'
import { sceneSound, cutScene } from './sound'
const $ = (id) => document.getElementById(id),
  visible = (id, v) => ($(id).hidden = !v)
const clamp = (x, l = 0, h = 1) => Math.min(h, Math.max(l, x)),
  ease = (x) => ((x = clamp(x)), x * x * (3 - 2 * x))
export function journey(scene, camera, player, king, fx, keys, rig) {
  const gate = rift(scene, camera),
    ashes = remnant(scene, camera, king)
  const lift = buildLift(scene)
  const bonfire = beacon(scene, summit)
  bonfire(false, 0)
  let initialYaw = 0,
    emberTime = 0
  let vista = false,
    stage = 'title',
    t = 0,
    walk = 0,
    startPoint = V(),
    shot = -1,
    lastArea = '',
    caption = 0
  let anchor = new T.PointLight(0xffdbaa, 0, 8)
  scene.add(anchor)
  function look(eye, target, fov = 50) {
    camera.position.copy(eye)
    camera.lookAt(target)
    camera.fov = fov
    camera.updateProjectionMatrix()
  }
  function reset(k) {
    cutScene()
    if (stage === 'passage') ashes.restore()
    if (!['passage', 'after', 'ascend', 'top'].includes(k)) gate.hide()
    stage = k
    vista = false
    t = 0
    emberTime = 0
    shot = -1
    $('subtitle').textContent = ''
    $('subtitle').style.opacity = '1'
    walk = 0
    rig.reset()
    lastArea = ''
    caption = 0
    anchor.intensity = 0
    keys.clear()
    $('shade').style.opacity = 0
    visible('caption', false)
  }
  function showCaption(text, sub, seconds, color = '#ffdda4') {
    $('caption').innerHTML = text + '<small>' + sub + '</small>'
    $('caption').style.color = color
    visible('caption', true)
    caption = seconds
  }
  function ui(playing) {
    let film = ['wake', 'passage', 'intro', 'phase'].includes(stage),
      roam = ['road', 'top', 'after'].includes(stage)
    visible('hud', playing && stage === 'battle')
    visible('letter', playing && film)
    visible('skip', playing && film)
    visible('tools', !playing ? false : !film && stage !== 'defeat' && stage !== 'ascend')
    visible('quest', playing && roam)
    if (!playing) {
      visible('caption', false)
      $('shade').style.opacity = 0
    } else if (caption > 0) visible('caption', true)
  }
  function spawn(g, dead = false) {
    reset(dead ? 'road' : 'wake')
    lift('road', 0)
    bonfire(false, 0)
    Object.assign(g.p, { yaw: 0, state: 'idle', speed: 0, time: 0 })
    g.p.pos.set(0, -9, 124)
    king.root.visible = false
    player.root.visible = true
    if (!dead) {
      $('shade').style.opacity = 1
      player.root.position.copy(g.p.pos)
      player.root.rotation.y = 0.63
      player.pose({ state: 'wake', time: 0, duration: 10.9 }, 0, 0.5)
    }
    if (dead) showCaption('余 火 重 燃', '生命与露滴已恢复', 1.98)
  }
  function enter(g, k) {
    reset(k)
    g.release()
    if (['intro', 'after', 'ascend', 'top'].includes(k)) g.resetActions(k === 'intro')
    if (k === 'intro') {
      // Do not carry an unfinished traversal roll into combat, even on a first-frame skip.
      Object.assign(g.p, { state: 'idle', duration: 0, time: 0, speed: 0, yaw: 0, guard: false, parry: 0 })
      g.b.pos.set(0, 0, -5)
      king.root.visible = true
      sceneSound('mist')
    }
    if (k === 'phase') {
      sceneSound('crown')
      startPoint.copy(g.p.pos)
    }
    if (k === 'defeat') {
      showCaption('誓 约 已 断', '正在返回余火篝火', 3, '#c65742')
    }
    if (k === 'passage') {
      player.root.visible = false
      ashes.begin()
      sceneSound('ashes')
    }
    if (k === 'after') {
      player.root.visible = true
      gate.paint(0)
      let p = g.p
      p.state = 'idle'
      p.guard = false
      p.time = 0
      p.yaw = Math.atan2(p.pos.x, p.pos.z - dock.z)
      rig.reset(p.yaw)
      p.speed = 0
      let stats = g.stats
      showCaption(
        '灰 烬 王 陨 落',
        Math.floor(stats.time) + ' 秒　·　弹反 ' + stats.parries + ' 次　·　处决 ' + stats.exec + ' 次',
        3.6,
      )
      king.root.visible = false
    }
    if (k === 'ascend') {
      initialYaw = g.p.yaw
      rig.reset(initialYaw)
      g.p.state = 'idle'
      g.p.duration = 0
      startPoint.copy(g.p.pos)
      sceneSound('lever')
    }
    if (k === 'top') {
      player.root.visible = true
      g.p.pos.copy(landing)
      g.p.yaw = pi + 0.07
      rig.reset(g.p.yaw, 0.69)
      showCaption('天 穹 塔 顶', '触碰塔顶篝火，穿越赤日通道', 2.85)
      try {
        localStorage.setItem('eclipse-summit', '1')
      } catch {}
      $('resumeTower').hidden = false
      sceneSound('summit')
    }
  }
  function skip(g) {
    if (stage === 'wake') {
      reset('road')
      player.root.rotation.y = 0
      player.pose(g.p, 0, 0.4)
      ui(true)
      return
    }
    if (stage === 'passage') {
      enter(g, 'after')
      ui(true)
      return
    }
    if (stage === 'intro' || stage === 'phase') {
      if (stage === 'intro') {
        g.p.pos.set(0, 0, 6)
        g.p.yaw = 0
        g.p.speed = 0
        g.p.time = 0
      }
      reset('battle')
      rig.reset(g.p.yaw)
      player.root.visible = king.root.visible = true
      ui(true)
    }
  }
  function press(g, key) {
    if (stage === 'intro' || stage === 'phase') {
      if (key === 'Space' || key === 'Enter' || key === 'Escape') skip(g)
      return true
    }
    let action = g.p.state !== 'idle'
    if (stage === 'after' && key === 'KeyF' && !action && g.p.pos.distanceTo(dock) < 2.08) {
      enter(g, 'ascend')
      return true
    }
    if (stage === 'top' && key === 'KeyV' && !action) {
      vista = !vista
      if (vista) sceneSound('summit')
      rig.reset(vista ? pi + 1.62 : g.p.yaw, vista ? 0.97 : 0.69)
      g.resetActions()
      return true
    }
    if (stage === 'top' && !vista && key === 'KeyF') {
      if (g.p.pos.distanceTo(summit) < 2.36) return 'cross'
      g.p.yaw = Math.atan2(g.p.pos.x - summit.x, g.p.pos.z - summit.z)
      rig.reset(g.p.yaw, 0.32)
      showCaption('余 火 在 前', '沿短桥走近篝火，按 F 触碰', 1.46)
      return true
    }
    if (stage === 'road' || stage === 'after' || stage === 'top') {
      if (key === 'KeyC' && !rig.held()) {
        g.p.yaw =
          stage === 'top' ? pi + 0.07 : stage === 'after' ? Math.atan2(g.p.pos.x, g.p.pos.z - dock.z) : 0
        rig.reset(vista ? pi + 1.62 : g.p.yaw, vista ? 0.97 : stage === 'top' ? 0.69 : 0)
      }
      return true
    }
    return stage !== 'battle'
  }
  function towerLook(eye, a, pitch) {
    const back = V(Math.sin(a) * Math.cos(pitch), Math.sin(pitch), Math.cos(a) * Math.cos(pitch))
    look(eye, eye.clone().sub(back), 63)
  }
  function roam(g, dt) {
    let p = g.p,
      v = p.pos,
      top = stage === 'top',
      road = stage === 'road'
    if ((road || top) && !vista) {
      const distance = v.distanceTo(top ? summit : firePos)
      if (distance < 5.5 && t >= emberTime) {
        sceneSound('embers', 1 - distance / 6)
        emberTime = t + 1.18
      }
    }
    if (top && vista) {
      let { yaw: a, pitch } = rig.follow(dt, 0, 0, true, true)
      towerLook(V(Math.sin(a) * 148, 218, 48 + Math.cos(a) * 148), a, pitch)
      $('quest').innerHTML = '王城全景<small>移动鼠标环顾　·　C 回正　·　V 返回塔顶</small>'
      return
    }
    p.yaw += rig.steer(dt)
    const { yaw: orbit, pitch } = rig.follow(dt, p.yaw, 0, top)
    g.explore(dt, keys, top ? 0.58 : 1)
    let title, hint
    if (road) {
      v.z = clamp(v.z, 21.88, 129.8)
      v.x = clamp(v.x, -(v.z < 25 ? 3.6 : 4.26), v.z < 25 ? 3.6 : 4.26)
      v.y = height(v.z)
      let n = v.clone().sub(firePos)
      if (n.length() < 0.93) v.copy(firePos).add(n.setLength(0.93))
      title = v.z > 99 ? '余火篝庭' : v.z > 44 ? '千柱王宫' : '沉灰圣堂'
      hint =
        v.z > 110
          ? 'W/S 进退　·　A/D 横移　·　移动鼠标转身　·　Shift 奔跑　·　按住 Ctrl 环顾'
          : v.z > 47
            ? '沿中庭穿过王宫　·　C 回正镜头'
            : '穿过金色雾门　·　挑战灰烬王'
      if (v.z < 22.06) {
        enter(g, 'intro')
        return
      }
    } else if (top) {
      onDeck(v)
      title = '天穹塔顶'
      let gap = v.distanceTo(summit)
      hint =
        gap < 2.36 ? 'F 触碰篝火　·　前往远古战场' : 'F 对准篝火　·　鼠标转向与俯仰　·　C 回正　·　V 全景'
      if (gap < 0.89) return 'cross'
    } else {
      v.clampLength(0, 14.81)
      let dist = v.distanceTo(dock)
      title = '登临天穹塔'
      hint = dist < 2.08 ? 'F　启动升降台' : '接近升降台　·　' + Math.ceil(dist) + ' 米　·　C 对准升降台'
    }
    if (title !== lastArea) {
      lastArea = title
      if (road && v.z < 113) showCaption(title, '', 1.72)
    }
    $('quest').innerHTML = title + '<small>' + hint + '</small>'
    player.root.position.copy(v)
    player.root.rotation.y = p.yaw
    player.pose(p, (walk += dt), dt)
    if (top) {
      const distance = 5.18 * Math.cos(Math.max(pitch, -0.25))
      const eye = v
        .clone()
        .add(
          V(
            distance * Math.sin(orbit),
            Math.max(0.64, 1.47 + 5.18 * Math.sin(pitch)),
            distance * Math.cos(orbit),
          ),
        )
      towerLook(eye, orbit, pitch)
      return
    }
    let aim = v.clone().add(V(0, 1.42, 0)),
      cam = V(Math.sin(orbit) * Math.cos(pitch), Math.sin(pitch), Math.cos(orbit) * Math.cos(pitch))
    let d = 4.85
    // Pull the camera in before the line of sight crosses a nave column or a gatepost.
    if (road) {
      for (let side of [-1, 1]) {
        for (let z of [22, 46, 54, 62, 70, 78, 86, 94]) {
          let x = side * (z === 22 ? 4.66 : 6.51) - v.x,
            dz = z - v.z
          let h = cam.x ** 2 + cam.z ** 2
          let along = (x * cam.x + dz * cam.z) / h
          if (along <= 0 || along > d + 2) continue
          let margin = (z === 22 ? 1.04 : 1.29) ** 2 - (x - cam.x * along) ** 2 - (dz - cam.z * along) ** 2
          if (margin > 0) d = Math.min(d, Math.max(1.11, along - Math.sqrt(margin / h)))
        }
      }
    }
    let eye = aim.clone().addScaledVector(cam, d)
    eye.y = Math.max(eye.y + 0.42, (road ? height(eye.z) : 0) + 0.64)
    aim.y += 0.388
    aim.addScaledVector(V(Math.cos(orbit), 0, -Math.sin(orbit)), 0.38)
    if (pitch < 0) aim.y += Math.max(0, eye.y - v.y - 1.84 - d * Math.sin(pitch)) * 0.61
    look(eye, aim, 55 + Math.max(0, 3 - d) * 9)
  }
  function playShot(g, dt) {
    let intro = stage === 'intro',
      d = intro ? 9.1 : 7.95,
      u = t / d,
      b = g.b,
      p = g.p
    let i = intro ? (t < 2.91 ? 0 : t < 6.51 ? 1 : 2) : t < 2.42 ? 0 : t < 5.59 ? 1 : 2
    let begin = (intro ? [0, 2.91, 6.51] : [0, 2.42, 5.59])[i],
      end = (intro ? [2.91, 6.51, d] : [2.42, 5.59, d])[i],
      f = ease((t - begin) / (end - begin))
    let angle = b.yaw - pi
    let local = (x, y, z) =>
      V(x, y, z)
        .applyAxisAngle(V(0, 1, 0), angle)
        .add(b.pos)
    if (shot !== i) {
      shot = i
      if (i === 1) sceneSound(intro ? 'kingRise' : 'ignite')
      if (i === 2) sceneSound(intro ? 'kingSalute' : 'sunburst')
      if (i === 2) {
        fx.burst(local(0, 0.26, 0), 0xffa336, 185, 1.71, true)
      }
      $('subtitle').textContent = (
        intro
          ? ['沉灰圣堂', '「又一个……来拾取余烬的人。」', '灰烬王　·　瑟洛斯']
          : ['「这顶王冠，尚未冷却。」', '「让最后一簇火，也化作太阳。」', '燃冕之王　·　瑟洛斯']
      )[i]
    }
    if (intro) {
      p.pos.set(0, 0, 6 + 15.9 * (1 - ease(t / 7.61)))
      p.speed = t < 7.55 ? 0.54 : 0
      p.state = 'idle'
      p.yaw = 0
      if (i === 0) look(V(7 - 3 * f, 5.76 - 3 * f, 14 - 4 * f), V(0, 1.96, -3.5), 44)
      if (i === 1)
        look(local(-2.68 + 3.45 * f, 1.36 + 1.21 * f, 4.6 - 0.69 * f), local(0, 2.25 + 1.04 * f, 0.44), 38)
      if (i === 2)
        look(
          local(4.5 - 2.68 * f, 1.21 + 1.32 * f, 7 + 9 * f),
          local(0, 2.26 - 0.51 * f, 1 + 3 * f),
          46 + 5 * f,
        )
    } else {
      if (i === 0) look(local(2.4 - 1.84 * f, 2.64 + 0.72 * f, 3.42 - 0.95 * f), local(0, 3.19, 0.12), 34)
      if (i === 1) look(local(-2.62 - 2.27 * f, 1.34 - 0.39 * f, 4.76 + 1.03 * f), local(0, 2.89, 0.22), 43)
      if (i === 2) look(local(3.04 - 1.2 * f, 5.35 - 2.57 * f, 5 + 4 * f), local(0, 2.15, 0.62), 52)
    }
    player.root.visible = intro ? i !== 1 : i === 2
    player.root.position.copy(p.pos)
    player.root.rotation.y = p.yaw
    player.pose(p, t, dt)
    king.root.position.copy(b.pos)
    king.root.rotation.y = b.yaw
    let act = intro
      ? t < 6.51
        ? { state: 'kneel', time: t, duration: 6.51 }
        : { state: 'salute', time: t - 6.51, duration: 2.59 }
      : { state: 'awaken', time: t, duration: d }
    king.pose(act, t, dt)
    anchor.position.copy(local(-1.7, 3, 2))
    anchor.intensity = intro ? 12 : 12 + Math.sin(u * pi) * 48
    $('shade').style.opacity = Math.max(0, 1 - t * 3, 1 - (d - t) * 3)
    if (t >= d) skip(g)
  }
  function narration(first, second, start, split, end) {
    const a = t < split ? start : split,
      b = t < split ? split : end
    const line = t < a || t > b ? '' : t < split ? first : second
    const el = $('subtitle')
    if (el.textContent !== line) el.textContent = line
    el.style.opacity = ease((t - a) / 0.33) * ease((b - t) / 0.29)
  }
  function prologue(g, dt) {
    const base = g.p.pos
    const local = (x, y, z) => base.clone().add(V(x, y, z))
    const raise = ease((t - 2.12) / 2.65),
      rise = ease((t - 4.67) / 2.98),
      pan = ease(t / 4.42)
    const i = t < 2.28 ? 0 : t < 4.48 ? 1 : t < 7.65 ? 2 : 3
    if (i !== shot) {
      shot = i
      if (i > 0) sceneSound(['', 'stir', 'rise', 'ready'][i])
    }
    narration('「快醒醒，你还有未尽之事。」', '「坚持自己的道路，不断的走下去。」', 0.59, 4.65, 10.5)
    $('shade').style.opacity = 1 - ease(t / 1.17)
    player.root.position.copy(base)
    player.root.rotation.y = 0.63 * (1 - ease((t - 6.87) / 2.24))
    player.pose({ state: 'wake', time: t, duration: 10.9 }, t, dt)
    anchor.position.copy(firePos).add(V(0.4, 0.87, 0.4))
    anchor.intensity = 6 + 9 * raise * (1 - rise)
    if (t < 4.48) {
      look(
        local(0.52 - 1.08 * pan, 0.67 + 0.46 * pan, -3.78 + 0.97 * pan),
        local(-0.67 + 0.46 * pan, 0.73 + 0.29 * raise, -0.69 + 0.42 * pan),
        43 - 6 * pan,
      )
    } else if (t < 7.65) {
      const f = ease((t - 4.48) / 3.17)
      look(
        local(-3.58 - 0.76 * f, 0.95 + 0.33 * f, 0.55 + 2.43 * f),
        local(-0.54 + 0.39 * f, 0.82 + 0.5 * rise, -0.77),
        48,
      )
    } else {
      const f = ease((t - 7.65) / 3.25)
      look(
        local(-1.62 * (1 - f), 1.18 + 0.66 * f, 3.42 + 1.43 * f),
        local(0.38 * f, 1.61 + 0.198 * f, 0),
        55,
      )
    }
    if (t >= 10.9) skip(g)
  }
  function epilogue(g, dt) {
    const b = g.b
    const i = t < 4.18 ? 0 : t < 8.35 ? 1 : t < 9.63 ? 2 : 3
    if (i !== shot) {
      shot = i
      if (i > 0) sceneSound(['', 'ascent', 'ray', 'rift'][i])
    }
    narration(
      '「通往远古战场的通道已被开启。」',
      '「请您速速前往，解放这个世界的余烬。」',
      9.6,
      13.32,
      17.3,
    )
    $('shade').style.opacity = Math.max(1 - ease(t / 0.31), ease((t - 16.98) / 0.78))
    if (i === 0) {
      const f = ease(t / 4.18)
      const side = b.pos.x * Math.cos(b.yaw) - b.pos.z * Math.sin(b.yaw) > 0 ? -1 : 1
      const at = (x, y, z) =>
        V(x * side, y, z)
          .applyAxisAngle(V(0, 1, 0), b.yaw)
          .add(b.pos)
      look(at(4.84 + 1.39 * f, 3.05 - 1.26 * f, -0.42 + f * 2.03), at(0, 0.49 + 2.14 * f, 0.19), 47 + f * 7)
      anchor.position.copy(at(0, 0.87 + f * 2, 0.17))
      anchor.intensity = 19 * Math.sin(f * pi)
    } else if (i === 1) {
      const f = ease((t - 4.18) / 4.17)
      const eye = V(-7 + f * 2, 84 + 6 * f, -17 - 9 * f)
      look(eye, eye.clone().add(V(-0.22 * (1 - f), 0.015 + 0.209 * f, -1)), 58 - 14 * f)
      anchor.intensity = 0
    } else {
      const f = ease((t - 8.35) / 8.9),
        reveal = ease((t - 8.35) / 2.53)
      const eye = V(-5 - 3.26 * f, 83.8 - 3.2 * f, -12.5 - 5.42 * f)
      look(
        eye,
        eye.clone().add(V(-0.365 * reveal - 0.034 * f, 0.224 - 0.207 * reveal, -1)),
        44 + 18 * reveal - 4 * f,
      )
    }
    ashes.paint(t)
    gate.paint(dt, t)
    if (t >= 17.8) skip(g)
  }
  function update(g, dt) {
    t += dt
    lift(stage, t)
    bonfire(stage === 'top' || (stage === 'passage' && t > 8.34), t)
    if (['after', 'ascend', 'top'].includes(stage)) gate.paint(dt)
    caption -= dt
    if (caption <= 0) visible('caption', false)
    else $('caption').style.opacity = Math.min(1, caption * 3)
    if (stage === 'wake' && t >= 3.64 && t - dt < 3.64) sceneSound('bonfire')
    if (stage === 'wake') prologue(g, dt)
    else if (stage === 'passage') epilogue(g, dt)
    else if (stage === 'defeat') {
      $('shade').style.opacity = clamp(t * 0.85)
      if (t > 2.56) return 'respawn'
    } else if (stage === 'ascend') {
      // Wheels engage on the vertical and lateral legs of the ride.
      for (const mark of [0.82, 3.14, 5.65, 8.28]) if (t >= mark && t - dt < mark) sceneSound('hoist')
      if (t > 0.82 && t < 10.2 && Math.floor(t / 0.39) !== Math.floor((t - dt) / 0.39)) sceneSound('chain')
      let p = g.p,
        f = ease(t / 0.8),
        a = initialYaw
      let walkToCenter = Math.atan2(startPoint.x, startPoint.z - dock.z)
      p.yaw = a + Math.atan2(Math.sin(walkToCenter - a), Math.cos(walkToCenter - a)) * ease(t / 0.26)
      p.yaw +=
        Math.atan2(Math.sin(pi + 0.07 - p.yaw), Math.cos(pi + 0.07 - p.yaw)) * ease((t - 0.64) / 1.66)
      p.pos.copy(ridePosition(t)).addScaledVector(startPoint.clone().sub(dock), 1 - f)
      p.speed = t < 0.8 ? 0.5 : 0
      p.time = t
      player.root.position.copy(p.pos)
      player.root.rotation.y = p.yaw
      player.pose(p, t, dt)
      let rise = ease((t - 0.5) / 2),
        end = ease((t - 8.4) / 2.2)
      let { yaw, pitch } = rig.follow(dt, p.yaw, 0.46 * rise + 0.4 * end)
      let d = 4.85 + 3.38 * rise - 3.05 * end
      let aim = p.pos.clone().add(V(0, 1.42 - 0.14 * end, 0))
      let cam = V(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
      if (cam.x < -0.01 && p.pos.y > 20 && p.pos.y < 77)
        d = Math.min(d, Math.max(1.76, (p.pos.x + 8.26) / -cam.x))
      let eye = aim.clone().addScaledVector(cam, d)
      eye.y = Math.max(p.pos.y + 0.64, eye.y + 0.42 - 0.21 * end)
      aim.addScaledVector(cam.clone().setY(0), -1.92 * end)
      aim.y += 0.19 * end
      look(eye, aim, 55 + 8 * rise)
      if (t >= rideDuration) {
        enter(g, 'top')
        sceneSound('dock')
      }
    } else if (stage === 'intro' || stage === 'phase') playShot(g, dt)
    else if (roam(g, dt) === 'cross') return 'cross'
    ui(true)
  }
  return {
    hideLift: () => {
      gate.hide()
      ashes.restore()
      lift('title', 0)
      bonfire(false, 0)
      anchor.intensity = 0
    },
    spawn,
    enter,
    update,
    press,
    skip,
    ui,
    get exploring() {
      return !vista && ['road', 'after', 'top'].includes(stage)
    },
    get stage() {
      return stage
    },
    get time() {
      return t
    },
  }
}
