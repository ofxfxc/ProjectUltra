import test from 'node:test'
import assert from 'node:assert/strict'
import { Encounter, Game } from '../src/engine/index.ts'
import { project } from '../src/example/project.ts'

const none = new Set()
const press = (g, ...keys) => g.step(0.02, none, new Set(keys))
const enter = (g) => {
  press(g, 'ok')
  press(g, 'ok')
  return g.battle
}
const hero = { name: 'A', hp: 100, attack: 10, skills: [] }
const base = {
  enemies: [{ name: 'B', hp: 20, acts: [{ name: 'hello', mercy: 100 }] }],
  waves: [() => ({ duration: 0.25, box: { left: 0, top: 0, right: 100, bottom: 100 } })],
}
const flee = { key: 'flee', text: 'Leave', hint: 'Try the exit.', run: ({ battle }) => battle.leave() }
const mercy = { key: 'mercy', text: 'Mercy', icon: 'spare', children: ['spare', flee] }
const root = ['attack', 'act', 'item', mercy, 'defend']
const choose = (b, key) => {
  const index = b.options.findIndex((o) => o.key === key)
  assert.ok(index >= 0, 'missing ' + key)
  b.choose(index)
}

test('默认仍为六项。任意深度菜单能调用原生指令、回到父级原位置，查询没有动作副作用', () => {
  const plain = new Encounter(base, [hero])
  assert.deepEqual(
    plain.options.map((o) => o.key),
    ['attack', 'act', 'magic', 'item', 'spare', 'defend'],
  )
  const b = new Encounter(
    { ...base, commands: [{ key: 'more', children: [{ key: 'page', children: root }] }] },
    [hero],
  )
  let calls = 0
  b.events.on('menu:open', () => calls++)
  for (let i = 0; i < 30; i++) {
    void b.buttons
    void b.options
    b.pick(250, 305)
  }
  assert.equal(calls, 0)
  choose(b, 'more')
  choose(b, 'page')
  choose(b, 'mercy')
  assert.deepEqual(b.menuPath, ['more', 'page', 'mercy'])
  choose(b, 'spare')
  assert.equal(b.stage, 'target')
  assert.equal(calls, 4)
  b.back()
  assert.equal(b.stage, 'branch')
  assert.equal(b.options[b.cursor].key, 'spare')
  b.back()
  assert.equal(b.options[b.cursor].key, 'mercy')
  choose(b, 'act')
  b.choose(0)
  b.choose(0)
  assert.equal(b.stage, 'log')
  assert.equal(b.combat.enemies[0].mercy, 100)
})

