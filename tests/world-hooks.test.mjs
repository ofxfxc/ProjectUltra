import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, World } from '../src/engine/index.ts'
import { project } from '../src/example/project.ts'
const none = new Set(),
  press = (g, k = 'ok') => g.step(0.1, none, new Set([k]))
const npc = (lines) => ({ id: 'bell', x: 145, y: 110, name: 'Bell', lines })
const room = { id: 'dock', spawn: { x: 100, y: 100 } }
const far = { id: 'far', spawn: { x: 30, y: 100 } }
const gate = { test: ({ read }) => read('signals', 'key') === 'violet' }

test('交互前取消，光标移动，确认时改选。自定义信号与直接回调按真实分支生效', () => {
  const log = []
  const w = new World([
    {
      ...room,
      npcs: [
        npc([
          {
            text: 'pick',
            choices: [
              { text: 'left', set: 'left' },
              {
                text: 'right',
                emit: 'user:ring',
                data: { note: 2 },
                run: ({ world }) => world.record({ set: 'right' }),
                lines: [{ text: 'side' }],
              },
            ],
          },
          { text: 'done' },
        ]),
      ],
    },
  ])
  w.events.on('npc:before', (e) => e.cancel(), { once: true })
  w.events.on('dialogue:line', (e) => log.push(e.data.line.text))
  w.events.on('dialogue:focus', (e) => log.push('focus' + e.data.index))
  w.events.on('dialogue:before', (e) => e.cancel(), { once: true, priority: 20 })
  w.events.on('dialogue:before', (e) => {
    e.data.index = 1
  })
  w.events.on('user:ring', (e) => log.push('ring' + e.data.note))
  w.events.on('dialogue:commit', (e) => log.push(e.data.choice?.text ?? e.data.line.text))
  w.events.on('dialogue:end', (e) => log.push('end ' + e.target))
  press(w)
  assert.equal(w.dialogue, undefined)
  press(w)
  press(w, 'down')
  press(w, 'up')
  const revision = w.lineRevision
  press(w)
  assert.equal(w.lineRevision, revision)
  assert.equal(w.dialogue.text, 'pick')
  press(w)
  assert.ok(w.has('right') && !w.has('left'))
  press(w)
  press(w)
  assert.deepEqual(log, [
    'pick',
    'focus1',
    'focus0',
    'ring2',
    'right',
    'side',
    'side',
    'done',
    'done',
    'end bell',
  ])
})
test('条件读取存档内的插件记忆。读档不重发自动事件，旧资料不通过新条件时不破坏当前局', () => {
  const trace = []
  const p = {
    ...project,
    rooms: [
      {
        ...room,
        npcs: [
          npc([
            { text: '', auto: true, add: { count: 1 }, emit: 'user:once' },
            { text: 'open', when: gate },
          ]),
        ],
      },
      far,
    ],
    plugins: [
      {
        id: 'signals',
        api: 1,
        setup(api) {
          api.on('user:once', () => trace.push('once'))
          api.on('room:enter', (e) => trace.push(e.data.reason))
        },
      },
    ],
  }
  const game = new Game(p)
  game.memory.space('signals').set('key', 'violet')
  assert.ok(game.world.interact('bell'))
  assert.equal(game.world.dialogue.text, 'open')
  const save = game.save()
  game.memory.space('signals').set('key', 'blue')
  assert.ok(game.restore(save))
  assert.equal(game.world.value('count'), 1)
  assert.deepEqual(trace, ['start', 'once', 'restore'])
  const broken = { ...save, memory: { signals: { key: 'none' } } }
  assert.equal(game.restore(broken), false)
  assert.deepEqual(game.save(), save)
  assert.deepEqual(trace, ['start', 'once', 'restore'])
})
test('房间切换时可改目的地或否决，局部效果在离场时结束。输入拦截与墙体刷新共用条件', () => {
  const w = new World([
    { ...room, solids: [{ x: 260, y: 20, w: 20, h: 230, when: { flag: 'lock' } }] },
    far,
  ])
  const log = []
  const scope = w.scene
  scope.own(() => log.push('cleanup'))
  scope.after(1, () => log.push('late'))
  w.events.on(
    'world:input',
    (e) => {
      e.data.held = new Set(['right'])
    },
    { once: true },
  )
  w.step(0.1, none, none)
  assert.ok(w.hero.x > 100)
  w.events.on(
    'script:before',
    (e) => {
      e.data.event.set = 'lock'
    },
    { once: true },
  )
  w.record({ set: 'door' })
  assert.equal(w.room.solids.length, 1)
  assert.ok(!w.has('door'))
  w.events.on('room:before', (e) => e.cancel(), { once: true })
  assert.equal(w.travel('far'), false)
  w.events.on('room:before', (e) => {
    e.data.to = 'far'
    e.data.spawn = { x: 128, y: 98 }
  })
  w.events.on('room:leave', (e) => log.push('leave ' + e.data.from))
  w.events.on('room:enter', (e) => log.push('enter ' + e.data.room.id))
  assert.ok(w.travel('missing'))
  w.step(2, none, none)
  assert.equal(w.hero.x, 128)
  assert.deepEqual(log, ['leave dock', 'cleanup', 'enter far'])
  assert.ok(scope.disposed && !w.scene.disposed)
})
test('条件和回调抛错只记入诊断，剧本可继续，事件可以取消奖励', () => {
  const granted = [],
    w = new World(
      [
        {
          ...room,
          npcs: [
            npc([
              {
                text: 'never',
                when: {
                  test() {
                    throw Error('no facts')
                  },
                },
              },
              { text: 'visible', reward: { gold: 10 } },
              {
                text: 'bad',
                auto: true,
                run() {
                  throw Error('broken callback')
                },
              },
              { text: 'last' },
            ]),
          ],
        },
      ],
      0,
      (r) => granted.push(r),
    )
  w.events.on('script:before', (e) => {
    if (e.data.event.reward) e.cancel()
  })
  press(w)
  press(w)
  assert.equal(w.dialogue.text, 'last')
  assert.deepEqual(granted, [])
  assert.deepEqual(
    w.events.diagnostics.issues.map((i) => i.site),
    ['condition', 'run'],
  )
})

