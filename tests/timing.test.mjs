import { test } from 'node:test'
import assert from 'node:assert/strict'
import { AttackTrack, Encounter } from '../src/engine/index.ts'

test('共用时间轴允许同一击同时命中多人，错过的成员不吃掉下一位的输入', () => {
  const a = new AttackTrack([2, 0, 1], { spacing: [0, 0.4], lead: 1, perfect: 0.05 })
  assert.equal(a.next.actor, 2)
  assert.deepEqual(
    a.rows.map((e) => e.at),
    [1, 1, 1.4],
  )
  assert.equal(a.advance(0.97, true).length, 2)
  assert.equal(a.next.actor, 1)
  a.advance(0.429, true)
  assert.deepEqual(a.scores, [1, 1, 1])
  assert.equal(a.next, undefined)
  const b = new AttackTrack([0, 1, 2], { lead: 1, spacing: 0.4 })
  b.advance(1.4, true)
  b.advance(1, false)
  assert.deepEqual(b.scores, [0, 1, 0])
})
test('节奏按绝对时间采样，掉帧不会吞掉别人的按键，提前输入只降低该成员的倍率', () => {
  const sample = (rate) => {
    const a = new AttackTrack([0, 1, 2], { lead: 1, spacing: 0.5 })
    for (let i = 1; i <= rate * 2; i++) a.advance(1 / rate, [0.5, 1.5, 2].includes(i / rate))
    return a.scores
  }
  const results = sample(30)
  assert.ok(results[0] < 0.5 && results[0] > 0.15)
  assert.ok(Math.abs(results[0] - sample(144)[0]) < 1e-8)
  assert.deepEqual(results.slice(1), [1, 1])
})
test('省略节奏时每个成员有独立起跑时间，异常参数立即报错', () => {
  const a = new AttackTrack([1, 2])
  a.advance(0.65, true)
  assert.equal(a.meter, 0)
  a.advance(0.975, true)
  assert.equal(a.scores[2], 1)
  assert.throws(() => new AttackTrack([1, 1]), RangeError)
  assert.throws(() => new AttackTrack([0], { spacing: [] }), RangeError)
  assert.throws(() => new AttackTrack([0], { spacing: [NaN] }), RangeError)
  assert.throws(() => new AttackTrack([0], { lead: 0 }), RangeError)
  assert.throws(() => a.advance(-1, false), RangeError)
  assert.throws(
    () => new Encounter({ rules: { timing: { perfect: 0.4 } }, waves: [() => ({})] }, []),
    /时序/,
  )
})

test('早按过滤支持同拍、迟到和大步长，省略 early 保持旧行为', () => {
  const a = new AttackTrack([2, 0, 1], { early: 0.4, lead: 1, late: 0.2, spacing: [0, 0.9] })
  assert.equal(a.advance(0.59, true).length, 0)
  assert.ok(a.premature && !a.ready)
  assert.deepEqual(
    a.advance(0.01, true).map((x) => x.actor),
    [2, 0],
  )
  assert.equal(a.premature, false)
  assert.equal(a.advance(0.8, true).length, 0)
  assert.ok(a.premature)
  assert.equal(a.advance(0.5, true)[0].quality, 1)
  assert.equal(a.ready, false)
  const big = new AttackTrack([2, 1], { early: 0.2, lead: 1, spacing: 1 })
  assert.deepEqual(
    big.advance(1.35, true).map((l) => l.quality),
    [0],
  )
  assert.ok(big.premature)
  assert.equal(big.next.actor, 1)
  assert.equal(new AttackTrack([0], { lead: 2 }).advance(0, true).length, 1)
  for (const early of [NaN, 0, -1, 0.02]) assert.throws(() => new AttackTrack([0], { early }), /时序/)
})

test('满伤边界容忍浮点误差，恶意或溢出间隔不会生成卡死的轨道', () => {
  for (const t of [0.95, 1.05])
    assert.equal(new AttackTrack([0], { lead: 1, perfect: 0.05 }).advance(t, true)[0].quality, 1)
  assert.throws(() => new AttackTrack([0], { spacing: { length: 2 ** 30 } }), /间隔/)
  assert.throws(() => new AttackTrack([0, 1], { lead: 1e308, spacing: 1e308 }), /溢出/)
})
