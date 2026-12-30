/** @file 从完整剧本打开取景器。区域、构图、地形随草稿导出，在独立页面验证输入和读档。 */
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { importFile } from '../src/maker/files.ts'
import { nextInputStep } from './input-step.mjs'

async function drag(p, id, from, to) {
  const box = p.locator('#' + id)
  await box.scrollIntoViewIfNeeded()
  const { x, y, width, height } = await box.boundingBox()
  const move = (point, steps = 1) => p.mouse.move(x + width * point[0], y + height * point[1], { steps })
  await move(from)
  await p.mouse.down()
  await move(to, 4)
  await p.mouse.up()
}
export async function authorLens(p) {
  const hit = (id) => p.click('#' + id)
  const val = (id) => p.inputValue('#' + id)
  const tab = (name) => p.click('[data-tab="' + name + '"]')
  const set = (key, v) => p.selectOption('#' + key, v)
  const shot = (id, position = 1000) =>
    p.waitForSelector(
      '#lens-frame[aria-busy=false][data-shot="view-' + id + '"][data-seek="' + position + '"]',
    )
  if (await p.isVisible('dialog[open]')) await hit('close')
  await p.setViewportSize({ width: 1360, height: 876 })
  await hit('new')
  await set('lang', 'en')
  await tab('story')
  await hit('film-open')
  await hit('sample-reset')
  await set('lang', 'en')
  await tab('map')
  if (await p.isHidden('#lens-open')) await hit('room-more')
  await hit('lens-open')
  await shot(1)
  await hit('lens-copy')
  await shot(3)
  await hit('lens-left')
  const order = () =>
    p.locator('#lens-shots button').evaluateAll((rows) => rows.map((el) => el.dataset.id))
  assert.deepEqual(await order(), ['view-0', 'view-3', 'view-1', 'view-2'])
  await hit('lens-undo')
  await hit('lens-undo')
  assert.deepEqual(await order(), ['view-0', 'view-1', 'view-2'])
  await hit('lens-redo')
  await hit('lens-delete')
  await p.click('#lens-shots button[data-id="view-2"]')
  await shot(2)
  await p.fill('#shot-distance', '230')
  assert.equal(await p.getAttribute('#shot-distance', 'aria-invalid'), 'true')
  await p.press('#shot-distance', 'Tab')
  assert.equal(await val('shot-distance'), '850')
  const screen = p.locator('#lens-frame')
  await screen.press('ArrowRight')
  assert.equal(await val('shot-yaw'), '-15')
  await p.keyboard.down('Shift')
  try {
    await drag(p, 'lens-frame', [0.4, 0.4], [0.49, 0.43])
  } finally {
    await p.keyboard.up('Shift')
  }
  const cx = Number(await val('shot-cx'))
  assert.ok(cx > 430 && cx < 480)
  await p.fill('#shot-duration', '320')
  await p.fill('#lens-scrub', '425')
  await shot(2, 425)
  await hit('lens-play')
  await shot(2)
  await hit('lens-copy')
  await shot(3)
  await hit('lens-cue')
  await drag(p, 'lens-map', [0.23, 0.31], [0.68, 0.8])
  assert.ok(await p.isChecked('#shot-area'))
  assert.ok(Number(await val('shot-area-w')) >= 336)
  await set('shot-when', 'P')
  await hit('shot-lock')
  await hit('lens-track')
  assert.equal(await val('shot-actor'), '$hero')
  await set('shot-actor', '$party')
  await set('shot-lost', 'frame')
  await p.fill('#shot-weight', '70')
  await p.fill('#shot-marginX', '54')
  await p.fill('#shot-marginY', '26')
  await p.fill('#shot-lead', '-15')
  await p.fill('#shot-halfLife', '78')
  await p.press('#shot-halfLife', 'Tab')
  await hit('shot-recenter')
  assert.equal(await val('shot-actor'), '$hero')
  await hit('lens-undo')
  assert.equal(await val('shot-actor'), '$party')
  await shot(3)
  const startFocus = await screen.getAttribute('data-focus')
  await drag(p, 'lens-map', [0.48, 0.6], [0.83, 0.25])
  await shot(3)
  assert.notEqual(await screen.getAttribute('data-focus'), startFocus)
  await hit('lens-lens')
  assert.equal(await val('shot-follow'), '70')
  await hit('lens-land')
  await p.click('#lens-blocks [data-tile=hedge]')
  await p.fill('#lens-height', '72')
  await p.press('#lens-height', 'Tab')
  await p.click('#lens-blocks [data-tile=deep]')
  await hit('lens-cutout')
  assert.ok(await p.isDisabled('#lens-height'))
  await p.fill('#lens-thickness', '46')
  await p.click('#lens-blocks [data-tile=hedge]')
  assert.equal(await val('lens-height'), '72')
  assert.ok(await p.isEnabled('#lens-height'))
  await hit('lens-apply')
  await hit('lens-open')
  await shot(0)
  assert.ok(await p.isDisabled('#lens-left'))
  assert.ok(await p.isDisabled('#lens-draw'))
  await p.click('#lens-shots button[data-id="view-3"]')
  await shot(3)
  await hit('lens-cue')
  assert.equal(await val('shot-when'), 'P')
  assert.ok(await p.isChecked('#shot-lock'))
  assert.ok(await p.isChecked('#shot-area'))
  await p.setViewportSize({ width: 320, height: 750 })
  assert.ok(await p.locator('#lens-work').evaluate((n) => n.scrollWidth <= n.clientWidth))
  await hit('lens-track')
  assert.equal(await val('shot-actor'), '$party')
  assert.equal(await val('shot-lost'), 'frame')
  assert.equal(await val('shot-halfLife'), '78')
  assert.ok(await p.locator('#lens-work').evaluate((n) => n.scrollWidth <= n.clientWidth))
  await hit('lens-delete')
  await hit('lens-cancel')
  await p.setViewportSize({ width: 1360, height: 876 })
  await hit('objects-tab')
  await set('piece-list', 'prop-waiting')
  await p.click('#piece-depth summary')
  await hit('piece-pan')
  await p.fill('#pan-width', '128')
  await p.fill('#pan-height', '136')
  await p.fill('#pan-driftX', '-19')
  await p.fill('#pan-turn', '640')
  await p.press('#pan-turn', 'Tab')
  await set('piece-plane', 'front')
  await set('piece-list', 'prop-heron')
  assert.equal(await p.isEnabled('#piece-pan'), false)
  await set('piece-list', 'prop-waiting')
  assert.equal(await val('pan-driftX'), '-19')
  await hit('export')
  const [file] = await Promise.all([p.waitForEvent('download'), p.click('dialog [data-download=html]')])
  const html = await readFile(await file.path(), 'utf8')
  const d = importFile(html)
  const ad = d.pieces.find((p) => p.id === 'prop-waiting')
  assert.equal(ad.plane, 'front')
  assert.deepEqual(ad.scroll, {
    x: 25,
    y: 10,
    driftX: -19,
    driftY: 0,
    width: 128,
    height: 136,
    turn: 640,
    tilt: 0,
  })
  const lens = d.lens
  assert.equal(d.locale, 'en')
  assert.equal(lens.shots.length, 4)
  assert.deepEqual(lens.cutout, ['deep'])
  assert.equal(lens.thickness, 46)
  assert.equal(lens.shots[2].cx, cx)
  assert.equal(lens.shots[2].duration, 320)
  assert.equal(lens.shots[3].lock, true)
  assert.deepEqual(lens.shots[3].track, {
    actor: '$party',
    lost: 'frame',
    marginX: 54,
    marginY: 26,
    lead: -15,
    halfLife: 78,
  })
  assert.ok(lens.shots[3].zone.w >= 336)
  assert.equal(lens.relief.hedge, 72)
  if (await p.isVisible('#close')) await hit('close')
  await tab('story')
  await hit('sample-back')
  console.log('PASS 取景器拖动、局部历史、回放、区域、条件镜头、取消和成品回读')
  return html
}

