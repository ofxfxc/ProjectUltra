/** @file 离线成品的键盘、触摸与时钟驱动。不通过运行时接口注入剧情或战斗结果。 */
import { openChrome } from '../tools/chrome.mjs'
import { firefox } from 'playwright-core'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

/** @brief Firefox 直接打开 file，Chromium 只为入口文件提供同源地址，以验证持久化存档。 */
export async function offline(path, slotKey, run) {
  const browser = process.env.USE_FIREFOX ? await firefox.launch() : await openChrome()
  const page = await browser.newPage({ viewport: { width: 1240, height: 844 }, hasTouch: true })
  page.setDefaultTimeout(12000)
  const requests = []
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const view = page.locator('#screen')
  const attr = (key) => view.getAttribute('data-' + key)
  const stage = () => attr('stage')
  const check = async (name) => assert.equal(await stage(), name, await attr('state'))
  // 用浏览器时钟推进动画，每帧最多 80ms，仍执行游戏的所有 60Hz 固定步。
  async function advance(ms = 48) {
    while (ms > 0) {
      const dt = Math.min(ms, 80)
      await page.clock.fastForward(dt)
      ms -= dt
    }
  }
  async function press(key = 'z') {
    await page.keyboard.press(key)
    await advance()
  }
  async function touch(x, y) {
    const area = await page.locator('canvas').boundingBox()
    await page.touchscreen.tap(area.x + (area.width * x) / 768, area.y + (area.height * y) / 432)
    await advance()
  }
  async function walk(key, ms) {
    await page.keyboard.down(key)
    await advance(ms)
    await page.keyboard.up(key)
    await advance()
  }
  async function say() {
    await press('x')
    await press()
  }
  async function talk() {
    for (let i = 0; i < 16; i++) {
      const s = await stage()
      if (s === 'scene') await press('x')
      else if (s === 'dialogue') await say()
      else return
    }
    assert.fail('对话未结束')
  }
  async function slot() {
    await press('1')
    return read(Number(await page.inputValue('#slot')))
  }
  async function read(n = 0) {
    return page.evaluate((key) => JSON.parse(localStorage.getItem(key)), slotKey + (n ? ':' + n : ''))
  }
  try {
    const url = new URL(path, import.meta.url)
    url.searchParams.set('lang', 'zh-CN')
    if (!process.env.USE_FIREFOX) {
      const body = await readFile(url)
      url.href = 'http://127.0.0.1/' + url.pathname.split('/').at(-1) + '?lang=zh-CN'
      await page.route(url.href, (r) => r.fulfill({ body, contentType: 'text/html;charset=utf-8' }))
    }
    page.on('request', (r) => {
      if (r.url() !== url.href && !/^(blob:|data:)/.test(r.url())) requests.push(r.url())
    })
    const start = new Date('2026-07-01T00:00:00Z')
    await page.clock.install({ time: start })
    await page.clock.pauseAt(new Date(+start + 1000))
    await page.goto(url.href)
    await page.context().setOffline(true)
    await page.locator('#title').waitFor({ state: 'visible' })
    await page.evaluate(() => document.fonts.ready)
    await advance(100)
    await run({ page, view, attr, stage, check, advance, press, touch, walk, say, talk, slot, read })
    assert.deepEqual(errors, [])
    assert.deepEqual(requests, [])
  } catch (error) {
    console.error(await view.evaluate((el) => ({ ...el.dataset })).catch(() => ''), errors)
    if (process.env.SCREENSHOT) await page.screenshot({ path: process.env.SCREENSHOT })
    throw error
  } finally {
    await browser.close()
  }
}
