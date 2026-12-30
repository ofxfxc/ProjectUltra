/** @file 脚本调整 TP 不会使已确认指令或逐步撤销陷入欠款。 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Combat, Encounter, tensionReadout } from '../src/engine/index.ts'
const subject = {
  name: '灯',
  hp: 100,
  attack: 10,
  skills: [{ name: '转身', cost: 32, effect: { mercy: 20 } }],
}
const foe = { name: '影子', hp: 150, acts: [{ name: '开灯', id: 'lamp', mercy: 24, cost: 40 }] }
const defend = { kind: 'defend', target: 0 }
const spell = { kind: 'magic', index: 0, target: 0 }
const action = { kind: 'act', index: 0, target: 0 }
const spec = { enemies: [foe], waves: [() => ({})] }
test('新加的延迟动作不削弱玩家已获得的撤销保证', () => {
  const c = new Combat([subject, subject, subject], [foe], [], 65, undefined, { defer: [['act']] })
  assert.ok(c.plan(action))
  assert.ok(c.plan(defend))
  assert.equal(c.availableTP, 41)
  assert.equal(c.reservedTP, 40)
  assert.equal(c.adjustTP(-90), -25)
  assert.equal(c.availableTP, 16)
  assert.equal(c.undo(), true)
  assert.equal(c.availableTP, 0)
  assert.equal(c.adjustTP(-8), 0)
  assert.equal(c.undo(), true)
  assert.equal(c.adjustTP(-8), -8)
  assert.equal(c.adjustTP(99), 68)
  assert.equal(c.tp, 100)
  assert.equal(c.reservedTP, 0)
})
test('战斗事件可以重写或取消脚本收支，阻止递归，读数和实际变化同步', () => {
  const b = new Encounter({ ...spec, tp: 36 }, [subject, subject, subject], [])
  const changes = [],
    read = []
  b.scope.on('battle:tpRequest', (e) => {
    if (e.target === 'tax') e.data.amount = -20
    if (e.target === 'deny') e.cancel()
    if (e.target === 'bad') e.data.amount = NaN
  })
  b.scope.on('battle:tpAdjusted', ({ target, data }) => {
    changes.push([target, data.amount, data.applied, data.previous, data.current])
    assert.equal(b.adjustTP(-1, 'echo'), 0)
  })
  b.scope.on('battle:tp', ({ data }) => read.push(data.current))
  assert.ok(b.submit(spell))
  assert.equal(b.adjustTP(-2, 'tax'), -4)
  assert.equal(b.adjustTP(-1), 0)
  assert.equal(b.adjustTP(100, 'deny'), 0)
  assert.equal(b.adjustTP(100, 'bad'), 0)
  assert.equal(b.adjustTP(8, 'tip'), 8)
  assert.equal(b.adjustTP(1.5), 0)
  assert.deepEqual(changes, [
    ['tax', -20, -4, 36, 32],
    ['script', -1, 0, 32, 32],
    ['tip', 8, 8, 32, 40],
  ])
  assert.deepEqual(
    read.map((v) => v.available),
    [4, 0, 8],
  )
  assert.deepEqual(tensionReadout(b), read.at(-1))
  b.dispose()
  assert.equal(b.adjustTP(8), 0)
  assert.equal(b.events.diagnostics.issues.length, 0)
})
test('脚本可在选取前补齐差额，行动回调不能改写正在结算的全局余额', () => {
  let applied
  const enemy = {
    ...foe,
    acts: [
      {
        ...foe.acts[0],
        perform() {
          applied = b.combat.adjustTP(20)
          return {}
        },
      },
    ],
  }
  const b = new Encounter({ ...spec, enemies: [enemy], tp: 8 }, [subject], [])
  b.scope.on('menu:before', (e) => {
    if (e.target === 'act:id:lamp') b.adjustTP(e.data.option.obstacle.needed, 'gift')
  })
  b.choose(1)
  b.choose(0)
  assert.ok(b.options[0].disabled)
  b.choose(0)
  assert.equal(b.stage, 'log')
  assert.equal(b.combat.tp, 0)
  assert.equal(applied, 0)
  assert.equal(b.events.diagnostics.issues.length, 0)
  b.dispose()
})

test('分批消耗与触顶补给的保护金额，同穷举所有起始余额和撤销长度的结果一致', () => {
  let seed = 293
  const next = (n) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return Math.floor((seed / 4294967296) * n)
  }
  for (let step = 0; step < 260; step++) {
    const order = [['act', 'defend'], ['magic'], ['item']]
    const defer = []
    while (order.length) defer.push(...order.splice(next(order.length), 1))
    const rules = { defer, immediateTP: next(5) !== 0, defendTP: next(101) }
    const items = [{ name: '薄荷', tp: 1 + next(100), count: 9, heal: 0 }]
    const initial = next(101)
    const c = new Combat(Array(9).fill(subject), [foe], items, initial, undefined, rules)
    const kinds = [defend, spell, action, { kind: 'item', index: 0, target: 0 }]
    const costs = []
    for (let i = 0; i < 9; i++) {
      const choice = kinds[next(4)]
      if (!c.plan(choice)) assert.ok(c.plan(defend))
      costs.push(
        c.sequence.map((p) => [
          p.cost,
          rules.immediateTP
            ? p.command.kind === 'defend'
              ? rules.defendTP
              : p.command.kind === 'item'
                ? items[0].tp
                : 0
            : 0,
        ]),
      )
    }
    const valid = (balance) =>
      costs.every((prefix) => {
        let total = balance
        for (const [cost, credit] of prefix) {
          if (cost > total) return false
          total = Math.min(100, total - cost + credit)
        }
        return true
      })
    const minimum = Array.from({ length: initial + 1 }, (_, i) => i).find(valid)
    assert.equal(c.reservedTP, minimum)
    assert.equal(c.adjustTP(-100), minimum - initial)
    do {
      assert.ok(c.availableTP >= 0)
    } while (c.undo())
  }
})
