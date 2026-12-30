import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PlatformMotion, World } from '../src/engine/index.ts'
const ground = { x: 0, y: 242, w: 768, h: 12 }
const scene = (room = {}, options = {}) => {
  const w = new World([{ id: 'pier', spawn: { x: 78, y: 239 }, solids: [ground], ...room }], 2)
  const p = new PlatformMotion(w, options)
  const events = []
  w.scene.on('platform:contact', ({ data }) => events.push([data.kind, data.surface]))
  const frame = (held = [], pressed = [], dt = 1 / 120) => w.step(dt, new Set(held), new Set(pressed))
  const run = (n, held = [], pressed = []) => {
    for (let i = 0; i < n; i++) frame(held, i ? [] : pressed)
  }
  return { w, p, events, frame, run }
}
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + ' vs ' + b)
test('同房间开关重力。30、60、120 与 144 Hz 行进距离一致，停用时释放输入和移动监听', () => {
  for (const fps of [30, 60, 120, 144]) {
    const { w, p, events, frame } = scene()
    for (let i = 0; i < fps; i++) frame(['right', 'up'], i === 0 ? ['up'] : [], 1 / fps)
    near(w.hero.x, 78 + 158 - (158 * 158) / 2600)
    near(w.hero.y, 239)
    assert.ok(p.grounded)
    assert.equal(p.gravity.jumps, 1)
    assert.deepEqual(events, [['land', undefined]])
    assert.ok(w.followers[0].x < w.hero.x)
    assert.equal(w.events.diagnostics.issues.length, 0)
    p.dispose()
    for (const k of ['world:drive', 'world:motion']) assert.equal(w.events.listening(k), false)
    frame(['up'], [], 0.5)
    near(w.hero.y, 175)
  }
})
test('脚底着地、头顶碰天花板和横向撞墙使用不同范围，单像素厚的碰撞体也不会穿过', () => {
  const ceiling = { x: 10, y: 165, w: 290, h: 1 },
    wall = { x: 150, y: 130, w: 1, h: 124 }
  const { w, p, frame, run } = scene(
    { solids: [ground, ceiling, wall] },
    { runSpeed: 490, jumpSpeed: 1080 },
  )
  let top = 239
  for (let i = 0; i < 120; i++) {
    frame(['up', 'right', 'back'], i === 0 ? ['up'] : [])
    top = Math.min(top, w.hero.y)
    assert.ok(w.hero.x <= 143 + 1e-8)
  }
  near(top, 197)
  near(w.hero.x, 143)
  near(w.hero.y, 239)
  assert.ok(p.grounded)
  run(50, ['left'])
  assert.ok(w.hero.x < 100)
})
test('单向移动平台承载、松键短跳、站上后下穿，离地与落地只通知一次', () => {
  const ledge = { id: 'boat', x: 78, y: 178, length: 115, offset: (t) => ({ x: 20 * t, y: 0 }) }
  const { w, p, events, run } = scene({}, { platforms: [ledge] })
  run(80, ['up'], ['up'])
  assert.equal(p.support, 'boat')
  near(w.hero.y, 175)
  const x = w.hero.x
  run(60)
  near(w.hero.x, x + 10)
  run(65, ['down'])
  near(w.hero.y, 239)
  assert.deepEqual(events, [
    ['land', 'boat'],
    ['leave', 'boat'],
    ['land', undefined],
  ])
  run(1, ['up'], ['up'])
  run(17)
  assert.ok(w.hero.y > 210 && w.hero.y < 239)
})
test('边沿补跳、提前输入、改写跳跃力度、取消和弹射按各自作用域生效', () => {
  const { w, p, frame, run } = scene({
    solids: [
      { x: 0, y: 242, w: 80, h: 20 },
      { x: 0, y: 315, w: 768, h: 20 },
    ],
  })
  const tmp = w.scene.fork()
  tmp.on('platform:jump', (e) => e.cancel())
  frame(['up'], ['up'])
  assert.equal(p.gravity.jumps, 0)
  tmp.dispose()
  run(17, ['right'])
  assert.ok(!p.grounded)
  w.scene.on(
    'platform:jump',
    ({ data }) => {
      data.speed = 221
    },
    { once: true },
  )
  frame(['up'], ['up'])
  near(p.gravity.speedAlongPull, -221 + 810 / 120)
  assert.equal(p.gravity.jumps, 1)
  for (let i = 0; i < 150 && w.hero.y < 295; i++) frame(['right'])
  frame(['up'], ['up'])
  run(12, ['up'])
  assert.equal(p.gravity.jumps, 2)
  assert.ok(p.gravity.speedAlongPull < 0)
  p.redirect('down', -280)
  near(p.gravity.speedAlongPull, -280)
})
test('重力翻转后能在顶板、左右壁与地面重新落脚。不能向无效方向或负高度切换', () => {
  const { w, p, run } = scene({ bounds: { x: 20, y: 40, w: 200, h: 200 }, solids: [] })
  for (const [dir, axis, end] of [
    ['up', 'y', 40],
    ['left', 'x', 20],
    ['right', 'x', 220],
    ['down', 'y', 240],
  ]) {
    p.redirect(dir, 1000)
    run(45)
    assert.ok(p.grounded)
    near(w.hero[axis], end)
  }
  assert.throws(() => p.redirect('sideways', 0))
  assert.throws(() => new PlatformMotion(w, { height: -1 }))
})
test('按地图输入重新定义控制。对话与重建房间都不会让控制器继续推进旧物体', () => {
  const { w, p, frame, run } = scene({
    npcs: [{ id: 'door', x: 78, y: 239, passable: true, name: '门', lines: [{ text: '停一停' }] }],
  })
  p.controls.patch(
    (c, d) => ({ ...c, jump: d.pressed.has('a'), held: d.held.has('a'), tangent: 50 }),
    p.scope,
  )
  frame(['a'], ['a'])
  assert.equal(p.gravity.jumps, 1)
  const before = p.time
  assert.ok(w.interact('door'))
  run(80)
  near(p.time, before)
  assert.equal(w.restore(w.save()), true)
  assert.ok(p.scope.disposed)
  assert.equal(w.events.listening('world:drive'), false)
})

