import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Arena, continuousGraze, Encounter, composeWaves, combineGraze } from '../src/engine/index.ts'
import { Practice } from '../src/player/practice.ts'

const wave = {
  box: { left: 0, right: 160, top: 0, bottom: 160 },
  duration: 3,
  radius: 5,
  grazeRadius: 15,
  grazeRules: continuousGraze,
}
const hero = { name: 'mage', hp: 22, attack: 20, skills: [] }
const foe = { name: 'minion', hp: 100, acts: [] }
const noKeys = new Set()
const shot = { x: 105, y: 80, dx: 0, dy: 0, radius: 3, graze: 4, bonus: 0.1 }
const close = (x, y) => assert.ok(Math.abs(x - y) < 1e-8, [x, y].join(' ≠ '))

test('加成只扩大近擦圆。单弹定义和持续收益按相同系数结算，不影响拾取', () => {
  const plain = new Arena(wave)
  plain.emit(shot)
  plain.update(1 / 30, noKeys)
  assert.equal(plain.graze.count, 0)
  const a = new Arena({ ...wave, grazeBonus: { reach: 0.2, tp: 0.5, time: -0.25 } })
  assert.equal(a.radius, 5)
  assert.equal(a.graze.radius, 19)
  a.emit(shot)
  a.emit({ ...shot, x: 80, rule: 'tp', reward: 3 })
  a.update(1 / 120, noKeys)
  assert.equal(a.tp, 9)
  assert.equal(a.contacts.find((e) => e.kind === 'graze').amount, 6)
  assert.equal(a.contacts.find((e) => e.kind === 'pickup').amount, 3)
  close(a.graze.saved, 0.075)
  a.update(1, noKeys)
  assert.equal(a.tp, 15)
  assert.equal(a.graze.count, 1)
  close(a.graze.saved, 0.15)
  a.emit({ ...shot, x: 88, damage: 3 })
  assert.equal(a.update(1 / 120, noKeys).damage, 3)
  assert.equal(a.graze.count, 1)
})

test('练习与多人协同按全队累加一次。倍率封顶与队员顺序无关，不改写波次', () => {
  const def = Object.freeze({ ...wave, grazeBonus: { reach: 0.25, tp: -0.25 } })
  const bonusA = { reach: 0.2, tp: 5, time: -2 },
    bonusB = { reach: 0.25, tp: -1, time: 0.1 }
  const spec = { enemies: [foe, foe], waves: [() => def] }
  for (const pair of [
    [bonusA, bonusB],
    [bonusB, bonusA],
  ]) {
    const b = new Encounter(
      spec,
      pair.map((grazeBonus) => ({ ...hero, grazeBonus })),
    )
    const a = composeWaves(spec, b.combat, [
      { source: 0, wave: 0 },
      { source: 1, wave: 0 },
    ])
    const p = new Practice(() => b)
    for (const arena of [a, p.arena]) {
      assert.equal(arena.graze.radius, 29)
      assert.deepEqual(arena.graze.scale, { reach: 1.7, tp: 3, time: 0 })
      arena.emit(shot)
      arena.update(1 / 30, noKeys)
      assert.equal(arena.tp, 12)
      assert.equal(arena.graze.saved, 0)
    }
  }
  assert.deepEqual(def.grazeBonus, { reach: 0.25, tp: -0.25 })
})

test('装备与波次中的非法倍率在模拟开始前报告', () => {
  for (const invalid of [{ tp: NaN }, { reach: Infinity }, { time: '2' }, null, false]) {
    assert.throws(() => combineGraze(invalid), RangeError)
    assert.throws(() => new Arena({ ...wave, grazeBonus: invalid }), RangeError)
  }
  assert.throws(() => new Arena({ ...wave, grazeRadius: -1 }), RangeError)
})
