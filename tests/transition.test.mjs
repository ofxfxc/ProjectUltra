import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Encounter, Board } from '../src/engine/index.ts'

const none = new Set()
const confirm = new Set(['ok'])
function trial(transition = { enter: 0.5, exit: 0.25 }, early = false) {
  const audio = []
  const b = new Encounter(
    {
      rules: { transition },
      enemies: [{ name: 'lens', hp: 40, acts: [] }],
      waves: [
        () => ({
          box: { left: 0, right: 100, top: 0, bottom: 100 },
          duration: 0.5,
          pattern(a) {
            if (!a.time) a.emit({ x: a.x, y: a.y, dx: 0, dy: 0, damage: 12 })
            if (early && a.time >= 0.125) a.finish()
          },
        }),
      ],
    },
    [{ name: 'reader', hp: 30, skills: [], attack: 5 }],
    [],
    (e) => audio.push(e),
  )
  b.choose(5)
  b.step(0, none, confirm)
  return { b, audio }
}

test('半秒展开无判定。跨越过场的一帧只推进剩余部分，末帧收回不重复伤害', () => {
  const { b, audio } = trial()
  assert.deepEqual(b.waveFrame, { phase: 'enter', span: 1.25, open: 0 })
  b.step(0.25, none, none)
  assert.equal(b.waveFrame.open, 0.5)
  b.step(0.25, none, none)
  assert.equal(b.waveFrame.phase, 'active')
  assert.equal(b.arena.time, 0)
  assert.equal(b.combat.party[0].hp, 30)
  b.step(0.625, none, none)
  assert.equal(b.waveFrame.phase, 'exit')
  assert.equal(b.waveFrame.open, 0.5)
  assert.equal(b.combat.party[0].hp, 24)
  assert.equal(b.arena.time, 0.5)
  b.step(0.125, none, confirm)
  assert.equal(b.stage, 'command')
  assert.equal(b.waveFrame, undefined)
  assert.equal(b.lastWave.seconds, 0.5)
  assert.equal(b.lastWave.counts.hit, 1)
  assert.deepEqual(b.lastWave.damage, [6])
  for (const name of ['hit', 'spinIn', 'spinOut'])
    assert.equal(audio.filter((n) => n === name).length, 1)
  const second = trial().b
  second.step(0.75, none, none)
  assert.equal(second.arena.time, 0.25)
  assert.equal(second.combat.party[0].hp, 24)
})
test('30、60、144 Hz 及超长帧结束于同一回合，提前结束不浪费波次剩余时长', () => {
  for (const early of [false, true]) {
    const simulate = (n) => {
      const { b, audio } = trial(undefined, early)
      const seconds = early ? 0.9 : 1.25
      for (let i = 0; i < n; i++) b.step(seconds / n, none, none)
      assert.equal(b.stage, 'command')
      return { wave: b.lastWave, audio }
    }
    for (const n of [30, 60, 144, 240]) assert.deepEqual(simulate(1), simulate(n))
  }
  const { b, audio } = trial({})
  assert.equal(b.waveFrame.phase, 'active')
  b.step(0.5, none, none)
  assert.equal(b.stage, 'command')
  assert.ok(!audio.includes('spinIn') && !audio.includes('spinOut'))
  for (const v of [{ enter: -1 }, { exit: NaN }, { enter: Infinity }])
    assert.throws(() => trial(v), RangeError)
})
test('变形框中的出生点和回收位置可与指针坐标互转', () => {
  const b = new Board({ left: 255, right: 505, top: 60, bottom: 226 }, 5, 0.73)
  const p = { x: 284, y: 112 }
  b.reshape({ rotation: -1.8, left: 180, top: 43 }, 0.3)
  for (let i = 0; i < 30; i++) {
    b.update(0.012)
    const q = b.local(b.screen(p))
    assert.ok(Math.hypot(q.x - p.x, q.y - p.y) < 1e-8)
  }
})
