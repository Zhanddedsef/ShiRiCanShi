import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'msedge', headless: true })
try {
  const page = await browser.newPage({ offline: true, viewport: { width: 1280, height: 720 } })
  const errors = []
  page.on('pageerror', (e) => {
    console.log(e.message)
    errors.push(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      console.log(m.text().slice(0, 500))
      errors.push(m.text())
    }
  })
  await page.goto(pathToFileURL('test.html').href)
  await page.click('#start')
  await page.evaluate(() => {
    const a = inspectGame
    a.freeze()
    window.tickTo = (v) => {
      while (a.path.time + 0.0001 < v) a.draw(Math.min(0.075, v - a.path.time))
    }
    window.kingDead = () => {
      const g = a.game
      a.path.enter(g, 'intro')
      a.path.skip(g)
      g.b.pos.set(2, 0, 1)
      g.b.yaw = 2.31
      g.b.state = 'dead'
      g.b.duration = 2.15
      g.b.time = 2.25
      a.king.root.position.copy(g.b.pos)
      a.king.root.rotation.y = g.b.yaw
      a.king.pose(g.b, 1, 0.42)
      a.path.enter(g, 'passage')
    }
  })
  const frame = async (t, name) => {
    await page.evaluate((t) => tickTo(t), t)
    if (name) await page.screenshot({ path: '实机截图/' + name + '.jpg', quality: 93 })
    console.log(name, await page.textContent('#subtitle'))
  }
  await frame(1.72, '余火沉眠')
  await frame(3.98, '唤醒')
  await frame(6.25, '起身')
  await frame(9.67, '踏上旅程')
  await page.evaluate(() => {
    inspectGame.draw(0.5)
    inspectGame.draw(0.8)
  })
  assert.equal(await page.evaluate(() => inspectGame.path.stage), 'road')
  await page.evaluate(() => kingDead())
  await frame(0.55, '王陨')
  await frame(2.08, '余烬离身')
  await frame(3.36, '光点升空')
  await frame(5.76, '落日吸收')
  await frame(8.35, '落日辉光')
  await frame(9.47, '赤日光束')
  await frame(11.86, '时空隧道')
  await frame(15.63, '通道开启')
  await page.keyboard.press('Space')
  assert.equal(await page.evaluate(() => inspectGame.path.stage), 'after')
  await page.evaluate(() => {
    const a = inspectGame
    a.draw(0.06)
    a.returnTower(false)
    a.game.p.yaw = 0.646
    for (let j = 0; j < 65; j++) a.draw(0.06)
  })
  await page.keyboard.down('ArrowUp')
  await page.evaluate(() => {
    for (let j = 0; j < 8; j++) inspectGame.draw(0.06)
  })
  await page.keyboard.up('ArrowUp')
  await page.screenshot({ path: '实机截图/远眺隧道.jpg', quality: 93 })
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
