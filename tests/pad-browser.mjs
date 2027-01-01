/** @file 在三个外壳里验证按钮本身、箭头图形和真实的手指命中区域。 */
import assert from 'node:assert/strict'
import { nextInputStep } from './input-step.mjs'

/** @brief 方向盘必须为正方形，四个方向在十字的四臂。摇杆上的方向提示也保留读屏入口。 */
export async function checkPad(page, layout = 'dpad') {
  const pad = page.locator('[data-move-pad]')
  await page.waitForSelector('[data-move-pad][data-layout=' + layout + ']')
  await page.evaluate(nextInputStep)
  const faults = await pad.evaluate((pad) => {
    const faults = []
    const r = pad.getBoundingClientRect()
    const size = r.width / 3
    const minimum = innerWidth >= 480 && innerHeight >= 280 ? 36 : 24
    if (size < minimum - 0.1 || Math.abs(r.width - r.height) > 1)
      faults.push('pad size ' + r.width + ' × ' + r.height)
    for (const [key, x, y] of [
      ['up', 1, 0],
      ['left', 0, 1],
      ['right', 2, 1],
      ['down', 1, 2],
    ]) {
      const b = pad.querySelector('[data-key=' + key + ']')
      if (!b?.getAttribute('aria-label')) faults.push('missing label ' + key)
      if (!b) continue
      const box = b.getBoundingClientRect()
      if (
        Math.abs(box.width - size) > 1 ||
        Math.abs(box.height - size) > 1 ||
        Math.abs(box.left - r.left - x * size) > 1 ||
        Math.abs(box.top - r.top - y * size) > 1
      )
        faults.push('wrong arm ' + key)
      if (!b.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)))
        faults.push('unreachable ' + key)
      const icon = getComputedStyle(b, '::before')
      if (!(parseFloat(icon.width) >= 5 && parseFloat(icon.height) >= 5))
        faults.push('missing arrow ' + key)
    }
    return faults
  })
  assert.deepEqual(faults, [], layout + ' ' + JSON.stringify(page.viewportSize()))
}

/** @brief 试跑会反复销毁和重建玩家。断开旧手势，按编辑器偏好恢复，横屏游戏区与按键分列。 */
export async function makerTouch(browser, html, shot = async () => {}) {
  const p = await browser.newPage({ hasTouch: true, viewport: { width: 390, height: 844 } })
  const base = 'https://touch-studio.invalid/'
  const errors = []
  p.setDefaultTimeout(10000)
  p.on('pageerror', (e) => errors.push(e.message))
  await p.route('**/*', (r) =>
    r.request().url() === base
      ? r.fulfill({ body: html, contentType: 'text/html;charset=utf-8' })
      : r.abort(),
  )
  const choice = '#touch select'
  const use = async (layout) => {
    await p.selectOption(choice, layout)
    await checkPad(p, layout)
  }
  try {
    await p.goto(base)
    await p.click('#play')
    await checkPad(p)
    assert.equal(await p.textContent(choice + ' option:checked'), '十字键')
    await shot(p, 'play')
    await use('joystick')
    await p.click('#restart')
    await checkPad(p, 'joystick')
    assert.equal(await p.inputValue(choice), 'joystick')
    await p.click('#stop')
    await p.waitForSelector('#touch', { state: 'hidden' })
    for (const [width, height, locale, name] of [
      [844, 390, 'en', 'Joystick'],
      [640, 360, 'ja', 'スティック'],
      [915, 412, 'zh-CN', '摇杆'],
      [540, 280, 'zh-CN', '摇杆'],
      [480, 320, 'en', 'Joystick'],
      [540, 540, 'ja', 'スティック'],
      [375, 375, 'zh-CN', '摇杆'],
      [320, 540, 'zh-CN', '摇杆'],
    ]) {
      await p.setViewportSize({ width, height })
      await p.selectOption('#lang', locale)
      await p.click('#play')
      await checkPad(p, 'joystick')
      assert.equal(await p.textContent(choice + ' option:checked'), name)
      await shot(p, 'play' + width)
      const rect = async (s) => p.locator(s).boundingBox()
      const game = await rect('#game')
      const left = await rect('#touch [data-move-pad]')
      const right = await rect('#touch [data-side-keys]')
      for (const r of [game, left, right])
        assert.ok(
          r.x >= 0 && r.y >= -1 && r.x + r.width <= width + 1 && r.y + r.height <= height + 1,
          width + ' × ' + height + ' ' + JSON.stringify(r),
        )
      if (width > height) assert.ok(left.x + left.width < game.x && game.x + game.width < right.x)
      else assert.ok(left.y > game.y + game.height && right.y > game.y + game.height)
      await use('dpad')
      await use('joystick')
      await p.click('#stop')
    }
    assert.deepEqual(errors, [])
    console.log('PASS 手机编辑器方向与摇杆、试跑重建、三语选择、横屏与竖屏画面')
  } finally {
    await p.close()
  }
}
