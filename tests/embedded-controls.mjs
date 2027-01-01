/** @file 用导出的单页验证窄屏布局、浏览器捕获指针与切换方向。 */
import assert from 'node:assert/strict'
import { checkPad } from './pad-browser.mjs'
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

/** @brief 一个手指走斜线，另一个操作按钮。所有尺寸保留十字布局。 */
export async function touchControls(browser, html) {
  await exercise(browser, html, true)
  // Firefox 的触屏模拟只为鼠标生成兼容点击。另开非触屏上下文检查按住、拖动和捕获。
  if (browser.browserType().name() === 'firefox') await exercise(browser, html, false)
  console.log('PASS 十字键布局、摇杆回中、多指换向、失焦、转屏、记忆偏好与三语窄屏布局')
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
    await checkPad(p)
    assert.deepEqual(await p.evaluate(controlsInView), [], width + ' × ' + height)
  }
  try {
    await p.goto(url)
    await p.waitForSelector('main[data-focus=new]')
    await p.evaluate(() => document.fonts.ready)
    await checkPad(p)
    // 首页可由作者左右对齐。用方向键进入设置，再点“触屏方向”一行。
    const choose = async (x, y) => {
      const rect = await box('canvas')
      const at = point(rect, 1, x / 768, y / 432)
      if (hasTouch) await p.touchscreen.tap(at.x, at.y)
      else await p.mouse.click(at.x, at.y)
      await p.evaluate(nextInputStep)
    }
    const tap = (action) => (hasTouch ? p.locator(key(action)).tap() : p.locator(key(action)).click())
    const mixedClicks = async () => {
      const focus = async (id) => {
        await p.evaluate(nextInputStep)
        assert.equal(await p.getAttribute('main', 'data-focus'), id)
        await held()
      }
      // 触屏与鼠标交替。Firefox 的触屏上下文只为模拟鼠标发出兼容点击。
      await p.click(key('down'))
      await focus('continue')
      await tap('up')
      await focus('new')
      // 单独的点击要生效，指针松开后附带的点击则不能让选项多走一格。
      await p.locator(key('down')).dispatchEvent('click', { detail: 1 })
      await focus('continue')
      await p.locator(key('up')).evaluate((el) => el.click())
      await focus('new')
    }
    await mixedClicks()
    const options = async () => {
      for (const action of ['down', 'down', 'ok']) {
        await tap(action)
        await p.evaluate(nextInputStep)
      }
      await p.waitForSelector('main[data-focus=language]')
    }
    await options()
    await choose(507, 336)
    await p.waitForSelector('main[data-focus=touch]')
    await checkPad(p, 'joystick')
    await p.reload()
    await p.waitForSelector('main[data-focus=new]')
    await checkPad(p, 'joystick')
    await mixedClicks()
    if (browser.browserType().name() === 'chromium') {
      const port = await c.newCDPSession(p)
      const send = (type, ...touchPoints) => port.send('Input.dispatchTouchEvent', { type, touchPoints })
      const area = await box('#directions')
      const stick = p.locator('#directions')
      const centered = async () => {
        await held()
        assert.ok(
          await stick.evaluate(
            (e) =>
              !e.hasAttribute('data-dragging') &&
              !e.style.getPropertyValue('--stick-x') &&
              !e.style.getPropertyValue('--stick-y'),
          ),
        )
      }
      const origin = point(area)
      const right = point(area, 1, 0.92, 0.5)
      const second = point(area, 2, 0.1, 0.5)
      const upRight = point(area, 1, 1.3, -0.3)
      const back = point(await box(key('back')), 3)
      await send('touchStart', origin)
      await held()
      await send('touchMove', right)
      await held('right')
      assert.equal(
        await stick.evaluate((e) => parseFloat(e.style.getPropertyValue('--stick-x')) > 26),
        true,
      )
      await send('touchStart', right, second)
      await held('right')
      await send('touchStart', right, second, back)
      await held('right', 'back')
      await send('touchMove', upRight, second, back)
      await held('up', 'right', 'back')
      await send('touchMove', origin, second, back)
      await held('back')
      await send('touchEnd')
      await centered()
      await send('touchStart', right)
      await held('right')
      await send('touchCancel')
      await centered()
      await send('touchStart', right)
      await held('right')
      await p.evaluate(() => window.dispatchEvent(new Event('blur')))
      await centered()
      await send('touchEnd')
      await port.detach()
      // 上方扇区会移动标题焦点，重新从第一页检验摇杆的菜单操作。
      await p.reload()
      await p.waitForSelector('main[data-focus=new]')
      await checkPad(p, 'joystick')
    }
    await options()
    await choose(605, 336)
    await checkPad(p)
    await p.reload()
    await p.waitForSelector('main[data-focus=new]')
    await checkPad(p)
    await p.locator(key('down')).focus()
    await p.keyboard.press('Enter')
    await p.waitForSelector('main[data-focus=continue]')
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
      [375, 375],
      [393, 852],
      [480, 320],
      [540, 280],
      [510, 510],
      [768, 432],
      [915, 412],
      [1024, 768],
      [1280, 720],
      [1366, 768],
    ])
      await resize(w, h)
    assert.deepEqual(errors, [])
  } finally {
    await c.close()
  }
}
