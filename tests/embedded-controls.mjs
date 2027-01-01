/** @file 用导出的单页验证窄屏布局、浏览器捕获指针与切换方向。 */
import assert from 'node:assert/strict'
import { nextInputStep } from './input-step.mjs'

/** @brief 查询玩家真正点到的元素。按钮移到画里、被遮挡或重叠时报告对应的名字。 */
function controlsInView() {
  const boxes = [],
    faults = []
  for (const node of document.querySelectorAll('header button, select, canvas, footer button')) {
    const a = node.getBoundingClientRect()
    if (!a.width || getComputedStyle(node).visibility === 'hidden') continue
    const id = node.dataset.key || node.dataset.store || node.id || node.localName
    if (a.left < -0.5 || a.top < -0.5 || a.bottom > innerHeight + 0.5 || a.right > innerWidth + 0.5)
      faults.push('off-screen ' + id)
    if (node.scrollWidth > node.clientWidth + 2) faults.push('overflow ' + id)
    if (!node.contains(document.elementFromPoint(a.left + a.width / 2, a.top + a.height / 2)))
      faults.push('covered ' + id)
    for (const [other, b] of boxes)
      if (
        a.left < b.right - 0.5 &&
        a.right > b.left + 0.5 &&
        a.top < b.bottom - 0.5 &&
        a.bottom > b.top + 0.5
      )
        faults.push(id + ' overlaps ' + other)
    boxes.push([id, a])
  }
  return faults
}

/** @brief 一个手指走斜线，另一个操作按钮。横排模式可连续滑过相邻按钮。 */
export async function touchControls(browser, html) {
  await exercise(browser, html, true)
  // Firefox 的触屏模拟环境会忽略 Playwright 的鼠标事件。另开非触屏上下文检查鼠标捕获。
  if (browser.browserType().name() === 'firefox') await exercise(browser, html, false)
  console.log('PASS 滑动换向、失焦、转屏、键盘和按钮、三语窄屏布局')
}
async function exercise(browser, html, hasTouch) {
  const c = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch })
  const p = await c.newPage()
  const errors = []
  const url = 'https://touch.invalid/?lang=zh-CN'
  p.setDefaultTimeout(15_000)
  p.on('pageerror', (e) => errors.push(e.message))
  await c.route('**/*', (route) => {
    if (route.request().url() !== url) {
      errors.push(route.request().url().slice(0, 64))
      return route.abort()
    }
    return route.fulfill({ body: html, contentType: 'text/html;charset=utf-8' })
  })
  const box = (sel) => p.locator(sel).boundingBox()
  const key = (action) => '[data-key=' + action + ']'
  const point = (rect, id = 1, x = 0.5, y = 0.5) => ({
    x: Math.round(rect.x + rect.width * x),
    y: Math.round(rect.y + rect.height * y),
    id,
  })
  const held = async (...actions) => {
    await p.evaluate(nextInputStep)
    const seen = await p
      .locator('footer [data-held]')
      .evaluateAll((nodes) => nodes.map((n) => n.dataset.key))
    assert.deepEqual(seen.sort(), actions.sort())
  }
  const resize = async (width, height) => {
    await p.setViewportSize({ width, height })
    await p.evaluate(nextInputStep)
    assert.deepEqual(await p.evaluate(controlsInView), [], width + ' × ' + height)
  }
  try {
    await p.goto(url)
    await p.waitForSelector('main[data-focus=new]')
    await p.evaluate(() => document.fonts.ready)
    await p.locator(key('down')).focus()
    await p.keyboard.press('Enter')
    await p.waitForSelector('main[data-focus=continue]')
    const tap = (action) => (hasTouch ? p.locator(key(action)).tap() : p.locator(key(action)).click())
    await tap('up')
    await p.waitForSelector('main[data-focus=new]')
    await tap('ok')
    await p.waitForSelector('canvas[data-stage=dialogue]')
    assert.equal(await p.getAttribute(key('left'), 'aria-label'), '左')
    const pad = await box('#directions')
    assert.ok(Math.abs(pad.width - pad.height) < 0.1)
    if (browser.browserType().name() === 'chromium') {
      const port = await c.newCDPSession(p)
      const send = (type, ...touchPoints) => port.send('Input.dispatchTouchEvent', { type, touchPoints })
      const left = point(pad, 1, 0.15, 0.5)
      const diagonal = point(pad, 1, 0.15, 0.15)
      const back = point(await box(key('back')), 2)
      await send('touchStart', left)
      await held('left')
      await send('touchMove', diagonal)
      await held('up', 'left')
      await send('touchStart', diagonal, back)
      await held('left', 'up', 'back')
      await send('touchMove', point(pad), back)
      await held('back')
      await send('touchEnd')
      await held()
      await send('touchStart', diagonal)
      await held('left', 'up')
      await send('touchCancel')
      await held()
      await port.detach()
    }
    if (hasTouch && browser.browserType().name() === 'firefox') {
      await resize(320, 540)
      await resize(844, 390)
      assert.deepEqual(errors, [])
      return
    }
    const right = point(pad, 1, 0.86, 0.5)
    await p.keyboard.down('ArrowDown')
    await p.mouse.move(right.x, right.y)
    await p.mouse.down()
    await held('right', 'down')
    await resize(844, 390)
    await held('down')
    await p.mouse.up()
    await p.keyboard.up('ArrowDown')
    await held()
    await p.selectOption('header select', 'en')
    assert.equal(await p.getAttribute(key('left'), 'aria-label'), 'Left')
    await resize(640, 360)
    const strip = await box('#directions')
    assert.ok(strip.width > strip.height * 2)
    const start = point(await box(key('left')))
    const end = point(await box(key('up')))
    await p.mouse.move(start.x, start.y)
    await p.mouse.down()
    await held('left')
    await p.mouse.move(end.x, end.y)
    await held('up')
    await p.evaluate(() => window.dispatchEvent(new Event('blur')))
    await held()
    await p.mouse.move(start.x, start.y)
    await held()
    await p.mouse.up()
    await p.selectOption('header select', 'ja')
    assert.equal(await p.getAttribute(key('menu'), 'aria-label'), 'C メニュー')
    for (const [w, h] of [
      [280, 210],
      [320, 240],
      [320, 540],
      [510, 510],
      [768, 432],
      [915, 412],
      [1280, 720],
    ])
      await resize(w, h)
    assert.deepEqual(errors, [])
  } finally {
    await c.close()
  }
}
