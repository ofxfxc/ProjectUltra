/** @file 离线测量真实单页。保留浏览器时钟、画面提交、声音与存储，采样区间内不轮询 DOM。 */
import { log } from './bench-output.mjs'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { summarize } from './stress.mjs'

export async function launch(browser, path) {
  const html = await readFile(path, 'utf8')
  const page = await browser.newPage({ viewport: { width: 1200, height: 780 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route('**/*', (r) =>
    r.request().url() === 'http://127.0.0.1/' && r.request().isNavigationRequest()
      ? r.fulfill({ status: 200, contentType: 'text/html; charset=UTF-8', body: html })
      : r.abort(),
  )
  await page.addInitScript(() => {
    const frame = window.requestAnimationFrame.bind(window)
    let receive, last
    window.measure = (warmup, frames, turn = false) =>
      new Promise((resolve, reject) => {
        if (receive) return reject(Error('不能重叠采样'))
        const data = []
        let pressedAt
        const guard = setTimeout(() => reject(Error('浏览器渲染没有按时完成')), 30000)
        receive = (time, cost) => {
          if (warmup > 0 || last === undefined) {
            warmup--
            if (turn && warmup === 0) {
              pressedAt = time
              // 在预热和采样之间按一次键。实际游戏的第一帧转场连同所有后续开销都在样本内。
              for (const type of ['keydown', 'keyup'])
                window.dispatchEvent(
                  new KeyboardEvent(type, { code: 'KeyV', key: 'v', bubbles: true, cancelable: true }),
                )
            }
            return
          }
          data.push({ cost, delta: time - last })
          // 高刷新率下也要覆盖整段转场，包含结束后首次回到静态缓存的开销。
          if (data.length >= frames && (pressedAt === undefined || time - pressedAt >= 900)) {
            receive = undefined
            clearTimeout(guard)
            resolve(data)
          }
        }
      })
    window.requestAnimationFrame = (render) =>
      frame((t) => {
        const start = performance.now()
        render(t)
        // 同一个时间戳只对应一次浏览器刷新。
        if (t !== last) receive?.(t, performance.now() - start)
        last = t
      })
  })
  await page.goto('http://127.0.0.1/')
  await page.evaluate(() => document.fonts.ready.then(() => true))
  const rows = []
  async function sample(scene, warmup = 45, frames = 120, turn = false) {
    const data = await page.evaluate((a) => window.measure(...a), [warmup, frames, turn])
    const delays = summarize(data.map((r) => r.delta))
    const costs = summarize(data.map((r) => r.cost))
    assert.ok(turn ? data.length >= frames : data.length === frames)
    assert.ok(data.every((r) => r.delta > 0))
    rows.push({
      scene,
      warmup,
      frames: data.length,
      fps: +(1000 / delays.meanMs).toFixed(1),
      raf95: delays.p95Ms,
      raf99: delays.p99Ms,
      js50: costs.p50Ms,
      js95: costs.p95Ms,
      js99: costs.p99Ms,
      over25ms: data.filter((r) => r.delta > 25).length,
    })
  }
  async function press(key) {
    await page.keyboard.press(key)
    await page.evaluate(
      () =>
        new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
    )
  }
  function report() {
    assert.deepEqual(errors, [])
    log('Chromium ' + browser.version() + ' · 1200×780 · ms', rows, {
      runtime: 'chromium',
      version: browser.version(),
      viewport: '1200x780',
    })
  }
  return { page, press, sample, report }
}