/** @brief 实际下载的游戏与编辑器使用独立的上下文和存档，检查三种输入不会误触交谈。 */
export async function playLens(browser, html) {
  const p = await browser.newPage({ hasTouch: true, viewport: { width: 1200, height: 860 } })
  const errors = []
  const url = 'https://viewfinder.invalid/'
  try {
    p.setDefaultTimeout(35000)
    p.on('pageerror', (e) => errors.push(String(e)))
    await p.route('**/*', (r) => {
      if (r.request().url() === url)
        return r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' })
      errors.push(r.request().url())
      return r.abort()
    })
    await p.addInitScript(() => {
      const buttons = Array.from({ length: 16 }, () => ({ pressed: false }))
      const pad = { mapping: 'standard', connected: true, axes: [0, 0], buttons }
      Object.defineProperty(navigator, 'getGamepads', { value: () => [pad] })
    })
    await p.goto(url)
    await p.bringToFront()
    await p.context().setOffline(true)
    const screen = p.locator('canvas').first()
    const settled = (id) =>
      p.waitForSelector('canvas[data-camera="view-' + id + '"][data-state="map"]:not([data-moving])')
    await settled(0)
    await p.keyboard.press('v')
    await settled(1)
    await p.evaluate(() => {
      navigator.getGamepads()[0].buttons[5].pressed = true
    })
    await settled(2)
    await p.evaluate(() => {
      navigator.getGamepads()[0].buttons[5].pressed = false
    })
    await p.evaluate(nextInputStep)
    await p.click('[data-store="save"]')
    const save = await p.evaluate(() =>
      Object.keys(localStorage)
        .filter((k) => k.startsWith('ultra:'))
        .map((k) => JSON.parse(localStorage.getItem(k)))
        .find((v) => v?.world?.components),
    )
    assert.equal(save.world.components['pier/camera'].camera.active, 'view-2')
    assert.equal(save.world.room, await screen.getAttribute('data-room'))
    const { x, y, width, height } = await screen.boundingBox()
    await p.touchscreen.tap(x + (width * 656) / 768, y + (height * 30) / 432)
    await settled(1)
    await p.click('[data-store="load"]')
    await settled(2)
    await p.keyboard.press('z')
    await p.waitForSelector('canvas[data-state="dialogue"]')
    await p.keyboard.press('v')
    await p.evaluate(nextInputStep)
    assert.equal(await screen.getAttribute('data-camera'), 'view-2')
    assert.equal(await screen.getAttribute('data-state'), 'dialogue')
    assert.deepEqual(errors, [])
    console.log('PASS 独立游戏的键盘、手柄肩键、触屏机位、镜头存取和交谈锁')
  } finally {
    await p.close()
  }
}