test('只修改脚本记忆也会刷新动态碰撞，存档载入后仍追踪新的更改', () => {
  const rooms = [{ ...room, solids: [{ x: 250, y: 90, w: 30, h: 20, when: gate }] }]
  const g = new Game({ ...project, rooms }),
    w = g.world
  const space = g.memory.space('signals')
  assert.equal(w.room.solids.length, 0)
  space.set('key', 'violet')
  w.step(0, none, none)
  assert.equal(w.room.solids.length, 1)
  const saved = g.save()
  space.delete('key')
  w.step(0.01, none, none)
  assert.equal(w.room.solids.length, 0)
  assert.ok(g.restore(saved))
  assert.equal(w.room.solids.length, 1)
  space.set('key', 'gold')
  w.step(0.01, none, none)
  assert.equal(w.room.solids.length, 0)
})
test('损坏进度按阶段报告故障，拒绝时保持原来的房间、战斗、脚本记忆与资源', () => {
  const g = new Game(project),
    saved = g.save(),
    scene = g.world.scene
  for (const [site, data] of Object.entries({
    header: { project: 'other' },
    roster: { hp: [] },
    stats: { items: saved.items.map(() => -5) },
    world: { world: { ...saved.world, room: '?' } },
    campaign: { campaign: null },
    memory: { memory: { u: { bad: NaN } } },
    seed: { seed: -1 },
  })) {
    assert.equal(g.restore({ ...saved, ...data }), false)
    assert.equal(g.diagnostics.issues.at(-1).site, site)
    assert.deepEqual(g.save(), saved)
    assert.equal(g.world.scene, scene)
    assert.equal(scene.disposed, false)
  }
})

