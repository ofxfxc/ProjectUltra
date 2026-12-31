import test from 'node:test'
import assert from 'node:assert/strict'
import { Encounter, crossedLevels } from '../src/engine/index.ts'
import {
  pluginKit,
  layers,
  styles,
  paintTension,
  tensionMarks,
  tensionMarkLayout,
  tensionLayout,
  tensionLevel,
} from '../src/player/index.ts'
const hero = (id, fees, extra = {}) => ({
  id,
  name: id,
  hp: 26,
  attack: 12,
  skills: fees.map((cost) => ({ name: 'wave', cost, effect: { damage: 8 } })),
  ...extra,
})
function create() {
  return new Encounter({ tp: 28, enemies: [{ name: 'e', hp: 60, acts: [] }], waves: [() => ({})] }, [
    hero('west', [0, 12, 48]),
    hero('rest', [23], { reserve: true }),
    hero('fallen', [41], { maxHp: 26, hp: 0 }),
    hero('east', [16, 48]),
  ])
}
test('一次跳过多道阈值依次触发，恰好够用时保持激活。逆向与同价保留精确顺序', () => {
  const values = Object.freeze([
    { at: 80, id: 'last' },
    { at: 30, id: 'a' },
    { at: 20, id: 'first' },
    { at: 30, id: 'b' },
  ])
  const crossed = (from, to) => crossedLevels(from, to, values).map((v) => v.id)
  assert.deepEqual(crossed(19, 80), ['first', 'a', 'b', 'last'])
  assert.deepEqual(crossed(80, 19), ['last', 'a', 'b', 'first'])
  assert.deepEqual(crossed(30, 20), ['a', 'b'])
  assert.deepEqual(crossed(30, 30), [])
  assert.deepEqual(crossed(20, 30), ['a', 'b'])
  assert.throws(() => crossed(-Infinity, 20), RangeError)
})
test('按在场者取技能费用，切换指令跟随原下标。跳过零费、候补与倒地。自定义刻度与技能可共存', () => {
  const b = create()
  assert.deepEqual(tensionMarks(b), [])
  const list = (s) => tensionMarks(b, s).map((m) => m.id)
  assert.deepEqual(list({ skills: 'actor' }), ['skill/west/1', 'skill/west/2'])
  assert.deepEqual(list({ skills: 'team', marks: [{ at: 15, id: 'hint' }] }), [
    'skill/west/1',
    'hint',
    'skill/east/0',
    'skill/west/2',
    'skill/east/1',
  ])
  assert.ok(b.submit({ kind: 'defend', target: 0 }))
  assert.deepEqual(list({ skills: 'actor' }), ['skill/east/0', 'skill/east/1'])
  assert.equal(pluginKit().tensionMarks, tensionMarks)
})
function frame(battle, style, amount = 28, total = 28) {
  const layout = tensionLayout(style, 1)
  return {
    battle,
    time: 4,
    style,
    layout,
    amount,
    readout: { total, available: amount, cost: 0, darkness: false },
    color: '#ffb937',
    front: amount,
    trail: amount,
    pulse: 0,
    opening: 1,
  }
}
test('费用合并保留各个技能，已预留、计划收入和余额不足分别标示。行动播到之前不泄漏最终余额', () => {
  const b = create()
  const state = (amount, total) =>
    tensionMarkLayout(frame(b, { skills: 'team' }, amount, total)).find((m) => m.marks[0].at === 48)
  const locked = state(42, 42)
  assert.equal(locked.state, 'locked')
  assert.equal(locked.marks.length, 2)
  assert.equal(state(48, 48).state, 'ready')
  assert.equal(state(42, 48).state, 'held')
  assert.equal(state(48, 47).state, 'income')
  b.submit({ kind: 'defend', target: 0 })
  b.submit({ kind: 'defend', target: 0 })
  assert.equal(b.stage, 'log')
  assert.equal(state(40, 60).state, 'locked')
})
test('四向、边界、最短槽与最宽槽的刻度仍对准实际填充位置，0 和 100 不掉出屏幕', () => {
  const b = create()
  for (const flow of ['left', 'right', 'up', 'down'])
    for (const x of [0, 384, 767])
      for (const y of [0, 270])
        for (const width of [12, 144])
          for (const height of [32, 544]) {
            const style = {
              flow,
              x,
              y,
              width,
              height,
              marks: [0, 1, 27, 99, 100].map((at) => ({ id: String(at), at })),
            }
            const v = frame(b, style)
            for (const { marks, rect } of tensionMarkLayout(v)) {
              assert.ok(rect.x >= 0 && rect.y >= 0 && rect.x + rect.w <= 768 && rect.y + rect.h <= 271)
              const level = tensionLevel(v.layout, marks[0].at)
              assert.equal(flow === 'left' || flow === 'right' ? rect.x + 2 : rect.y + 2, level)
            }
          }
})
test('费用刻度层可以独立拦截。错误的主题补丁不会污染基础费用或其他层', () => {
  const b = create()
  const rows = []
  const c = new Proxy(
    { globalAlpha: 1, measureText: () => ({ width: 5 }) },
    { get: (o, k) => o[k] ?? (() => {}) },
  )
  const v = frame(b, { skills: 'team' })
  layers.gaugeMark.wrap(b.scope, (row, next) => {
    rows.push(row)
    if (row.state !== 'ready') next()
  })
  paintTension({ ...v, c })
  assert.equal(rows.length, 3)
  assert.deepEqual(b.events.diagnostics.issues, [])
  styles.gauge.patch(b.scope, (s) => ({ ...s, marks: [{ at: 104, id: 'bad' }] }))
  const style = styles.gauge.resolve(b.events, { skills: 'actor' }, v)
  assert.equal(style.marks, undefined)
  assert.equal(style.skills, 'actor')
  assert.equal(b.events.diagnostics.issues.at(-1).site, 'style.gauge')
})