test('打开父菜单时改写后代并按秒恢复。隐藏选项不响应点击，插件移除后即时恢复', () => {
  const b = new Encounter({ ...base, commands: root }, [hero]),
    events = []
  const scope = b.scope.fork()
  scope.on(
    'menu:open',
    (event) => {
      events.push('open ' + event.target)
      const reset = b.commands.patch(
        (entries, ctx) =>
          ctx.path.includes('mercy') ? entries.filter((item) => item.key !== 'flee') : entries,
        scope,
      )
      scope.after(0.5, reset)
    },
    { target: 'mercy', once: true },
  )
  scope.on('menu:after', (e) => events.push('after ' + e.target))
  choose(b, 'mercy')
  assert.equal(b.pick(60, 379), undefined)
  assert.deepEqual(
    b.options.map((o) => o.key),
    ['spare'],
  )
  assert.deepEqual(events, ['open mercy', 'after mercy'])
  b.step(0.51, none, none)
  assert.equal(b.pick(60, 379), 1)
  const veto = scope.on('battle:beforeExit', (e) => e.cancel('locked'))
  choose(b, 'flee')
  assert.equal(b.stage, 'branch')
  veto()
  b.commands.patch((list) => list.filter((n) => n.key !== 'flee'), scope)
  assert.equal(b.options.length, 1)
  scope.dispose()
  assert.equal(b.options.length, 2)
  choose(b, 'flee')
  assert.equal(b.stage, 'escaped')
  assert.equal(b.departure.id, 'flee')
  assert.ok(!b.leave())
})
test('离场不提交胜利奖励。按配置保留消耗与记忆，回到地图后可再次接触', () => {
  const create = (exit) => {
    const m = {
      ...project.encounters.moth,
      commands: [{ key: 'out', run: ({ battle }) => battle.leave(exit) }],
    }
    return new Game({ ...project, encounters: { ...project.encounters, moth: m } })
  }
  for (const carry of [true, false]) {
    const g = create({ id: 'boat', keepMemory: carry, keepItems: carry, keepHP: carry })
    const b = enter(g)
    const start = g.save()
    b.memory.space('plot').set('boat', true)
    b.combat.items[0].count--
    b.combat.party[0].hp -= 10
    choose(b, 'out')
    assert.equal(b.stage, 'escaped')
    assert.equal(press(g, 'ok'), 'escaped')
    assert.equal(g.world.encounter, undefined)
    assert.ok(!g.world.has('clear'))
    assert.equal(g.memory.space('plot').has('boat'), carry)
    assert.equal(g.bag[0].count, start.items[0] - Number(carry))
    assert.equal(g.party[0].hp, start.hp[0] - 10 * Number(carry))
    assert.ok(enter(g))
  }
})
test('命令拦截器可取消、替换并获知被提交的计划。动态菜单删除最后一项不会锁死', () => {
  const b = new Encounter({ ...base, commands: [mercy, 'defend'] }, [hero])
  const log = []
  b.events.on('menu:before', (e) => e.cancel(), { once: true })
  choose(b, 'defend')
  assert.equal(b.stage, 'command')
  choose(b, 'mercy')
  const off = b.commands.patch((items, ctx) => (ctx.path.length ? [] : items))
  press(b)
  assert.equal(b.stage, 'command')
  off()
  b.events.on('plan:before', (e) => {
    e.data.command = { kind: 'attack', target: 0 }
  })
  b.events.on('plan:after', (e) => log.push(e.target))
  choose(b, 'defend')
  assert.equal(b.stage, 'timing')
  assert.deepEqual(log, ['attack'])
})
test('菜单出错是可诊断的，根菜单为空会恢复可操作入口，脚本错误不阻断后续按键', () => {
  const b = new Encounter({ ...base, commands: [] }, [hero])
  assert.equal(b.options.length, 6)
  assert.equal(b.events.diagnostics.issues[0].code, 'command-tree')
  b.commands.patch(() => [
    {
      key: 'throw',
      run() {
        throw Error('example')
      },
    },
    'defend',
  ])
  choose(b, 'throw')
  assert.equal(b.events.diagnostics.issues.at(-1).code, 'command')
  choose(b, 'defend')
  assert.equal(b.stage, 'log')
})
test('输入过滤器和菜单焦点共用稳定键，支持七项以上翻页', () => {
  const b = new Encounter(
    { ...base, commands: Array.from({ length: 9 }, (_, i) => ({ key: 'k' + i, run() {} })) },
    [hero],
  )
  const log = []
  b.events.on(
    'battle:input',
    (e) => {
      e.data.pressed = new Set(['right'])
    },
    { once: true },
  )
  b.events.on('menu:focus', (e) => log.push(e.target))
  press(b)
  assert.equal(b.cursor, 1)
  b.turnPage(1)
  assert.equal(b.cursor, 7)
  assert.deepEqual(log, ['k1', 'k7'])
  assert.equal(b.buttons.length, 3)
})

test('追踪沿默认菜单动作回溯，打开下级、调用离场与撤回分别记录自己的因果链', () => {
  const b = new Encounter({ ...base, commands: root }, [hero])
  const diag = b.events.diagnostics
  diag.trace()
  const causes = (name) =>
    diag.causes(diag.history().findLast((row) => row.type === name).id).map((row) => row.type)
  choose(b, 'mercy')
  assert.deepEqual(causes('battle:stage'), ['menu:before', 'menu:open', 'battle:stage'])
  b.back()
  assert.deepEqual(causes('battle:stage'), ['menu:back', 'battle:stage'])
  choose(b, 'mercy')
  choose(b, 'flee')
  assert.deepEqual(causes('battle:exit'), ['menu:before', 'battle:beforeExit', 'battle:exit'])
  assert.deepEqual(causes('menu:after'), ['menu:before', 'menu:after'])
  assert.equal(b.events.current, undefined)
})
test('插件从提交后自动操作下一名队员时，每个行动只结算一次', () => {
  const b = new Encounter(base, [hero, { ...hero, name: 'C' }])
  const diag = b.events.diagnostics
  diag.trace()
  b.events.on('plan:after', ({ data }) => {
    if (data.actor === 0) b.submit({ kind: 'defend', target: 0 })
  })
  choose(b, 'defend')
  assert.equal(b.stage, 'log')
  assert.equal(b.combat.results.length, 2)
  const rows = diag.history().filter((row) => row.type === 'action:result')
  assert.equal(rows.length, 2)
  assert.deepEqual(
    diag.causes(rows[0].id).map((row) => row.type),
    ['menu:before', 'plan:before', 'plan:after', 'plan:before', 'action:result'],
  )
  assert.equal(diag.issues.length, 0)
})
