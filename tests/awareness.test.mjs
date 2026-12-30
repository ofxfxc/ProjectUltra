/** @file 疲惫、暂停攻击和离场许可独立。覆盖时仍保留自然疲惫进度。 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Combat, Encounter, playback, beat, impactTime, targetReadout } from '../src/engine/index.ts'
const dark = { id: 'dark', name: '熄灯', turns: 1, awareness: 'tired' }
const flash = { id: 'flash', name: '闪光', turns: 2, awareness: 'awake' }
const hold = { id: 'cut', name: '停机', turns: 1, pause: true }
const guard = { kind: 'defend', target: 0 }
const magic = { kind: 'magic', target: 0, index: 0 }
const act = (index) => ({ kind: 'act', target: 0, index })
const hero = {
  name: 'Y',
  hp: 80,
  attack: 10,
  skills: [{ name: '安眠', cost: 20, effect: { pacify: true } }],
}
const foe = { name: '幕', hp: 100, id: 'film', acts: [] }
const safe = () => ({ duration: 0.2, box: { left: 0, right: 120, top: 0, bottom: 120 } })
const none = new Set()
const ok = new Set(['ok'])
function resolve(c, ...commands) {
  for (const cmd of commands) assert.ok(c.plan(cmd))
  c.resolve()
}
function defend(b) {
  assert.ok(b.submit(guard))
  b.step(0, none, ok)
}
function finish(b) {
  for (let i = 0; i < 80 && b.stage !== 'command'; i++)
    b.step(1 / 60, none, b.stage === 'speech' ? ok : none)
  assert.equal(b.stage, 'command')
}
test('后加覆盖优先，移除按原顺序恢复。自然疲劳跨过清醒状态继续保留，离场封锁另行判定', () => {
  const c = new Combat([hero], [{ ...foe, openingStatuses: [dark] }], [], 40)
  const e = c.enemies[0]
  assert.ok(e.tired)
  assert.ok(c.agents[0].canAttack)
  c.affect('enemy', 0, flash)
  assert.equal(e.tired, false)
  c.affect('enemy', 0, dark)
  assert.ok(e.tired)
  assert.ok(c.dispel('enemy', 0, dark.id))
  assert.equal(e.tired, false)
  assert.ok(c.dispel('enemy', 0, flash.id))
  assert.equal(e.tired, false)
  resolve(c, guard)
  c.respond(0, { status: flash, fatigue: 100 })
  assert.ok(e.exhausted)
  assert.ok(!e.tired)
  c.endWave()
  assert.ok(!e.tired)
  resolve(c, magic)
  assert.equal(c.results[0].blocked, 'awake')
  assert.equal(c.results[0].cost, 0)
  c.endWave()
  assert.ok(e.tired)
  assert.deepEqual(
    c.aftermath.map((x) => x.kind),
    ['tired'],
  )
  c.affect('enemy', 0, { ...hold, seal: 'pacify' })
  resolve(c, magic)
  assert.equal(c.results[0].blocked, 'sealed')
  c.endWave()
  resolve(c, magic)
  assert.equal(e.outcome, 'pacified')
})

test('生命门槛期间强制疲惫也不能安眠。护盾耗尽保留暂停与清醒，到期同时恢复', () => {
  const gated = {
    ...foe,
    gates: [{ hp: 65, mercy: 40, status: { ...dark, turns: 4 } }],
    openingStatuses: [dark],
  }
  const c = new Combat([hero], [gated], [], 60)
  const e = c.enemies[0]
  assert.ok(!e.tired)
  resolve(c, magic)
  assert.equal(c.results[0].blocked, 'awake')
  c.respond(0, { mercy: 40 })
  c.endWave()
  assert.equal(e.stage, 1)
  assert.ok(e.tired)
  c.affect('enemy', 0, { ...flash, shield: 8, turns: 1, pause: true })
  assert.equal(c.agents[0].canAttack, false)
  assert.ok(!e.tired)
  resolve(c, guard)
  assert.ok(c.respond(0, { damage: 10 }))
  assert.equal(e.hp, 98)
  assert.equal(c.agents[0].pausedBy.id, flash.id)
  assert.ok(!e.tired)
  c.endWave()
  assert.equal(c.agents[0].canAttack, true)
  assert.ok(e.tired)
})

test('连续两次翻转在每一拍分别显示。后手安眠按真正执行时的清醒状态收费', () => {
  const enemy = {
    ...foe,
    acts: [dark, flash].map((status) => ({ name: status.name, mercy: 0, perform: () => ({ status }) })),
  }
  const b = new Encounter({ enemies: [enemy], tp: 70, waves: [safe] }, [hero, hero, hero])
  b.submit(act(0))
  b.submit(act(1))
  b.submit(magic)
  const r = b.combat.results
  assert.equal(r[2].blocked, 'awake')
  assert.equal(r[2].cost, 0)
  assert.deepEqual(
    r.flatMap((x) => x.changes.map((k) => k.kind)),
    ['status', 'tired', 'status', 'wake'],
  )
  assert.equal(playback(b).foes[0].tired, false)
  b.step(impactTime(r[0]) + 0.01, none, none)
  assert.equal(playback(b).foes[0].tired, true)
  b.step(beat + impactTime(r[1]) - impactTime(r[0]), none, none)
  assert.equal(playback(b).foes[0].tired, false)
  b.dispose()
})

test('主攻暂停不离场，不抽签不占用次数。搭档独立出招，整队不能借暂停者插入攻击，下一轮恢复', () => {
  let n = 0
  const spec = {
    enemies: [
      {
        ...foe,
        openingStatuses: [hold],
        moves: [
          {
            id: 'rain',
            limit: 1,
            when: () => {
              n++
              return true
            },
            intent: { wave: 0 },
          },
        ],
      },
      {
        ...foe,
        id: 'other',
        brain: ({ live }) => {
          assert.equal(live.length, 2)
          return { wave: 0 }
        },
      },
    ],
    waves: [safe],
    coordinate: ({ round, intents }) => (round ? intents : [...intents, { source: 0, wave: 0 }]),
    rules: { transition: {} },
  }
  const b = new Encounter(spec, [hero])
  const skipped = []
  b.scope.on('enemy:skip', ({ target, data: d }) =>
    skipped.push([target, d.status.id, d.agent.active, Object.isFrozen(d.status)]),
  )
  b.choose(0)
  assert.equal(b.options.length, 2)
  assert.equal(targetReadout(b).statuses[0].pause, true)
  b.back()
  defend(b)
  assert.deepEqual(skipped, [['film', 'cut', true, true]])
  assert.equal(n, 0)
  assert.ok(Object.isFrozen(b.combat.agents[0].lastDecision.pausedBy))
  assert.equal(b.combat.agents[0].lastDecision.pausedBy.id, hold.id)
  assert.deepEqual(b.combat.agents[0].lastDecision.choices, [])
  assert.equal(b.combat.agents[0].timesUsed('rain'), 0)
  assert.deepEqual(
    b.intents.map((i) => i.source),
    [1],
  )
  finish(b)
  defend(b)
  assert.equal(n, 1)
  assert.equal(b.combat.agents[0].timesUsed('rain'), 1)
  assert.deepEqual(
    b.intents.map((i) => i.source),
    [0, 1],
  )
  assert.deepEqual(b.events.diagnostics.issues, [])
  b.dispose()
})

test('全队暂停也会走完回合。共享波次选择第一名可以出手的成员', () => {
  const b = new Encounter(
    {
      enemies: [
        { ...foe, openingStatuses: [hold] },
        { ...foe, id: 'second', openingStatuses: [hold] },
      ],
      wavePolicy: 'shared',
      waves: [safe],
      rules: { transition: {} },
    },
    [hero],
  )
  defend(b)
  finish(b)
  assert.equal(b.round, 1)
  b.combat.affect('enemy', 0, hold)
  defend(b)
  assert.deepEqual(
    b.intents.map((x) => x.source),
    [1],
  )
  finish(b)
  defend(b)
  assert.deepEqual(
    b.intents.map((x) => x.source),
    [0],
  )
  b.dispose()
})

test('弹幕中途暂停只截断后续发射，已发子弹继续移动，解除后恢复，读数能感知同名状态的属性变化', () => {
  let calls = 0
  const wave = () => ({
    ...safe(),
    duration: 2,
    pattern(a) {
      if (!calls) a.emit({ x: 5, y: 5, dx: 15, dy: 0 })
      calls++
    },
  })
  const b = new Encounter({ enemies: [foe], waves: [wave], rules: { transition: {} } }, [hero])
  const states = []
  b.scope.on('battle:status', (e) => states.push(e.data.kind))
  defend(b)
  b.step(0.1, none, none)
  assert.ok(calls)
  const before = calls
  const observe = () => b.arena.bullets[0].x
  const start = observe()
  b.combat.affect('enemy', 0, hold)
  b.step(0.1, none, none)
  assert.equal(calls, before)
  assert.ok(observe() > start)
  b.combat.affect('enemy', 0, { ...hold, pause: false })
  b.step(0.1, none, none)
  assert.ok(calls > before)
  b.combat.affect('enemy', 0, { ...hold, pause: false, awareness: 'tired' })
  b.step(0.1, none, none)
  assert.deepEqual(states, ['add', 'update', 'update'])
  b.dispose()
})

test('拒绝无效的行为开关，验证失败不影响旧状态', () => {
  const c = new Combat([hero], [foe])
  for (const extra of [{ pause: 1 }, { harmful: 1 }, { awareness: 'dozing' }]) {
    assert.throws(() => c.affect('enemy', 0, { ...dark, ...extra }), RangeError)
    assert.deepEqual(c.enemies[0].statuses, [])
  }
})
