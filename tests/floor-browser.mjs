/** @file 离线操作地面编辑器，从指针、触摸和键盘到图层试玩、触发记录、导出再导入。 */
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { importFile } from '../src/maker/files.ts'
import { gardenId } from '../src/kit/index.ts'
import { exchangeFloor } from './tiled-browser.mjs'
import { nextInputStep } from './input-step.mjs'

const cell = (x, y) => x + y * 32

export async function authorFloor(page) {
  const hit = (id) => page.click('#' + id)
  const layer = (key) => page.selectOption('#floor-layer', key)
  const ink = (id) => page.click('[data-tile="' + id + '"]')
  const tool = (id) => page.click('[data-tool="' + id + '"]')
  const ground = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem('ultra:maker:pier:1')).map.ground)
  const game = page.locator('#game')
  const point = async (x, y) => {
    const r = await game.boundingBox()
    return [r.x + ((x + 0.5) * r.width) / 32, r.y + ((y + 0.5) * r.height) / 18]
  }
  const aim = async (x, y) => page.mouse.move(...(await point(x, y)))
  const drag = async (x, y, a, b) => {
    await aim(x, y)
    await page.mouse.down()
    await aim(a, b)
    await page.mouse.up()
  }
  const channel = (v) => page.locator('#field-channels').filter({ hasText: v }).waitFor()
  await page.click('[data-tab="map"]')
  await hit('floor-tab')
  await hit('floor-moon')
  const original = await ground()
  assert.equal(original.plates.length, 2)
  assert.equal(original.layers.H.filter(Boolean).length, 10)
  await hit('undo')
  await page.waitForSelector('#floor-intro')
  await hit('redo')
  await exchangeFloor(page)
  await page.check('#floor-routes')
  const route = (state) => page.waitForSelector('#floor-readout[data-route="' + state + '"]')
  await aim(16, 4)
  await route('apart')
  await aim(14, 9)
  await route('blocked')
  await layer('H')
  await aim(16, 4)
  await route('path')
  assert.match(await page.textContent('#floor-readout'), /\d+ px/)
  await layer('safe')
  await aim(16, 4)
  await route('apart')
  await page.click('#floor-stack summary')
  await page.click('[data-lower=H]')
  await route('path')
  await page.click('[data-lower=B]')
  await hit('try')
  await channel('B · H')
  await hit('stop')
  await layer('B')
  assert.ok(await page.isDisabled('[data-lower=H]'))
  await aim(16, 4)
  await route('apart')
  await layer('done')
  await aim(16, 4)
  await route('path')
  await hit('floor-solo')
  await route('apart')
  await page.click('#floor-stack summary')
  assert.deepEqual(await ground(), original)
  await page.uncheck('#floor-routes')
  await layer('base')
  await ink('petals')
  await drag(6, 12, 24, 12)
  assert.ok(
    (await ground()).base.slice(cell(6, 12), cell(25, 12)).every((v) => v === gardenId('petals')),
  )
  await hit('undo')
  assert.deepEqual(await ground(), original)

  await layer('safe')
  await ink('pool')
  await tool('box')
  await drag(1, 1, 4, 3)
  assert.equal((await ground()).layers.safe.filter((v) => v === gardenId('pool', true)).length, 12)
  await tool('block')
  await page.uncheck('#floor-solid')
  await page.touchscreen.tap(...(await point(1, 1)))
  assert.equal((await ground()).layers.safe[cell(1, 1)], gardenId('pool'))
  await tool('sample')
  await page.mouse.click(...(await point(1, 1)))
  assert.equal(await page.isChecked('#floor-solid'), false)
  assert.equal(await page.getAttribute('[data-tile="pool"]', 'aria-pressed'), 'true')
  await game.focus()
  await page.keyboard.press('5')
  await page.keyboard.down('Space')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.up('Space')
  assert.deepEqual((await ground()).layers.safe.slice(cell(1, 1), cell(3, 1)), [0, 0])
  await page.keyboard.down('Space')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Escape')
  await page.keyboard.up('Space')
  assert.equal((await ground()).layers.safe.filter(Boolean).length, 10)
  await hit('undo')
  assert.equal((await ground()).layers.safe.filter(Boolean).length, 12)
  await ink('wall')
  await page.mouse.click(...(await point(12, 13)))
  assert.equal(await page.isVisible('#floor-message'), true)
  assert.equal((await ground()).layers.safe[cell(12, 13)], 0)

  // 以 (10,6) 为中心放大四倍，半屏向右后中心应为 (14,6)。
  await tool('sample')
  await page.touchscreen.tap(...(await point(10, 6)))
  await hit('floor-in')
  await hit('floor-in')
  await hit('floor-right')
  await page.evaluate(nextInputStep)
  assert.equal(await page.textContent('#floor-fit'), '4×')
  await ink('bloom')
  await page.touchscreen.tap(...(await point(15.5, 8.5)))
  assert.equal((await ground()).layers.safe[cell(14, 6)], gardenId('bloom'))
  await hit('undo')
  await hit('floor-fit')
  await layer('H')
  await tool('plate')
  await page.selectOption('#floor-channel', 'H')
  await page.selectOption('#floor-write', 'on')
  await page.selectOption('#floor-edge', 'enter')
  await page.touchscreen.tap(...(await point(11, 13)))
  const result = await ground()
  assert.equal(result.plates.length, 3)
  await hit('try')
  await channel('H')
  await hit('stop')
  await hit('play')
  await channel('—')
  await page.keyboard.down('ArrowLeft')
  await channel('H')
  await page.keyboard.up('ArrowLeft')
  await page.waitForSelector('#field-history [data-signal="tile:enter"]')
  await page.waitForSelector('#field-history [data-signal="tile:change"][data-result="10"]')
  await hit('stop')
  await hit('objects-tab')
  assert.ok(await page.isVisible('#piece-preview'))
  await page.click('[data-wire="H"]')
  await hit('try')
  await channel('H')
  await hit('stop')

  await hit('route-tab')
  await page.mouse.click(...(await point(16, 4)))
  await hit('floor-tab')
  await page.click('#floor-replace summary')
  assert.ok(await page.isDisabled('#floor-pier'))
  await hit('undo')
  assert.ok(await page.isEnabled('#floor-pier'))
  await hit('floor-pier')
  assert.ok(await page.isVisible('#floor-intro'))
  await hit('undo')
  assert.deepEqual(await ground(), result)
  await hit('export')
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    page.click('dialog [data-download=html]'),
  ])
  const body = await readFile(await file.path(), 'utf8')
  assert.deepEqual(importFile(body).map.ground, result)
  const trial = await page.context().browser().newPage()
  const errors = []
  trial.on('pageerror', (e) => errors.push(e.message))
  try {
    await trial.route('**/*', (r) =>
      r.request().url() === 'https://pool.invalid/'
        ? r.fulfill({ body, contentType: 'text/html;charset=utf-8' })
        : r.abort(),
    )
    await trial.goto('https://pool.invalid/')
    await trial.waitForSelector('canvas[data-state=map]')
    await trial.context().setOffline(true)
    await trial.keyboard.down('ArrowLeft')
    await trial.evaluate(nextInputStep)
    await trial.keyboard.up('ArrowLeft')
    const bridge = await trial.evaluate(async () => {
      const c = document.querySelector('canvas').getContext('2d')
      for (let i = 0; i < 10; i++) {
        await new Promise((r) => requestAnimationFrame(r))
        const [r, g, b] = c.getImageData(389, 204, 1, 1).data
        if (r > b && r > g) return true
      }
      return false
    })
    assert.equal(bridge, true)
    assert.deepEqual(errors, [])
  } finally {
    await trial.close()
  }
  await hit('new')
  await page.waitForSelector('#game[data-state="edit/story"]')
  console.log('PASS 地面模板、一笔撤销、独立碰撞、按键与触控、信号取景、坐标保护、导出后实走触发木桥')
}
