/** @file 编辑器可配置的房间事件在真实地图、交互和存档流程下运行。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, worldCamera } from '../src/engine/index.ts'
import { fresh } from '../src/maker/defaults.ts'
import { addRoom } from '../src/maker/editor/rooms.ts'
import { spareWire } from '../src/maker/editor/court.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { readDraft } from '../src/maker/project/draft.ts'
import { newPiece } from '../src/maker/project/pieces.ts'
import { wire, send } from '../src/maker/project/signals.ts'
import { freshLens } from '../src/maker/project/lens/model.ts'
import { newRule } from '../src/maker/project/logic/model.ts'
import { readRules } from '../src/maker/project/logic/read.ts'
import { missing } from '../src/maker/project/logic/references.ts'
import { observation, matches, condition } from '../src/maker/project/logic/facts.ts'
import { played, ruleSet } from '../src/maker/project/logic/runtime.ts'

const rule = (id, tests, actions, x = {}) => ({ ...newRule([]), id, tests, actions, ...x })
const call = (actor) => ({ type: 'call', phase: 'enter', actor })
const turn = (channel, write = 'on', phase = 'enter') => ({ type: 'wire', phase, channel, write })
const gate = (key) => ({ type: 'gate', key })
const off = new Set()
const step = (g, n = 1, key) => {
  for (let i = 0; i < n; i++) g.step(1 / 60, off, key && !i ? new Set([key]) : off)
}
const load = (d) => new Game(makeGame(readDraft(d)))
const prop = (id, x, act) => newPiece('prop-' + id, { x, y: 328 }, act)
function setup() {
  const d = fresh()
  d.map.behavior = 'absent'
  d.map.guide = false
  d.pieces = [prop('box', 420, 'drop'), prop('sign', 125, 'talk')]
  d.lens = freshLens()
  d.logic = [
    rule('crate', [{ type: 'shot', shot: 'view-1', settled: true }, gate('H')], [call('prop-box')], {
      rise: 250,
      once: true,
    }),
    rule('found', [{ type: 'present', actor: 'prop-box-prize' }], [turn('F'), turn('G', 'on', 'leave')]),
  ]
  return d
}
test('复制规则时移动对象和掉落引用。镜头和开关也参与诊断、自动分配和整稿读回', () => {
  const d = setup()
  assert.equal(spareWire(d), 'E')
  d.logic[1].tests.push({ type: 'sight', actor: '$hero', other: 'prop-sign', radius: 158, angle: 140 })
  const id = addRoom(d, 'pier', 'copy')
  const room = d.rooms.find((r) => r.id === id)
  const [box, sign] = room.pieces
  assert.equal(room.logic[0].actions[0].actor, box.id)
  assert.equal(room.logic[1].tests[0].actor, box.id + '-prize')
  assert.equal(room.logic[1].tests[1].other, sign.id)
  assert.deepEqual(missing(room, room.logic[0]), [])
  assert.deepEqual(readDraft(JSON.parse(JSON.stringify(d))), d)
  delete room.lens
  assert.deepEqual(missing(room, room.logic[0]), ['view-1'])
  assert.deepEqual(missing(d, d.logic[0]), [])
})
test('机位到达后才累计驻留。中间存档、开箱、落地、领取、离开判定与重进房间不重复发奖', () => {
  const d = setup()
  const side = addRoom(d, 'pier', 'blank')
  const g = load(d)
  assert.ok(send(g.world, 'H', 'on'))
  step(g, 21, 'view')
  assert.equal(worldCamera(g.world).director.current, 'view-1')
  assert.equal(ruleSet(g.world).state('crate').pending, 0)
  step(g, 26)
  const before = ruleSet(g.world).state('crate')
  assert.ok(before.pending > 0 && !before.active)
  assert.ok(g.restore(g.save()))
  assert.deepEqual(ruleSet(g.world).state('crate'), before)
  step(g, 15)
  const prize = 'prop-box-prize'
  assert.ok(g.world.has(wire('F')))
  assert.equal(g.world.npcs.filter((n) => n.id === prize).length, 1)
  assert.ok(g.world.has(played('pier', 'crate')))
  assert.ok(g.restore(g.save()))
  assert.ok(g.world.interact(prize))
  step(g)
  assert.ok(g.world.has(wire('G')))
  assert.equal(g.gold, 7)
  const old = ruleSet(g.world)
  assert.ok(g.world.travel(side, d.rooms[0].map.spawn))
  assert.ok(old.scope.disposed)
  assert.ok(g.world.travel('pier', d.map.spawn))
  step(g, 90, 'view')
  assert.ok(!g.world.npcs.some((n) => n.id === prize))
  assert.equal(g.gold, 7)
  assert.deepEqual(g.events.diagnostics.issues, [])
})
test('对话打断时存档，后续动作仍按序继续。确认关闭对话的按键不会再触发场景机关', () => {
  const d = setup()
  d.logic = [
    rule('queue', [{ type: 'always' }], [turn('A'), call('prop-sign'), turn('B', 'toggle')]),
    rule('press', [{ type: 'key', key: 'ok', held: false }], [turn('C')]),
  ]
  const g = load(d)
  step(g)
  assert.ok(g.world.dialogue)
  assert.ok(g.world.has(wire('A')))
  assert.ok(!g.world.has(wire('B')))
  assert.ok(g.restore(g.save()))
  for (let i = 0; i < 8 && g.world.dialogue; i++) step(g, 1, 'ok')
  assert.ok(!g.world.dialogue)
  step(g, 10)
  assert.ok(g.world.has(wire('B')))
  assert.ok(!g.world.has(wire('C')))
  assert.ok(g.restore(g.save()))
  step(g, 2)
  assert.ok(g.world.has(wire('B')))
  assert.ok(!g.world.dialogue)
})
test('位置、视野、方向、距离和持有量在同一观察帧求值。可组合、反选和互斥', () => {
  const g = load(setup())
  const input = observation(g, { pressed: off, held: new Set(['left']) })
  input.actors.set('$hero', { ...input.actors.get('$hero'), x: 100, y: 328, dir: 'right' })
  const pair = { actor: '$hero', other: 'prop-sign', radius: 25 }
  const area = { type: 'area', actor: '$hero', box: { x: 100, y: 320, w: 38, h: 8 } }
  const r = rule('edge', [area, { type: 'sight', ...pair, angle: 30 }], [])
  assert.ok(!condition(area, input))
  assert.ok(condition({ ...area, not: true }, input))
  assert.ok(!matches(r, input))
  assert.ok(matches({ ...r, match: 'one' }, input))
  assert.ok(matches({ ...r, match: 'any' }, input))
  r.tests[0] = { type: 'distance', ...pair }
  r.tests.push(
    { type: 'key', key: 'left', held: true },
    { type: 'stock', stock: 'bag', min: 2 },
    { type: 'facing', actor: '$hero', dir: 'right' },
  )
  assert.ok(matches(r, input))
  assert.ok(!matches({ ...r, match: 'one' }, input))
  input.actors.get('$hero').dir = 'left'
  assert.ok(!condition(r.tests[1], input))
})
test('概率只在进入时取样，落选后不发送解除或脉冲。缺失引用使整条失效并报告位置', () => {
  const d = setup()
  d.logic = [
    rule('chance', [gate('C')], [turn('A'), turn('A', 'toggle', 'pulse'), turn('B', 'on', 'leave')], {
      period: 100,
      chance: 0,
    }),
    rule('absent', [{ type: 'present', actor: 'prop-missing', not: true }], [turn('D')]),
  ]
  const g = load(d)
  send(g.world, 'C', 'on')
  step(g, 20)
  send(g.world, 'C', 'off')
  step(g)
  for (const k of ['A', 'B', 'D']) assert.ok(!g.world.has(wire(k)))
  assert.ok(g.events.diagnostics.issues.some((e) => e.code === 'room-reference'))
})
test('时钟越界、错误组合、无效引用格式和不支持的输入都能定位到字段', () => {
  const base = newRule([])
  for (const invalid of [
    { rise: -1 },
    { title: 'a\nb' },
    { chance: NaN },
    { id: 'a.b' },
    { id: '__proto__' },
    { match: 'every' },
    { period: 1 },
    { actions: [turn('H', 'on', 'pulse')] },
    { actions: [call('$hero')] },
    { tests: [{ type: 'area', actor: '$hero', box: { x: 767, y: 1, w: 2, h: 2 } }] },
    { tests: [{ type: 'script' }] },
    { tests: [] },
  ]) {
    assert.throws(() => readRules([{ ...base, ...invalid }]), /logic\.0\./)
  }
  assert.throws(() => readRules([base, base]), /logic\.1\.id/)
})

test('同伴抵达后发出信号再原地转向。读档和召回不会重复发奖或吞掉状态变化', () => {
  const d = fresh()
  d.map.behavior = 'absent'
  d.map.guide = false
  d.logic = [
    rule(
      'walk',
      [{ type: 'always' }],
      [{ type: 'depart', phase: 'enter', x: 560, y: 310, speed: 130, dir: 'up' }],
      { once: true },
    ),
    rule(
      'bell',
      [{ type: 'escort', state: 'arrived' }],
      [turn('D', 'toggle'), { type: 'hold', phase: 'enter', dir: 'left' }],
    ),
    rule('back', [gate('B')], [{ type: 'recall', phase: 'enter', speed: 240 }]),
    rule('together', [gate('B'), { type: 'escort', state: 'trail' }], [turn('C')]),
  ]
  const g = load(d)
  step(g, 8)
  assert.equal(g.world.followerStatus(0), 'moving')
  const snapshot = g.save()
  for (let i = 0; i < 2; i++) {
    if (i) assert.ok(g.restore(snapshot))
    step(g, 280)
    const p = g.world.followers[0]
    assert.equal(g.world.followerStatus(0), 'holding')
    assert.ok(g.world.has(wire('D')))
    assert.deepEqual([p.x, p.y, p.dir], [560, 310, 'left'])
    send(g.world, 'B', 'on')
    step(g, 20)
    assert.equal(g.world.followerStatus(0), 'returning')
    assert.ok(!g.world.has(wire('C')))
    step(g, 154)
    assert.equal(g.world.followerStatus(0), 'trail')
    assert.ok(g.world.has(wire('C')))
  }
  assert.deepEqual(g.events.diagnostics.issues, [])
  g.dispose()
})
test('超出当前房间活动边界的目的地保留原值，并标为缺失连接，非法速度和朝向拒绝载入', () => {
  const d = fresh()
  const aim = { type: 'depart', phase: 'enter', x: 10, y: 305, speed: 128, dir: 'keep' }
  const r = rule('walk', [{ type: 'always' }], [aim])
  assert.deepEqual(missing(d, r), ['(10, 305)'])
  for (const patch of [{ speed: 0 }, { dir: 'in' }, { x: -1 }, { y: Infinity }]) {
    assert.throws(() => readRules([{ ...r, actions: [{ ...aim, ...patch }] }]), /logic.0.actions.0/)
  }
})
