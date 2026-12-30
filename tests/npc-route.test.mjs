/** @file 临时行程沿用真实地图的 120Hz 导航、触碰与存档。 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { World } from '../src/engine/index.ts'

const runner = {
  id: 'a',
  name: '巡灯人',
  x: 40,
  y: 80,
  passable: true,
  patrol: { speed: 120, waypoints: [{ x: 40, y: 200 }] },
  lines: [{ text: '停一停。' }],
}
const level = {
  id: 'pier',
  bounds: { x: 0, y: 0, w: 300, h: 260 },
  spawn: { x: 196, y: 100 },
  npcs: [
    runner,
    { ...runner, id: 'b', x: 80 },
    { ...runner, id: 'c', x: 260, y: 140, patrol: undefined, requires: 'light' },
  ],
}
const rooms = [level, { ...level, id: 'elsewhere' }]
const none = new Set()
const run = (world, n = 1) => {
  for (let i = 0; i < n; i++) world.step(1 / 120, none, none)
}
const at = (world, id = 'a') => {
  const { x, y } = world.agent(id)
  return [x, y]
}
const step = (x, extra = {}) => ({ x, y: 80, ...extra })
const path = (...points) => ({ mode: 'path', points })

test('临时路线在同一房间独立行走，停步转向、暂停、读档和跑姿互不干扰', () => {
  const w = new World(rooms)
  assert.equal(w.npcStatus('c'), undefined)
  assert.equal(w.orderNpc('c', { mode: 'stay' }), false)
  const seen = []
  w.events.on('npc:state', (e) => seen.push([e.target, e.data.status, e.data.point, e.data.cue]))
  const order = path(
    step(60, { facing: 'left', wait: 0.5, cue: '敲门' }),
    step(100, { speed: 240, running: true }),
  )
  assert.equal(w.orderNpc('a', order), true)
  order.points[0].x = 10
  run(w, 20)
  assert.deepEqual(at(w), [60, 80])
  assert.equal(w.agent('a').dir, 'left')
  assert.equal(w.npcStatus('a'), 'waiting')
  assert.deepEqual(seen.at(-1), ['a', 'waiting', 0, '敲门'])
  run(w, 25)
  const left = w.agent('a').journey.left
  assert.ok(Math.abs(left - 35 / 120) < 1e-8)
  assert.ok(w.orderNpc('a', { mode: 'pause' }))
  run(w, 35)
  const baseline = new World(rooms)
  run(baseline, 80)
  assert.deepEqual(w.agent('b'), baseline.agent('b'))
  assert.equal(w.npcStatus('a'), 'paused')
  assert.equal(w.agent('a').journey.left, left)
  const old = w.save(),
    next = new World(rooms)
  assert.ok(next.restore(JSON.parse(JSON.stringify(old))))
  old.agents[0].journey.plan.points[1].x = 12
  const count = []
  next.events.on('npc:state', (e) => count.push(e.data))
  for (const game of [next, w]) {
    assert.ok(game.orderNpc('a', { mode: 'resume' }))
    run(game, 35)
    assert.equal(game.npcStatus('a'), 'moving')
    run(game, 10)
    assert.equal(game.agent('a').running, true)
    assert.deepEqual(at(game), [80, 80])
    run(game, 60)
    assert.equal(game.npcStatus('a'), 'arrived')
    assert.deepEqual(at(game), [100, 80])
  }
  assert.deepEqual(next.save(), w.save())
  assert.deepEqual(
    count.filter((e) => e.point !== undefined).map((e) => e.point),
    [1],
  )
  assert.equal(w.orderNpc('a', { mode: 'patrol' }), true)
  run(w, 10)
  assert.equal(w.npcStatus('a'), 'patrol')
  assert.ok(w.agent('a').y > 80)
})

test('碰到动墙等待。开门继续，到点回调即时换单且旧命令不能吞掉新命令', () => {
  const w = new World([
    { ...level, tiles: [{ id: 'gate', tileWidth: 20, tileHeight: 260, cols: 15, rows: 1, solid: [1] }] },
  ])
  const wall = (value) => w.tiles.fill('gate', { x: 5, y: 0, w: 1, h: 1 }, value)
  wall(1)
  const changes = []
  w.events.on(
    'npc:state',
    ({ data }) => {
      changes.push(data.status)
      if (data.cue === 'dock') w.orderNpc('a', { mode: 'stay', facing: 'up' })
    },
    { target: 'a' },
  )
  assert.ok(w.orderNpc('a', path(step(160, { cue: 'dock' }), step(210))))
  run(w, 100)
  assert.deepEqual(at(w), [40, 80])
  assert.equal(w.npcStatus('a'), 'blocked')
  assert.deepEqual(changes, ['moving', 'blocked'])
  wall(0)
  run(w, 200)
  assert.deepEqual(at(w), [160, 80])
  assert.equal(w.agent('a').dir, 'up')
  assert.deepEqual(changes, ['moving', 'blocked', 'moving', 'moving', 'holding'])
  assert.equal(w.npcStatus('a'), 'holding')
})

test('折返与循环经过同一点也只触发一次。到点回交原巡逻，到点换房间后停止旧步', () => {
  for (const [finish, expected] of [
    ['loop', [0, 1, 2, 0, 1, 2]],
    ['bounce', [0, 1, 2, 1, 0, 1]],
  ]) {
    const w = new World(rooms)
    const log = []
    w.events.on('npc:state', ({ data }) => {
      if (data.point !== undefined) log.push(data.point)
    })
    w.orderNpc('a', { ...path(step(40), step(40), step(40)), finish })
    run(w, 6)
    assert.deepEqual(log, expected)
    const fresh = new World(rooms)
    assert.ok(fresh.restore(w.save()))
    run(fresh, 4)
    run(w, 4)
    assert.deepEqual(fresh.save(), w.save())
  }
  const w = new World(rooms)
  w.orderNpc('a', { ...path(step(41)), finish: 'patrol' })
  run(w, 1)
  assert.equal(w.npcStatus('a'), 'patrol')
  run(w, 5)
  assert.ok(w.agent('a').y > 80)
  w.events.on('npc:state', (e) => {
    if (e.data.cue === 'go') w.travel('elsewhere')
  })
  w.orderNpc('a', path(step(42, { cue: 'go' })))
  w.step(1, none, none)
  assert.equal(w.room.id, 'elsewhere')
  assert.deepEqual(at(w, 'b'), [80, 80])
  assert.equal(w.npcStatus('a'), 'patrol')
})

test('跟随按可见身份解析。对象未出现、临时停步、单步接管与重新出现后能续走', () => {
  const w = new World(rooms, 1)
  const data = { mode: 'follow', target: 'c', distance: 14, offset: { x: -20, y: 0 }, speed: 250 }
  assert.ok(w.orderNpc('a', data))
  run(w, 20)
  assert.equal(w.npcStatus('a'), 'missing')
  w.record({ set: 'light' })
  const off = w.events.on(
    'npc:drive',
    (e) => {
      e.data.order = { facing: 'up' }
    },
    { target: 'a' },
  )
  run(w, 20)
  assert.deepEqual(at(w), [40, 80])
  off()
  run(w, 135)
  assert.equal(w.npcStatus('a'), 'near')
  assert.ok(Math.hypot(w.agent('a').x - 240, w.agent('a').y - 140) <= 14)
  w.record({ clear: 'light' })
  run(w, 2)
  assert.equal(w.npcStatus('a'), 'missing')
  w.record({ set: 'light' })
  run(w)
  assert.equal(w.npcStatus('a'), 'near')
  for (const target of ['$hero', '$ally1', 'b']) {
    if (target === 'b') w.orderNpc('b', { mode: 'stay' })
    assert.ok(w.orderNpc('a', { mode: 'follow', target, speed: 300 }))
    run(w, 180)
    const { x, y } = target === 'b' ? w.agent('b') : target === '$hero' ? w.hero : w.followers[0]
    assert.deepEqual(at(w), [x, y])
    assert.equal(w.npcStatus('a'), 'near')
  }
})

test('请求可改可拒。只阻止同一个对象重入。同名替换不会继承已发出的指令', () => {
  const w = new World(rooms)
  const log = []
  const replace = w.events.on(
    'npc:order',
    ({ data }) => {
      log.push(w.orderNpc('a', { mode: 'stay' }), w.orderNpc('b', { mode: 'stay' }))
      data.command = path(step(44))
    },
    { target: 'a' },
  )
  assert.ok(w.orderNpc('a', { mode: 'stay' }))
  replace()
  assert.deepEqual(log, [false, true])
  run(w, 8)
  assert.deepEqual(at(w), [44, 80])
  const reject = w.events.on('npc:order', (e) => e.cancel())
  assert.equal(w.orderNpc('a', { mode: 'patrol' }), false)
  reject()
  assert.equal(w.npcStatus('a'), 'arrived')
  w.registerPrefab('new', runner)
  w.events.on('npc:order', () => w.place({ id: 'a', prefab: 'new', x: 80, y: 50 }))
  assert.equal(w.orderNpc('a', path(step(128))), false)
  assert.deepEqual(at(w), [80, 50])
  assert.equal(w.npcStatus('a'), 'patrol')
})

test('拒绝损坏、非法路线和越界目标，原有导航继续执行，未使用新能力的旧档不新增键', () => {
  const w = new World(rooms)
  assert.ok(!('journey' in w.save().agents[0]))
  assert.ok(w.orderNpc('a', path(step(80))))
  for (const bad of [
    null,
    {},
    path(),
    path(step(301)),
    path(step(NaN)),
    path(step(43, { speed: 0 })),
    path(step(44, { wait: -0.1 })),
    { mode: 'follow', target: 'a' },
    { mode: 'follow', target: 'b', distance: -1 },
    { mode: 'stay', contact: 1 },
  ]) {
    assert.equal(w.orderNpc('a', bad), false)
    assert.equal(w.npcStatus('a'), 'moving')
  }
  run(w, 12)
  const before = w.save()
  for (const wrong of [
    { index: 1 },
    { paused: 'yes' },
    { left: -1 },
    { status: 'unknown' },
    { status: 'waiting' },
    { plan: null },
    { plan: { mode: 'resume' } },
  ]) {
    const broken = structuredClone(before)
    Object.assign(broken.agents[0].journey, wrong)
    assert.equal(w.restore(broken), false)
    assert.deepEqual(w.save(), before)
  }
  run(w, 80)
  assert.deepEqual(at(w), [80, 80])
})

test('接管等候中的角色只改变真实位置。存读档不抹掉剩余时间，也不补播路点', () => {
  const w = new World(rooms)
  const cues = []
  w.events.on('npc:state', (e) => {
    if (e.data.cue) cues.push(e.data.cue)
  })
  w.orderNpc('a', path(step(42, { wait: 0.5, cue: 'first' }), step(76, { cue: 'second' })))
  run(w, 18)
  const { left } = w.agent('a').journey
  const drift = w.events.on(
    'npc:drive',
    (e) => {
      e.data.order = { goal: { x: 80, y: 124 } }
    },
    { target: 'a' },
  )
  run(w, 24)
  drift()
  const current = at(w)
  assert.ok(current[1] > 80)
  assert.equal(w.agent('a').journey.left, left)
  assert.ok(w.restore(w.save()))
  assert.deepEqual(at(w), current)
  run(w, 120)
  assert.deepEqual(at(w), [76, 80])
  assert.deepEqual(cues, ['first', 'second'])
})

test('独立开启和关闭接触，改写非法目标后保留旧路线。结束时原巡逻重新接管', () => {
  for (const contact of [true, false]) {
    const w = new World([{ ...level, spawn: { x: 70, y: 80 }, npcs: [{ ...runner, touch: 8 }] }])
    assert.ok(w.orderNpc('a', { ...path(step(110)), contact }))
    const clear = w.events.on('npc:order', (e) => {
      e.data.command = path(step(-20))
    })
    assert.equal(w.orderNpc('a', { mode: 'pause' }), false)
    clear()
    run(w, 100)
    assert.equal(!!w.dialogue, contact)
    if (!contact) assert.equal(w.npcStatus('a'), 'arrived')
  }
})

test('运动回调临时修改目标副本时，不影响原有的指令与存档', () => {
  const w = new World(rooms)
  w.events.on('npc:motion', ({ data }) => {
    if (data.order?.goal) data.order.goal.x = 172
  })
  w.orderNpc('a', path(step(50)))
  run(w, 30)
  assert.deepEqual(at(w), [50, 80])
  assert.equal(w.save().agents[0].journey.plan.points[0].x, 50)
})

const lookout = (extra = {}) => ({
  ...runner,
  patrol: { ...runner.patrol, chase: { radius: 50, alert: 0.05, memory: 0.1, contact: false } },
  interaction: { enabled: true, reach: 24 },
  ...extra,
})
test('中途发现目标后暂停路程，失去视野、存档与读档不丢行程', () => {
  const r = [{ ...level, npcs: [lookout()] }]
  const w = new World(r)
  const signals = []
  w.events.on('npc:signal', (e) => signals.push(e.data.signal))
  assert.ok(w.orderNpc('a', { ...path(step(260)), watch: true }))
  run(w, 160)
  assert.equal(w.agent('a').state, 'chase')
  assert.equal(w.agent('a').journey.index, 0)
  assert.equal(w.nearby.id, 'a')
  assert.equal(w.dialogue, undefined)
  assert.deepEqual(signals, ['notice'])
  const next = new World(r)
  assert.ok(next.restore(JSON.parse(JSON.stringify(w.save()))))
  for (const scene of [w, next]) {
    scene.hero.x = 38
    run(scene, 2)
    assert.equal(scene.agent('a').state, 'search')
    run(scene, 150)
    assert.equal(scene.agent('a').state, 'patrol')
    assert.equal(scene.npcStatus('a'), 'arrived')
    assert.deepEqual(at(scene), [260, 80])
  }
  assert.deepEqual(signals, ['notice', 'escape'])
  assert.deepEqual(w.save(), next.save())
})
test('高优先级单步和暂停可压住寻敌，改派普通计划会清空旧的追击目标', () => {
  const w = new World([{ ...level, spawn: step(65), npcs: [lookout()] }])
  w.orderNpc('a', { mode: 'stay', watch: true })
  w.orderNpc('a', { mode: 'pause' })
  run(w, 20)
  assert.equal(w.agent('a').state, 'patrol')
  w.orderNpc('a', { mode: 'resume' })
  const off = w.events.on('npc:drive', (e) => e.cancel())
  run(w, 20)
  assert.equal(w.agent('a').state, 'patrol')
  off()
  run(w, 4)
  assert.equal(w.agent('a').state, 'alert')
  assert.equal(w.orderNpc('a', { mode: 'stay', watch: 1 }), false)
  assert.ok(w.orderNpc('a', { mode: 'stay', facing: 'up' }))
  run(w, 50)
  assert.equal(w.agent('a').state, 'patrol')
  assert.equal(w.agent('a').lastSeen, undefined)
  assert.equal(w.agent('a').dir, 'up')
  assert.throws(
    () => new World([{ ...level, npcs: [lookout({ patrol: { chase: { radius: 20, contact: 7 } } })] }]),
  )
})
test('显式配置的接触半径优先于追兵默认接触，临时接触禁令也覆盖借用的追击', () => {
  const w = new World([{ ...level, spawn: step(66), npcs: [lookout({ touch: 7 })] }])
  w.orderNpc('a', { mode: 'stay', watch: true, contact: false })
  run(w, 60)
  assert.equal(w.agent('a').state, 'chase')
  assert.deepEqual(at(w), [66, 80])
  assert.equal(w.dialogue, undefined)
  w.orderNpc('a', { mode: 'stay', watch: true })
  run(w, 1)
  assert.equal(w.dialogue.text, '停一停。')
})

test('路点正好在格线时，累计非整数步后对象、移动记录与地面格拥有同一个精确落点', () => {
  const w = new World(rooms)
  w.orderNpc('a', path(step(240, { speed: 100 })))
  run(w, 239)
  assert.ok(!Number.isInteger(w.agent('a').x))
  run(w, 1)
  assert.equal(w.npcStatus('a'), 'arrived')
  assert.equal(w.agent('a').x, 240)
  assert.equal(w.npcs.find((n) => n.id === 'a').x, 240)
  assert.equal(w.save().agents[0].x, 240)
})
