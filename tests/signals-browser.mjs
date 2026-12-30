/** @file 多张地图同时有地板，单次写入只应播报一次，导航不能误选另一个编辑器中的对象。 */
import assert from 'node:assert/strict'
import { dayOff } from '../src/maker/examples/holiday.ts'
import { draftText, importFile } from '../src/maker/files.ts'
import { freshClimate } from '../src/maker/project/climate.ts'
import { gardenId } from '../src/kit/index.ts'
import { newRule } from '../src/maker/project/logic/model.ts'

export function probeBook() {
  const d = dayOff()
  d.lines['zh-CN'].title = '联动检查'
  const floor = d.map.ground
  const next = newRule(d.logic, 'O')
  next.title = '亮灯'
  next.tests = [{ type: 'always' }]
  next.rise = 150
  d.logic.push(next)
  floor.layers.O = floor.base.map((v, i) => (i === 56 ? gardenId('grass') : 0))
  floor.plates.push({ cell: 28, edge: 'leave', channel: 'O', write: 'off' })
  d.art.bindings['npc/prop-wind'].routes.push({ input: 'switch/O/on', clip: 'alert' })
  d.climate = [freshClimate(), { ...freshClimate(), when: 'O', kind: 'rain' }]
  const rule = d.tactics.rules.at(-1)
  rule.tests = [{ fact: 'wireO', op: 'eq', value: 1 }]
  return d
}

export async function authorSignals(p, photo = async () => {}) {
  const hit = (id) => p.click('#' + id)
  const get = (id) => p.inputValue('#' + id)
  const tab = (name) => p.click('[data-tab="' + name + '"]')
  const visit = async (kind, side = 'readers') => {
    if (await p.isHidden('#wire-open')) await hit('room-more')
    await hit('wire-open')
    await p.click('#wire-index [data-circuit="O"]')
    await p.click('#wire-' + side + ' [data-kind="' + kind + '"]')
  }
  if (await p.isVisible('#close')) await hit('close')
  await hit('new')
  await tab('story')
  const d = probeBook()
  const raw = draftText(d)
  const original = importFile(raw)
  await p.setInputFiles('#file', {
    name: 'signals.json',
    mimeType: 'application/json',
    buffer: Buffer.from(raw),
  })
  await p.waitForFunction(() => document.querySelector('#edit-title')?.value === '联动检查')
  await tab('map')
  await visit('plate', 'sources')
  assert.equal(await get('floor-channel'), 'O')
  assert.equal(await get('floor-edge'), 'leave')
  await visit('climate')
  assert.equal(await get('sky-list'), '1')
  assert.equal(await get('sky-gate'), 'O')
  await visit('motion')
  assert.equal(await get('art-role'), 'npc/prop-wind')
  assert.equal(await get('art-action'), 'switch/O/on')
  await photo('wire-art')
  await hit('art-cancel')
  await visit('tactics')
  assert.equal(await get('rule'), String(d.tactics.rules.at(-1).id))
  assert.equal(await get('fact-0'), 'wireO')
  await tab('map')
  const stored = await p.evaluate(() => localStorage.getItem('ultra:maker:pier:1'))
  assert.deepEqual(importFile(stored), original)
  await hit('play')
  const log = p.locator('#field-history [data-signal="tile:change"]')
  await log.first().waitFor()
  assert.deepEqual(await log.evaluateAll((rows) => rows.map((row) => row.dataset.result)), ['1'])
  await photo('wire-field')
  await hit('stop')
  await hit('new')
  console.log('PASS 多张图的地板只播报一次，按触发来源定位天气、动作、敌人规则和踏板')
}
