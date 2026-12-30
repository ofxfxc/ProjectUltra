/** @file 按实际脚底、地图门、事件重入和存档进度验证队友行动。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { World, Navigation } from '../src/engine/index.ts'

const start = { x: 104, y: 94 }
const room = {
  id: 'landing',
  spawn: start,
  facing: 'right',
  follow: { formation: 'line', delay: 0.35 },
  bounds: { x: 0, y: 0, w: 510, h: 266 },
}
const plain = { id: 'way', spawn: { x: 272, y: 87 } }
const none = new Set()
const step = (w, t = 1 / 60, ...held) => w.step(t, new Set(held), none)
const pos = ({ x, y }) => [x, y]
const get = (w) => pos(w.followers[0])
const go = (x, y, speed = 135) => ({ mode: 'go', target: { x, y }, speed })
const save = (w) => JSON.parse(JSON.stringify(w.save()))

test('停在踏板上的成员不被队长牵走，其余人照常转弯。归队对准当前空位并能和连续行走衔接', () => {
  const w = new World([room], 2)
  const at = get(w)
  const events = []
  w.events.on('follower:state', (e) => events.push([e.target, e.data.from, e.data.status]))
  assert.equal(w.followerStatus(2), undefined)
  assert.equal(w.orderFollower(2, { mode: 'stay' }), false)
  assert.equal(w.orderFollower(0, { mode: 'stay', facing: 'left' }), true)
  step(w, 0.5, 'right')
  step(w, 0.5, 'down')
  assert.deepEqual(get(w), at)
  assert.equal(w.followers[0].dir, 'left')
  assert.ok(w.followers[1].x > start.x)
  assert.equal(w.followerStatus(0), 'holding')
  const backup = save(w)
  assert.ok(w.orderFollower(0, { mode: 'return' }))
  step(w, 1, 'right')
  assert.equal(w.followerStatus(0), 'trail')
  assert.ok(w.followers[0].x > w.followers[1].x)
  const resumed = get(w)
  assert.deepEqual(events, [
    ['$ally1', 'trail', 'holding'],
    ['$ally1', 'holding', 'returning'],
    ['$ally1', 'returning', 'trail'],
  ])
  assert.equal(w.save().escorts, undefined)
  assert.ok(w.restore(backup))
  assert.deepEqual(get(w), at)
  w.orderFollower(0, { mode: 'return' })
  step(w, 1, 'right')
  assert.deepEqual(get(w), resumed)
})
test('离队者穿过墙和 NPC 之间的窄道。队长静止时同伴仍步行，存档前后路径严格一致', () => {
  const wall = { x: 142, y: 0, w: 32, h: 139 }
  const solid = { x: 250, y: 125, w: 34, h: 141 }
  const level = {
    ...room,
    solids: [wall],
    npcs: [{ x: 250, y: 125, id: 'case', name: 'case', lines: [], body: { x: 0, y: 0, w: 34, h: 141 } }],
  }
  const w = new World([level], 1)
  const field = new Navigation({ ...room, solids: [wall, solid] })
  let count = 0
  w.events.on('follower:motion', ({ data }) => {
    const p = data.actor
    assert.ok(field.walkable(p))
    count++
  })
  const cmd = { ...go(330, 126), facing: 'up' }
  w.orderFollower(0, cmd)
  cmd.target.y = 208
  step(w, 0.28)
  assert.ok(w.followers[0].walk > 0.25)
  const stored = save(w)
  step(w, 1)
  const pos = get(w)
  assert.ok(w.restore(stored))
  step(w, 1)
  assert.deepEqual(get(w), pos)
  step(w, 1.7)
  assert.equal(w.followerStatus(0), 'arrived')
  assert.equal(w.followers[0].dir, 'up')
  assert.deepEqual(get(w), [330, 126])
  assert.ok(count > 200)
  assert.deepEqual(w.events.diagnostics.issues, [])
})
test('路线暂时切断时只报一次阻塞。角色脚下的门不能关闭，离开后恢复，读档不夹住人', () => {
  const door = { x: 172, y: 0, w: 24, h: 266, unless: 'open' }
  const w = new World([{ ...room, solids: [door] }], 1)
  const path = []
  w.events.on('follower:state', (e) => path.push(e.data.status))
  assert.ok(w.orderFollower(0, go(184, 94)))
  step(w, 0.75)
  assert.deepEqual(path, ['moving', 'blocked'])
  w.record({ set: 'open' })
  step(w, 1.5)
  assert.deepEqual(path, ['moving', 'blocked', 'moving', 'arrived'])
  w.record({ clear: 'open' })
  assert.ok(w.navigation.walkable(w.followers[0]))
  assert.ok(w.restore(save(w)))
  assert.ok(w.navigation.walkable(w.followers[0]))
  w.orderFollower(0, go(225, 94))
  step(w, 1)
  assert.ok(!w.navigation.walkable({ x: 184, y: 94 }))
  assert.deepEqual(get(w), [225, 94])
})
test('同一行动可重定向或撤销。到达回调能指挥下一步，当前子步不可重复移动', () => {
  const w = new World([room, plain], 2)
  const [x, y] = get(w)
  w.events.on('follower:order', (e) => e.cancel(), { target: '$ally2' })
  assert.ok(!w.orderFollower(1, go(110, 90)))
  w.events.on(
    'follower:order',
    ({ data }) => {
      data.order = go(x + 1, y, 120)
    },
    { once: true },
  )
  w.events.on('follower:state', ({ data }) => {
    if (data.status === 'arrived') w.orderFollower(0, go(355, y, 120))
  })
  assert.ok(w.orderFollower(0, go(231, 245)))
  step(w, 1 / 120)
  assert.deepEqual(get(w), [x + 1, y])
  assert.equal(w.followerStatus(0), 'moving')
  step(w, 1 / 120)
  assert.deepEqual(get(w), [x + 2, y])
  assert.equal(w.travel('way'), true)
  assert.equal(w.followerStatus(0), 'trail')
  assert.equal(w.save().escorts, undefined)
})
test('坏存档不会替换已有进度。无效命令、重入和明确重整队形各自处理', () => {
  const w = new World([room], 1)
  w.events.on('follower:order', () => {
    w.orderFollower(0, { mode: 'stay' })
  })
  assert.ok(w.orderFollower(0, go(200, 60)))
  step(w, 0.25)
  const snapshot = save(w)
  for (const bad of [
    { actor: null },
    { status: 'arrived' },
    { index: 1 },
    { order: go(NaN, 2) },
    { order: go(-1, 2) },
    { order: go(5, 5, 0) },
  ]) {
    const copy = structuredClone(snapshot)
    Object.assign(copy.escorts[0], bad)
    assert.equal(w.restore(copy), false)
    assert.deepEqual(save(w), snapshot)
  }
  const record = snapshot.escorts[0]
  assert.ok(!w.restore({ ...snapshot, escorts: [record, record] }))
  assert.ok(!w.orderFollower(0, go(NaN, 5)))
  assert.ok(!w.orderFollower(0, { mode: 'stay', facing: 'bad' }))
  assert.deepEqual(save(w), snapshot)
  assert.equal(w.events.diagnostics.issues.length, 3)
  w.regroup()
  assert.equal(w.followerStatus(0), 'trail')
})

test('固定目的地沿同一条折线前进。受阻的路线在地图改变前也只查一次', () => {
  const door = { x: 182, y: 0, w: 31, h: 266, unless: 'open' }
  const w = new World([{ ...room, solids: [door] }], 1)
  function spy() {
    const map = w.navigation
    const original = map.route.bind(map)
    let calls = 0
    map.route = (...args) => {
      calls++
      return original(...args)
    }
    return () => calls
  }
  const blocked = spy(),
    target = { x: 454, y: 222 }
  w.orderFollower(0, go(target.x, target.y))
  step(w, 2)
  assert.equal(blocked(), 1)
  w.record({ set: 'open' })
  const ready = spy()
  step(w, 0.6)
  assert.equal(ready(), 1)
  const line = w.followerPath(w.followers[0], target)
  assert.deepEqual(line, [target])
  line[0].y = 1
  step(w, 3)
  assert.deepEqual(get(w), [454, 222])
  assert.equal(ready(), 2)
})
