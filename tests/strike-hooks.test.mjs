/** @file 判定时序的脚本边界，全部通过公开计划与按键推进。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/engine/index.ts'
import { project } from '../src/example/project.ts'
const none = new Set()
function scenario() {
  const g = new Game(project)
  const b = g.encounter('post')
  const plan = () => {
    for (let i = 0; i < 3; i++) assert.ok(b.submit({ kind: 'attack', target: 0 }))
  }
  const tick = (dt, key = 'ok') => b.step(dt, none, key ? new Set([key]) : none)
  return { g, b, plan, tick }
}

test('同时判定两名成员，按稳定 ID 改成绩，再依原始行动者结算。读取快照不能产生额外事件', () => {
  const { g, b, plan, tick } = scenario()
  const grades = [],
    judges = [],
    early = []
  b.scope.on('timing:chart', ({ data: d }) => {
    d.actors = [2, 1, 0]
    d.pattern = { lead: 1, spacing: [0, 0.7], early: 0.36 }
  })
  b.scope.on('timing:early', (e) => early.push([e.target, e.data.actor, e.data.remaining]))
  const hold = b.scope.on('timing:input', (e) => e.cancel())
  b.scope.on('timing:judge', (e) => {
    judges.push(e.id)
    if (e.target === 'miru') e.data.quality = 0.45
    if (e.target === 'fei') {
      e.data.quality = 0
      e.cancel()
    }
  })
  b.scope.on('timing:result', (e) => {
    assert.equal(e.parent, judges.at(-1))
    assert.ok(Object.isFrozen(e.data))
    grades.push([e.target, e.data.quality, e.data.raw])
  })
  plan()
  assert.equal(b.stage, 'timing')
  tick(1)
  assert.equal(b.timing.time, 0)
  hold()
  tick(0.5)
  assert.equal(early.length, 1)
  assert.deepEqual(early[0].slice(0, 2), ['miru', 2])
  assert.ok(Math.abs(early[0][2] - 0.14) < 1e-8)
  tick(0.5)
  assert.equal(b.timing.next.actor, 0)
  assert.deepEqual(grades, [
    ['miru', 0.45, 1],
    ['fei', 1, 1],
  ])
  const swap = b.scope.on('timing:input', ({ data }) => {
    data.confirm = data.pressed.has('left')
    data.dt *= 2
  })
  tick(0.35, 'left')
  swap()
  assert.equal(b.stage, 'log')
  assert.deepEqual(b.lastQuality, [1, 1, 0.45])
  assert.equal(grades.length, 3)
  assert.deepEqual(g.diagnostics.issues, [])
  g.dispose()
})
test('中途撤回与非法插件数据保留原判定，脚本不污染后续场次', () => {
  for (const cancel of [true, false]) {
    const { g, b, plan, tick } = scenario()
    const orig = structuredClone(b.spec.rules.timing)
    b.scope.on('timing:chart', (e) => {
      e.data.actors = [0, 0, 1]
      if (e.data.pattern) e.data.pattern.spacing[0] = -1
      if (cancel) e.cancel()
    })
    b.scope.on('timing:judge', (e) => {
      e.data.quality = NaN
      if (cancel) e.cancel()
    })
    if (!cancel)
      b.scope.on('timing:input', (e) => {
        e.data.dt = Infinity
      })
    plan()
    assert.deepEqual(b.spec.rules.timing, orig)
    assert.deepEqual(
      b.timing.rows.map((l) => l.actor),
      [0, 1, 2],
    )
    for (let i = 0; i < 3; i++) tick(b.timing.next.at - b.timing.time)
    assert.deepEqual(b.lastQuality, [1, 1, 1])
    const sites = new Set(g.diagnostics.issues.map((i) => i.site))
    assert.deepEqual(sites, new Set(cancel ? [] : ['timing:chart', 'timing:input', 'timing:judge']))
    g.dispose()
  }
})
test('一次大步跨过的未命中逐人通知。判定中途离场不会再扣敌人生命或覆写结束状态', () => {
  for (const phase of ['timing:chart', 'timing:input', 'timing:judge', 'timing:result', undefined]) {
    const { b, g, plan, tick } = scenario()
    const seen = []
    b.scope.on('timing:result', (e) => seen.push(e.data.quality))
    if (phase)
      b.scope.on(phase, () => {
        b.leave({ id: 'interrupted' })
      })
    plan()
    if (b.stage === 'timing') tick(5, null)
    assert.equal(b.stage, phase ? 'escaped' : 'log')
    assert.deepEqual(seen, phase ? (phase === 'timing:result' ? [0] : []) : [0, 0, 0])
    if (phase) assert.equal(b.combat.enemies[0].hp, 336)
    assert.deepEqual(g.diagnostics.issues, [])
    g.dispose()
  }
})

test('撤回并替换同数目的指令，外层回调不会二次排拍或覆盖新时间轴', () => {
  for (const type of ['plan:after', 'timing:chart']) {
    const { g, b, plan, tick } = scenario()
    let swapped = false
    const stages = []
    b.scope.on('battle:stage', ({ data }) => {
      if (data.stage === 'timing') stages.push(data.stage)
    })
    b.scope.on(type, () => {
      if (swapped || b.combat.actor !== -1) return
      swapped = true
      b.back()
      assert.ok(b.submit({ kind: 'defend', target: 0 }))
    })
    plan()
    assert.ok(swapped)
    assert.equal(b.timing.rows.length, 2)
    assert.deepEqual(stages, ['timing'])
    tick(4)
    assert.equal(b.stage, 'log')
    assert.equal(b.combat.results.length, 3)
    assert.deepEqual(g.diagnostics.issues, [])
    g.dispose()
  }
})
test('扩展误删正在判定的指令，恢复到本轮开始，不将旧分数套到新指令', () => {
  for (const phase of ['timing:input', 'timing:result']) {
    const { g, b, plan, tick } = scenario()
    b.scope.on('timing:chart', ({ data }) => {
      data.pattern = { lead: 1, spacing: 0 }
    })
    b.scope.on(phase, () => b.combat.undo(), { once: true })
    const hp = b.combat.enemies[0].hp
    plan()
    tick(1)
    assert.equal(b.stage, 'command')
    assert.equal(b.timing, undefined)
    assert.equal(b.combat.actor, 0)
    assert.equal(b.combat.plans.length, 0)
    assert.equal(b.combat.enemies[0].hp, hp)
    assert.equal(g.diagnostics.issues.at(-1)?.site, 'timing:orders')
    plan()
    tick(1)
    assert.equal(b.stage, 'log')
    g.dispose()
  }
})
