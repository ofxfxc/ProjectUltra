/** @file 通过实际导出网页测试改键。仅 Gamepad API 用标准位置的按钮样本代替硬件。 */
import assert from 'node:assert/strict'
import { nextInputStep } from './input-step.mjs'

/** @brief 完整经过标题、键盘输入、手柄交换、重载和恢复默认。 */
export async function controlOptions(browser, html, shot = async () => {}) {
  const page = await browser.newPage({ viewport: { width: 1080, height: 790 }, hasTouch: true })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const base = 'https://controls.invalid/?lang=en'
  await page.route('**/*', (r) => {
    if (r.request().url() === base)
      return r.fulfill({ body: html, contentType: 'text/html;charset=utf-8' })
    errors.push(r.request().url().slice(0, 64))
    return r.abort()
  })
  await page.addInitScript(() => {
    const pad = {
      connected: true,
      mapping: 'standard',
      buttons: Array.from({ length: 17 }, () => ({ pressed: false })),
      axes: [0, 0],
    }
    Object.defineProperty(navigator, 'getGamepads', { value: () => [pad] })
  })
  page.setDefaultTimeout(15000)
  const frame = () => page.evaluate(nextInputStep)
  const pad = async (n) => {
    for (const state of [true, false]) {
      await page.evaluate(
        ([i, value]) => {
          navigator.getGamepads()[0].buttons[i].pressed = value
        },
        [n, state],
      )
      await frame()
    }
  }
  const press = async (...keys) => {
    for (const k of keys) {
      if (typeof k === 'number') await pad(k)
      else {
        await page.keyboard.press(k)
        await frame()
      }
    }
  }
  const focus = (k) => page.waitForSelector('main[data-focus="' + k + '"]')
  const notice = async (pattern) => assert.match(await page.textContent('#title-status'), pattern)
  const preferences = () =>
    page.evaluate(() => {
      const key = Object.keys(localStorage).find((k) => k.startsWith('project-ultra:preferences:'))
      return key ? JSON.parse(localStorage.getItem(key)).controls : undefined
    })
  try {
    await page.goto(base)
    await focus('new')
    await press('ArrowDown', 'ArrowDown', 'z', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown')
    await focus('touch')
    await notice(/Touch movement.*D-pad/)
    await press('ArrowRight')
    await notice(/Joystick.*Saved/)
    assert.equal((await preferences()).touch, 'joystick')
    await press('ArrowDown', 'ArrowDown', 'ArrowDown')
    await focus('controls')
    await press('z', 'z', 'z')
    await focus('keyboard/ok')
    await notice(/Listening/)
    await shot(page, 'listen')
    await press('Enter')
    await notice(/Use A–Z/)
    await press('j')
    await notice(/ · J · Saved/)
    assert.equal((await preferences()).keys.ok, 'KeyJ')
    await press('z')
    await notice(/ · J · Saved/)
    await press('j', 'Escape')
    await focus('keyboard/ok')
    await notice(/Cancelled/)
    assert.equal(await page.getAttribute('[data-key=pause]', 'aria-pressed'), 'false')
    await press('ArrowRight')
    await focus('keyboard/up')
    await notice(/J Change/)
    await press('x', 'ArrowDown', 'j', 'j')
    await focus('gamepad/ok')
    await press(1)
    await notice(/ · B · Swapped/)
    const changed = await preferences()
    assert.equal(changed.buttons.ok, 1)
    assert.equal(changed.buttons.back, 0)
    await press(0, 13, 1)
    await focus('faces')
    await notice(/BAYX/)
    await shot(page, 'faces')
    await press(15)
    await notice(/×○□△/)
    await shot(page, 'symbols')
    await press(14)
    await notice(/BAYX/)
    await press(12, 1)
    await focus('gamepad/ok')
    await notice(/ · A · A Change/)
    await press(1, 9)
    await notice(/Cancelled/)
    await page.reload()
    await focus('new')
    await press('z')
    await focus('new')
    await press('ArrowDown', 'ArrowDown', 'j', 'ArrowUp', 1)
    await focus('keyboard')
    await press(1)
    await notice(/ · J · A Change/)
    await press('j')
    await notice(/Listening/)
    const canvas = await page.locator('canvas').boundingBox()
    await page.touchscreen.tap(canvas.x + canvas.width / 2, canvas.y + canvas.height / 2)
    await frame()
    await notice(/Cancelled/)
    await press('x', 'ArrowUp', 'j')
    await focus('keep')
    await press('ArrowDown', 'j')
    await focus('defaults')
    const reset = await preferences()
    assert.equal(reset.touch, 'dpad')
    assert.equal(await page.getAttribute('#directions', 'data-layout'), 'dpad')
    assert.equal(reset.faces, 'ABXY')
    assert.equal(reset.keys.ok, 'KeyZ')
    assert.equal(reset.buttons.ok, 0)
    await press('x', 'x')
    await focus('options')
    await press('j')
    await focus('options')
    await press('z')
    await focus('language')
    assert.deepEqual(errors, [])
    console.log('PASS 键盘重绑、手柄交换、面键标记、改键取消与刷新还原')
  } catch (error) {
    console.error('操作设置', await page.textContent('#title-status'), errors)
    throw error
  } finally {
    await page.close()
  }
}
