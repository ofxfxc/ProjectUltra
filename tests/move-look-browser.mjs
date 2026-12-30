/** @file 从选招表配置临时界面并独立导出，检查与全场设置、复制品和撤销历史的边界。 */
import { readyLook } from './look-ready.mjs'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

export async function authorMoveLook(p) {
  const viewport = p.viewportSize()
  await p.click('#new')
  await p.selectOption('#lang', 'zh-CN')
  const click = (k) => p.click('#' + k),
    pick = (k, v) => p.selectOption('#' + k, v)
  const val = (k) => p.inputValue('#' + k)
  const cache = () => p.evaluate(() => JSON.parse(localStorage.getItem('ultra:maker:pier:1')))
  const part = async (id) => {
    await p.click('[data-look=' + id + ']')
    await readyLook(p, id)
  }
  await p.click('[data-tab=battle]')
  await click('rule-tab')
  await click('rule-add')
  await p.fill('#rule-say', '当心。\n潮水要倒着走了。')
  await click('rule-look')
  await readyLook(p, 'gauge')
  assert.equal(await val('look-scope'), 'move-1')
  await pick('look-gauge-flow', 'right')
  await pick('look-gauge-digits', 'numeric')
  await part('target')
  await pick('look-target-forecast', 'focused')
  await pick('look-target-readout', 'hp')
  await part('bubble')
  await p.fill('#look-bubble-size', '24')
  await p.fill('#look-bubble-width', '170')
  const [dl] = await Promise.all([p.waitForEvent('download'), click('look-plugin')])
  assert.ok(dl.suggestedFilename().endsWith('-look-enemy-0-rule-1.mjs'))
  assert.ok((await readFile(await dl.path(), 'utf8')).includes('api.forMoves'))
  const d = await cache()
  assert.equal(d.tactics.rules[0].look.bubble.width, 170)
  assert.equal(d.look, undefined)
  await pick('look-scope', 'all')
  await part('gauge')
  assert.equal(await val('look-gauge-flow'), 'up')
  await pick('look-scope', 'move-1')
  await click('look-back')
  assert.equal(await val('rule'), '1')
  assert.equal(await p.textContent('#rule-look-count'), '3')
  await click('rule-copy')
  await click('rule-look')
  assert.equal(await val('look-scope'), 'move-2')
  await pick('look-gauge-flow', 'left')
  assert.equal((await cache()).tactics.rules[0].look.gauge.flow, 'right')
  await click('undo')
  assert.equal(await val('look-gauge-flow'), 'right')
  for (const locale of ['en', 'ja', 'zh-CN']) {
    await pick('lang', locale)
    await p.setViewportSize({ width: 390, height: 810 })
    await p.locator('#look-scope').scrollIntoViewIfNeeded()
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  }

  await p.setViewportSize(viewport)
  await click('new')
  console.log('PASS 招式外观三语编辑、导出插件、复制和撤销')
}
