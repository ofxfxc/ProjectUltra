import test from 'node:test'
import assert from 'node:assert/strict'
import { EventBus, EventScope, UtilityAI, World } from '../src/engine/index.ts'

const scope = () => new EventScope(new EventBus(), 'test')
const actions = {
  rest: { score: 1 },
  follow: { score: (x) => x.follow, hold: 0.6, cooldown: 1 },
  warn: { score: (x) => (x.urgent ? 100 : false), cooldown: 0.5 },
}
const newAgent = (owner = scope(), extra = {}) =>
  new UtilityAI(owner, { id: 'rook', actions, margin: 2, ...extra })

test('高分、最短时间与切换分差各自生效，目标无效可以立即中断。冷却从离开时算起', () => {
  const owner = scope(),
    agent = newAgent(owner),
    moves = []
  owner.on('ai:change', (e) => moves.push([e.data.previous, e.data.next]))
  assert.equal(agent.decide({ follow: 1 }), 'rest')
  assert.equal(agent.decide({ follow: 3 }), 'rest')
  assert.equal(agent.decide({ follow: 3.01 }), 'follow')
  assert.equal(agent.decide({ follow: 4, urgent: true }, 0.5), 'follow')
  assert.equal(agent.elapsed, 0.5)
  assert.equal(agent.decide({ follow: false, urgent: true }, 0.01), 'warn')
  assert.equal(agent.cooldown('follow'), 1)
  assert.equal(agent.decide({ follow: 8 }, 0.5), 'rest')
  assert.equal(agent.scores[1].status, 'cooldown')
  assert.equal(agent.decide({ follow: 8 }, 0.5), 'follow')
  assert.deepEqual(moves, [
    [undefined, 'rest'],
    ['rest', 'follow'],
    ['follow', 'warn'],
    ['warn', 'rest'],
    ['rest', 'follow'],
  ])
  assert.equal(agent.cooldown('warn'), 0)
  assert.equal(agent.decide({ follow: 3, urgent: true }, 0.6), 'warn')
})
test('共享动作表不串实例。临时评分只影响指定个体，退出作用域立即还原', () => {
  const o = scope(),
    a = newAgent(o),
    b = newAgent(o, { id: 'b' }),
    life = o.fork()
  a.scoring.patch((v, { id, input }) => v + (id === 'follow' ? input.bonus : 0), life)
  const data = { follow: 0.5, bonus: 4 }
  assert.equal(a.decide(data), 'follow')
  assert.equal(b.decide(data), 'rest')
  assert.equal(a.scores[1].score, 4.5)
  life.dispose()
  assert.equal(a.decide({ ...data, follow: -2 }, 1), 'rest')
  assert.equal(a.cooldown('follow'), 1)
  assert.equal(b.cooldown('follow'), 0)
  assert.ok(Object.isFrozen(a.scores[0]))
})
test('取消、重定向和无效目标。单个评分故障不会排除剩余选项', () => {
  const o = scope(),
    agent = newAgent(o, {
      actions: { ...actions, nan: { score: () => NaN }, broken: { score: async () => 2 } },
    })
  let off = o.on('ai:before', (e) => e.cancel())
  assert.equal(agent.decide({ follow: 12 }), undefined)
  off()
  off = o.on('ai:before', (e) => {
    e.data.next = 'rest'
  })
  assert.equal(agent.decide({ follow: 12 }), 'rest')
  off()
  o.on('ai:before', (e) => {
    e.data.next = 'warn'
  })
  assert.equal(agent.decide({ follow: 12 }), 'rest')
  assert.deepEqual(
    agent.scores.map((s) => s.status),
    ['available', 'available', 'excluded', 'fault', 'fault'],
  )
  assert.ok(o.diagnostics.issues.some((i) => i.message.includes('不可用')))
  assert.throws(() => agent.decide({}, -1), RangeError)
  assert.throws(() => newAgent(o, { margin: NaN }), RangeError)
})
test('无可用动作时明确返回空；可在存档中恢复保持时间与冷却，不重发决策', () => {
  const w = new World([{ id: 'pier', spawn: { x: 20, y: 20 } }])
  const create = () => newAgent(w.scene, { snapshots: w.snapshots })
  const decisions = []
  w.events.on('ai:change', (e) => decisions.push(e.data.next))
  let a = create()
  a.decide({ follow: 4 })
  a.decide({ follow: 5, urgent: true }, 0.65)
  a.decide({ follow: 8, urgent: true }, 0.25)
  const saved = JSON.parse(JSON.stringify(w.save()))
  const expected = a.save()
  a.decide({ follow: 5 }, 1)
  const n = decisions.length
  assert.ok(w.restore(saved))
  a = create()
  assert.deepEqual(a.save(), expected)
  assert.equal(decisions.length, n)
  assert.equal(a.cooldown('follow'), 0.75)
  assert.equal(a.elapsed, 0.25)
  for (const bad of [
    { current: 'unknown' },
    { cooldowns: [{ id: 'warn', remaining: 0.1 }] },
    { elapsed: NaN },
    { cooldowns: [{ id: 'follow', remaining: 1.1 }] },
  ]) {
    assert.equal(a.restore({ ...expected, ...bad }), false)
    assert.deepEqual(a.save(), expected)
  }
  const only = newAgent(w.scene, { actions: { follow: actions.follow } })
  assert.equal(only.decide({ follow: -1 }), 'follow')
  assert.equal(only.decide({ follow: false }), undefined)
  assert.equal(only.elapsed, 0)
})
test('决策事件内触发的重入被隔离，有效行动不会被重复执行', () => {
  const owner = scope(),
    a = newAgent(owner)
  const choices = []
  owner.on('ai:change', () => choices.push(a.decide({ follow: 10 })))
  assert.equal(a.decide({ follow: 0 }), 'rest')
  assert.deepEqual(choices, ['rest'])
  assert.equal(owner.diagnostics.issues[0].code, 'reentry')
  owner.dispose()
  assert.equal(a.decide({ follow: 20 }), undefined)
})