test('轨迹拒绝异步回调，贴着小数高度的表面一秒不会反复离地', () => {
  const { w, p, events, run } = scene({
    spawn: { x: 83, y: 82.123 },
    solids: [{ x: 0, y: 220.456, w: 600, h: 3 }],
  })
  run(210, ['right'])
  near(w.hero.y, 217.456)
  assert.deepEqual(events, [['land', undefined]])
  p.dispose()
  assert.throws(
    () =>
      new PlatformMotion(w, {
        platforms: [{ id: 'bad', x: 7, y: 9, length: 60, offset: async () => ({ x: 0, y: 1 }) }],
      }),
  )
  assert.equal(w.events.listening('world:drive'), false)
})

test('在上升、下落或搭乘移动平台时保存，恢复后平台相位、输入缓冲和队伍轨迹与连续游玩一致', () => {
  const moving = {
    id: 'lift',
    x: 83,
    y: 210,
    length: 178,
    offset: (t) => ({ x: 25 * t, y: 9 * Math.sin(3 * t) }),
  }
  const options = { platforms: [moving], snapshot: 'crossing' }
  for (const frames of [9, 60, 95]) {
    const { w, p, run } = scene({}, options)
    run(frames, ['up'], ['up'])
    const checkpoint = JSON.parse(JSON.stringify(w.save()))
    const supported = p.support
    if (frames === 95) assert.equal(supported, 'lift')
    const history = () => {
      const samples = []
      for (let i = 0; i < 80; i++) {
        run(1, i < 30 ? ['up'] : ['right'], i === 6 ? ['up'] : [])
        samples.push([w.hero.x, w.hero.y, w.hero.dir])
      }
      return samples
    }
    const reference = history(),
      next = JSON.parse(JSON.stringify(w.save()))
    assert.ok(w.restore(checkpoint))
    const motor = new PlatformMotion(w, options)
    const contacts = []
    w.scene.on('platform:contact', ({ data }) => contacts.push(data.kind))
    assert.equal(motor.support, supported)
    assert.deepEqual(history(), reference)
    if (supported) assert.notEqual(contacts[0], 'land')
    assert.deepEqual(JSON.parse(JSON.stringify(w.save())), next)
    assert.deepEqual(w.events.diagnostics.issues, [])
  }
})
test('动态控制器有稳定的快照名，损坏的局部速度不会污染队伍，重复安装可回滚', () => {
  const { w, p, run } = scene()
  run(7)
  const before = w.scene.size
  assert.throws(() => new PlatformMotion(w))
  assert.equal(w.scene.size, before)
  const data = w.save()
  data.components['platform/pier'].gravity.velocity = 'oops'
  assert.ok(w.restore(data))
  const controller = new PlatformMotion(w)
  assert.equal(controller.gravity.speedAlongPull, 0)
  assert.equal(w.events.diagnostics.issues.at(-1).code, 'snapshot-read')
  assert.ok(p.scope.disposed)
  controller.dispose()
  w.snapshots.forget('platform/pier')
  new PlatformMotion(w, { snapshot: false })
  assert.equal(w.save().components, undefined)
})

test('横版可落在实体物件上。脚下物件改成可穿透就继续下落，再次落地可以起跳', () => {
  const block = {
    id: 'crate',
    name: 'box',
    lines: [],
    x: 78,
    y: 199,
    body: { x: -48, y: -29, w: 96, h: 37 },
  }
  const { w, p, events, run } = scene({ spawn: { x: 78, y: 74 }, npcs: [block] })
  run(120)
  near(w.hero.y, 167)
  assert.ok(p.grounded)
  const undo = w.bodies.patch(() => null, w.scene)
  run(120)
  near(w.hero.y, 239)
  assert.ok(p.grounded)
  assert.deepEqual(events, [
    ['land', undefined],
    ['leave', undefined],
    ['land', undefined],
  ])
  undo()
  run(1, ['up'], ['up'])
  assert.equal(p.gravity.jumps, 1)
  assert.ok(!p.grounded)
})
