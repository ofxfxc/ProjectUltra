import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Encounter, playback, beat, sampleCast, castPose } from '../src/engine/index.ts'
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

test('长帧越过多次行动按先后触发时标，快进不会补发击打，重复绘制不派发', () => {
  const run = (b) => {
    const cues = []
    b.events.on('action:cue', ({ data }) => cues.push(data.index + ' ' + data.moment))
    b.choose(5)
    b.choose(5)
    assert.equal(b.stage, 'log')
    return cues
  }
  const b = new Encounter(spec, [A, A]),
    log = run(b)
  assert.deepEqual(log, ['0 start'])
  b.step(0.61, new Set(), new Set())
  playback(b)
  playback(b)
  b.step(0.39, new Set(), new Set())
  b.step(0, new Set(), new Set())
  assert.deepEqual(log, ['0 start', '0 impact', '0 end', '1 start', '1 impact', '1 end'])
  const c = new Encounter(spec, [A, A]),
    partial = run(c)
  press(c, 0.06)
  assert.deepEqual(partial, ['0 start', '0 skip', '1 skip'])
})
test('不同延时的攻击者独立蓄力、出手和收势，同一次发射不重复启动动作', () => {
  const volleys = []
  const wave = () => ({
    box: { left: 0, right: 110, top: 0, bottom: 100 },
    duration: 1,
    pattern(a) {
      if (!a.time) for (let i = 0; i < 4; i++) a.emit({ x: 10 + i, y: 10, dx: 0, dy: 1 })
    },
  })
  const b = new Encounter(
    { enemies: [enemy, enemy], waves: [wave], rules: { transition: { enter: 0.2 } } },
    [A],
  )
  b.scope.on('arena:volley', (e) => volleys.push([e.target, e.data.volley.index]))
  b.choose(5)
  press(b, 0)
  const poses = () => playback(b).foes.map((e) => e.cast.phase)
  assert.deepEqual(poses(), ['prepare', 'prepare'])
  b.step(0.26, new Set(), new Set())
  assert.deepEqual(poses(), ['release', 'prepare'])
  b.step(0.21, new Set(), new Set())
  assert.deepEqual(poses(), ['recover', 'release'])
  assert.equal(b.arena.volley(0).count, 4)
  assert.equal(b.arena.volley(1).count, 4)
  b.step(0.45, new Set(), new Set())
  assert.deepEqual(poses(), ['hold', 'hold'])
  assert.deepEqual(volleys, [
    [0, 0],
    [1, 0],
  ])
})

test('武器姿势经过蓄力、命中和收势，目标闪光与伤害数字都不抢在命中之前', async () => {
  const { actionPose } = await import('../src/player/index.ts')
  const { impact } = await import('../src/player/effects/motion.ts')
  const b = new Encounter(spec, [A])
  b.choose(0)
  b.choose(0)
  press(b, 0.975)
  let marks = 0
  const c = new Proxy(
    {
      fillRect() {
        marks++
      },
      createRadialGradient() {
        return { addColorStop() {} }
      },
    },
    { get: (o, k) => o[k] ?? (() => {}) },
  )
  const draw = () => impact(c, b, [{ x: 120, y: 100 }], [{ x: 450, y: 120 }], ['#fff'])
  assert.equal(actionPose(b).frame, 0)
  const step = (dt) => b.step(dt, new Set(), new Set())
  step(0.07)
  assert.ok(actionPose(b).reach < 0)
  draw()
  assert.equal(marks, 0)
  step(0.08)
  assert.equal(actionPose(b).frame, 3)
  assert.equal(actionPose(b).reach, 1)
  draw()
  assert.ok(marks > 0)
  step(0.26)
  assert.equal(actionPose(b).frame, 5)
  assert.ok(actionPose(b).reach < 0.25)
  step(0.11)
  assert.equal(actionPose(b), undefined)
})

test('可在任何时间独立取样一招，跳过零长阶段，没发射不会伪造出手', () => {
  const timing = { prepare: 0.5, release: 0.25, recover: 0.5 }
  assert.deepEqual(sampleCast(-0.25, timing, -1), {
    phase: 'prepare',
    progress: 0.5,
    age: -0.25,
    volley: -1,
  })
  assert.equal(sampleCast(0, timing, -1).phase, 'hold')
  assert.equal(sampleCast(-1, timing).progress, 0)
  assert.equal(sampleCast(0.125, timing).progress, 0.5)
  assert.deepEqual(sampleCast(0.5, timing, 3), { phase: 'recover', progress: 0.5, age: 0.5, volley: 3 })
  assert.equal(sampleCast(0.75, timing).phase, 'hold')
  const still = { prepare: 0, release: 0, recover: 0 }
  for (const t of [-1, 0, 0.05, 2]) assert.equal(sampleCast(t, still).phase, 'hold')
  for (const invalid of [{ release: -1 }, { prepare: NaN }, { recover: Infinity }, false, null])
    assert.throws(() => sampleCast(0, invalid))
  assert.throws(() => sampleCast(NaN))
  assert.throws(() => sampleCast(0, undefined, -2))
})

test('两人同一帧发射时各自使用策略返回的动作时长，只有一次实发判定', () => {
  const wave = () => ({
    box: { left: 0, right: 110, top: 0, bottom: 100 },
    duration: 1,
    pattern(a) {
      if (!a.time) a.emit({ x: 8, y: 8, dx: 0, dy: 0 })
    },
  })
  const b = new Encounter(
    {
      enemies: [enemy, enemy],
      waves: [wave],
      strategy: ({ index }) => ({
        wave: 0,
        cast: index ? { release: 0.04, recover: 0.2 } : { release: 0.21, recover: 0.42 },
      }),
    },
    [A],
  )
  b.choose(5)
  press(b, 0)
  const poses = () => playback(b).foes.map((e) => e.cast.phase)
  b.step(0.1, new Set(), new Set())
  assert.deepEqual(poses(), ['release', 'recover'])
  b.step(0.23, new Set(), new Set())
  assert.deepEqual(poses(), ['recover', 'hold'])
  assert.deepEqual(
    [0, 1].map((i) => b.arena.volley(i).count),
    [1, 1],
  )
  assert.equal(castPose(b, 8), undefined)
})
