/** @file 直接测量打包单页。包含队伍、敌人、触控、HUD、文本与用户手势后的音频调度。 */
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { openChrome } from './chrome.mjs'
import { summarize } from './stress.mjs'

const html = await readFile(process.argv[2] ?? 'index.html', 'utf8')
const browser = await openChrome()
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 780 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route('**/*', (r) =>
    r.request().isNavigationRequest()
      ? r.fulfill({ status: 200, contentType: 'text/html; charset=UTF-8', body: html })
      : r.abort(),
  )
  await page.addInitScript(() => {
    const frame = window.requestAnimationFrame.bind(window)
    let data = [],
      receive,
      left = 0,
      last = 0
    window.measure = (warmup, frames) =>
      new Promise((resolve) => {
        data = []
        left = warmup + frames
        receive = (time, cost) => {
          if (left <= frames) data.push({ cost, delta: time - last })
          last = time
          if (!--left) {
            receive = undefined
            resolve(data)
          }
        }
      })
    window.requestAnimationFrame = (render) =>
      frame((t) => {
        const start = performance.now()
        render(t)
        receive?.(t, performance.now() - start)
      })
  })
  await page.goto('http://127.0.0.1/')
  await page.evaluate(() => document.fonts.ready)
  // 只在采样之外使用会轮询 requestAnimationFrame 的自动化操作。
  const rows = []
  async function sample(scene) {
    const data = await page.evaluate(() => window.measure(45, 120))
    const delays = summarize(data.map((r) => r.delta))
    const costs = summarize(data.map((r) => r.cost))
    rows.push({
      scene,
      fps: +(1000 / delays.meanMs).toFixed(1),
      raf95: delays.p95Ms,
      js50: costs.p50Ms,
      js95: costs.p95Ms,
      over25ms: data.filter((r) => r.delta > 25).length,
    })
  }
  await page.waitForSelector('[data-state^="battle/command"]')
  await page.click('[data-mode=battle]')
  await sample('warden')
  await page.selectOption('#trial', 'maestro')
  await sample('maestro')
  await page.selectOption('#trial', 'relay')
  await sample('relay duo')
  // 在正片里由三人连续防御触发协同波次。测量时保留演员、弹体、音效和完整 HUD。
  const press = async (key) => {
    await page.keyboard.press(key)
    await page.evaluate(
      () =>
        new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
    )
  }
  for (let i = 0; i < 3; i++) {
    await press('ArrowLeft')
    await press('z')
  }
  for (let i = 0; i < 14 && !(await page.locator('[data-state^="battle/wave"]').count()); i++)
    await press('z')
  await page.waitForSelector('[data-state^="battle/wave"]', { timeout: 3000 })
  await sample('relay wave')
  assert.equal(await page.locator('[data-state^="battle/wave"]').count(), 1)
  await page.selectOption('#trial', 'maestro')
  await page.click('[data-mode=practice]')
  await sample('practice')
  await page.click('[data-mode=world]')
  await sample('pier')
  await page.keyboard.press('z')
  await page.waitForSelector('[data-state^="world/dialogue"]')
  await page.keyboard.press('x')
  await sample('dialogue')
  await page.keyboard.press('F3')
  await page.selectOption('#tools-room', 'station')
  await page.click('#tools-jump')
  await page.waitForSelector('[data-state$="/station"]')
  await sample('station + debug')
  await page.selectOption('#tools-room', 'relay')
  await page.click('#tools-jump')
  await page.waitForSelector('[data-state$="/relay"]')
  await page.keyboard.press('x')
  await page.waitForSelector('[data-state^="world/dialogue"]')
  await sample('relay + debug')
  assert.deepEqual(errors, [])
  console.log('Chromium ' + browser.version() + ' · 1200×780 · 45 warmup + 120 frames · ms')
  console.table(rows)
} finally {
  await browser.close()
}
