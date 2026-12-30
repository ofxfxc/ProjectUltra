import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Arena, Encounter, composeWaves, Combat } from '../src/engine/index.ts'

const A = { name: 'A', hp: 20, maxHp: 40, skills: [], attack: 9 }
const B = { name: 'B', hp: 60, skills: [], attack: 60 }
const foe = { name: 'bat', hp: 30, acts: [] }
const empty = new Set()
const step = (b, dt = 0, ...actions) => b.step(dt, empty, new Set(actions))
const wave = () => ({
  box: { left: -50, top: -50, right: 50, bottom: 50 },
  duration: 0.12,
  invincibility: 0,
})
const shot = { x: 0, y: 0, dx: 0, dy: 0, damage: 8 }
const make = () => ({
  ...wave(),
  pattern: (a) => {
    if (!a.time) a.emit(shot)
  },
})
function defend(b) {
  while (b.stage === 'command') b.choose(5)
  step(b, 0, 'ok')
}

test('分裂弹继承来源与目标，也能改写目标，异常后不污染宿主发射', () => {
  const a = new Arena(wave())
  a.within({ source: 3, target: 1 }, () => {
    a.emit({ ...shot, onEvent: (_, __, arena) => arena.emit({ ...shot, target: 0 }) })
    a.emit({
      ...shot,
      x: 13,
      tick: (b, arena) => {
        b.alive = false
        arena.emit(shot)
      },
    })
  })
  a.update(1 / 120, empty)
  assert.deepEqual(
    a.bullets.map((b) => [b.source, b.target]),
    [
      [3, 0],
      [3, 1],
    ],
  )
  a.update(1 / 120, empty)
  assert.deepEqual(
    a.contacts.map((e) => e.source),
    [3, 3],
  )
  assert.throws(() =>
    a.within({ source: 2 }, () => {
      throw new Error('script')
    }),
  )
  assert.equal(a.emit(shot).source, undefined)
})

test('作者的来源标记随分裂弹跨帧传递。可另起标记，且与所属敌人、画法和目标独立', () => {
  const a = new Arena(wave())
  a.within({ source: 5, target: 0, trace: 'gate/west' }, () => {
    a.emit({
      ...shot,
      kind: 'light',
      onEvent: (e, b, arena) => {
        assert.equal(e.trace, b.trace)
        arena.emit({ ...shot, kind: 'spark' })
        arena.emit({ ...shot, trace: 'mirror', target: 1 })
      },
    })
    a.emit({
      ...shot,
      x: 19,
      trace: 'clock',
      tick: (b, arena) => {
        b.alive = false
        arena.emit(shot)
      },
    })
  })
  a.update(1 / 120, empty)
  assert.equal(a.contacts[0].trace, 'gate/west')
  a.update(1 / 120, empty)
  assert.deepEqual(
    a.contacts.map((e) => [e.source, e.target, e.trace]),
    [
      [5, 0, 'gate/west'],
      [5, 1, 'mirror'],
      [5, 0, 'clock'],
    ],
  )
  assert.equal(a.emit(shot).trace, undefined)
  assert.throws(() => a.emit({ ...shot, trace: 2 }), RangeError)
})

test('每轮只选招一次，敌人有独立目标和减益，按来源统计并对弹幕反馈', () => {
  const calls = []
  const b = new Encounter(
    {
      enemies: [foe, foe],
      waves: [make],
      strategy: ({ index, previous }) => {
        calls.push([index, previous?.counts.hit])
        return {
          wave: 0,
          target: index ? 'strongest' : 'weakest',
          inflict: index ? undefined : { id: 'debuff', name: '虚弱', turns: 2, attack: -1 },
          respond: (all, mine) => ({ mercy: mine.hit * 25, fatigue: all.counts.hit * 50 }),
        }
      },
    },
    [A, B],
  )
  defend(b)
  assert.equal(b.stage, 'wave')
  assert.deepEqual(
    b.intents.map((i) => i.target),
    [0, 1],
  )
  step(b, 0.02)
  assert.deepEqual(b.injuredParty, [0, 1])
  step(b, 0.2)
  assert.equal(b.stage, 'command')
  assert.deepEqual(b.lastWave.damage, [4, 4])
  assert.deepEqual(
    b.lastWave.bySource.map((s) => s.hit),
    [1, 1],
  )
  assert.equal(b.lastWave.emitted, 2)
  assert.equal(b.combat.party[0].statuses[0].turns, 1)
  assert.ok(b.combat.enemies.every((e) => e.tired && e.mercy === 25))
  defend(b)
  assert.deepEqual(calls, [
    [0, undefined],
    [1, undefined],
    [0, 2],
    [1, 2],
  ])
})

test('对白翻译不重新选招，打字声、快进、目标死亡与休息回合可组合', () => {
  const cues = []
  let calls = 0
  const b = new Encounter(
    {
      enemies: [foe, foe],
      waves: [make],
      strategy: ({ index }) => {
        calls++
        return { lines: [{ text: '@word', voice: index + 2 }] }
      },
    },
    [B],
    [],
    (event, voice) => cues.push([event, voice]),
  )
  b.i18n.add({ 'zh-CN': { word: '慢一点。' }, en: { word: 'Slowly.' } })
  b.choose(0)
  b.choose(0)
  step(b, 0.975, 'ok')
  step(b, 0, 'ok')
  assert.equal(calls, 1)
  assert.equal(b.stage, 'speech')
  step(b, 0.02)
  assert.deepEqual(cues.at(-1), ['talk', 3])
  assert.equal(b.speech.source, 1)
  b.i18n.use('en')
  step(b, 0, 'ok')
  assert.equal(b.speech.text, 'Slowly.')
  step(b, 0, 'ok')
  assert.equal(b.stage, 'command')
  assert.equal(b.lastWave.emitted, 0)
  assert.equal(calls, 1)
})

test('多个波次共用碰撞场，短层提前结束，模式或坐标不兼容时报告错误', () => {
  const c = new Combat([A], [foe, foe])
  const spec = { waves: [wave, () => ({ ...wave(), duration: 0.25 })], enemies: [foe, foe] }
  const a = composeWaves(spec, c, [
    { wave: 0, source: 0 },
    { wave: 1, source: 1 },
  ])
  assert.equal(a.duration, 0.25)
  for (const bad of [{ mode: 'shot' }, { box: { ...wave().box, top: -100 } }])
    assert.throws(
      () =>
        composeWaves(spec, c, [
          { wave: 0, source: 0 },
          { wave: () => ({ ...wave(), ...bad }), source: 1 },
        ]),
      RangeError,
    )
})

test('波次目标可以根据净化或反击直接结束战斗，不重复触发响应', () => {
  let calls = 0
  const b = new Encounter(
    {
      enemies: [foe],
      waves: [wave],
      strategy: () => ({
        wave: 0,
        respond: () => {
          calls++
          return { damage: 60 }
        },
      }),
    },
    [A],
  )
  defend(b)
  step(b, 1)
  step(b, 1)
  assert.equal(b.stage, 'won')
  assert.equal(calls, 1)
  assert.equal(b.combat.enemies[0].outcome, 'defeated')
})
