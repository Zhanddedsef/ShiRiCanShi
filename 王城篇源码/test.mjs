import { finishField } from './second.mjs'
import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'msedge', headless: true })
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 810 } })
  const page = await context.newPage(),
    errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url())
  })
  let shot = (n) => page.screenshot({ path: '实机截图/' + n + '.jpg', quality: 94 })
  await page.addInitScript(() => {
    window.effectsCount = 0
    const original = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      window.effectsCount++
      return original.apply(this, args)
    }
  })
  await page.goto(pathToFileURL('test.html').href)
  await page.waitForFunction(() => window.inspectGame?.info().calls > 0)
  await page.click('#help')
  await page.click('#resume')
  await page.click('#start')
  await page.waitForTimeout(350)
  assert(await page.evaluate(() => !score.paused && score.currentTime > 0))
  assert(await page.isVisible('#skip'))
  await page.keyboard.press('KeyP')
  let t = await page.evaluate(() => inspectGame.path.time)
  await page.waitForTimeout(100)
  assert.equal(await page.evaluate(() => inspectGame.path.time), t)
  await page.click('#resume')

  await page.evaluate(() => {
    let a = inspectGame
    a.freeze()
    window.stepFrames = (n, dt = 0.05) => {
      for (let i = 0; i < n; i++) a.draw(dt)
    }
    window.advanceTo = (fn) => {
      for (let i = 0; i < 1500; i++) {
        if (fn()) return
        a.draw(0.05)
      }
      throw Error('condition timeout')
    }
  })
  const advance = async (name) => page.evaluate((n) => advanceTo(() => inspectGame.path.stage === n), name)
  const frames = (n, dt = 0.05) => page.evaluate(([n, dt]) => stepFrames(n, dt), [n, dt])
  assert.equal(await page.evaluate(() => inspectGame.path.stage), 'wake')
  await page.evaluate(() => advanceTo(() => inspectGame.path.time > 1.75))
  assert((await page.textContent('#subtitle')).includes('快醒醒'))
  await advance('road')
  await frames(2)
  assert(await page.isVisible('#quest'))
  console.log('OK wake-up film, pause and control handoff')
  const angle = () =>
    page.evaluate(() => {
      let { camera, game } = inspectGame
      const d = camera.position.clone().sub(game.p.pos)
      const a = Math.atan2(d.x, d.z) - game.p.yaw
      return [game.p.yaw, Math.atan2(Math.sin(a), Math.cos(a))]
    })
  await page.keyboard.down('KeyD')
  await frames(13)
  await page.keyboard.up('KeyD')
  await frames(6)
  let [yaw, offset] = await angle()
  assert(Math.abs(yaw) < 0.001 && Math.abs(offset) < 0.02)
  assert(await page.evaluate(() => inspectGame.game.p.pos.x > 2))
  await page.keyboard.down('KeyA')
  await frames(13)
  await page.keyboard.up('KeyA')
  await frames(6)
  assert(
    await page.evaluate(
      () => Math.abs(inspectGame.game.p.pos.x) < 0.08 && Math.abs(inspectGame.game.p.yaw) < 0.001,
    ),
  )
  await page.mouse.move(420, 380)
  await frames(7)
  const beforeMouse = (await angle())[0]
  await page.mouse.move(800, 380, { steps: 6 })
  await frames(7)
  ;[yaw, offset] = await angle()
  assert(yaw < beforeMouse - 1.4 && Math.abs(offset) < 0.02, 'mouse yaw ' + yaw + ' from ' + beforeMouse)
  await page.keyboard.down('Control')
  await page.keyboard.down('ArrowLeft')
  await frames(15)
  await page.keyboard.up('ArrowLeft')
  let [still, look] = await angle()
  assert(Math.abs(still - yaw) < 0.001 && look > 1.5)
  await page.keyboard.up('Control')
  await frames(15)
  assert(Math.abs((await angle())[1]) < 0.02)
  await page.keyboard.press('KeyC')
  console.log('OK right turn, Ctrl free look, heading return')
  const actionTest = async (name, mouse = false) => {
    const before = await page.evaluate(() => [inspectGame.game.b.hp, inspectGame.game.stats.time])
    if (mouse) await page.mouse.down()
    else await page.keyboard.press('KeyJ')
    await frames(6)
    if (mouse) await page.mouse.up()
    assert(
      await page.evaluate(() => inspectGame.game.p.state === 'strike' && inspectGame.game.p.sp <= 83.01),
    )
    if (mouse) await shot('篝庭挥剑')
    await frames(9)
    await page.keyboard.press('KeyE')
    await frames(8)
    assert.equal(await page.evaluate(() => inspectGame.game.p.state), 'heavy')
    await frames(18)
    if (mouse) await page.mouse.down({ button: 'right' })
    else await page.keyboard.down('KeyK')
    await frames(8)
    assert(await page.evaluate(() => inspectGame.game.p.guard))
    if (mouse) await page.mouse.up({ button: 'right' })
    else await page.keyboard.up('KeyK')
    await frames(5)
    assert(!(await page.evaluate(() => inspectGame.game.p.guard)))
    await page.keyboard.press('Space')
    await frames(5)
    assert.equal(await page.evaluate(() => inspectGame.game.p.state), 'roll')
    await frames(11)
    assert.deepEqual(
      await page.evaluate(() => [inspectGame.game.b.hp, inspectGame.game.stats.time]),
      before,
    )
    console.log('OK normal + heavy, shield, roll in ' + name)
  }
  await actionTest('road', true)
  const go = async (roll = false) => {
    await page.keyboard.down('KeyW')
    await page.keyboard.down('Shift')
    await frames(133)
    await shot('千柱王宫')
    if (roll) {
      await page.evaluate(() => advanceTo(() => inspectGame.game.p.pos.z <= 23.9))
      await page.keyboard.press('Space')
    }
    await advance('intro')
    assert.equal(await page.evaluate(() => inspectGame.game.p.state), 'idle')
    await page.keyboard.up('KeyW')
    await page.keyboard.up('Shift')
  }
  await go(true)
  await frames(process.env.WATCH_CG === '1' ? 0 : 92)
  if (process.env.WATCH_CG !== '1') await shot('王座前')
  await page.keyboard.press('Space')
  await frames(3)
  assert(await page.isVisible('#hud'))
  await page.mouse.move(620, 342)
  await page.keyboard.down('ControlRight')
  await page.mouse.move(960, 342, { steps: 6 })
  await frames(2)
  assert((await angle())[1] < -1.2)
  await page.keyboard.up('ControlRight')
  await frames(10)
  assert(Math.abs((await angle())[1]) < 0.34)
  console.log('OK combat Ctrl + mouse and release')
  await frames(7)
  const initial = await page.evaluate(() => [
    inspectGame.game.p.yaw,
    ...inspectGame.camera.quaternion.toArray(),
  ])
  await page.keyboard.down('KeyD')
  await frames(6)
  await page.keyboard.up('KeyD')
  const shifted = await page.evaluate(() => [
    inspectGame.game.p.yaw,
    ...inspectGame.camera.quaternion.toArray(),
  ])
  assert(initial.every((n, i) => Math.abs(shifted[i] - n) < 0.002))
  await page.keyboard.press('KeyC')
  await frames(2)
  console.log('OK combat strafe keeps character and camera heading')
  await page.mouse.move(766, 342)
  await page.mouse.down({ button: 'right' })
  await frames(3)
  assert(await page.evaluate(() => inspectGame.game.p.guard))
  await page.mouse.up({ button: 'right' })
  await page.mouse.click(766, 342)
  await frames(2)
  assert(await page.evaluate(() => inspectGame.game.p.state === 'strike'))
  await advance('defeat')
  await frames(19)
  await shot('誓约已断')
  await advance('road')
  await frames(4)
  assert(
    await page.evaluate(
      () =>
        inspectGame.game.p.pos.z === 124 &&
        inspectGame.game.p.hp === 100 &&
        inspectGame.game.stats.flasks === 4,
    ),
  )
  console.log('OK camp → palace → skip intro → defeat → automatic respawn')
  await go()
  await advance('battle')
  await frames(5)
  await page.waitForFunction(() => !kingTheme.paused && kingTheme.volume > 0 && kingTheme.currentTime > 0)
  assert(await page.evaluate(() => legionTheme.paused && effectsCount > 12))
  console.log('OK king theme and Web Audio effects')
  await shot('对决')
  await page.keyboard.down('KeyW')

  for (let j = 0; j < 80; j++) {
    let action = await page.evaluate(() => {
      let a = inspectGame,
        g = a.game,
        { p, b } = g
      for (let i = 0; i < 200; i++) {
        if (a.path.stage === 'phase') {
          advanceTo(() => a.path.time > 3.6)
          return 'film'
        }
        if (g.ended) {
          advanceTo(() => g.ready)
          return g.ended
        }
        if (g.phase === 2 && !window.phaseShot && g.waves[0]?.radius > 3.9) {
          window.phaseShot = true
          return 'phase'
        }
        if (p.state === 'idle') {
          if (b.state === 'broken' && g.dist <= 3.32) return 'KeyF'
          if (b.state === 'swing' && b.hitAt - b.time < 0.157 && !p.guard) return 'KeyK'
          if (b.state === 'stun' && b.duration - b.time > 0.75 && g.dist < 3.39 && p.sp >= 31) return 'KeyE'
          if (g.waves.some((w) => !w.used && w.origin.distanceTo(p.pos) - w.radius < 1.19)) return 'Space'
        }
        a.draw(0.043)
      }
      throw Error('action timeout')
    })
    if (action === 'film') {
      await shot('燃冕')
      if (process.env.WATCH_CG === '1') {
        await advance('battle')
        console.log('OK full transition')
      } else {
        await page.keyboard.press('Space')
      }
      await frames(2)
      await page.keyboard.up('KeyW')
      await page.keyboard.down('KeyW')
      continue
    }
    if (action === 'phase') {
      await shot('第二阶段')
      await page.evaluate(() => stepFrames(2))
      continue
    }
    if (action === 'win' || action === 'loss') break
    await page.keyboard.press(action)
    await page.evaluate(() => stepFrames(3, 0.031))
  }
  console.log(await page.evaluate(() => inspectGame.game.stats))
  await page.keyboard.up('KeyW')
  assert.equal(await page.evaluate(() => inspectGame.path.stage), 'passage')
  if (process.env.WATCH_CG === '1') {
    await frames(42)
    assert(await page.evaluate(() => inspectGame.scene.getObjectByName('KingsEmbers').visible))
    await page.evaluate(() => advanceTo(() => inspectGame.path.time > 11.87))
    assert((await page.textContent('#subtitle')).includes('远古战场'))
    await page.evaluate(() => advanceTo(() => inspectGame.path.time > 15.2))
    assert((await page.textContent('#subtitle')).includes('余烬'))
  } else await page.keyboard.press('Enter')
  await advance('after')
  assert(
    await page.evaluate(
      () =>
        inspectGame.scene.getObjectByName('PassageToBarrow').visible &&
        inspectGame.player.root.visible &&
        !inspectGame.king.root.visible &&
        !inspectGame.scene.getObjectByName('KingsEmbers').visible,
    ),
  )
  console.log('OK king dissolve, rift and lift access')
  await frames(12)
  await shot('灰烬王陨落')
  await actionTest('after')
  await page.keyboard.press('KeyC')
  await page.keyboard.down('KeyW')
  await page.evaluate(() =>
    advanceTo(() => inspectGame.game.p.pos.distanceTo({ x: 0, y: 0, z: -12.65 }) < 1.9),
  )
  await page.keyboard.up('KeyW')
  await page.keyboard.press('KeyF')
  await advance('ascend')
  for (let i = 0; i < 10; i++) {
    await frames(20)
    let error = await page.evaluate(() =>
      inspectGame.scene.getObjectByName('RoyalLift').position.distanceTo(inspectGame.game.p.pos),
    )
    assert(error < 0.001)
    if (i === 6) await shot('升降台')
  }
  await advance('top')
  await frames(72)
  await shot('塔顶')
  const vertical = () =>
    page.evaluate(() => inspectGame.camera.getWorldDirection(inspectGame.game.p.pos.clone()).y)
  await page.mouse.move(760, 708)
  await frames(2)
  await page.keyboard.press('KeyC')
  await page.mouse.move(760, 12, { steps: 8 })
  await frames(2)
  assert((await vertical()) > 0.998, 'mouse can look directly overhead')
  await page.keyboard.down('ArrowDown')
  await frames(14)
  await page.keyboard.up('ArrowDown')
  await shot('王城仰望')
  await page.keyboard.down('ArrowDown')
  await frames(30)
  await page.keyboard.up('ArrowDown')
  assert((await vertical()) < -0.998)
  console.log('OK full summit pitch')
  await page.keyboard.press('KeyC')
  await actionTest('top')
  assert.equal(await page.evaluate(() => inspectGame.game.p.pos.y), 78)
  await page.keyboard.press('KeyC')
  await page.keyboard.down('ArrowLeft')
  await frames(26)
  await page.keyboard.up('ArrowLeft')
  await frames(15)
  await shot('古战场')
  await page.keyboard.down('Control')
  await page.keyboard.down('ArrowDown')
  await frames(5)
  await page.keyboard.up('ArrowDown')
  await shot('北境遗迹')
  await page.keyboard.up('Control')
  await frames(12)
  await page.keyboard.press('KeyV')
  await frames(3)
  await shot('全景')
  await page.keyboard.down('ArrowUp')
  await frames(35)
  await page.keyboard.up('ArrowUp')
  assert((await vertical()) > 0.998)
  await page.keyboard.press('KeyC')
  await page.keyboard.press('KeyV')
  await page.keyboard.press('KeyF')
  await frames(14)
  await shot('塔顶篝火')
  await page.keyboard.down('KeyW')
  await advance('intro')
  await page.keyboard.up('KeyW')
  await page.keyboard.press('Space')
  await advance('defeat')
  await advance('top')
  await frames(4)
  assert(await page.evaluate(() => !inspectGame.game.ancient && inspectGame.game.p.hp === 100))
  console.log('OK victory, lift, summit, panorama, bonfire, battlefield defeat and checkpoint')
  await page.keyboard.press('KeyF')
  await finishField(page, shot, process.env.WATCH_CG === '1')
  await page.keyboard.press('KeyP')
  await page.click('#exit')
  assert(await page.isVisible('#resumeTower'))
  await page.click('#resumeTower')
  await frames(2)
  assert.equal(await page.evaluate(() => inspectGame.path.stage), 'top')
  console.log('OK checkpoint from menu')
  await page.goto(pathToFileURL(process.argv[2] || '../蚀日残誓·王城篇.html').href)
  await page.waitForTimeout(650)
  await shot('封面')
  await page.click('#start')
  await page.waitForTimeout(380)
  assert(await page.isVisible('#skip'))
  await page.keyboard.press('Space')
  await page.waitForSelector('#quest', { state: 'visible' })
  assert(await page.isVisible('#quest'))
  await shot('篝火')
  await page.keyboard.down('KeyD')
  await page.waitForTimeout(440)
  await page.keyboard.up('KeyD')
  await page.keyboard.down('Control')
  await page.mouse.move(604, 232, { steps: 4 })
  await page.keyboard.up('Control')
  await page.keyboard.press('KeyC')
  assert(await page.isVisible('#quest'))
  await page.keyboard.press('KeyP')
  assert(await page.isVisible('#menu'))
  let widths = []
  for (let i = 0; i < 3; i++) {
    await page.click('#detail')
    widths.push(await page.evaluate(() => document.querySelector('#view').width))
  }
  assert(widths[0] > widths[2] && widths[2] > widths[1])
  await page.click('#exit')
  assert(await page.isVisible('#title'))
  assert.equal(await page.evaluate(() => typeof window.inspectGame), 'undefined')
  // Exercise the production file in a fresh tab with the checkpoint earned in this test context.
  const checkpoint = await page.evaluate(() => localStorage.getItem('eclipse-summit'))
  assert.equal(checkpoint, '1')
  const releaseUrl = page.url()
  await page.close()
  const reopened = await context.newPage()
  reopened.on('pageerror', (e) => errors.push(e.message))
  reopened.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url())
  })
  await reopened.goto(releaseUrl)
  await reopened.click('#resumeTower', { timeout: 12000 })
  await reopened.waitForFunction(() => document.querySelector('#quest').textContent.includes('天穹塔顶'))
  await reopened.keyboard.press('KeyF')
  await reopened.waitForTimeout(690)
  await reopened.keyboard.down('KeyW')
  await reopened.waitForSelector('#skip', { state: 'visible', timeout: 24000 })
  await reopened.keyboard.up('KeyW')
  await reopened.keyboard.press('Space')
  await reopened.waitForFunction(() => document.querySelector('#bossName').textContent.includes('维萨恩'))
  console.log('OK reopened release from checkpoint → bonfire → battlefield')
  assert.deepEqual(errors, [])
  console.log('OK release file runs without network or browser errors')
} finally {
  await browser.close()
}
