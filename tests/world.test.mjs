import { test } from 'node:test'
import assert from 'node:assert/strict'
import { World } from '../src/engine/world.ts'

const none = new Set()
const press = (world, key = 'ok') => world.step(1 / 60, none, new Set([key]))
const move = (world, dt, ...keys) => world.step(dt, new Set(keys), none)
const point = ({ x, y }) => [x, y]
const snapshot = (world) => JSON.parse(JSON.stringify(world.save()))
const hall = { id: 'hall', spawn: { x: 50, y: 100 } }
const guard = { id: 'guard', name: '向导', x: 114, y: 100, lines: [{ text: '请进。', set: 'key' }] }

test('预先报告失效出口、冲突的标识以及不合法的出生点', () => {
  assert.throws(() => new World([]), /房间/)
  assert.throws(() => new World([hall, hall]), /重复/)
  assert.throws(() => new World([{ ...hall, npcs: [guard, guard] }]), /重复/)
  assert.throws(() => new World([{ ...hall, exits: [{ to: 'gone' }] }]), /目标房间/)
  assert.throws(() => new World([{ ...hall, spawn: { x: -1, y: 0 } }]), /出生点/)
  assert.throws(() => new World([hall], -1), /队员人数/)
})

test('斜向移动速度归一化，跑步加速，按相反方向时静止', () => {
  const world = new World([hall])
  move(world, 1, 'right', 'down')
  assert.ok(Math.abs(Math.hypot(world.hero.x - 50, world.hero.y - 100) - 128) < 1e-8)
  assert.equal(world.hero.walk, 1)
  const x = world.hero.x
  move(world, 1, 'left', 'right')
  assert.equal(world.hero.walk, -1)
  assert.equal(world.hero.x, x)
  move(world, 1, 'right', 'back')
  assert.equal(world.hero.x, x + 210)
})

test('大步长无法穿过薄墙或 NPC，贴墙可滑动，视线被墙隔断时不能交谈', () => {
  const room = {
    ...hall,
    npcs: [guard],
    bounds: { x: 30, y: 80, w: 500, h: 120 },
    solids: [{ x: 80, y: 80, w: 1, h: 100 }],
  }
  const world = new World([room])
  assert.equal(world.nearby, undefined)
  move(world, 2, 'right', 'back')
  assert.deepEqual(point(world.hero), [73, 100])
  move(world, 1, 'right', 'up')
  assert.deepEqual(point(world.hero), [73, 80])
  const clear = new World([{ ...room, solids: [] }])
  assert.equal(clear.nearby, guard)
  move(clear, 2, 'right', 'back')
  assert.deepEqual(point(clear.hero), [98, 100])
})

test('队员按路径长度依次转弯，恢复存档后继续沿同一条路径行走', () => {
  const world = new World([hall], 2)
  move(world, 1, 'right')
  move(world, 0.125, 'down')
  assert.deepEqual(world.followers.map(point), [
    [162, 100],
    [130, 100],
  ])
  const loaded = new World([hall], 2)
  assert.ok(loaded.restore(snapshot(world)))
  assert.deepEqual(loaded.followers.map(point), world.followers.map(point))
  for (const instance of [world, loaded]) move(instance, 0.25, 'down')
  assert.deepEqual(loaded.followers.map(point), [
    [178, 116],
    [162, 100],
  ])
  assert.deepEqual(loaded.save(), world.save())
})

test('进度标记控制出入口和交互对象，切换房间时重置队伍轨迹', () => {
  const rooms = [
    {
      ...hall,
      npcs: [
        { ...guard, x: 50, y: 164, hiddenBy: 'key' },
        { ...guard, id: 'lamp', y: 70, requires: 'key' },
      ],
      exits: [{ x: 90, y: 50, w: 1, h: 100, to: 'shop', requires: 'key' }],
    },
    {
      id: 'shop',
      spawn: { x: 35, y: 80 },
      exits: [{ x: 30, y: 40, w: 10, h: 80, to: 'hall', spawn: { x: 130, y: 90 } }],
    },
  ]
  const world = new World(rooms, 2)
  move(world, 0.5, 'right')
  assert.equal(world.room.id, 'hall')
  move(world, 0.5, 'left')
  assert.deepEqual(
    world.npcs.map((n) => n.id),
    ['guard'],
  )
  press(world)
  press(world)
  assert.deepEqual(
    world.npcs.map((n) => n.id),
    ['lamp'],
  )
  move(world, 1, 'right')
  assert.equal(world.room.id, 'shop')
  assert.deepEqual(world.followers.map(point), [
    [35, 80],
    [35, 80],
  ])
  move(world, 0.25, 'right')
  assert.equal(world.room.id, 'shop', '落点在出口内也不会立刻弹回')
  move(world, 0.25, 'left')
  assert.equal(world.room.id, 'hall')
  assert.deepEqual(point(world.hero), [130, 90])
})

const story = [
  {
    ...hall,
    npcs: [
      {
        ...guard,
        lines: [
          { text: '成功了。', requires: 'won' },
          {
            text: '接受挑战？',
            unless: 'won',
            choices: [
              { text: '离开' },
              {
                text: '进入',
                lines: [
                  {
                    text: '准备好了吗？',
                    set: 'won',
                    choices: [{ text: '好了', set: 'item', encounter: 'trial' }],
                  },
                  { text: '拿好奖励。', requires: 'item', speaker: '店主' },
                ],
              },
            ],
          },
          { text: '再见。', requires: 'won' },
        ],
      },
    ],
  },
]

