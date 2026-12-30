/** @file 脚本不能在当前步骤里重复推进同一个游戏、场景和物理场。 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { Activity, Arena, Game } from '../src/engine/index.ts'
import { project } from '../src/example/project.ts'

const none = new Set()
const ok = new Set(['ok'])
const confirm = (game) => game.step(1 / 60, none, ok)
test('剧情撤离只结算一次。地图恢复后能立即接下一次互动，下一帧的输入不会丢失', () => {
  const game = new Game(project)
  confirm(game)
  confirm(game)
  const b = game.battle
  assert.ok(b.leave({ id: 'return' }))
  const events = []
  game.scope.on('battle:result', ({ data }) => {
    events.push(data.result)
    b.memory.space('post').set('delivered', true)
    if (events.length === 1) confirm(game)
  })
  game.scope.on('battle:dispose', () => events.push('disposed'))
  game.scope.on('battle:closed', ({ data }) => {
    events.push(
      data.game.battle,
      data.battle.departure.id,
      game.memory.space('post').get('delivered'),
      data.game.world.interact('hotline'),
    )
  })
  assert.equal(confirm(game), 'escaped')
  assert.deepEqual(events, ['escaped', 'disposed', undefined, 'return', true, true])
  assert.ok(game.world.dialogue)
  confirm(game)
  assert.ok(game.world.dialogue.choices.length)
  assert.deepEqual(
    game.diagnostics.issues.map(({ code, site }) => [code, site]),
    [['reentry', 'Game.step']],
  )
})
test('世界、战斗、物理步各自防重入。其他实例可以正常同步，异常后解除占用', () => {
  const game = new Game(project)
  const other = new Game(project)
  const w = game.world
  w.scene.on(
    'world:input',
    () => {
      other.world.step(0.1, none, none)
      w.step(0.1, none, none)
    },
    { once: true },
  )
  w.step(0.1, none, none)
  assert.equal(other.events.clock.time, 0.1)
  assert.equal(game.events.clock.time, 0.1)
  const b = game.encounter('maestro')
  b.scope.on('battle:input', () => b.step(0.1, none, none), { once: true })
  b.step(0.1, none, none)
  assert.equal(game.events.clock.time, 0.2)
  const arena = new Arena({ box: { left: 0, top: 0, right: 80, bottom: 80 }, duration: 1 }, b.scope)
  arena.scope.on('arena:step', () => arena.update(0.3, none), { once: true })
  assert.throws(() => arena.update(-1, none), RangeError)
  arena.update(1 / 60, none)
  assert.equal(arena.time, 1 / 60)
  assert.deepEqual(
    game.diagnostics.issues.map((e) => e.site),
    ['World.step', 'Encounter.step', 'Arena.update'],
  )
  b.dispose()
  arena.update(1 / 60, none)
  assert.equal(arena.time, 1 / 60)
})
test('重试事件中的递归请求不会残留第二个敌人组', () => {
  const g = new Game(project)
  confirm(g)
  confirm(g)
  const prev = g.battle
  prev.stage = 'lost'
  let retry
  g.scope.on(
    'battle:retry',
    () => {
      retry = g.retry()
    },
    { once: true },
  )
  assert.equal(g.retry(), true)
  assert.equal(retry, false)
  assert.notEqual(g.battle, prev)
  assert.equal(g.battles.length, 1)
  assert.equal(g.diagnostics.issues[0].site, 'Game.retry')
})

test('活动的直接回调也不能在模拟步中间替换存档', () => {
  const game = new Game(project)
  const save = game.save()
  let loaded
  new Activity(game.scope, {
    id: 'load',
    step({ activity }) {
      loaded = game.restore(save)
      activity.finish()
    },
  })
  game.step(1 / 60, none, none)
  assert.equal(loaded, false)
  assert.equal(game.diagnostics.issues[0].site, 'state')
  assert.ok(game.restore(save))
})
