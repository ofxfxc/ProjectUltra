/** @file 尝试饶恕按敌人实例配置。满值离场与获得最后一点的时刻分开。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Combat, I18n } from '../src/engine/index.ts'

const hero = { name: 'Lan', hp: 20, attack: 5, skills: [] }
const enemy = { name: 'Ada', hp: 50, acts: [] }
const spare = { kind: 'spare', target: 0 }

test('各自累计，不能越过当前阶段上限。下一位队友可立即接手饶恕', () => {
  const c = new Combat(
    [hero, hero, hero],
    [{ ...enemy, spareGain: 65, gates: [{ hp: 15, mercy: 80 }] }, enemy],
  )
  for (const target of [0, 0, 1]) assert.ok(c.plan({ ...spare, target }))
  c.resolve()
  assert.deepEqual(
    c.results.map((r) => r.changes[0]?.amount),
    [65, 15, undefined],
  )
  assert.deepEqual(
    c.enemies.map((e) => e.mercy),
    [80, 0],
  )
  assert.equal(c.enemies[0].outcome, undefined)
  for (const tag of ['zh-CN', 'en', 'ja']) {
    const i = new I18n(tag)
    assert.match(i.resolve(c.lastReport[1]), /15%/)
  }
  c.endWave()
  assert.equal(c.enemies[0].stage, 1)
  for (let i = 0; i < 3; i++) c.plan(spare)
  c.resolve()
  assert.deepEqual(
    c.results.map((r) => r.changes[0]?.kind),
    ['mercy', 'spared', undefined],
  )
  assert.equal(c.results[0].changes[0].amount, 20)
  assert.equal(c.enemies[0].outcome, 'spared')
})

test('拒绝饶恕的脚本可读取上一位队员的进度并发出不同动作。执行失败时整回合回滚', () => {
  let bad = true
  const c = new Combat(
    [hero, hero],
    [
      {
        ...enemy,
        spareGain: 15,
        onRefuse: (h, e, ctx) => {
          if (ctx.actor === 0) return { message: 'One' }
          if (bad) return { mercy: -1 }
          assert.equal(ctx.data.stamp, 'star')
          assert.equal(ctx.target, 0)
          return { message: 'Two', mercy: e.mercy + 20, fatigue: 100 }
        },
      },
    ],
  )
  c.plan(spare)
  c.plan({ ...spare, data: { stamp: 'star' } })
  assert.throws(() => c.resolve())
  assert.equal(c.enemies[0].mercy, 0)
  assert.equal(c.rejected.actor, 1)
  bad = false
  assert.deepEqual(c.resolve(), ['One', 'Two'])
  assert.equal(c.enemies[0].mercy, 50)
  assert.equal(c.enemies[0].tired, true)
  for (const spareGain of [-1, 1.1, 101, '15', null])
    assert.throws(() => new Combat([hero], [{ ...enemy, spareGain }]))
})
