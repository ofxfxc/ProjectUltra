/** @file 浏览器实际摆放与触发。按 Z 连续领取、开箱、拾取掉落、记录进度，然后对单页重复验证。 */
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { nextInputStep } from './input-step.mjs'
import { importFile } from '../src/maker/files.ts'

async function press(p, key = 'z') {
  await p.keyboard.press(key)
  await p.evaluate(nextInputStep)
}

/** @brief 导出后的同一个玩家存档，要能从存档点写入，刷新后由菜单读入并再次覆盖。 */
async function exported(page) {
  await page.click('#export')
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    page.click('dialog [data-download=html]'),
  ])
  const html = await readFile(await file.path(), 'utf8')
  const d = importFile(html)
  assert.equal(d.pieces.length, 5)
  const trial = await page.context().browser().newPage()
  trial.setDefaultTimeout(12000)
  const errors = []
  trial.on('pageerror', (e) => errors.push(e.message))
  try {
    // 拦截全部请求，只提供刚生成的单页。Firefox 在 offline 模式下会先于 route 拒绝首次导航。
    await trial.route('**/*', (r) =>
      r.request().url() === 'https://objects.invalid/'
        ? r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' })
        : r.abort(),
    )
    await trial.goto('https://objects.invalid/')
    const ready = () => trial.waitForSelector('canvas[data-state=map]')
    await ready()
    assert.equal(await trial.evaluate(() => localStorage.length), 0)
    for (let i = 0; i < 5; i++) await press(trial)
    const key = 'ultra:' + d.id
    await trial.waitForFunction((k) => localStorage.getItem(k) !== null, key)
    const inspect = () => trial.evaluate((k) => JSON.parse(localStorage.getItem(k)), key)
    const one = await inspect()
    assert.equal(one.campaign.gold, 34)
    for (const v of ['A', 'B']) assert.ok(one.world.flags.includes('pier.circuit.' + v))
    await trial.reload()
    await ready()
    await trial.click('[data-store=load]')
    await trial.evaluate(nextInputStep)
    await trial.click('[data-store=save]')
    const two = await inspect()
    assert.deepEqual(two.campaign, one.campaign)
    assert.deepEqual(two.world.flags, one.world.flags)
    assert.deepEqual(two.world.objects, one.world.objects)
    assert.deepEqual(errors, [])
  } finally {
    await trial.close()
    await page.bringToFront()
  }
  console.log('PASS 导出单页从存档点写入、刷新、菜单读档及再次保存，奖励与两个通道均保留')
}

export async function authorPieces(page) {
  const hit = (id) => page.locator('#' + id).click()
  const select = (k, v) => page.selectOption('#piece-' + k, v)
  const set = (k, v) => page.fill('#piece-' + k, String(v))
  const value = (k) => page.inputValue('#piece-' + k)
  const state = (name) => page.waitForSelector('#game[data-state="' + name + '"]')
  const channel = (v) => page.locator('#field-channels').filter({ hasText: v }).waitFor()
  const add = async (act, x) => {
    await select('template', act)
    await hit('piece-add')
    await set('x', x)
    await set('y', 334)
    await page.locator('#piece-y').blur()
    assert.equal(await value('y'), '334')
    assert.equal(await value('x'), String(x))
  }
  await page.click('[data-tab=map]')
  await hit('objects-tab')
  assert.ok(await page.isVisible('#piece-empty'))
  await add('take', 264)
  await select('sensor', 'key')
  await select('write', 'on')
  await set('amount', 23)
  await add('drop', 238)
  await select('show', 'on')
  await select('write', 'on')
  await select('channel', 'B')
  await set('amount', 11)
  await add('save', 327)
  await select('icon', 'flower')
  await select('pose', 'A')
  await set('text', '花开一刻')
  await select('show', 'on')
  await select('watch', 'B')
  const lamp = await value('list')
  await add('idle', 403)
  await add('switch', 476)
  const lever = await value('list')
  await hit('piece-copy')
  assert.notEqual(await value('list'), lever)
  await hit('piece-delete')
  assert.equal(await value('list'), lever)
  await hit('undo')
  assert.equal(await page.locator('#piece-list option').count(), 6)
  await hit('redo')
  await set('x', 288)
  assert.ok(await page.isVisible('#piece-blocked'))
  await page.locator('#piece-x').blur()
  assert.equal(await value('x'), '476')
  await page.evaluate(() => scrollTo(0, 0))
  const r = await page.locator('#game').boundingBox()
  const at = (x, y) => [r.x + (r.width * x) / 768, r.y + (r.height * y) / 432]
  await page.mouse.move(...at(476, 310))
  await page.mouse.down()
  await page.mouse.move(...at(603, 292), { steps: 6 })
  await page.mouse.up()
  assert.ok(Math.abs(Number(await value('x')) - 603) <= 2)
  await hit('undo')
  assert.equal(await value('x'), '476')
  await page.locator('#game').press('Shift+ArrowLeft')
  assert.equal(await value('x'), '468')
  await hit('undo')
  await page.touchscreen.tap(...at(684, 310))
  assert.ok(Math.abs(Number(await value('x')) - 684) <= 2)
  await hit('route-tab')
  await page.fill('#place-x', '238')
  assert.ok(await page.isVisible('#overlap'))
  assert.equal(await page.inputValue('#place-x'), '288')
  await hit('objects-tab')
  await select('list', lamp)
  assert.equal(await value('text'), '花开一刻')
  assert.equal(await value('pose'), 'A')
  await select('watch', 'H')
  assert.ok(await page.isVisible('#piece-unwired'))
  await select('watch', 'B')
  assert.ok(await page.isHidden('#piece-unwired'))
  await page.click('[data-wire=B]')
  await select('ending', 'safe')
  await hit('try')
  await state('world/world/false')
  await channel('B')
  await hit('stop')
  await hit('play')
  await state('world/world/false')
  await channel('—')
  for (const [i, result] of ['taken', 'spawned', 'taken'].entries()) {
    await press(page)
    await page.waitForFunction(
      (n) => document.querySelectorAll('#field-history li[data-result]').length === n,
      i + 1,
    )
    assert.equal(await page.getAttribute('#field-history li:last-child', 'data-result'), result)
  }
  await channel('A · B')
  assert.ok((await page.textContent('#field-assets')).startsWith('34 G'))
  await press(page)
  await page.waitForSelector('#game[data-activity="save/' + lamp + '"]')
  await press(page)
  await page.waitForSelector('#field-history [data-result=saved]')
  await press(page)
  await page.waitForSelector('#game[data-activity=""]')
  await hit('stop')
  assert.ok(await page.isVisible('#test-load'))
  await set('text', '另一座港口')
  assert.ok(await page.isHidden('#test-load'))
  await hit('undo')
  await hit('test-load')
  await channel('A · B')
  assert.ok((await page.textContent('#field-assets')).startsWith('34 G'))
  assert.equal(await page.locator('#field-history li').count(), 0)
  await hit('stop')
  assert.deepEqual(await page.evaluate(() => Object.keys(localStorage)), ['ultra:maker:pier:1'])
  console.log('PASS 物件指针落点、拖动、键盘、撤销、条件试玩、开箱、领取与当前草稿的临时档')
  await exported(page)
  await hit('new')
  await state('edit/story')
  assert.ok(await page.isHidden('#test-load'))
}
