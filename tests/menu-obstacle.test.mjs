/** @file 禁用入口、计划请求与实际结算的失败是三个可独立监听的阶段。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Encounter, I18n, menuReadout } from '../src/engine/index.ts'

const party = ['last', 'solo', 'other'].map((id, i) => ({
  id,
  name: ['夜', '宵', '灯'][i],
  hp: 60,
  attack: 15,
  skills: [],
}))
function make(spec = {}, locale = 'zh-CN') {
  const acts = [
    { id: 'chorus', name: '合奏', helpers: 'all', mercy: 50 },
    { id: 'lamp', name: '开灯', cost: 9, mercy: 25 },
    {
      id: 'exit',
      name: '退场',
      mercy: 90,
      when: (_, e) => e.statuses.some((s) => s.id === 'dark'),
      lockedHint: '场灯还亮着。',
    },
    { id: 'wait', name: '等你', mercy: 10, helpers: ['absent'] },
    { id: 'invite', name: '邀请', mercy: 25, helpers: ['last'] },
    { id: 'dance', name: '踏步', mercy: 25, helpers: ['other'] },
  ]
  return new Encounter(
    { enemies: [{ name: '鼓', hp: 50, acts }], waves: [() => ({})], tp: 3, ...spec },
    party,
    [],
    undefined,
    new I18n(locale),
  )
}
const pick = (b) => {
  b.choose(1)
  b.choose(0)
  assert.equal(b.stage, 'detail')
}

test('TP、条件、缺席和队员状态使用同一份结构化原因，既可显示也可在选令事件读取', () => {
  const b = make()
  pick(b)
  const rows = []
  b.scope.on('menu:blocked', (e) => rows.push({ key: e.target, ...e.data }))
  const after = []
  b.scope.on('menu:after', (e) => after.push(e.target))
  assert.deepEqual(b.combat.actOption(0, 1).obstacle, { reason: 'tp', needed: 6 })
  const old = menuReadout(b)
  assert.deepEqual(old.entries[1].obstacle, { reason: 'tp', needed: 6 })
  assert.ok(Object.isFrozen(old.entries[1].obstacle))
  b.focus(1)
  b.choose(1)
  assert.equal(rows[0].reason, 'tp')
  assert.equal(rows[0].key, 'act:id:lamp')
  assert.ok(b.message.includes('6 TP'))
  b.focus(2)
  assert.equal(b.message, '')
  b.choose(2)
  assert.equal(b.message, '场灯还亮着。')
  b.choose(3)
  b.combat.party[2].reserve = true
  b.choose(5)
  b.combat.party[2].reserve = false
  b.combat.party[2].hp = 0
  b.choose(5)
  assert.deepEqual(
    rows.map((r) => r.reason),
    ['tp', 'condition', 'missing', 'reserve', 'down'],
  )
  assert.equal(rows.at(-1).option.obstacle.helper, 2)
  assert.ok(rows.at(-1).message.includes('灯'))
  assert.equal(after.length, 0)
  assert.equal(b.combat.plans.length, 0)
  assert.equal(b.combat.tp, 3)
  assert.equal(b.events.diagnostics.issues.length, 0)
  b.dispose()
})
test('延后的收入不能预支，已排队的参与者仍可在提示里定位', () => {
  const b = make({ tp: 0, rules: { defer: [['defend']] } })
  b.choose(5)
  pick(b)
  assert.equal(b.combat.availableTP, 16)
  assert.deepEqual(b.options[1].obstacle, { reason: 'sequence' })
  assert.deepEqual(b.options[4].obstacle, { reason: 'busy', helper: 0 })
  b.choose(4)
  assert.match(b.message, /夜/u)
  b.choose(1)
  assert.match(b.message, /获得 TP/u)
  assert.equal(b.combat.plans.length, 1)
  b.dispose()
})
test('前置条件重验后才通知。菜单锁、主动取消和提交被拒绝不会混淆', () => {
  const b = make({ commands: [{ key: 'exit', text: 'Exit', disabled: true, run() {} }] })
  const log = []
  for (const type of ['menu:before', 'menu:blocked', 'plan:before', 'plan:rejected', 'plan:after'])
    b.scope.on(type, (e) => log.push([type, e.target, e.data.reason]))
  b.choose(0)
  assert.deepEqual(
    log.map((r) => r[0]),
    ['menu:before', 'menu:blocked'],
  )
  assert.equal(log.at(-1)[2], 'locked')
  const off = b.scope.on('menu:before', (e) => e.cancel())
  b.choose(0)
  off()
  assert.equal(log.at(-1)[0], 'menu:before')
  const stop = b.scope.on('plan:before', (e) => e.cancel())
  const cmd = { kind: 'attack', target: 0 }
  assert.equal(b.submit(cmd), false)
  stop()
  assert.ok(!log.some((r) => r[0] === 'plan:rejected'))
  const change = b.scope.on('plan:before', (e) => {
    e.data.command.target = 77
  })
  assert.equal(b.submit(cmd), false)
  change()
  assert.equal(log.at(-1)[0], 'plan:rejected')
  assert.equal(b.submit(cmd), true)
  assert.equal(log.at(-1)[0], 'plan:after')
  assert.equal(b.events.diagnostics.issues.length, 0)
  b.dispose()
})
test('禁用项在按下之前恢复，仍按新的选项执行', () => {
  const b = make()
  pick(b)
  let blocked = 0
  b.scope.on('menu:blocked', () => blocked++)
  b.scope.on('menu:before', ({ data: { key } }) => {
    if (key === 'act:id:exit') b.combat.affect('enemy', 0, { id: 'dark', name: '暗场', turns: 2 })
  })
  b.choose(2)
  assert.equal(blocked, 0)
  assert.equal(b.combat.plans.length, 1)
  assert.equal(b.combat.availableTP, 3)
  b.dispose()
})
