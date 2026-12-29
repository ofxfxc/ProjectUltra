import { test } from 'node:test'
import assert from 'node:assert/strict'
import { World, importTiled } from '../src/engine/index.ts'
import { walkable } from '../src/engine/world/terrain.ts'

const enemy = {
  id: 'guard',
  name: '守卫',
  x: 160,
  y: 120,
  patrol: {
    facing: 'left',
    speed: 56,
    chase: { radius: 150, fov: 110, alert: 0.3, acceleration: 300, speed: 155, memory: 0.6 },
  },
  hiddenBy: 'cleared',
  lines: [
    { text: '', auto: true, encounter: 'gate', set: 'cleared', onSpare: 'friend' },
    { text: '再见！' },
  ],
}
const hall = { id: 'hall', spawn: { x: 60, y: 120 }, npcs: [enemy] }
const advance = (w, t, ...held) => w.step(t, new Set(held), new Set())
const press = (w) => w.step(0, new Set(), new Set(['ok']))
const save = (w) => JSON.parse(JSON.stringify(w.save()))
const testWorld = (room = hall, events = []) =>
  new World([room], 1, undefined, undefined, (name, n) => events.push([name, n.id]))
const guard = (w) => w.agent('guard')

test('视野扇形排除背后，墙体隔断视线和触碰。按确认不能从远处触发追兵', () => {
  const rear = testWorld({ ...hall, spawn: { x: 216, y: 120 } })
  advance(rear, 1)
  press(rear)
  assert.equal(guard(rear).state, 'patrol')
  assert.equal(rear.encounter, undefined)
  const wall = testWorld({
    ...hall,
    spawn: { x: 140, y: 120 },
    solids: [{ x: 149, y: 0, w: 2, h: 240 }],
  })
  advance(wall, 1)
  assert.equal(guard(wall).state, 'patrol')
  assert.equal(wall.encounter, undefined)
  advance(rear, 0.4, 'left')
  assert.equal(rear.encounter, 'gate')
  assert.equal(enemy.x, 160)
})

test('发现、蓄力与加速，接触战斗中可读档。失败留出撤离时间且只在胜利后写入标记', () => {
  const events = []
  const w = testWorld(hall, events)
  advance(w, 0.15)
  assert.equal(guard(w).state, 'alert')
  assert.equal(guard(w).x, 160)
  advance(w, 0.35)
  assert.equal(guard(w).state, 'chase')
  assert.ok(guard(w).speed > 56 && guard(w).speed < 155)
  const restored = testWorld()
  assert.ok(restored.restore(save(w)))
  advance(w, 1)
  advance(restored, 1)
  assert.deepEqual(save(restored), save(w))
  assert.deepEqual(events, [
    ['notice', 'guard'],
    ['contact', 'guard'],
  ])
  assert.equal(w.dialogue, undefined)
  assert.equal(w.encounter, 'gate')
  assert.ok(w.restore(save(w)))
  w.resume(false)
  advance(w, 1, 'right')
  assert.equal(w.encounter, undefined)
  assert.equal(w.has('cleared'), false)
  assert.ok(guard(w).grace > 0)
  restored.resume(true, true)
  assert.equal(restored.has('friend'), true)
  assert.equal(restored.npcs.length, 0)
  assert.equal(restored.dialogue.text, '再见！')
  press(restored)
  assert.equal(restored.dialogue, undefined)
})

test('跑出视野后只向最后可见点搜索，超时返回原位。连续回放的 NPC 坐标与朝向跨帧率相同', () => {
  const play = (hz) => {
    const events = []
    const w = testWorld(
      {
        ...hall,
        npcs: [
          {
            ...enemy,
            patrol: { ...enemy.patrol, chase: { ...enemy.patrol.chase, radius: 104, speed: 72 } },
          },
        ],
      },
      events,
    )
    const ticks = (n) => {
      for (let i = 0; i < hz * n; i++) advance(w, 1 / hz, 'left', 'back')
    }
    advance(w, 0.2)
    for (let i = 0; i < hz; i++) advance(w, 1 / hz, 'down', 'back')
    assert.equal(guard(w).state, 'search')
    assert.ok(guard(w).lastSeen.y < w.hero.y)
    ticks(5)
    assert.equal(guard(w).state, 'patrol')
    assert.equal(guard(w).x, 160)
    assert.deepEqual(events, [
      ['notice', 'guard'],
      ['escape', 'guard'],
    ])
    return save(w)
  }
  assert.deepEqual(play(30), play(120))
})

