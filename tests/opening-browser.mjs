/** @file 从创作页选择标题画面、导出工程，实际点击标题、切换语言、存档并刷新。 */
import assert from 'node:assert/strict'
import { nextInputStep } from './input-step.mjs'
import { controlOptions } from './controls-browser.mjs'
import { touchControls } from './embedded-controls.mjs'
import { embeddedSave } from './embedded-save.mjs'
import { downloadSave, portable } from './transfer-browser.mjs'
import { importFile } from '../src/maker/files.ts'

/** @brief 用同一份三语范例核对中文合成输入、撤销与相邻波次。 */
async function waveTitles(p) {
  await p.click('[data-tab=waves]')
  await p.selectOption('#wave', '0')
  const label = () => p.textContent('#wave option:checked')
  const name = () => p.inputValue('#wave-name')
  assert.equal(await name(), '扣子排成行')
  await p.focus('#wave-name')
  await p.locator('#wave-name').evaluate((field) => {
    field.dispatchEvent(new CompositionEvent('compositionstart'))
    field.value = 'kou'
    field.dispatchEvent(new InputEvent('input', { isComposing: true }))
  })
  assert.equal(await label(), '1 · 扣子排成行')
  await p.locator('#wave-name').evaluate((field) => {
    field.value = '扣眼'
    field.dispatchEvent(new CompositionEvent('compositionend', { data: field.value }))
  })
  assert.equal(await label(), '1 · 扣眼')
  await p.click('#undo')
  assert.equal(await name(), '扣子排成行')
  await p.fill('#wave-name', '胜\u202e利')
  assert.ok(await p.locator('#wave-name').evaluate((f) => !f.validity.valid))
  await p.locator('#wave-name').blur()
  assert.equal(await name(), '扣子排成行')
  await p.selectOption('#wave', '1')
  assert.equal(await name(), '绕指线')
  await p.selectOption('#lang', 'en')
  assert.equal(await name(), 'Round My Finger')
  await p.selectOption('#wave', '0')
  assert.equal(await name(), 'Buttons in a Row')
  await p.selectOption('#lang', 'zh-CN')
  await p.click('[data-tab=story]')
}

/** @brief 通过发布窗口修改三语副标题与动画，不修改剧本原语言，也不使用编辑器的游戏存档。 */
export async function authorOpening(p) {
  await waveTitles(p)
  await p.click('#export')
  await p.click('#opening-panel summary')
  const check = async (v) => p.setChecked('#opening-enable', v)
  await check(true)
  await p.selectOption('#opening-slots', '7')
  await p.selectOption('#opening-side', 'right')
  await p.selectOption('#opening-source', 'port')
  await p.selectOption('#opening-clip', 'on')
  await p.selectOption('#opening-fit', 'contain')
  await p.check('#opening-still')
  await p.fill('#opening-subtitle', '留一盏灯。')
  await p.selectOption('#opening-locale', 'en')
  await p.fill('#opening-subtitle', 'bad\u202etext')
  assert.ok(await p.isVisible('#opening-alert'))
  assert.ok(await p.isDisabled('#share-dialog [data-download=html]'))
  await p.fill('#opening-subtitle', 'Leave a light on.')
  const preview = () => p.locator('#opening-preview').evaluate((c) => c.toDataURL())
  const frame = await preview()
  assert.ok(frame.length > 30000)
  await p.selectOption('#opening-locale', 'zh-CN')
  assert.equal(await p.inputValue('#opening-subtitle'), '留一盏灯。')
  assert.notEqual(await preview(), frame)
  await check(false)
  assert.ok(await p.isHidden('#opening-preview'))
  await p.click('#close')
  await p.click('#export')
  await check(true)
  assert.equal(await p.inputValue('#opening-clip'), 'on')
  assert.equal(await p.inputValue('#opening-subtitle'), '留一盏灯。')
  await p.click('#opening-panel summary')
  await p.click('#close')
}

