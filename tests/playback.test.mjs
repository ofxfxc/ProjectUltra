import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Encounter, playback, beat } from '../src/engine/index.ts'
import { motion } from '../src/player/effects/motion.ts'

const A = {
  name: 'a',
  hp: 10,
  attack: 20,
  skills: [{ name: 'frost', cost: 5, effect: { damage: 60, freeze: true, all: true } }],
}
const enemy = { name: 'b', hp: 50, acts: [{ name: 'ACT', mercy: 100 }] }
const spec = {
  enemies: [enemy],
  waves: [() => ({ box: { left: 1, right: 50, top: 1, bottom: 50 }, duration: 1 })],
  tp: 5,
}
const press = (b, t) => b.step(t, new Set(), new Set(['ok']))

test('每一个命中帧单独更新数值、受击姿势与音效，不会提前移除目标', () => {
  const events = []
  const b = new Encounter(spec, [A, A, A], [], (cue) => events.push(cue))
  for (let i = 0; i < 3; i++) {
    b.choose(0)
    b.choose(0)
  }
  for (let i = 0; i < 3; i++) press(b, 0.975)
  assert.equal(b.combat.enemies[0].hp, 0)
  assert.equal(b.stage, 'log')
  for (let i = 0; i < 3; i++) {
    b.elapsed = i * beat
    const before = playback(b).foes[0]
    assert.equal(before.hp, 50 - i * 20)
    assert.equal(before.tired, i === 2)
    const dt = 0.15
    b.step(dt, new Set(), new Set())
    const after = playback(b).foes[0]
    assert.equal(after.hp, Math.max(0, 30 - i * 20))
    assert.equal(after.state, i === 2 ? 'defeated' : 'hurt')
    assert.equal(motion(b, b.elapsed).foes[0].value, after.hp)
    assert.equal(motion(b, b.elapsed).foes[0].start, i > 0 ? b.elapsed : -10)
  }
  assert.equal(events.filter((c) => c === 'foeHit').length, 3)
  assert.equal(b.combat.enemies[0].hp, 0)
})
test('群体冻结与和平离场分别使用自己的动作，时间线可以倒放采样', () => {
  const b = new Encounter({ ...spec, enemies: [enemy, enemy] }, [A])
  b.choose(2)
  b.choose(0)
  b.choose(0)
  b.elapsed = 0.33
  assert.ok(playback(b).foes.every((p) => p.state === 'frozen'))
  b.elapsed = 0.11
  assert.ok(playback(b).foes.every((p) => p.state === 'idle' && p.hp === 50))
  const s = new Encounter(spec, [A, A])
  s.choose(1)
  s.choose(0)
  s.choose(0)
  s.choose(4)
  s.choose(0)
  assert.equal(playback(s).foes[0].mercy, 0)
  s.elapsed = 0.4
  assert.equal(playback(s).foes[0].state, 'ready')
  s.elapsed = 0.8
  assert.equal(playback(s).foes[0].state, 'spared')
})
test('每条战报和 TP 在动作命中时揭示，达到 TP 上限后只计实际收入', () => {
  const b = new Encounter({ ...spec, tp: 80 }, [A, A, A])
  b.choose(5)
  b.choose(5)
  b.choose(5)
  assert.deepEqual(
    b.combat.results.map((r) => r.gain),
    [16, 4, 0],
  )
  for (const [seconds, tp, lines] of [
    [0, 80, 0],
    [0.2, 96, 1],
    [0.7, 100, 2],
    [1.2, 100, 3],
  ]) {
    b.elapsed = seconds
    const frame = playback(b)
    assert.equal(frame.tp, tp)
    assert.equal(frame.lines, lines)
  }
  assert.match(b.log[1], /\+4/)
})
