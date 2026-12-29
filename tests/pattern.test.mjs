import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Arena, Combat, composeWaves, sequence, spread, beam } from '../src/engine/index.ts'
const box = { left: 0, right: 200, top: 0, bottom: 200 }
const empty = new Set()
const hero = { hp: 10, name: 'x', attack: 10, skills: [] }
const foe = { hp: 10, name: 'y', acts: [] }
test('两个敌人复用同一个发射谱时，各自生成完整的弹幕并保留各自的来源', () => {
  const pattern = sequence({
    at: 0,
    repeat: 3,
    interval: 0.2,
    fire(a, i) {
      a.emit({ x: 20, y: 10 + 10 * i, dx: 0, dy: 0 })
    },
  })
  const c = new Combat([hero], [foe, foe])
  const a = composeWaves({ waves: [() => ({ box, duration: 0.6, pattern })] }, c, [
    { source: 0, wave: 0 },
    { source: 1, wave: 0 },
  ])
  a.update(0.5, empty)
  assert.deepEqual(
    a.bullets.map((b) => b.source),
    [0, 1, 0, 1, 0, 1],
  )
  assert.equal(a.source, undefined)
})
test('扇形按目标角度对称展开，预留缺口，保留自定义弹体属性', () => {
  const a = new Arena({ box, duration: 1 })
  const p = {
    x: 100,
    y: 0,
    count: 5,
    aim: a,
    arc: Math.PI,
    speed: 50,
    gaps: [2],
    shot: { damage: 7, rule: 'moving' },
  }
  const list = spread(a, p)
  assert.equal(list.length, 4)
  assert.equal(list[0].dx, 50)
  assert.equal(list.at(-1).dx, -50)
  assert.ok(Math.abs(list[1].dy - list[2].dy) < 1e-10)
  assert.ok(list.every((b) => b.damage === 7 && b.rule === 'moving'))
  assert.equal(spread(a, { ...p, aim: 0, count: 1, gaps: [] })[0].dx, 50)
  for (const bad of [{ count: NaN }, { arc: -1 }, { speed: Infinity }, { gaps: [5] }])
    assert.throws(() => spread(a, { ...p, ...bad }), RangeError)
})
test('胶囊激光对准端点，预警结束后才命中，持续时间包含全部有效帧', () => {
  const a = new Arena({ box, duration: 1 })
  const spec = {
    from: { x: 0, y: 0 },
    to: { x: 200, y: 200 },
    width: 8,
    warning: 0.4,
    active: 0.2,
    shot: { damage: 15 },
  }
  const b = beam(a, spec)
  assert.equal(b.angle, Math.PI / 4)
  assert.equal(b.radius, 4)
  assert.equal(a.update(0.4, empty).damage, 0)
  assert.equal(a.update(0.1, empty).damage, 15)
  assert.ok(b.alive)
  a.update(0.1, empty)
  assert.deepEqual(a.bullets, [])
  assert.throws(() => beam(a, { ...spec, width: 0 }), RangeError)
})
