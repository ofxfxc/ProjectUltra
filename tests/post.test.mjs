import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, topActivity, WaveRun } from '../src/engine/index.ts'
import { project } from '../src/example/project.ts'
import demos from '../src/example/demos.json' with { type: 'json' }

const fresh = () => new Game(project).encounter('post')
const none = new Set()
const press = (b, key, point) => b.step(1 / 60, none, new Set([key]), point)
function send(b) {
  b.choose(1)
  b.choose(0)
  b.choose(2)
  assert.equal(b.combat.actor, 2)
  b.choose(5)
  assert.equal(b.stage, 'log')
}
function nextWave(b) {
  for (let i = 0; i < 15 && ['log', 'speech'].includes(b.stage); i++) press(b, 'ok')
  assert.equal(b.stage, 'wave')
}
function end(b) {
  for (let i = 0; i < 550 && b.stage === 'wave'; i++) b.step(1 / 60, none, none)
  assert.equal(b.stage, 'command')
}
function openClock(b, target = 0) {
  b.choose(1)
  b.choose(target)
  b.choose(1)
  assert.equal(topActivity(b.events)?.id, 'tidefold/watch')
}
test('校时可以取消和重做。键盘与触摸的成绩只在本轮动作结算生效', () => {
  for (const touch of [false, true]) {
    const b = fresh()
    openClock(b)
    press(b, 'back')
    assert.equal(b.combat.plans.length, 0)
    assert.equal(b.stage, 'detail')
    b.choose(1)
    if (touch) {
      press(b, 'ok', { x: 203, y: 176 })
      press(b, 'ok', { x: 572, y: 204 })
      press(b, 'ok', { x: 500, y: 350 })
    } else {
      for (const k of ['left', 'left', 'left', 'down', 'right', 'right', 'right', 'ok']) press(b, k)
    }
    assert.ok(!topActivity(b.events))
    assert.equal(b.combat.plans[0].command.data, 2)
    assert.equal(b.combat.enemies[0].mercy, 0)
    b.back()
    assert.equal(b.combat.plans.length, 0)
    assert.equal(b.combat.actor, 0)
    assert.deepEqual(b.events.diagnostics.issues, [])
    b.dispose()
  }
})
test('双人承诺进入下一阶段，退件戳接管自己的弹层、攻击目标和菜单扰动，饶恕后停止', () => {
  const b = fresh(),
    arrivals = []
  b.scope.on('enemy:enter', (e) => arrivals.push(e.target))
  assert.equal(b.menu.offsets, undefined)
  send(b)
  nextWave(b)
  assert.deepEqual(
    b.intents.map((x) => x.wave),
    [0],
  )
  end(b)
  assert.deepEqual(arrivals, ['return'])
  assert.equal(b.combat.enemies[0].stage, 1)
  assert.equal(b.menu.offsets.length, 6)
  b.choose(5)
  b.choose(5)
  b.choose(5)
  nextWave(b)
  assert.deepEqual(
    b.intents.map((x) => x.wave),
    [1, 2],
  )
  const sources = new Set()
  while (b.stage === 'wave') {
    b.step(1 / 60, none, none)
    for (const s of b.arena?.bullets ?? []) sources.add(s.source)
  }
  assert.deepEqual([...sources].sort(), [0, 1])
  b.choose(1)
  b.choose(1)
  b.choose(2)
  b.choose(4)
  b.choose(1)
  b.choose(5)
  nextWave(b)
  assert.equal(b.combat.enemies[1].outcome, 'spared')
  assert.equal(b.combat.agents[0].memory.get('parting'), 'spared')
  assert.deepEqual(
    b.intents.map((x) => x.wave),
    [3],
  )
  assert.equal(b.arena.mode, 'gravity')
  end(b)
  assert.equal(b.menu.offsets, undefined)
  b.choose(1)
  b.choose(0)
  b.choose(0)
  b.choose(1)
  b.choose(0)
  b.choose(0)
  b.choose(4)
  b.choose(0)
  press(b, 'ok')
  assert.equal(b.stage, 'won')
  assert.ok(b.combat.enemies.every((e) => e.spared))
  assert.deepEqual(b.events.diagnostics.issues, [])
  b.dispose()
})
test('错误日期的五组无伤示范均覆盖完整时长。折痕需要玩家做出反应', () => {
  const tapes = demos.filter((t) => t.encounter === 'post')
  assert.equal(tapes.length, 5)
  assert.ok(tapes.every((v) => v.frames === 372 && v.result.hits === 0 && v.runs.length > 1))
  assert.equal(tapes[3].result.jumps, 4)
  assert.ok(tapes[4].result.grazes >= 2)
  const still = new WaveRun(project, 'post', 3)
  while (still.step()) {}
  assert.equal(still.hits, 4)
  still.dispose()
})
