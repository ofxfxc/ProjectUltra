import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Encounter, cursorPoint, targetReadout, tensionReadout } from '../src/engine/index.ts'
const hero = {
  name: '同名',
  hp: 80,
  attack: 6,
  skills: [
    { name: '钟声', cost: 12, effect: { damage: 2 } },
    { name: '月光', cost: 20, effect: { heal: 20 } },
  ],
}
const spec = {
  tp: 44,
  enemies: ['east', 'west'].map((id) => ({
    id,
    name: '同名',
    hp: 20,
    acts: [{ name: '静听', mercy: 50 }],
  })),
  waves: [() => ({ duration: 0.25, box: { left: 0, top: 0, right: 100, bottom: 100 } })],
}
const fresh = () =>
  new Encounter(spec, [hero, hero], [], undefined, undefined, undefined, {
    deferStart: true,
    id: 'clock',
  })
function listen(b) {
  const targets = [],
    meters = []
  b.scope.on('menu:target', ({ data, target }) =>
    targets.push({ previous: data.previous, current: data.current, target }),
  )
  b.scope.on('battle:tp', ({ data }) => meters.push(data.current))
  b.start()
  return { targets, meters }
}
test('首次选敌、鼠标定位、按键循环和退出都发布同一份原始目标身份。读数与重绘不触发逻辑', () => {
  const b = fresh(),
    { targets, meters } = listen(b)
  assert.deepEqual(meters, [{ total: 44, available: 44, cost: 0, darkness: false }])
  assert.equal(targetReadout(b), undefined)
  b.choose(0)
  assert.equal(b.targetAction, 'attack')
  assert.deepEqual(targets[0].current, {
    index: 0,
    id: 'east',
    action: 'attack',
    side: 'enemy',
    actor: 0,
    hp: 20,
    maxHp: 20,
    tired: false,
    mercy: 0,
  })
  const point = cursorPoint(b.buttons[1])
  b.focus(b.pick(point.x, point.y))
  for (let i = 0; i < 10; i++) {
    assert.equal(targetReadout(b).id, 'west')
    assert.equal(targetReadout(b, b.options[0]).id, 'east')
    assert.deepEqual(tensionReadout(b), meters[0])
    b.focus(1)
    b.step(1 / 60, new Set(), new Set())
  }
  b.step(1 / 60, new Set(), new Set(['down']))
  b.back()
  assert.deepEqual(
    targets.map((e) => e.target),
    ['east', 'west', 'east', 'east'],
  )
  assert.equal(targets.at(-1).current, undefined)
  assert.equal(targets[1].previous, targets[0].current)
  assert.ok(Object.isFrozen(targets[1].current))
  assert.equal(meters.length, 1)
})
test('预览和实际预留分离，切换队友、后退、确认和撤销后预算一致', () => {
  const b = fresh(),
    { targets, meters } = listen(b)
  b.choose(2)
  b.focus(1)
  b.choose(1)
  assert.equal(targetReadout(b).side, 'party')
  b.back()
  b.choose(0)
  b.choose(1)
  assert.equal(b.combat.availableTP, 32)
  assert.equal(tensionReadout(b).total, 44)
  b.back()
  assert.equal(b.combat.availableTP, 44)
  assert.deepEqual(
    targets.map((t) => t.current?.id),
    ['0', undefined, 'east', undefined],
  )
  assert.deepEqual(
    meters.map((t) => [t.available, t.cost]),
    [
      [44, 0],
      [44, 12],
      [44, 20],
      [44, 12],
      [32, 0],
      [44, 0],
    ],
  )
  assert.ok(meters.every(Object.isFrozen))
})
test('监听中退出选取不会重复发出旧目标。菜单取消与销毁不产生错误通知', () => {
  const b = fresh(),
    { targets } = listen(b)
  const cancel = b.scope.on('menu:open', (e) => e.cancel())
  b.choose(0)
  cancel()
  b.scope.on('menu:target', ({ data }) => {
    if (data.current?.id === 'west') b.back()
  })
  b.choose(4)
  b.focus(1)
  assert.deepEqual(
    targets.map((t) => t.current?.id),
    ['east', 'west', undefined],
  )
  b.choose(0)
  b.leave()
  assert.equal(targets.at(-1).current, undefined)
  b.dispose()
  assert.equal(targets.length, 5)
})
test('黑暗状态、即时收入与溢出按战斗实际预算通知，读取 TP 不触发动态指令树', () => {
  let reads = 0
  const b = new Encounter(
    {
      ...spec,
      tp: 99,
      rules: { darkness: true },
      commands: () => {
        reads++
        return ['defend']
      },
    },
    [hero, hero],
    [],
    undefined,
    undefined,
    undefined,
    { deferStart: true },
  )
  const { meters } = listen(b)
  const before = reads
  assert.equal(tensionReadout(b).darkness, true)
  assert.equal(reads, before)
  b.submit({ kind: 'defend', target: 0 })
  assert.equal(meters.at(-1).available, 100)
  b.back()
  assert.deepEqual(
    meters.map((t) => t.available),
    [99, 100, 99],
  )
})

test('菜单目标按阶段独立给出最早过关、最后期限与完成回合，末段不沿用旧门槛', () => {
  const gates = [
    { hp: 10, mercy: 40, rounds: 2, timeout: 4 },
    { hp: 6, mercy: 70 },
  ]
  const b = new Encounter(
    { ...spec, enemies: [{ ...spec.enemies[0], gates }, spec.enemies[1]] },
    [hero],
    [],
  )
  const updates = []
  b.scope.on('menu:target', ({ data }) => updates.push(data))
  b.choose(0)
  const foe = b.combat.enemies[0]
  const read = () => {
    const { stage, phases, stageTurns, phaseMinimum, phaseLimit } = targetReadout(b)
    return [stage, phases, stageTurns, phaseMinimum, phaseLimit]
  }
  assert.deepEqual(read(), [0, 3, 0, 2, 4])
  foe.stageTurns++
  b.step(1 / 60, new Set(), new Set())
  b.step(1 / 60, new Set(), new Set())
  assert.equal(updates.length, 2)
  assert.equal(updates.at(-1).previous.stageTurns, 0)
  assert.equal(updates.at(-1).current.stageTurns, 1)
  Object.assign(foe, { stage: 1, stageTurns: 0 })
  assert.deepEqual(read(), [1, 3, 0, 1, undefined])
  foe.stage++
  assert.deepEqual(read(), [2, 3, 0, undefined, undefined])
  b.focus(1)
  assert.equal('stage' in targetReadout(b), false)
  b.dispose()
})
