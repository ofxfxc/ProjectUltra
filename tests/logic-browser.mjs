/** @file 零脚本房间事件从拖动、预演、保存到真实游玩的回归。 */
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { importFile } from '../src/maker/files.ts'
import { nextInputStep } from './input-step.mjs'

async function area(p, from, to) {
  const map = p.locator('#logic-map')
  await map.scrollIntoViewIfNeeded()
  const { x, y, width, height } = await map.boundingBox()
  const point = ([u, v], steps = 1) => p.mouse.move(x + width * u, y + height * v, { steps })
  await point(from)
  await p.mouse.down()
  await point(to, 5)
  await p.mouse.up()
}

/** @brief 从原稿打开房间镜头与事件编辑器。在视角到达后驱动另一机位和通道。 */
export async function authorLogic(p) {
  const click = (id) => p.click('#' + id)
  const set = (id, v) => p.selectOption('#' + id, v)
  const get = (id) => p.inputValue('#' + id)
  const tab = (name) => p.click('[data-tab="' + name + '"]')
  const result = async (id = 'logic-result') => (await p.getAttribute('#' + id, 'data-pass')) === 'true'
  if (await p.isVisible('#close')) await click('close')
  await p.setViewportSize({ width: 1352, height: 875 })
  await click('new')
  await set('lang', 'ja')
  await tab('story')
  await click('film-open')
  // 示例副本会保留上次编辑。先恢复影院，避免其他用例中 P 触发的锁定镜头接管切镜。
  await click('sample-reset')
  await set('lang', 'ja')
  await tab('map')
  if (await p.isHidden('#logic-open')) await click('room-more')
  await click('lens-open')
  await click('lens-apply')
  await click('logic-open')
  await click('logic-create')
  await p.fill('#logic-name', '上映前 / ロビー')
  await click('logic-once')
  await area(p, [0.31, 0.34], [0.68, 0.88])
  const w = Number(await get('logic-test-0-w'))
  assert.ok(w >= 288 && (await result()))
  await click('logic-undo')
  assert.equal(await get('logic-test-0-w'), '144')
  await click('logic-redo')
  assert.equal(+(await get('logic-test-0-w')), w)
  await click('logic-stand')
  await area(p, [0.5, 0.7], [0.91, 0.21])
  assert.ok(!(await result()))
  await click('logic-reset')
  assert.ok(await result())
  await click('logic-add-test')
  await set('logic-test-1-type', 'shot')
  await set('logic-test-1-shot', 'view-1')
  assert.ok(!(await result()))
  await p.click('#logic-sim summary')
  await set('logic-try-view', 'view-1')
  assert.ok(await result())
  await click('logic-try-moving')
  assert.ok(!(await result()))
  await click('logic-try-moving')
  await click('logic-add-test')
  await set('logic-test-2-key', 'P')
  assert.ok(!(await result()))
  await click('logic-test-2-not')
  assert.ok(await result())
  await click('logic-try-P')
  assert.ok(!(await result()))
  await click('logic-reset')
  await p.click('#logic-timing summary')
  await p.fill('#logic-rise', '100')
  await p.fill('#logic-chance', '101')
  assert.equal(await p.getAttribute('#logic-chance', 'aria-invalid'), 'true')
  await p.press('#logic-chance', 'Tab')
  assert.equal(await get('logic-chance'), '100')
  await set('logic-action-0-channel', 'P')
  await set('logic-action-0-write', 'toggle')
  await click('logic-add-action')
  await set('logic-action-1-type', 'focus')
  await set('logic-action-1-shot', 'view-2')
  await click('logic-action-1-up')
  assert.equal(await get('logic-action-0-type'), 'focus')
  await set('logic-action-1-phase', 'pulse')
  assert.equal(await get('logic-period'), '1000')
  await click('logic-undo')
  assert.equal(await get('logic-action-1-phase'), 'enter')
  assert.equal(await get('logic-period'), '0')
  await click('logic-copy')
  await click('logic-up')
  await click('logic-remove')
  await p.setViewportSize({ width: 320, height: 736 })
  assert.ok(await p.locator('#logic-work').evaluate((n) => n.clientWidth >= n.scrollWidth))
  await click('logic-apply')
  await click('logic-open')
  assert.equal(await get('logic-name'), '上映前 / ロビー')
  assert.equal(await get('logic-try-view'), 'view-0')
  await click('logic-remove')
  await click('logic-cancel')
  await p.setViewportSize({ width: 1352, height: 875 })
  await click('export')
  const [file] = await Promise.all([p.waitForEvent('download'), p.click('dialog [data-download=html]')])
  const html = await readFile(await file.path(), 'utf8')
  const d = importFile(html)
  assert.equal(d.lens.shots.length, 3)
  assert.equal(d.locale, 'ja')
  assert.equal(d.logic.length, 1)
  const r = d.logic[0]
  assert.deepEqual(
    r.tests.map((t) => t.type),
    ['area', 'shot', 'gate'],
  )
  assert.deepEqual(
    r.actions.map((t) => t.type),
    ['focus', 'wire'],
  )
  assert.equal(r.rise, 100)
  assert.ok(r.once && r.tests[2].not)
  assert.equal(r.tests[0].box.w, w)
  assert.equal(r.actions[0].shot, 'view-2')
  if (await p.isVisible('#close')) await click('close')
  await tab('story')
  await click('sample-back')
  console.log('PASS 框选、试站位、通道与机位模拟、重排、计时、取消和导出')
  return html
}

/** @brief 在新建页面中只加载作者导出的 HTML。V 之后不再输入，等待自动切镜，读档后检查进度。 */
export async function playLogic(browser, html) {
  const p = await browser.newPage({ hasTouch: true, viewport: { width: 1200, height: 820 } })
  const errors = []
  const url = 'https://roomlogic.invalid/'
  try {
    p.setDefaultTimeout(35000)
    p.on('pageerror', (e) => errors.push(String(e)))
    await p.route('**/*', (r) => {
      if (r.request().url() === url)
        return r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' })
      errors.push(r.request().url())
      return r.abort()
    })
    await p.goto(url)
    await p.bringToFront()
    await p.context().setOffline(true)
    const view = (n) =>
      p.waitForSelector('canvas[data-state=map][data-camera="view-' + n + '"]:not([data-moving])')
    await view(0)
    await p.keyboard.press('v')
    await view(2)
    await p.evaluate(nextInputStep)
    await p.click('[data-store=save]')
    const state = await p.evaluate(() =>
      Object.keys(localStorage)
        .filter((k) => k.startsWith('ultra:'))
        .map((k) => JSON.parse(localStorage.getItem(k)))
        .find((v) => v?.world?.components),
    )
    assert.ok(state.world.flags.includes('pier.circuit.P'))
    assert.equal(state.world.flags.filter((k) => k.startsWith('pier.event.pier.')).length, 1)
    assert.equal(state.world.components['pier/events'].queue.length, 0)
    await p.keyboard.press('v')
    await view(0)
    await p.click('[data-store=load]')
    await view(2)
    assert.deepEqual(errors, [])
    console.log('PASS 单页成品在机位到达后自动切换视角、写通道、存读档')
  } finally {
    await p.close()
  }
}
