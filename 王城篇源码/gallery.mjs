import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
const browser = await chromium.launch({ channel: 'msedge', headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  page.on('console', (m) => console.log(m.text().slice(0, 320)))
  page.on('pageerror', (e) => console.log(e.message.slice(0, 260)))
  await page.goto(pathToFileURL('test.html').href)
  await page.waitForFunction(() => window.inspectGame?.info().calls > 0)
  await page.waitForTimeout(880)
  let shot = async (name, s = '') => {
    console.log(
      name,
      await page.evaluate((s) => {
        let a = inspectGame,
          g = a.game,
          p = g?.p,
          b = g?.b,
          h = a.path,
          n = (t) => {
            for (let i = 0; i < Math.round(t / 0.05); i++) a.draw(0.05)
          }
        eval(s)
        return [h.stage, h.time, a.info().triangles, p?.pos.toArray()]
      }, s),
    )
    await page.screenshot({ path: name + '.jpg', quality: 90 })
  }
  await shot('cover')
  await page.click('#start')
  await page.evaluate(() => inspectGame.freeze())
  await page.keyboard.press('Space')
  await shot('camp', 'n(.5)')
  await page.keyboard.down('KeyW')
  await page.keyboard.down('Shift')
  await shot('palace', 'n(4.7)')
  await shot('gate', 'n(7.32)')
  await shot('intro', 'n(3)')
  await page.keyboard.up('KeyW')
  await page.keyboard.up('Shift')
  await shot('king', 'n(3.3)')
  await shot('battle', 'n(4.95)')
  await shot('phase', 'h.enter(g,"phase");n(1.2)')
  await shot('tower', 'h.enter(g,"after");h.enter(g,"top");n(3.5)')
  await page.keyboard.press('KeyV')
  await shot('vista', 'n(.1)')
} finally {
  await browser.close()
}
