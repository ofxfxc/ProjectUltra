/** @file 条件行动与资源预览、预定和实际执行共用同一个判定。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Combat, Encounter } from '../src/engine/index.ts'

const hero = { name: '潮', hp: 30, attack: 5, skills: [] }
const key = { id: 'needle', name: '止针', turns: 1, sustain: true }
const wound = (_, e) => e.statuses.some((s) => s.id === 'needle')
const actions = [
  { name: '重置', mercy: 10, when: (_, e) => !wound(_, e), perform: () => ({ status: key }) },
  { name: '读秒', mercy: 50, cost: 7, when: wound, perform: () => ({ dispel: 'needle' }) },
  { name: '上弦', mercy: 10, when: (_, e) => !wound(_, e), lockedHint: '先读完这一秒。' },
  { name: '再等一下', mercy: 5 },
]
const foe = { id: 'timer', name: '失准的钟', hp: 80, acts: actions, openingStatuses: [key] }
const act = (index) => ({ kind: 'act', target: 0, index })
const scene = (acts = actions) =>
  new Encounter({ enemies: [{ ...foe, acts }], tp: 24, waves: [() => ({ duration: 1 })] }, [hero, hero])
test('条件隐藏行保留原始编号。上锁时显示原因，解除后原编号可再次选择', () => {
  const b = scene(),
    c = b.combat
  b.choose(1)
  b.choose(0)
  assert.equal(b.stage, 'detail')
  assert.deepEqual(
    b.options.map((o) => o.id),
    [1, 2, 3],
  )
  assert.equal(c.actOption(0, 0), undefined)
  assert.equal(b.options[1].disabled, true)
  assert.equal(b.options[1].hint, '先读完这一秒。')
  b.choose(1)
  assert.equal(b.warning, '先读完这一秒。')
  assert.equal(c.plans.length, 0)
  assert.equal(c.plan(act(0)), false)
  assert.equal(c.plan(act(2)), false)
  assert.ok(c.dispel('enemy', 0, 'needle'))
  assert.deepEqual(
    b.options.map((o) => o.id),
    [0, 2, 3],
  )
  assert.equal(b.options[1].disabled, false)
  b.choose(1)
  assert.equal(c.plans[0].command.index, 2)
  b.dispose()
})
test('前一个行动使条件失效时，执行阶段不调用第二个脚本、不扣第二份 TP', () => {
  let plays = 0
  const read = {
    ...actions[1],
    perform: () => {
      plays++
      return { dispel: 'needle' }
    },
  }
  const c = new Combat([hero, hero], [{ ...foe, acts: [read] }], [], 24)
  for (let i = 0; i < 2; i++) {
    assert.ok(c.actOption(0, 0))
    assert.ok(c.plan(act(0)))
  }
  assert.equal(c.availableTP, 10)
  assert.equal(plays, 0)
  const log = c.resolve()
  assert.match(log[1], /读秒/)
  assert.equal(c.tp, 17)
  assert.equal(plays, 1)
  assert.equal(c.enemies[0].mercy, 50)
  assert.deepEqual(c.results[1].changes, [])
  assert.equal(c.results[1].cost, 0)
  assert.equal(c.actOption(0, 0), undefined)
})
test('菜单前置事件隐藏正在选中的行动时，不能误执行补到该行的其他选项', () => {
  const b = scene()
  b.choose(1)
  b.choose(0)
  b.scope.on('menu:before', ({ data }) => {
    if (data.key === 'act:1') b.combat.dispel('enemy', 0, 'needle')
  })
  b.choose(0)
  assert.equal(b.stage, 'detail')
  assert.equal(b.combat.plans.length, 0)
  assert.equal(b.options[0].id, 0)
  b.dispose()
})
test('条件可看到队友、目标、阶段和回合，与合同、角色、费用、数据拷贝共存', () => {
  const both = {
    name: '合拍',
    mercy: 10,
    cost: 10,
    helpers: 'all',
    by: 0,
    when: (h, e, x) =>
      x.round === 0 && h === x.party[x.actor] && e === x.enemies[x.target] && x.party[1].hp === 30,
  }
  const c = new Combat([hero, hero], [{ ...foe, acts: [both] }], [], 10)
  const data = { answer: 3 }
  assert.equal(c.actOption(0, 0).disabled, false)
  assert.ok(c.plan({ ...act(0), data }))
  data.answer = 4
  assert.equal(c.plans[0].command.data.answer, 3)
  assert.deepEqual(c.plans[0].helpers, [1])
  assert.equal(c.actor, -1)
  c.resolve()
  assert.equal(c.tp, 0)
  c.endWave()
  assert.equal(c.actOption(0, 0), undefined)
  const poor = new Combat([hero, hero], [{ ...foe, acts: [both] }], [], 9)
  assert.equal(poor.actOption(0, 0).disabled, true)
  assert.equal(poor.actOption(0, 0).locked, false)
  assert.equal(poor.plan(act(0)), false)
})
test('错误或异步的条件被隔离并记录，其他行动继续可用。执行业务抛错保留原事务', () => {
  for (const bad of [{ when: 3 }, { lockedHint: ' ' }])
    assert.throws(() => scene([{ ...actions[0], ...bad }]), RangeError)
  const b = scene([
    {
      ...actions[0],
      when() {
        throw Error('掉针')
      },
    },
    { ...actions[1], when: () => Promise.reject(Error('异步')) },
    { ...actions[2], when: () => 1 },
    actions[3],
  ])
  b.choose(1)
  b.choose(0)
  assert.deepEqual(
    b.options.map((x) => x.id),
    [3],
  )
  assert.deepEqual(
    b.events.diagnostics.issues.map((i) => i.code),
    Array(3).fill('act-condition'),
  )
  assert.match(b.events.diagnostics.issues.find((i) => i.site === '重置').message, /掉针/)
  b.choose(0)
  assert.equal(b.combat.plans[0].command.index, 3)
  b.dispose()
  const when = (_, e) => {
    if (e.mercy) throw Error('反转')
    return true
  }
  const c = new Combat([hero, hero], [{ ...foe, acts: [{ ...actions[1], when }] }], [], 20)
  assert.ok(c.plan(act(0)))
  assert.ok(c.plan(act(0)))
  assert.throws(() => c.resolve(), /反转/)
  assert.equal(c.tp, 20)
  assert.equal(c.enemies[0].mercy, 0)
  assert.equal(c.enemies[0].statuses.length, 1)
})

test('菜单提供稳定编号，行动结果仅记录真正执行的编号，允许不同敌人复用同名行动', () => {
  const read = { ...actions[1], id: 'tick' }
  assert.throws(() => scene([read, read]), RangeError)
  assert.throws(() => scene([{ ...read, id: '  ' }]), RangeError)
  const b = scene([read])
  b.choose(1)
  b.choose(0)
  assert.equal(b.optionKey(b.options[0]), 'act:id:tick')
  b.choose(0)
  b.choose(1)
  b.choose(0)
  b.choose(0)
  assert.deepEqual(
    b.combat.results.map((row) => row.act),
    ['tick', undefined],
  )
  b.dispose()
  assert.doesNotThrow(
    () =>
      new Combat(
        [hero],
        [
          { ...foe, acts: [read] },
          { ...foe, acts: [read] },
        ],
      ),
  )
})

test('行动失效与脚本故障分开发布，前置条件变化仍显示正常战报和因果记录', () => {
  const b = scene([actions[1]])
  b.events.diagnostics.trace(256)
  const event = []
  b.scope.on('action:blocked', ({ data }) => event.push(data))
  b.choose(1)
  b.choose(0)
  b.choose(0)
  assert.deepEqual(event, [])
  b.choose(1)
  b.choose(0)
  b.choose(0)
  assert.equal(b.stage, 'log')
  assert.equal(event.length, 1)
  assert.equal(event[0].result, b.combat.results[1])
  assert.equal(event[0].reason, 'condition')
  assert.equal(event[0].index, 1)
  const row = b.events.diagnostics.history().find((x) => x.type === 'action:blocked')
  assert.equal(row.target, 'condition')
  assert.equal(b.events.diagnostics.causes(row.id).at(-2).type, 'action:result')
  assert.deepEqual(b.events.diagnostics.issues, [])
  b.dispose()
})
test('离场、满血、清醒、封锁和解除落空可分别触发', () => {
  const h = {
    ...hero,
    skills: [
      { name: '醒', cost: 5, effect: { pacify: true } },
      { name: '散', cost: 5, effect: { dispel: 'air' } },
    ],
  }
  const magic = (index) => ({ kind: 'magic', target: 0, index })
  const c = new Combat(
    [h, h],
    [
      { ...foe, hp: 1 },
      { ...foe, id: 'slow' },
    ],
    [],
    20,
  )
  const take = (cmd1, cmd2) => {
    assert.ok(c.plan(cmd1))
    assert.ok(c.plan(cmd2))
    c.resolve()
    const a = c.results.map((x) => x.blocked)
    c.endWave()
    return a
  }
  assert.deepEqual(take(magic(0), magic(1)), ['awake', 'no-effect'])
  assert.deepEqual(take({ kind: 'attack', target: 0 }, act(1)), [undefined, 'gone'])
  const sealed = new Combat(
    [h],
    [
      {
        ...foe,
        openingStatuses: [{ ...key, seal: 'pacify' }],
        acts: [{ name: '冷', mercy: 0, perform: () => ({ fatigue: 100 }) }],
      },
    ],
    [],
    10,
  )
  sealed.plan(act(0))
  sealed.resolve()
  sealed.endWave()
  sealed.plan(magic(0))
  sealed.resolve()
  assert.equal(sealed.results[0].blocked, 'sealed')
  assert.equal(sealed.tp, 10)
  const healed = new Combat(
    [{ ...h, hp: 15, maxHp: 30 }, h],
    [foe],
    [{ name: '草', heal: 20, count: 2 }],
  )
  const item = { kind: 'item', target: 0, index: 0 }
  assert.ok(healed.plan(item))
  assert.ok(healed.plan(item))
  healed.resolve()
  assert.equal(healed.results[1].blocked, 'full')
  assert.equal(healed.items[0].count, 1)
})
