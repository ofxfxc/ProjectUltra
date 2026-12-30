/** @file 从选招表配置临时界面并独立导出，检查与全场设置、复制品和撤销历史的边界。 */
import { nextInputStep } from './input-step.mjs'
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
  await click('look-back')
  await click('rule-remove')
  await p.click('[data-tab=map]')
  await pick('trace-watch', 'look')
  await p.click('[data-tab=battle]')
  await click('try')
  await p.waitForSelector('#game[data-state="battle/command/false"]')
  for (const key of ['ArrowLeft', 'z', 'ArrowLeft', 'z', 'z']) {
    await p.keyboard.press(key)
    await p.evaluate(nextInputStep)
  }
  await p.waitForSelector('#trace-result[data-hit]')
  await click('trace-open')
  assert.match(await p.textContent('#trace-text'), /晚风蝶.*规则 1.*TP.*选敌.*气泡.*已执行/)
  assert.equal(await p.locator('#trace-list [data-kind=look]').count(), 2)
  await click('trace-visit')
  await readyLook(p, 'gauge')
  assert.equal(await val('look-scope'), 'move-1')
  assert.equal(await val('look-gauge-flow'), 'right')
  await click('new')
  console.log('PASS 招式外观三语编辑、导出插件、复制和撤销')
}
