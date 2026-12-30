/** @file 混音条件只读战局。控制台和作者页切换预览不会改变下一次选招。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { arrangement, readMix, freshStem } from '../src/maker/project/mix.ts'
import { readDraft } from '../src/maker/project/draft.ts'
import { whalelight } from '../src/maker/examples/market.ts'
import { sceneLoop } from '../src/player/index.ts'
import { loadDraft } from './walk.mjs'
test('混音条件从普通剧本往返，拒绝跨组件的无效声部和角色引用', () => {
  const d = whalelight()
  assert.deepEqual(readDraft(d), d)
  const invalid = [
    { level: -1 },
    { mode: 'each' },
    { rest: 1.5 },
    { level: 103 },
    { tests: Array(5).fill({}) },
    { tests: [{ fact: 'active', who: 'enemy-9', op: 'eq', value: 1 }] },
    { tests: [{ fact: 'hp', op: 'eq', value: 200 }] },
  ]
  for (const bad of invalid)
    assert.throws(() => readMix({ lead: { ...freshStem(), ...bad } }, 'mix', new Set()), /mix.lead/)
  assert.throws(() => readMix(d.lineups[0].mix, 'climate.mix'), /mix.lead.tests/)
  assert.throws(() => readMix({ invalid: freshStem() }, 'mix'), /mix.invalid/)
})
test('按事实全满足或任一满足。无上一波不等于擦弹零次，缺席演员也不等于已退场', () => {
  const d = whalelight(),
    g = loadDraft(d),
    battle = g.encounter('dusk')
  const options = {
    ...freshStem(),
    rest: 8,
    level: 63,
    tests: [
      { fact: 'grazes', op: 'eq', value: 0 },
      { fact: 'present', op: 'gte', value: 2 },
    ],
  }
  const get = arrangement('world', {
    lead: options,
    bass: { ...options, mode: 'any' },
    pulse: { ...options, tests: [{ fact: 'active', who: 'enemy-2', op: 'eq', value: 0 }] },
  })
  const original = JSON.stringify(g.save())
  const score = get(battle)
  assert.equal(score.mix.lead, 0.08)
  assert.equal(score.mix.bass, 0.63)
  assert.equal(score.mix.pulse, 0.08)
  assert.equal(score.lines, sceneLoop('world').lines)
  for (let i = 0; i < 120; i++) assert.equal(get(battle), score)
  assert.equal(JSON.stringify(g.save()), original)
  assert.equal(arrangement('quiet', { pulse: options })(battle).mix.pulse, undefined)
  assert.equal(arrangement('off', { lead: options })(battle), 'off')
  battle.dispose()
  g.dispose()
})

test('信号表能从地图开关回溯到声部。暂时撤下不抹除编配，不能误删其比较目标', async () => {
  const { wiring } = await import('../src/maker/editor/wiring/catalog.ts')
  const { releaseRole, scoreUse } = await import('../src/maker/casting.ts')
  const { assignRole } = await import('../src/maker/battle-book.ts')
  const d = whalelight(),
    first = d.lineups[0]
  const port = () => wiring(d).N.inputs.find((p) => p.at.kind === 'mix')
  assert.deepEqual(port().at, { kind: 'mix', battle: 'battle-1', part: 'answer' })
  assert.equal(port().inactive, false)
  d.lineups[1].song = 'off'
  assert.equal(port().inactive, true)
  assert.ok(assignRole(d, 'dusk', 'enemy-1', false))
  assert.deepEqual(scoreUse(d, 'enemy-1'), { battle: 'dusk', part: 'answer' })
  delete first.mix.answer
  assert.equal(scoreUse(d, 'enemy-1').part, 'pulse')
  assert.equal(releaseRole(d, 'enemy-1'), false)
  delete first.mix.pulse
  assert.equal(scoreUse(d, 'enemy-1'), undefined)
})
test('独听、条件试听和取消都不改变原稿。跨声部撤销和重做恢复原来选中的乐器', async () => {
  const { Mixing } = await import('../src/maker/editor/music/book.ts')
  const d = whalelight(),
    group = d.lineups[0],
    before = structuredClone(group)
  const b = new Mixing(group, true, 'answer')
  b.muted.add('answer')
  b.solo = true
  assert.equal(b.listen().mix.bass, 0)
  assert.equal(b.listen().mix.answer, 0)
  b.edit((r) => {
    r.rest = 16
  }, 'level')
  b.edit((r) => {
    r.rest = 37
  }, 'level')
  assert.equal(b.listen().mix.answer, 0.37)
  b.select('air')
  b.edit((r) => {
    r.level = 40
  })
  b.choose('quiet')
  assert.ok(b.undo() && b.undo() && b.undo())
  assert.equal(b.part, 'answer')
  assert.equal(b.song, 'clatter')
  assert.equal(b.row.rest, 0)
  assert.deepEqual(group, before)
  assert.ok(b.undo(true))
  b.save(group)
  assert.equal(group.mix.answer.rest, 37)
  assert.equal(group.mix.bass, undefined)
  b.edit()
  assert.ok(!b.has('answer'))
  assert.equal(group.mix.answer.rest, 37)
})