/** @brief 页面级存档可跨重开，但每次测试使用独立的浏览器上下文。 */
export async function playOpening(browser, html, d = importFile(html)) {
  assert.equal(d.opening.slots, 7)
  assert.equal(d.opening.side, 'right')
  assert.equal(d.opening.still, true)
  assert.equal(d.opening.subtitle.en, 'Leave a light on.')
  assert.deepEqual(d.opening.art, { source: 'port', clip: 'on', fit: 'contain' })
  assert.equal(d.locale, 'zh-CN')
  const p = await browser.newPage({ hasTouch: true, viewport: { width: 1080, height: 780 } })
  p.setDefaultTimeout(8500)
  const base = 'https://title.invalid/'
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.context().setOffline(true)
  await p.route('**/*', (r) => {
    if (r.request().url() !== base) {
      errors.push(r.request().url())
      return r.abort()
    }
    return r.fulfill({ body: html, contentType: 'text/html;charset=utf-8' })
  })
  const focus = (k) => p.waitForSelector('main[data-focus="' + k + '"]')
  const map = () => p.waitForSelector('main:not([data-cover]) canvas[data-stage=map]')
  const keys = async (...sequence) => {
    for (const key of sequence) {
      await p.keyboard.press(key)
      await p.evaluate(nextInputStep)
    }
  }
  const tap = async (x, y) => {
    const b = await p.locator('canvas').boundingBox()
    await p.touchscreen.tap(b.x + (x * b.width) / 768, b.y + (y * b.height) / 432)
    await p.evaluate(nextInputStep)
  }
  const read = (k) => p.evaluate((k) => localStorage.getItem(k), k)
  const slot = 'ultra:' + d.id
  const prefs = 'project-ultra:preferences:' + d.id
  try {
    await p.goto(base)
    await focus('new')
    assert.equal(await p.textContent('#title-status'), '少了一寸的影子 · 新的旅程')
    await tap(40, 300)
    await focus('new')
    await tap(496, 320)
    await p.waitForSelector('#credits[open]')
    await p.keyboard.press('Escape')
    await p.waitForSelector('#credits', { state: 'hidden' })
    await focus('credits')
    await tap(500, 275)
    await focus('language')
    await keys('ArrowLeft', 'ArrowDown', 'ArrowLeft')
    await focus('music')
    assert.equal(await p.getAttribute('html', 'lang'), 'ja')
    const v = JSON.parse(await read(prefs))
    assert.equal(v.music, 0.52)
    assert.equal(v.locale, 'ja')
    await keys('ArrowDown', 'ArrowDown', 'ArrowDown')
    await focus('touch')
    assert.equal(await p.getAttribute('#directions', 'data-layout'), 'dpad')
    await keys('ArrowRight', 'ArrowDown')
    await focus('motion')
    await keys('ArrowRight', 'ArrowDown', 'z')
    await focus('flashes')
    const prefs2 = JSON.parse(await read(prefs))
    assert.equal(prefs2.motion, 'reduced')
    assert.equal(prefs2.flashes, 'reduced')
    assert.equal(prefs2.music, v.music)
    assert.equal(prefs2.controls.touch, 'joystick')
    await keys('x')
    await tap(496, 179)
    // 首幕的门铃在 586 ms 后响起。先走完这三句，再保存已记住相遇的进度。
    const speech = p.locator('canvas[data-stage=dialogue]')
    await speech.waitFor()
    const seen = new Set()
    for (let i = 0; i < 12 && (await speech.count()); i++) {
      seen.add(await speech.getAttribute('data-line'))
      await keys('z')
    }
    assert.equal(seen.size, 3)
    await map()
    await p.click('[data-store=save]')
    await p.waitForSelector('canvas[data-activity="save/menu"]')
    await keys('ArrowDown', 'ArrowDown', 'z', 'x')
    await map()
    const progress = await read(slot + ':2')
    assert.equal(JSON.parse(progress).project, d.id)
    assert.ok(JSON.parse(progress).world.flags.includes('pier.circuit.A'))
    assert.equal(await read(slot), null)
    await p.reload()
    await focus('continue')
    assert.equal(await p.getAttribute('html', 'lang'), 'ja')
    assert.equal(await p.getAttribute('#directions', 'data-layout'), 'joystick')
    await keys('z')
    await focus('file/2')
    await keys('ArrowRight')
    await focus('file/3')
    await keys('ArrowLeft', 'ArrowDown', 'ArrowDown', 'z')
    await map()
    await p.click('#home')
    await focus('resume')
    await keys('ArrowUp', 'z')
    await focus('keep')
    await keys('z', 'x')
    await map()
    await p.click('[data-store=load]')
    await focus('file/2')
    await keys('ArrowDown', 'z')
    await p.waitForSelector('#files[open]')
    const doc = await downloadSave(p, 2)
    assert.equal(doc.toString('utf8'), progress)
    await p.keyboard.press('Escape')
    await p.waitForSelector('#files', { state: 'hidden' })
    await focus('transfer')
    assert.equal(await read(slot + ':2'), progress)
    await portable(browser, html, doc)
    await embeddedSave(browser, html, doc)
    await touchControls(browser, html)
    await controlOptions(browser, html)
    assert.deepEqual(errors, [])
    console.log('PASS 离线封面、触摸目标、署名、音量、语言、跨页选档、刷新读档和重开取消')
  } finally {
    await p.close()
  }
}