test('离场、撤销和入场连续修改目的地。关门不会卡住落点，进门可立即开始对话', () => {
  const w = new World([room, { ...far, solids: [{ x: 27, y: 95, w: 6, h: 10, requires: 'barrier' }] }])
  const log = []
  w.registerPrefab('parcel', { name: 'Mail', lines: [{ text: 'New owner' }] })
  w.events.on(
    'room:leave',
    ({ data: { to } }) => {
      log.push(w.place({ id: 'gift', prefab: 'parcel', x: 62, y: 100, room: to }))
      w.record({ set: 'barrier' })
    },
    { once: true },
  )
  w.scene.own(() => log.push(w.place({ id: 'receipt', prefab: 'parcel', x: 80, y: 100, room: 'far' })))
  w.events.on(
    'room:enter',
    () => {
      log.push(w.interact('gift'))
      log.push(w.travel('dock'))
    },
    { once: true },
  )
  w.events.on('dialogue:end', () => log.push(w.interact('receipt')), { once: true })
  assert.ok(w.travel('far'))
  assert.equal(w.dialogue.text, 'New owner')
  assert.deepEqual(
    w.npcs.map((n) => n.id),
    ['gift', 'receipt'],
  )
  assert.equal(w.room.solids.length, 0)
  press(w)
  assert.deepEqual(log, [true, true, true, false, true])
  assert.equal(w.dialogue.text, 'New owner')
  press(w)
  assert.equal(w.dialogue, undefined)
  w.step(0.4, new Set(['right']), none)
  assert.equal(w.room.solids.length, 1)
  assert.deepEqual(w.events.diagnostics.issues, [])
})
test('跳转和输入回调打开的对白不会被旧确认键跳过，也不会重新激活离场角色', () => {
  const w = new World([
    { ...room, npcs: [npc([{ text: 'old' }])] },
    { ...far, npcs: [npc([{ text: 'new' }])] },
  ])
  w.scene.on('npc:before', () => w.travel('far'))
  press(w)
  assert.equal(w.room.id, 'far')
  assert.equal(w.dialogue, undefined)
  w.scene.on('world:input', () => w.interact('bell'), { once: true })
  press(w)
  assert.equal(w.dialogue.text, 'new')
  press(w)
  assert.equal(w.dialogue, undefined)
})

test('确认时某一选项刚好消失，不能借用相同的光标编号偷偷提交另一项', () => {
  const w = new World([
    {
      ...room,
      npcs: [
        npc([
          {
            text: 'pick',
            choices: [
              { text: 'A', unless: 'gone', set: 'a' },
              { text: 'B', set: 'b' },
            ],
          },
        ]),
      ],
    },
  ])
  w.events.on('dialogue:before', () => w.record({ set: 'gone' }), { once: true })
  press(w)
  press(w)
  assert.equal(w.dialogue.choices[0].text, 'B')
  assert.ok(!w.has('a') && !w.has('b'))
  press(w)
  assert.ok(!w.has('a') && w.has('b'))
  assert.equal(w.dialogue, undefined)
})
test('从互动、确认、剧本到对象变化与换房都能定位默认动作对应的请求', () => {
  const w = new World([{ ...room, npcs: [npc([{ text: 'take', emit: 'user:collect' }])] }, far])
  w.events.diagnostics.trace()
  const trace = w.events.diagnostics
  const causes = (type) =>
    trace.causes(trace.history().findLast((r) => r.type === type).id).map((row) => row.type)
  w.events.on('user:collect', () => {
    w.remove('bell')
  })
  press(w)
  assert.deepEqual(causes('dialogue:line'), ['npc:before', 'npc:interact', 'dialogue:line'])
  press(w)
  assert.deepEqual(causes('object:change'), [
    'dialogue:before',
    'script:before',
    'user:collect',
    'object:before',
    'object:change',
  ])
  assert.deepEqual(causes('dialogue:end'), ['dialogue:before', 'dialogue:commit', 'dialogue:end'])
  assert.ok(w.travel('far'))
  assert.deepEqual(causes('room:enter'), ['room:before', 'room:enter'])
  assert.equal(w.events.current, undefined)
})
