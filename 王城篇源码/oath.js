import * as T from 'three'
import { V, pi, group, glow } from './art'
import { rally, duration } from './inferno'
import { dragon } from './dragon'
import { marshalSize } from './reaper'
import { warrior } from './warrior'
import { barrow, legion } from './barrow'
import { sceneSound, cutScene } from './sound'
import { effects } from './effects'
const $ = (id) => document.getElementById(id),
  ease = T.MathUtils.smoothstep
export function oath(scene, camera, player, keys, rig) {
  const root = group(scene),
    field = barrow(root),
    marshal = warrior(root, 'marshal'),
    wyrm = dragon(root)
  const emberCloud = group(root)
  const embers = Array.from({ length: 94 }, (_, i) =>
    glow(emberCloud, i % 4 ? 0xff7022 : 0xffdf93, 0, 0, 0, 0.1, 0),
  )
  const ghosts = legion(root, player),
    fx = effects(root, player, marshal),
    flare = glow(root, 0xff7125, 0, 1.62, 0, 8)
  const light = new T.PointLight(0xff7931, 0, 13)
  root.add(light)
  let stage = 'intro',
    t = 0,
    dawn = 0,
    age = 0,
    shot = -1,
    vanish = false
  const durations = { intro: 10.03, phase: 8.3, charge: 2.98, breath: rally, thanks: 12.8 }
  function ui(playing) {
    const film = stage in durations
    $('hud').hidden = !playing || stage !== 'battle'
    $('letter').hidden = !playing || !film
    $('skip').hidden = !playing || !['intro', 'phase'].includes(stage)
    $('tools').hidden = !playing || film || stage === 'defeat'
    $('quest').hidden = !playing || stage !== 'dawn'
    $('caption').hidden = !playing || stage !== 'defeat'
    if (!playing) $('shade').style.opacity = 0
    if (stage === 'dawn')
      $('quest').innerHTML =
        '长夜已尽<small>W/S 进退　·　A/D 横移　·　鼠标转身　·　Ctrl 环顾　·　F 返回塔顶</small>'
  }
  function look(eye, at, fov = 48) {
    camera.position.copy(eye)
    camera.lookAt(at)
    camera.fov = fov
    camera.updateProjectionMatrix()
  }
  function enter(g, k) {
    cutScene()
    rig.clear()
    stage = k
    t = 0
    shot = -1
    emberCloud.visible = false
    vanish = false
    keys.clear()
    g.release()
    $('shade').style.opacity = 0
    if (k === 'intro') {
      root.visible = true
      dawn = 0
      marshal.root.scale.setScalar(marshalSize)
      player.root.visible = true
      $('shade').style.opacity = 1
      sceneSound('crossing')
    }
    if (k === 'dawn') g.resetActions()
    if (k === 'phase') sceneSound('fracture')
    if (k === 'charge') sceneSound('inhale')
    if (k === 'thanks') {
      sceneSound('farewell')
      fx.burst(V(0, 0.86, 0), 0xffc680, 170, 1.43, true)
    }
    if (k === 'defeat') {
      $('caption').innerHTML = '誓 约 已 断<small>塔顶的余火仍在燃烧</small>'
      $('caption').style.color = '#d46145'
      $('caption').style.opacity = 1
    }
    ui(true)
  }
  function skip(g) {
    if (!['intro', 'phase'].includes(stage)) return
    if (stage === 'phase') {
      g.b.pos.set(0, 0, 0)
      g.p.pos.set(0, 0, 9)
      g.resume()
    }
    g.b.yaw = pi
    g.p.yaw = 0
    enter(g, 'battle')
    rig.reset()
    player.root.visible = true
    marshal.root.visible = g.phase === 1
    wyrm.root.visible = g.phase === 2
    wyrm.root.scale.setScalar(1)
    flare.visible = false
    light.intensity = 0
  }
  function press(g, key) {
    if (stage === 'dawn' && key === 'KeyF') return 'tower'
    return stage !== 'battle'
  }
  function pose(o, a, dt) {
    o.root.position.copy(a.pos)
    o.root.rotation.y = a.yaw
    o.pose(a, age, dt)
  }
  function battle(g, dt) {
    marshal.root.visible = g.phase === 1
    wyrm.root.visible = g.phase === 2
    pose(
      g.phase === 1 ? marshal : wyrm,
      g.fire
        ? {
            ...g.b,
            time:
              rally +
              0.38 * Math.sin(g.fire.elapsed * 2.3) +
              1.75 * ease(g.fire.elapsed, duration - 0.52, duration),
          }
        : g.b,
      dt,
    )
    ghosts(g.fire ? 'breath' : '', rally + (g.fire?.elapsed || 0), wyrm, player, g.fire)
    if (g.phase === 1) marshal.ignite(age, 0.24)
  }
  function frame(dt) {
    age += dt
    field(age, dawn)
    if (stage !== 'battle' && stage !== 'breath' && stage !== 'thanks') ghosts('', 0, wyrm, player)
  }
  function subtitle(i, text) {
    if (shot === i) return
    shot = i
    $('subtitle').textContent = text
  }
  function update(g, dt) {
    t += dt
    const p = g.p,
      b = g.b,
      d = durations[stage]
    // Follow the reveal, blade, transformation and apparition poses, even when a frame is skipped.
    const cue = (time, name) => {
      if (t >= time && t - dt < time) sceneSound(name)
    }
    if (stage === 'intro') {
      cue(2.52, 'shroud')
      cue(4.11, 'reaperBlade')
    }
    if (stage === 'phase') {
      cue(2.33, 'tear')
      cue(5.27, 'roar')
    }
    if (stage === 'breath') {
      cue(0.37, 'specters')
      cue(1.83, 'shieldWall')
      cue(2.05, 'jet')
    }
    if (stage === 'thanks') {
      cue(2.86, 'bow')
      cue(6.9, 'dawn')
    }
    if (stage === 'defeat') {
      $('shade').style.opacity = ease(t, 0.4, 2.34)
      if (t > 2.6) return 'tower'
      return
    }
    if (stage === 'dawn') {
      p.yaw += rig.steer(dt)
      g.explore(dt, keys, 0.94)
      p.pos.clampLength(0, 14.5)
      pose(player, p, dt)
      let { yaw, pitch } = rig.follow(dt, p.yaw)
      look(
        p.pos
          .clone()
          .add(
            V(
              4.81 * Math.sin(yaw) * Math.cos(pitch),
              Math.max(0.64, 1.91 + 4.81 * Math.sin(pitch)),
              4.81 * Math.cos(yaw) * Math.cos(pitch),
            ),
          ),
        p.pos.clone().add(V(0, 1.74, 0)),
        57,
      )
      return
    }
    $('shade').style.opacity = stage === 'intro' ? 1 - ease(t, 0, 0.89) : 0
    const act = (state, time = t, duration = d) => ({
      state,
      time,
      duration,
      speed: 0,
      side: 1,
      pos: V(),
      yaw: pi,
    })
    let hero = { ...act('idle'), pos: p.pos, yaw: p.yaw }
    flare.visible = false
    light.intensity = 0
    if (stage === 'intro') {
      marshal.root.visible = true
      wyrm.root.visible = false
      player.root.visible = t < 2.52 || t > 7.6
      let f = ease(t, 0, 2.52)
      if (t < 2.52) {
        subtitle(0, '第二章　·　千刃原')
        look(V(-8 + 6 * f, 3.61 - 2 * f, 18 - 4 * f), V(0, 1.95, 2), 53)
      } else if (t < 7.6) {
        subtitle(1, '「他们守了这片土地一千年。你也想留下？」')
        let u = ease(t, 2.52, 7.6)
        look(V(-3.7 + 5.14 * u, 1.52 + 2.63 * u, 6.19 - 3.26 * u), V(0, 2.96 + 1.48 * u, 0), 43)
      } else {
        subtitle(2, '葬军之主　·　维萨恩')
        let u = ease(t, 7.6, d)
        look(V(5.3 - u * 3.3, 1.79, 7.82 + 9.4 * u), V(0, 2.71, 1.08 + 3 * u), 54)
      }
      pose(marshal, t < 3.91 ? act('kneel', t, 3.91) : act('salute', t - 3.91, 6.12), dt)
      marshal.ignite(age, 0.27)
      if (t >= d) skip(g)
    } else if (stage === 'phase') {
      player.root.visible = false
      let f = ease(t, 1.72, 4.87),
        burst = ease(t, 1.29, 2.86) * (1 - ease(t, 2.9, 4.05))
      marshal.root.visible = t < 3.19
      wyrm.root.visible = t > 1.71
      marshal.root.scale.setScalar(marshalSize * (1 - ease(t, 2.38, 3.27) * 0.95))
      wyrm.root.scale.set(0.11 + 0.89 * f, 0.19 + 0.81 * ease(t, 2.09, 4.18), 0.14 + 0.86 * f)
      flare.visible = true
      flare.material.opacity = burst * 2.77
      light.position.set(0, 2, 1)
      light.intensity = 55 * burst
      if (t < 2.46) {
        $('shade').style.opacity = 1 - ease(t, 0, 0.2)
        subtitle(0, '「这副躯壳……终于碎了。」')
        look(V(1.52 + t * 0.61, 3.91 - t * 0.64, 4.91), V(0, 3.54, 0), 44)
      } else if (t < 5.27) {
        subtitle(1, '黑袍裂开，龙翼遮蔽了赤日。')
        if (!vanish && t >= 2.72) {
          vanish = true
          fx.burst(V(0, 2.17, 0), 0xff4017, 230, 1.89, true)
          sceneSound('unfurl')
        }
        look(V(-3.3 - f * 3.53, 1.35 + 0.81 * f, 5 + f * 6.1), V(0, 2.12, 0), 50)
      } else {
        subtitle(2, '噬日黑龙　·　维萨恩')
        let q = ease(t, 5.27, d)
        look(V(3.54 - q * 2.12, 3.38 - q * 0.18, 5.83 + q * 8.21), V(0, 3.51 - q * 1.38, 2.4), 51)
      }
      pose(marshal, act('awaken', t, 3.6), dt)
      pose(wyrm, act('birth', Math.max(0, t - 2.01), 6.29), dt)
      if (t >= d) skip(g)
    } else if (stage === 'charge') {
      const q = g.fire.local
      player.root.visible = false
      subtitle(0, '')
      const rise = ease(t, 0.32, 2.46),
        pull = ease(t, 0, d),
        heat = ease(t, 0.5, 2.81)
      pose(wyrm, { ...b, state: 'breath', time: (1.78 * t) / d, duration: rally }, dt)
      const mouth = wyrm.mouth.getWorldPosition(V())
      emberCloud.visible = true
      emberCloud.position.copy(mouth)
      light.position.copy(mouth)
      light.intensity = heat * (36 + 9 * Math.sin(t * 19))
      for (let i = 0; i < embers.length; i++) {
        const o = embers[i],
          life = (i * 0.618 + t * 0.91) % 1
        const a = i * 2.4 + life * 2.52,
          r = (1 - life) ** 1.38 * (1.6 + (i % 6) * 0.53)
        o.position.set(r * Math.cos(a), r * Math.sin(a), r * Math.sin(i * 54))
        o.material.opacity = heat * 2.25 * Math.sin(pi * life)
        o.scale.setScalar(0.081 + 0.12 * (1 - life))
      }
      look(
        q(-6.56 + pull * 5.14, 1.23 + rise * 1.31, 1.87 - pull * 3.02),
        q(0, 2.38 + rise * 1.59, -6.17),
        54 - 8 * pull,
      )
      if (t >= d) {
        enter(g, 'breath')
        return
      }
    } else if (stage === 'breath') {
      const q = g.fire.local
      player.root.visible = false
      pose(wyrm, { ...b, state: 'breath', time: 1.78 + 1.67 * ease(t, 1.72, 2.98), duration: rally }, dt)
      subtitle(0, '「列阵！举盾！快到我们身后！」')
      const pan = ease(t, 0, rally)
      if (t < 2.37) look(q(4.24 - 3.02 * pan, 0.82 + 0.81 * pan, -3.12 - 0.62 * pan), q(0, 1.06, -0.16), 52)
      else
        look(q(-5.45 + pan * 4, 1.35 + pan * 1.95, 2.66 + pan * 4.74), q(0.22, 1.05 + pan * 0.95, -0.9), 57)
    } else if (stage === 'thanks') {
      dawn = ease(t, 3.6, 11.78)
      p.pos.set(0, 0, 5)
      p.yaw = 0
      hero.yaw = 0
      wyrm.root.visible = false
      if (t < 3.04) {
        subtitle(0, '「最后一道军令……终于结束了。」')
        look(V(3.19, 2.15, 7.76), V(0, 1.08, 1.37), 54)
      } else if (t < 6.78) {
        subtitle(1, '「多谢你，旅人。我们可以回家了。」')
        look(V(-1.46 + t * 0.16, 1.76, 5.85), V(1.18, 1.31, 0.27), 53)
      } else {
        subtitle(2, t < 10.99 ? '长夜将尽，千魂归乡。' : '余火终熄')
        let f = ease(t, 6.78, 12.8)
        look(V(1.42 - 1.42 * f, 1.07, 10 + f * 2), V(0, 2.42 + f * 1.5, 0), 59)
        if (t > 10.99) $('subtitle').textContent = '终章　·　天光复归'
      }
      if (t >= d) {
        dawn = 1
        enter(g, 'dawn')
        rig.reset()
      }
    }
    pose(player, hero, dt)
    ghosts(stage, t, wyrm, player, g.fire)
    if (stage === 'breath' && t >= d) {
      player.root.visible = true
      g.resume()
      enter(g, 'battle')
      rig.reset(p.yaw)
    }
    ui(true)
  }
  return {
    ui,
    enter,
    skip,
    press,
    frame,
    battle,
    update,
    fx,
    root,
    wyrm,
    marshal,
    hideLift: () => {
      root.visible = false
    },
    get exploring() {
      return stage === 'dawn'
    },
    get stage() {
      return stage
    },
    get dawn() {
      return dawn
    },
    get time() {
      return t
    },
  }
}