test('巡逻自动绕过薄墙并按路径折返，存档隔离路径和计时，无效游标不能污染原状态', () => {
  const room = {
    ...hall,
    solids: [{ x: 200, y: 60, w: 2, h: 120 }],
    npcs: [{ ...enemy, patrol: { speed: 120, pause: 0.25, waypoints: [{ x: 250, y: 120 }] } }],
  }
  const w = testWorld(room)
  const points = []
  for (let i = 0; i < 260; i++) {
    advance(w, 1 / 60)
    assert.ok(walkable(room, guard(w)))
    points.push(guard(w).x)
    if (i % 31 === 0) assert.ok(w.restore(save(w)))
  }
  assert.equal(Math.max(...points), 250)
  assert.equal(Math.min(...points.slice(118)), 160)
  const before = save(w)
  for (const change of [
    { index: 4 },
    { x: 201, y: 100 },
    { state: 'chase' },
    { wait: NaN },
    { id: 'other' },
  ]) {
    const data = save(w)
    Object.assign(data.agents[0], change)
    assert.equal(w.restore(data), false)
    assert.deepEqual(save(w), before)
  }
  assert.throws(
    () => testWorld({ ...hall, npcs: [{ ...enemy, patrol: { chase: { radius: 0 } } }] }),
    /巡逻/,
  )
})

test('Tiled NPC 折线使用对象坐标、图层偏移与追击属性，自动事件不会因读取游标再次发奖', () => {
  const obj = {
    name: 'guard',
    class: 'npc',
    x: 80,
    y: 80,
    polyline: [
      { x: 0, y: 0 },
      { x: 76, y: 20 },
    ],
    properties: [
      { name: 'radius', value: 80 },
      { name: 'fov', value: 180 },
    ],
  }
  const map = importTiled(
    {
      orientation: 'orthogonal',
      tilewidth: 16,
      tileheight: 16,
      width: 24,
      height: 24,
      layers: [
        {
          type: 'objectgroup',
          offsetx: 5,
          objects: [{ class: 'spawn', x: 78, y: 80 }, obj],
        },
      ],
    },
    {
      id: 'room',
      script: () => [{ text: '', auto: true, reward: { gold: 13 } }, { text: '到站' }],
    },
  )
  assert.deepEqual(map.room.npcs[0].patrol.waypoints, [{ x: 161, y: 100 }])
  assert.equal(map.room.npcs[0].patrol.chase.fov, 180)
  let gold = 0
  const w = new World([map.room], 0, (r) => (gold += r.gold))
  advance(w, 0.3)
  assert.equal(gold, 13)
  assert.equal(w.dialogue.text, '到站')
  const paused = guard(w).wait
  advance(w, 1)
  assert.equal(guard(w).wait, paused)
  assert.equal(w.restore(save(w)), true)
  assert.equal(gold, 13)
  const invalid = save(w)
  invalid.conversation.path = [[0, 0]]
  assert.equal(w.restore(invalid), false)
  assert.equal(gold, 13)
})

test('调试扇形与实际视线共用墙体，警觉后扩大搜索半径并转向身后', async () => {
  const { sightArea, canSee } = await import('../src/engine/index.ts')
  const a = { x: 70, y: 41, dir: 'right', state: 'patrol' }
  const chase = { radius: 110, fov: 90 }
  const r = { ...hall, solids: [{ x: 114, y: 10, w: 2, h: 62 }] }
  const area = sightArea(a, chase, r)
  assert.equal(canSee(a, chase, { x: 119, y: 41 }, r), false)
  assert.equal(canSee(a, chase, { x: 112, y: 41 }, r), true)
  assert.equal(canSee(a, chase, { x: 60, y: 41 }, r), false)
  assert.equal(canSee(a, chase, { x: 137, y: 102 }, r), true)
  assert.ok(area.some((p) => p.x > 130))
  assert.ok(area.every((p) => p.y < 10 || p.y > 72 || p.x <= 114 + 1e-7))
  assert.ok(area.some((p) => Math.abs(p.x - 114) < 1e-7 && Math.abs(p.y - 41) < 1e-7))
  const t = { ...a, state: 'alert' }
  assert.ok(canSee(t, chase, { x: -78, y: 41 }, r))
  assert.ok(!canSee(t, chase, { x: -79, y: 41 }, r))
  assert.ok(!canSee(t, chase, { x: 120, y: 41 }, r))
  const world = new World([hall], 2)
  advance(world, 0.15, 'right')
  assert.deepEqual(world.save().trail, [...world.trail])
})
