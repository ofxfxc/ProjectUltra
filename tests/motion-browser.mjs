/** @file 从真实表单到离线单页。交接和切镜只依赖导出稿中的角色与事件引用。 */
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { importFile } from '../src/maker/files.ts'
import { nextInputStep } from './input-step.mjs'

async function drag(p, source, target) {
  const canvas = p.locator('#move-stage')
  await canvas.scrollIntoViewIfNeeded()
  const box = await canvas.boundingBox()
  const at = ([x, y], steps = 1) =>
    p.mouse.move(box.x + (x * box.width) / 768, box.y + (y * box.height) / 432, { steps })
  await at(source)
  await p.mouse.down()
  await at(target, 5)
  await p.mouse.up()
}

export async function authorMotion(p, shot = async () => {}) {
  const hit = (id) => p.click('#' + id)
  const set = (id, v) => p.selectOption('#' + id, v)
  const val = (id) => p.inputValue('#' + id)
  const fill = (id, v) => p.fill('#' + id, String(v))
  const data = () => p.evaluate(() => JSON.parse(localStorage.getItem('ultra:maker:pier:1')))
  const open = async (id) => {
    if (await p.isHidden('#' + id)) await hit('room-more')
    await hit(id)
  }
  if (await p.isVisible('#close')) await hit('close')
  await p.setViewportSize({ width: 1360, height: 900 })
  await hit('new')
  await set('lang', 'zh-CN')
  await p.click('[data-tab=map]')
  await open('lens-open')
  await hit('lens-apply')
  await open('move-open')
  await hit('move-cast')
  await hit('move-add')
  await p.keyboard.press('Space')
  await p.waitForSelector('#move-stage[data-play=true]')
  await p.keyboard.press('Escape')
  await p.waitForSelector('#move-dialog', { state: 'hidden' })
  assert.equal((await data()).paths, undefined)
  await hit('move-open')
  await hit('move-cast')
  await hit('move-add')
  const first = await val('move-actor')
  assert.equal(await val('move-entry-path'), 'path-1')
  const at = [+(await val('move-stop-x')), +(await val('move-stop-y'))]
  await hit('move-snap')
  await drag(p, at, [129, 303])
  assert.deepEqual([await val('move-stop-x'), await val('move-stop-y')], ['120', '302'])
  await p.keyboard.press('Shift+ArrowLeft')
  assert.equal(await val('move-stop-x'), '112')
  await p.keyboard.press('Control+z')
  assert.equal(await val('move-stop-x'), '120')
  await hit('move-undo')
  assert.equal(+(await val('move-stop-x')), at[0])
  await hit('move-redo')
  await hit('move-append')
  await hit('move-left')
  await hit('move-cut')
  assert.equal(await p.locator('#move-order button').count(), 2)
  await fill('move-path-name', '敲三下')
  await set('move-path-end', 'stay')
  await fill('move-stop-x', 96)
  await fill('move-stop-y', 342)
  await fill('move-stop-wait', 125)
  await fill('move-stop-pace', 330)
  await hit('move-stop-run')
  await set('move-stop-dir', 'left')
  await fill('move-stop-cue', '交班')
  await fill('move-stop-cue', '<no>')
  assert.equal(await p.getAttribute('#move-stop-cue', 'aria-invalid'), 'true')
  await p.focus('#move-stop-wait')
  assert.equal(await val('move-stop-cue'), '交班')
  assert.match(await p.getAttribute('#move-entry-path', 'title'), /敲三下/)
  await hit('move-step')
  assert.equal(await p.getAttribute('#move-stage', 'data-frame'), '1')
  await hit('move-play')
  await p.waitForSelector('#move-stage[data-status="arrived"]')
  await hit('move-play')
  await hit('move-reset')
  await hit('move-cast')
  const second = await val('move-actor')
  assert.notEqual(first, second)
  await hit('move-add')
  await fill('move-path-name', '放下船梯')
  await set('move-path-end', 'stay')
  await fill('move-stop-x', 625)
  await fill('move-stop-y', 358)
  await fill('move-stop-pace', 430)
  await set('move-stop-dir', 'up')
  await fill('move-stop-cue', '下船')
  await set('move-entry-path', '')
  await p.click('#move-watch summary')
  await hit('move-chase-active')
  await fill('move-chase-fov', 180)
  await shot('watch')
  await hit('move-undo')
  await hit('move-undo')
  assert.ok(!(await p.isChecked('#move-chase-active')))
  await set('move-mode', 'all')
  await hit('move-lens')
  await hit('move-step')
  assert.ok(await p.isDisabled('#move-ink'))
  await hit('move-reset')
  await hit('move-apply')
  assert.equal(await val('piece-list'), second)
  await hit('undo')
  assert.equal((await data()).paths, undefined)
  await hit('redo')
  const d = await data()
  assert.equal(d.paths.length, 2)
  assert.equal(d.pieces[0].motion.path, 'path-1')
  assert.equal(d.pieces[1].motion.path, undefined)
  assert.ok(d.art.bindings['portrait/' + second])
  await set('piece-list', second)
  await hit('piece-move')
  assert.equal(await val('move-actor'), second)
  await hit('move-cancel')
  await open('logic-open')
  await hit('logic-create')
  await fill('logic-name', '轮到你了')
  await set('logic-test-0-type', 'heard')
  await set('logic-test-0-event', 'marker')
  await set('logic-test-0-actor', first)
  await fill('logic-test-0-name', '交班')
  await set('logic-action-0-type', 'follow')
  await set('logic-action-0-actor', second)
  await set('logic-action-0-other', first)
  await set('logic-action-0-type', 'steer')
  await set('logic-action-0-mode', 'resume')
  await set('logic-action-0-type', 'course')
  assert.equal(await val('logic-action-0-actor'), second)
  await set('logic-action-0-path', 'path-2')
  await hit('logic-add')
  await fill('logic-name', '船梯落地')
  await set('logic-test-0-type', 'journey')
  await set('logic-test-0-actor', second)
  await set('logic-test-0-state', 'arrived')
  await set('logic-action-0-channel', 'O')
  await hit('logic-add-action')
  await set('logic-action-1-type', 'focus')
  await set('logic-action-1-shot', 'view-2')
  await hit('logic-apply')
  await open('move-open')
  await set('move-actor', second)
  await set('move-path', 'path-2')
  assert.ok(await p.isDisabled('#move-delete'))
  assert.match(await p.innerText('#move-references'), /轮到你了/)
  await set('move-mode', 'all')
  await hit('move-play')
  await p.waitForSelector('#move-stage[data-status="arrived"]')
  await shot('relay')
  await hit('move-reset')
  await hit('move-cancel')
  for (const [lang, width] of [
    ['en', 320],
    ['ja', 390],
  ]) {
    await set('lang', lang)
    await p.setViewportSize({ width, height: 760 })
    await open('move-open')
    assert.deepEqual(
      await p
        .locator('#move-dialog,.move-settings,.move-space,.move-work,.move-head')
        .evaluateAll((rows) =>
          rows.filter((n) => n.clientWidth + 1 < n.scrollWidth).map((n) => n.id || n.className),
        ),
      [],
    )
    await shot(lang)
    await hit('move-cancel')
  }
  await p.setViewportSize({ width: 1360, height: 900 })
  await hit('export')
  const [file] = await Promise.all([p.waitForEvent('download'), p.click('dialog [data-download=html]')])
  const html = await readFile(await file.path(), 'utf8')
  const copy = importFile(html)
  assert.equal(copy.logic[0].tests[0].topic, 'cue.交班')
  assert.deepEqual(copy.paths, d.paths)
  assert.ok(copy.art.bindings['npc/' + first])
  if (await p.isVisible('#close')) await hit('close')
  console.log('PASS 移动对象、路线、路点吸附、三语排练、撤销、交接规则和导出')
  return html
}