test('嵌套对话中可以存读档，遭遇阻塞移动，胜利后提交标记并返回主线', () => {
  const world = new World(story)
  assert.equal(world.speaking, false)
  press(world)
  assert.equal(world.speaking, true)
  assert.equal(world.dialogue.text, '接受挑战？')
  press(world, 'up')
  assert.equal(world.dialogue.selected, 1)
  press(world)
  assert.equal(world.dialogue.text, '准备好了吗？')
  const loaded = new World(story)
  assert.ok(loaded.restore(snapshot(world)))
  assert.deepEqual(loaded.dialogue, world.dialogue)
  press(loaded)
  assert.equal(loaded.encounter, 'trial')
  assert.equal(loaded.speaking, false)
  assert.equal(loaded.dialogue, undefined)
  assert.ok(world.restore(snapshot(loaded)))
  move(world, 1, 'right')
  press(world)
  assert.equal(world.encounter, 'trial')
  assert.deepEqual(point(world.hero), [50, 100])
  assert.equal(world.has('won'), false)
  world.resume(true)
  assert.ok(world.has('won') && world.has('item'))
  assert.equal(world.speaking, true)
  assert.equal(world.dialogue.speaker, '店主')
  press(world)
  assert.equal(world.dialogue.text, '再见。')
  press(world)
  assert.equal(world.dialogue, undefined)
  press(world)
  assert.equal(world.dialogue.text, '成功了。')
})

test('遭遇失败不提交奖励或跳转到成功分支，可重新交互', () => {
  const world = new World(story)
  for (const key of ['ok', 'down', 'ok', 'ok']) press(world, key)
  world.resume(false)
  world.resume(true)
  assert.equal(world.encounter, undefined)
  assert.equal(world.dialogue, undefined)
  assert.equal(world.has('won') || world.has('item'), false)
  press(world)
  assert.equal(world.dialogue.text, '接受挑战？')
})

test('错误房间、越界位置、无效剧本游标等存档校验失败时不改变原进度', () => {
  const world = new World(story)
  press(world)
  const before = snapshot(world)
  for (const bad of [
    { version: 2 },
    { flags: [1] },
    { room: 'missing' },
    { trail: [] },
    { hero: { x: 10, y: NaN, dir: 'up' } },
    { hero: { x: -1, y: 2, dir: 'down' } },
    { conversation: { ...before.conversation, path: [[1, 7]] } },
    { conversation: { ...before.conversation, waiting: true } },
  ]) {
    assert.equal(world.restore({ ...before, ...bad }), false)
    assert.deepEqual(world.save(), before)
  }
  const copy = world.save()
  copy.hero.x = 0
  copy.flags.push('won')
  copy.conversation.path[0][0] = 0
  assert.deepEqual(world.save(), before)
})

test('提示、按键与临时覆盖使用同一个焦点，离场后自动恢复优先级', () => {
  const book = { ...guard, id: 'book', x: 64, name: '簿', lines: [{ text: '簿' }] }
  const desk = { ...guard, interaction: { reach: 64, priority: 2, promptY: -150 } }
  const w = new World([{ ...hall, npcs: [book, desk] }])
  assert.equal(w.nearby.id, 'guard')
  assert.equal(w.focus.rules.promptY, -150)
  assert.equal(w.focus.distance, 64)
  w.interactions.patch((rules, { npc, world, distance }) => {
    assert.equal(world, w)
    return npc.id === 'guard' && distance > 60 ? { ...rules, enabled: false } : rules
  }, w.scene)
  assert.equal(w.nearby.id, 'book')
  press(w)
  assert.equal(w.dialogue.text, '簿')
  press(w)
  assert.ok(w.travel('hall'))
  assert.equal(w.interactions.size, 0)
  assert.equal(w.nearby.id, 'guard')
  assert.equal(guard.interaction, undefined)
})
test('手动交互的范围可调整，脚本报错不丢失原有选择，视线与接触区域仍独立', () => {
  const at = (interaction) => new World([{ ...hall, npcs: [{ ...guard, interaction }] }])
  assert.throws(() => at({ reach: -1 }), /交互/)
  const w = at({ reach: 63 })
  assert.equal(w.nearby, undefined)
  w.interactions.patch((rules) => ({ ...rules, reach: 64 }))
  w.interactions.patch(() => ({ reach: Infinity }))
  assert.equal(w.nearby.id, 'guard')
  assert.equal(w.events.diagnostics.issues[0].site, 'world.interactions')
  const blocked = new World([
    {
      ...hall,
      solids: [{ x: 85, y: 70, w: 4, h: 55 }],
      npcs: [guard, { ...guard, id: 'zone', zone: { x: 54, y: 99, w: 8, h: 4 }, x: 55 }],
    },
  ])
  blocked.interactions.patch(() => ({ priority: 9999, reach: 1000 }))
  assert.equal(blocked.focus, undefined)
  assert.equal(blocked.interact('guard'), true)
})
