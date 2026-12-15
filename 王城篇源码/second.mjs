import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
export async function finishField(page, shot, watch = true) {
  const down = (key) => page.keyboard.down(key),
    up = (key) => page.keyboard.up(key),
    press = (key) => page.keyboard.press(key)
  const frames = (n) => page.evaluate((n) => stepFrames(n), n)
  const advance = (k) => page.evaluate((k) => advanceTo(() => inspectGame.path.stage === k), k)
  await advance('intro')
  if (watch) {
    await frames(104)
    await shot('葬军之主')
  } else await press('Space')
  await advance('battle')
  await frames(8)
  await page.waitForFunction(
    () => !legionTheme.paused && legionTheme.volume > 0 && legionTheme.currentTime > 0,
  )
  assert(await page.evaluate(() => kingTheme.paused))
  console.log('OK battlefield theme')
  await shot('千刃原')
  await down('KeyW')
  let stage2 = false,
    rescue = false
  for (let i = 0; i < 110; i++) {
    let k = await page.evaluate(() => {
      let a = inspectGame,
        g = a.game,
        { p, b } = g
      for (let j = 0; j < 170; j++) {
        if (a.path.stage !== 'battle') return a.path.stage
        if (g.ended) {
          advanceTo(() => a.path.stage !== 'battle')
          return a.path.stage
        }
        if (Math.cos(g.angle - p.yaw) < 0.985 && p.state === 'idle') return 'KeyC'
        if (p.state === 'idle') {
          if (b.state === 'broken' && g.dist <= g.executionRange) return 'KeyF'
          if (b.state === 'swing' && b.hitAt - b.time < 0.156 && !p.guard) return 'KeyK'
          if (b.state === 'stun' && b.duration - b.time > 0.74 && p.sp >= 31) return 'KeyE'
        }
        a.draw(0.04)
      }
      throw Error('bot stalled')
    })
    if (k === 'phase') {
      assert(!stage2)
      stage2 = true
      await up('KeyW')
      assert.equal(await page.evaluate(() => inspectGame.game.b.hp), 0)
      if (watch) {
        await frames(85)
        await shot('龙骨苏醒')
        await frames(34)
        await shot('噬日黑龙')
      } else await press('Enter')
      await advance('battle')
      await frames(11)
      assert.equal(await page.evaluate(() => inspectGame.game.b.hp), 1720)
      await shot('黑龙之战')
      await down('KeyW')
      continue
    }
    if (k === 'charge') {
      assert(stage2 && !rescue)
      await up('KeyW')
      await frames(53)
      assert.equal(await page.evaluate(() => inspectGame.path.stage), 'charge')
      assert.equal(await page.textContent('#subtitle'), '')
      await shot('黑龙蓄焰')
      await advance('breath')
      await frames(2)
      assert((await page.textContent('#subtitle')).includes('举盾'))
      console.log('OK wind-up before legion')
      continue
    }
    if (k === 'breath') {
      assert(stage2 && !rescue)
      rescue = true
      await up('KeyW')
      const hp = await page.evaluate(() => inspectGame.game.p.hp)
      const before = await page.evaluate(() => inspectGame.game.p.pos.toArray())
      await frames(44)
      await shot('亡魂举盾')
      await advance('battle')
      assert.deepEqual(await page.evaluate(() => inspectGame.game.p.pos.toArray()), before)
      await frames(9)
      assert(!(await page.evaluate(() => inspectGame.game.fire.covers(inspectGame.game.p.pos))))
      await shot('寻找盾墙')
      await down('KeyD')
      await down('KeyW')
      await frames(22)
      await up('KeyW')
      await up('KeyD')
      assert(await page.evaluate(() => inspectGame.game.fire.covers(inspectGame.game.p.pos)))
      await frames(57)
      await shot('龙焰')
      await page.evaluate(() => advanceTo(() => !inspectGame.game.fire))
      assert.equal(await page.evaluate(() => inspectGame.game.p.hp), hp)
      assert(await page.evaluate(() => inspectGame.game.stats.rescued))
      await press('KeyC')
      await down('KeyW')
      continue
    }
    if (k === 'thanks') break
    assert.notEqual(k, 'defeat')
    await press(k)
    await frames(2)
  }
  assert(stage2 && rescue)
  await up('KeyW')
  await advance('thanks')
  await frames(92)
  await shot('亡魂致谢')
  await advance('dawn')
  await frames(12)
  await shot('天光复归')
  await press('KeyJ')
  await frames(5)
  assert.equal(await page.evaluate(() => inspectGame.game.p.state), 'strike')
  await frames(11)
  await down('KeyK')
  await frames(8)
  assert(await page.evaluate(() => inspectGame.game.p.guard))
  await up('KeyK')
  await press('Space')
  await frames(4)
  assert.equal(await page.evaluate(() => inspectGame.game.p.state), 'roll')
  await frames(13)
  console.log('OK free actions after dawn')
  assert.equal(await page.evaluate(() => inspectGame.path.dawn), 1)
  console.log(
    'OK second boss + dragon + one rescue + ending',
    await page.evaluate(() => inspectGame.game.stats),
  )
  await press('KeyF')
  await frames(3)
  await advance('top')
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const browser = await chromium.launch({ channel: 'msedge', headless: true })
  try {
    let page = await browser.newPage({ viewport: { width: 1440, height: 810 } })
    const errors = []
    page.on('pageerror', (e) => {
      errors.push(e.message)
      console.error(e)
    })
    page.on('console', (m) => {
      if (m.type() === 'error') {
        console.error(m.text().slice(0, 450))
        errors.push(m.text())
      }
    })
    await page.goto(pathToFileURL('test.html').href)
    await page.waitForFunction(() => window.inspectGame?.info().calls > 0)
    await page.click('#start')
    await page.evaluate(() => {
      let a = inspectGame
      a.freeze()
      a.path.skip(a.game)
      a.returnTower(false)
      window.stepFrames = (n) => {
        for (let i = 0; i < n; i++) a.draw(0.05)
      }
      window.advanceTo = (fn) => {
        for (let i = 0; i < 620; i++) {
          if (fn()) return
          a.draw(0.05)
        }
        throw Error('failed stage ' + a.path.stage)
      }
      stepFrames(20)
    })
    let shot = (n) => page.screenshot({ path: '实机截图/' + n + '.jpg', quality: 94 })
    await page.keyboard.press('KeyF')
    await page.evaluate(() => stepFrames(17))
    await shot('塔顶篝火')
    await page.keyboard.down('KeyW')
    await page.evaluate(() => advanceTo(() => inspectGame.path.stage === 'intro'))
    await page.keyboard.up('KeyW')
    await finishField(page, shot, true)
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
}