/** @brief 只有第二人到站才能切镜。存档中的两个行程保留各自的坐标与朝向。 */
export async function playMotion(browser, html) {
  const p = await browser.newPage({ viewport: { width: 1200, height: 820 } })
  const errors = []
  const url = 'https://motion.invalid/'
  try {
    p.setDefaultTimeout(25000)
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
    const idle = () =>
      p.waitForSelector('canvas[data-state=map][data-camera="view-2"]:not([data-moving])')
    await idle()
    const save = async () => {
      await p.evaluate(nextInputStep)
      await p.click('[data-store=save]')
      return p.evaluate(
        () =>
          Object.keys(localStorage)
            .filter((k) => k.startsWith('ultra:'))
            .map((k) => JSON.parse(localStorage.getItem(k)))
            .find((v) => v?.world?.components).world,
      )
    }
    const before = await save()
    assert.ok(before.flags.includes('pier.circuit.O'))
    const feet = (w) =>
      w.agents
        .filter((a) => a.journey)
        .map((a) => [a.x, a.y, a.dir])
        .sort((a, b) => a[0] - b[0])
    assert.deepEqual(feet(before), [
      [96, 342, 'left'],
      [625, 358, 'up'],
    ])
    await p.keyboard.press('v')
    await p.waitForSelector('canvas[data-state=map][data-camera="view-0"]:not([data-moving])')
    await p.click('[data-store=load]')
    await idle()
    assert.deepEqual(feet(await save()), feet(before))
    assert.deepEqual(errors, [])
    console.log('PASS 两人交接、终点切镜和读档后独立行程')
  } finally {
    await p.close()
  }
}
