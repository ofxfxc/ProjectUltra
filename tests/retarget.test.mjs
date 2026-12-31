import test from 'node:test'
import assert from 'node:assert/strict'
import { Encounter } from '../src/engine/index.ts'
import { motion, shown } from '../src/player/effects/motion.ts'

function trial() {
  return new Encounter({ tp: 15, enemies: [{ name: 'a', hp: 90, acts: [] }], waves: [() => ({})] }, [
    { hp: 90, name: 'b', attack: 12, skills: [] },
  ])
}
function values(m, time) {
  return [shown(m, time, 'front'), shown(m, time, 'trail')]
}
function near(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-8, actual + ' vs ' + expected)
}

test('连续擦弹、瞬时花费和快速反向都从各自当前屏幕位置出发，单帧多次重绘不漂移', () => {
  const b = trial()
  const m = motion(b, 0).tp
  assert.deepEqual(values(m, 0), [15, 15])
  let i = 0
  for (const dt of [0.03, 0.04, 0, 0.12, 0.01, 0.02, 0.04, 0.42, 1]) {
    const t = m.start < 0 ? 1 : m.start + dt
    const [oldFront, oldTail] = values(m, t)
    if (i === 1) assert.ok(oldFront > oldTail && oldTail > 15)
    const v = m.value
    const change = b.adjustTP([24, 5, -30, 90, -15, 2, -22, 4, -6][i++])
    motion(b, t)
    near(m.from, v)
    near(m.value, v + change)
    near(shown(m, t, 'front'), oldFront)
    near(shown(m, t), oldTail)
    const before = { ...m }
    for (let k = 0; k < 10; k++) motion(b, t)
    assert.deepEqual(m, before)
    near(shown(m, t + 0.13, 'front'), m.value)
    near(shown(m, t + 0.42), m.value)
  }
})
test('快速两次受击保留准确单次扣血数字，不将上次还在移动的尾迹加进伤害', () => {
  const b = trial()
  const h = motion(b, 0).heroes[0]
  b.combat.pressure(0, 30)
  motion(b, 1)
  const reading = shown(h, 1.1)
  assert.ok(reading > 60 && reading < 90)
  b.combat.pressure(0, 12)
  motion(b, 1.1)
  near(shown(h, 1.1), reading)
  assert.equal(h.value - h.from, -12)
  near(shown(h, 1.8), 48)
  near(shown(h, -50), reading)
})
