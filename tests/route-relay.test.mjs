/** @file 事件链经真实地图和命令队列执行，覆盖到点标记、身份重映射和改写权限。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/engine/index.ts'
import { fresh } from '../src/maker/defaults.ts'
import { newPiece } from '../src/maker/project/pieces.ts'
import { newCourse, newStop, newMotion } from '../src/maker/project/movement.ts'
import { readDraft } from '../src/maker/project/draft.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { wire } from '../src/maker/project/signals.ts'
import { newRule } from '../src/maker/project/logic/model.ts'
import { missing } from '../src/maker/project/logic/references.ts'
import { addRoom } from '../src/maker/editor/rooms.ts'
import { Sample } from '../src/maker/editor/logic/sample.ts'
import { condition } from '../src/maker/project/logic/facts.ts'

const a = 'prop-heron',
  b = 'prop-owl'
const leg = (id, tests, ...actions) => ({
  ...newRule([]),
  id,
  tests,
  actions: actions.map((v) => ({ ...v, phase: 'enter' })),
})
const state = (actor, state) => ({ type: 'journey', actor, state })
const point = (actor, topic) => ({ type: 'heard', topic: 'cue.' + topic, actor, within: 300 })
const start = (actor, path) => ({ type: 'course', actor, path, watch: true })
const steer = (actor, mode) => ({ type: 'steer', actor, mode, dir: 'keep' })
const flip = (channel) => ({ type: 'wire', write: 'toggle', channel })
const go = (actor, x) => ({
  type: 'go',
  actor,
  x,
  y: 310,
  pace: 120,
  dir: 'up',
  run: true,
  watch: false,
})
const follow = (actor, other) => ({
  type: 'follow',
  actor,
  other,
  distance: 3,
  dx: -30,
  dy: 0,
  pace: 210,
  run: true,
  watch: false,
})
const empty = new Set()
const step = (g, n = 1) => {
  for (let i = 0; i < n; i++) g.step(1 / 60, empty, empty)
}
const load = (d) => new Game(makeGame(readDraft(d)))
function race() {
  const d = fresh()
  d.map.guide = false
  d.map.behavior = 'absent'
  const path = newCourse([], { x: 480, y: 310 })
  Object.assign(path.points[0], { cue: '交棒', wait: 500 })
  path.finish = 'stay'
  path.points.push(newStop({ x: 604, y: 310 }))
  d.paths = [path]
  d.pieces = [a, b].map((id, i) => ({
    ...newPiece(id, { x: i ? 550 : 420, y: 310 }, 'idle'),
    solid: false,
    show: 'always',
    motion: { ...newMotion(), speed: 120 },
  }))
  d.logic = [
    leg('ready', [{ type: 'always' }], start(a, path.id)),
    leg('bell', [point(a, '交棒'), state(a, 'waiting')], steer(a, 'pause'), go(b, 670), flip('A')),
    leg('finish', [state(b, 'arrived')], steer(a, 'resume'), flip('B')),
    leg('pair', [state(a, 'arrived')], follow(b, a), flip('C')),
    leg('together', [state(b, 'near')], flip('D')),
    leg('other', [point(b, '交棒')], flip('E')),
  ]
  return d
}

test('前一个演员到点，后一个出发。跨存档继续同一轮，不漏发、不串身份、不补发交接棒', () => {
  const d = race(),
    g = load(d)
  const seen = []
  g.events.on('user:pier.ordered', (e) => seen.push([e.data.rule, e.data.result]))
  step(g, 36)
  assert.equal(g.world.npcStatus(a), 'paused')
  assert.equal(g.world.npcStatus(b), 'moving')
  assert.ok(g.world.agent(b).running)
  assert.deepEqual(seen, [
    ['ready', 'applied'],
    ['bell', 'applied'],
    ['bell', 'applied'],
    ['bell', 'applied'],
  ])
  assert.equal(g.world.agent(a).journey.left, 0.5)
  const after = load(d)
  assert.ok(after.restore(JSON.parse(JSON.stringify(g.save()))))
  for (const game of [g, after]) {
    step(game, 230)
    assert.equal(game.world.npcStatus(a), 'arrived')
    assert.equal(game.world.npcStatus(b), 'near')
    assert.ok(Math.abs(game.world.agent(b).x - 574) <= 3)
    assert.deepEqual(
      Array.from('ABCDE', (k) => game.world.has(wire(k))),
      [true, true, true, true, false],
    )
    assert.deepEqual(game.diagnostics.issues, [])
  }
  assert.deepEqual(g.save(), after.save())
  g.dispose()
  after.dispose()
})

test('发起前改派另一条命令，二次拦截只消耗该项。缺失引用不会通过反向条件误触发', () => {
  const d = race()
  const g = load(d)
  const seen = []
  g.events.on('user:pier.order', (e) => {
    if (e.data.rule === 'ready') e.data.action = { ...go(a, 502), phase: 'enter' }
  })
  g.events.on('npc:order', (e) => e.cancel())
  g.events.on('user:pier.ordered', (e) => seen.push([e.data.action.type, e.data.result]))
  step(g, 3)
  assert.deepEqual(seen, [['go', 'blocked']])
  assert.equal(g.world.npcStatus(a), 'patrol')
  assert.equal(d.logic[0].actions[0].type, 'course')
  g.dispose()
  delete d.pieces[0].motion
  const missingPath = structuredClone(d.logic[0])
  missingPath.actions[0].path = 'path-2'
  assert.deepEqual(missing(d, missingPath), [a, 'path-2'])
  d.logic = [leg('bad', [{ ...state(a, 'arrived'), not: true }], flip('A'))]
  const next = load(d)
  step(next)
  assert.equal(next.world.has(wire('A')), false)
  assert.ok(next.diagnostics.issues.length)
  next.dispose()
})

test('多角色预演逐人覆盖行程和警戒，复制场景时跟随引用与条件一并迁移', () => {
  const d = race()
  const id = addRoom(d, 'pier', 'copy')
  const room = d.rooms[0]
  const [l, r] = room.pieces.map((p) => p.id)
  assert.equal(room.logic[1].tests[0].actor, l)
  assert.deepEqual(room.logic[3].actions[0], { ...follow(r, l), phase: 'enter' })
  assert.equal(missing(room, room.logic[3]).length, 0)
  const g = load(d)
  const sample = new Sample(g)
  sample.journeys.set(b, 'blocked')
  sample.stances.set(a, 'alert')
  assert.ok(condition(state(b, 'blocked'), sample.read()))
  assert.ok(!condition(state(a, 'blocked'), sample.read()))
  assert.equal(sample.read().patrol(a), 'alert')
  assert.equal(sample.read().patrol(b), 'patrol')
  sample.reset()
  assert.equal(sample.read().journey(b), 'patrol')
  assert.ok(g.world.travel(id))
  step(g, 260)
  assert.equal(g.world.npcStatus(r), 'near')
  assert.equal(g.world.agent(a), undefined)
  g.dispose()
})
