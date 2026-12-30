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
