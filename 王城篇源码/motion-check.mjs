import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'msedge', headless: true })
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(() => {
    window.sounds = 0
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (when, ...args) {
      if (when <= this.context.currentTime + 0.001) window.sounds++
      return start.call(this, when, ...args)
    }
  })
  await page.goto(pathToFileURL('test.html').href)
  await page.waitForFunction(() => window.inspectGame?.info().calls > 0)
  await page.click('#start')
  await page.evaluate(() => {
    const a = (window.a = inspectGame)
    a.freeze()
    a.path.skip(a.game)
    a.draw(0.033)
  })
  for (const key of ['KeyW', 'KeyJ', 'KeyE', 'KeyK', 'Space']) {
    await page.keyboard.down(key)
    const state = await page.evaluate(() => {
      window.sounds = 0
      a.draw(1 / 60)
      return { sounds, action: a.game.p.state }
    })
    assert(state.sounds > 0, key + ' first-frame sound ' + JSON.stringify(state))
    await page.keyboard.up(key)
    await page.evaluate(() => {
      for (let i = 0; i < 32; i++) a.draw(0.05)
    })
  }
  console.log('OK input, first moving frame and immediate sound for walk, light, heavy, guard and roll')
  const results = await page.evaluate(() => {
    a.returnTower(false)
    a.cross()
    a.path.skip(a.game)
    const report = []
    for (const [name, rig, pace] of [
      ['player', a.player, 4.65],
      ['king', a.king, 2.83],
      ['marshal', a.path.marshal, 3.72],
      ['dragon', a.path.wyrm, 4.15],
    ])
      for (const fps of [30, 60, 120]) {
        const dt = 1 / fps
        const pose = { state: 'idle', time: 0, speed: 0, guard: false }
        // The first boss is hidden in chapter two. Make each test rig audible while sampling it.
        rig.root.visible = true
        rig.root.position.set(0, 0, 0)
        rig.root.rotation.y = 0
        for (let j = 0; j < fps; j++) rig.pose(pose, 0, dt)
        const hands = [],
          feet = []
        let rolls = [],
          xs = [],
          contacts = []
        for (let f = 0; f < fps * 2; f++) {
          window.sounds = 0
          pose.speed = 0.8
          pose.time += dt
          rig.root.position.z -= pace * dt
          rig.pose(pose, pose.time, dt)
          if (window.sounds > 0) contacts.push(f)
          const head = rig.head.getWorldPosition(rig.root.position.clone())
          const hip = rig.pivot || rig.head.parent
          if (f > fps * 0.2) {
            if (name === 'player') {
              const z = (o) => o.getWorldPosition(rig.root.position.clone()).z - rig.root.position.z
              hands.push([z(rig.left), z(rig.right)])
              feet.push(z(rig.legs.find((leg) => leg.s === 1).foot))
            }
            rolls.push(Math.abs(hip.rotation.z))
            xs.push(head.x / rig.root.scale.x)
          }
        }
        if (name === 'player') {
          const range = (v) => Math.max(...v) - Math.min(...v)
          const left = hands.map((v) => v[0]),
            right = hands.map((v) => v[1])
          const center = (arr) => {
            const avg = arr.reduce((a, b) => a + b, 0) / arr.length
            return arr.map((x) => x - avg)
          }
          const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0)
          const corr = (u, v) => {
            const x = center(u),
              y = center(v)
            return dot(x, y) / Math.sqrt(dot(x, x) * dot(y, y))
          }
          const metrics = [range(left), range(right), corr(left, right), corr(right, feet)]
          if (metrics[0] < 0.32 || metrics[1] < 0.38 || metrics[2] > -0.88 || metrics[3] > -0.68)
            throw Error('arm gait ' + fps + ' ' + metrics)
          for (const action of ['guard', 'drink']) {
            const reach = []
            pose.guard = action === 'guard'
            pose.state = pose.guard ? 'idle' : 'drink'
            pose.duration = 0.77
            for (let j = 0; j < fps * 0.51; j++) {
              rig.root.position.z -= 2 * dt
              pose.time = j * dt
              rig.pose(pose, j * dt, dt)
              if (pose.time > 0.3) reach.push(rig.left.position.z)
            }
            if (range(reach) > 0.025) throw Error(action + ' wrist wobble ' + range(reach))
          }
          pose.state = 'idle'
          pose.guard = false
        }
        pose.speed = 0
        window.sounds = 0
        for (let j = 0; j < fps / 2; j++) rig.pose(pose, pose.time, dt)
        report.push({
          name,
          fps,
          first: contacts[0],
          steps: contacts.length,
          afterStop: sounds,
          hipRoll: Math.max(...rolls),
          headRange: +(Math.max(...xs) - Math.min(...xs)).toFixed(4),
        })
      }
    return report
  })
  console.table(results)
  for (const r of results) {
    assert(r.first === 0 && r.afterStop === 0 && r.steps > 1, JSON.stringify(r))
    assert(r.hipRoll < 0.001 && r.headRange < (r.name === 'dragon' ? 0.11 : 0.025), JSON.stringify(r))
  }
  assert.deepEqual(errors, [])
  console.log('OK alternating arm swing opposite to feet, stable shield and drinking wrist')
  console.log('OK moving rigs at 30/60/120 Hz, first foot contact, stop, lateral head travel and hip roll')
} finally {
  await browser.close()
}
