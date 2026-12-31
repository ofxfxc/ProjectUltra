/** @file 物件和自定义消息到房间条件的真实事件链。 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Game } from '../src/engine/index.ts'
import { fresh } from '../src/maker/defaults.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { readDraft } from '../src/maker/project/draft.ts'
import { newPiece } from '../src/maker/project/pieces.ts'
import { wire } from '../src/maker/project/signals.ts'
import { missing, remapRules } from '../src/maker/project/logic/references.ts'
import { newRule } from '../src/maker/project/logic/model.ts'
import { readRules } from '../src/maker/project/logic/read.ts'
import { simulatedEvents } from '../src/maker/editor/logic/sample.ts'
import { condition, observation } from '../src/maker/project/logic/facts.ts'
import { builtins } from '../src/maker/project/logic/topics.ts'
import { eventTitle } from '../src/maker/editor/logic/topics.ts'
import { translator } from '../src/maker/editor/labels.ts'

const off = new Set()
const step = (g, n = 1) => {
  for (let k = 0; k < n; k++) g.step(1 / 60, off, off)
}
const heard = (topic, actor = '*', within = 0) => ({ type: 'heard', topic, actor, within })
const event = (id, tests, actions) => ({ ...newRule([]), id, tests, actions })
const send = (name, actor = '$hero') => ({ phase: 'enter', type: 'broadcast', actor, name })
const turn = (channel, write = 'on', phase = 'enter') => ({ phase, type: 'wire', channel, write })
const load = (d) => new Game(makeGame(readDraft(d)))
const on = (g, ch) => g.world.has(wire(ch))
function script() {
  const d = fresh()
  d.map.guide = false
  d.map.behavior = 'absent'
  return d
}

test('从自定义事件到下一帧的后续动作。同名消息能限定对象，读档只处理一次', () => {
  const d = script()
  d.logic = [
    event('first', [heard('msg.开场', '$ally1')], [send('灯明かり'), turn('A')]),
    event('then', [heard('msg.灯明かり'), { type: 'gate', key: 'A' }], [turn('B', 'toggle')]),
    event('other', [heard('msg.灯明かり', '$ally1')], [turn('C')]),
  ]
  const g = load(d)
  g.scope.emit('user:pier.message', '开场', '$hero')
  step(g)
  assert.ok(!on(g, 'A'))
  g.scope.emit('user:pier.message', '开场', '$ally1')
  step(g)
  assert.ok(on(g, 'A'))
  assert.ok(!on(g, 'B'))
  assert.ok(g.restore(g.save()))
  step(g)
  assert.ok(on(g, 'B'))
  assert.ok(!on(g, 'C'))
  assert.ok(g.restore(g.save()))
  step(g, 10)
  assert.ok(on(g, 'B'))
  assert.deepEqual(g.diagnostics.issues, [])
  g.dispose()
})

test('有效期与编辑器预演一致，组合多个事件，存档跨过半途也不会重计时', () => {
  const d = script()
  const keys = [heard('msg.one', '*', 1000), heard('msg.two', '$ally1')]
  d.logic = [event('both', keys, [turn('A')])]
  for (const frames of [0, 59, 60]) {
    const g = load(d)
    g.scope.emit('user:pier.message', 'one', '$hero')
    if (frames > 0) {
      step(g, Math.ceil(frames / 2))
      assert.ok(g.restore(g.save()))
      step(g, Math.floor(frames / 2))
    }
    g.scope.emit('user:pier.message', 'two', '$ally1')
    step(g)
    assert.equal(on(g, 'A'), frames < 60)
    const frame = observation(
      g,
      undefined,
      simulatedEvents(
        keys,
        new Map([
          [0, (frames * 1000) / 60],
          [1, 0],
        ]),
      ),
    )
    assert.equal(
      keys.every((row) => condition(row, frame)),
      on(g, 'A'),
    )
    assert.deepEqual(g.diagnostics.issues, [])
    g.dispose()
  }
})
test('拒绝非法消息名，不用脚本求值。复制房间后保持来源、去向、掉落物与通配符', () => {
  const d = script()
  d.pieces = [newPiece('prop-a', { x: 425, y: 322 }, 'drop')]
  const rules = [
    event(
      'listen',
      [heard('drop.spawned', 'prop-a'), heard('pickup.taken', 'prop-a-prize'), heard('msg.合図')],
      [send('ok', 'prop-a')],
    ),
  ]
  assert.deepEqual(missing(d, rules[0]), [])
  const rows = readRules(structuredClone(rules))
  remapRules(rows, new Map([['prop-a', 'prop-b']]))
  assert.deepEqual(
    [...rows[0].tests, ...rows[0].actions].map((r) => r.actor),
    ['prop-b', 'prop-b-prize', '*', 'prop-b'],
  )
  assert.deepEqual(missing(d, rows[0]), ['prop-b', 'prop-b-prize'])
  for (const key of [
    null,
    '',
    'msg.',
    'msg.a.b',
    'msg.<script>',
    'msg.' + 'p'.repeat(33),
    'pickup.lie',
  ]) {
    assert.throws(() => readRules([event('listen', [heard(key)], [send('ok')])]), /topic/)
  }
  for (const n of [undefined, -1, 0.5, 600001, '2200']) {
    const h = { ...heard('use.key'), within: n }
    assert.throws(() => readRules([event('listen', [h], [send('ok')])]), /within/)
  }
  for (const name of [null, '', '<script>', 'a/b', 'two words']) {
    assert.throws(() => readRules([event('listen', [heard('use.key')], [send(name)])]), /name/)
  }
  for (const locale of ['zh-CN', 'en', 'ja'])
    for (const t of builtins) {
      const text = eventTitle(translator(locale), t)
      assert.ok(text && !text.includes('undefined'), locale + ' ' + t)
    }
})
test('同名消息被两条循环规则转发时每步最多各采样一次，换房间清理未消费的消息', async () => {
  const { addRoom } = await import('../src/maker/editor/rooms.ts')
  const d = script()
  const room = addRoom(d, 'pier', 'blank')
  d.logic = [event('one', [heard('msg.a')], [send('b')]), event('two', [heard('msg.b')], [send('a')])]
  const g = load(d)
  const sent = []
  g.scope.on('user:pier.message', ({ data }) => sent.push(data))
  g.scope.emit('user:pier.message', 'a', '$hero')
  step(g, 40)
  assert.equal(sent.length, 41)
  assert.deepEqual(sent.slice(-3), ['a', 'b', 'a'])
  assert.ok(g.world.travel(room, d.rooms[0].map.spawn))
  step(g, 2)
  assert.equal(sent.length, 41)
  assert.deepEqual(g.diagnostics.issues, [])
  g.dispose()
})

test('抽取和领取分别按机器与掉落物触发。存档中的原上限在读档后保留，满包后可回来拿', () => {
  const d = script()
  const before = load(d)
  const n = before.bag[0].count
  assert.ok(n > 0)
  before.dispose()
  const cap = n + 2
  const box = {
    ...newPiece('prop-box', { x: 480, y: 330 }, 'drop'),
    gift: 'tea',
    capacity: cap,
    amount: 3,
  }
  d.pieces = [box]
  d.logic = [
    event('spawn', [heard('drop.spawned', box.id)], [turn('A')]),
    event('full', [heard('pickup.full', 'prop-box-prize')], [turn('B')]),
    event('taken', [heard('pickup.taken', 'prop-box-prize')], [turn('C')]),
    event('used', [heard('use.script', box.id)], [turn('D')]),
  ]
  const g = load(d)
  assert.ok(g.world.interact(box.id))
  step(g)
  assert.ok(on(g, 'A') && on(g, 'D'))
  const saved = g.save()
  g.dispose()
  box.capacity = 99
  box.amount = 1
  const after = load(d)
  assert.ok(after.restore(saved))
  const collect = () => {
    assert.ok(after.world.interact('prop-box-prize'))
    step(after)
  }
  collect()
  assert.ok(on(after, 'B') && !on(after, 'C'))
  assert.equal(after.bag[0].count, n)
  after.bag[0].count--
  collect()
  assert.ok(on(after, 'C'))
  assert.equal(after.bag[0].count, cap)
  assert.equal(after.world.interact('prop-box-prize'), false)
  assert.deepEqual(after.diagnostics.issues, [])
  after.dispose()
})
test('直接拾取遵守它的局部持有上限，其他来源仍能发放。畸形上限被拒绝', () => {
  const d = script()
  const item = {
    ...newPiece('prop-cup', { x: 460, y: 330 }, 'take'),
    sensor: 'key',
    gift: 'tea',
    amount: 2,
    capacity: 1,
  }
  d.pieces = [item, { ...item, id: 'prop-well', x: 520, capacity: 0 }]
  const g = load(d)
  const before = g.bag[0].count
  assert.ok(g.world.interact(item.id))
  assert.equal(g.bag[0].count, before)
  assert.ok(g.world.interact('prop-well'))
  assert.equal(g.bag[0].count, before + 2)
  assert.deepEqual(g.diagnostics.issues, [])
  g.dispose()
  for (const cap of [null, 1.1, 10000, -1, '3'])
    assert.throws(() => readDraft({ ...d, pieces: [{ ...item, capacity: cap }] }), /capacity/)
})

test('输入法与自定义事件使用相同的规范形式，保留文字附标和数字', () => {
  const d = script()
  d.logic = [
    event('accent', [heard('msg.ソ\u3099ラ')], [send('Cafe\u0301')]),
    event('race', [heard('msg.Café')], [turn('A')]),
    event('bell', [heard('msg.घंटी-2')], [turn('B')]),
  ]
  const view = readDraft(d)
  assert.equal(view.logic[0].tests[0].topic, 'msg.ゾラ')
  assert.equal(view.logic[0].actions[0].name, 'Café')
  const g = load(d)
  g.scope.emit('user:pier.message', 'ソ\u3099ラ', '$hero')
  g.scope.emit('user:pier.message', 'घंटी-2', '$hero')
  step(g, 2)
  assert.ok(on(g, 'A') && on(g, 'B'))
  assert.deepEqual(g.diagnostics.issues, [])
  g.dispose()
})

test('打开真实存档点和对白，记录在界面关闭后参与判断，写盘不含写入成功之后的动作', () => {
  const d = script(),
    ok = new Set(['ok'])
  const tap = (g) => g.step(1 / 60, off, ok)
  const lamp = newPiece('prop-lamp', { x: 124, y: 320 }, 'save')
  const board = newPiece('prop-bell', { x: 444, y: 320 }, 'talk')
  board.text['zh-CN'] = '灯亮了。'
  d.pieces = [lamp, board]
  d.logic = [
    event('line', [heard('dialogue.line', board.id)], [turn('F')]),
    event('commit', [heard('dialogue.commit', board.id)], [turn('G')]),
    event('end', [heard('dialogue.end', board.id)], [turn('H')]),
    event('save', [heard('save.saved', lamp.id)], [turn('I')]),
  ]
  const g = load(d)
  let slot = null
  g.checkpoints.connect({
    slots: 1,
    read: () => slot,
    write: (_, data) => {
      slot = data
    },
  })
  assert.ok(g.world.interact(board.id))
  step(g, 90)
  assert.ok(!on(g, 'F'))
  tap(g)
  step(g, 2)
  assert.deepEqual(
    ['F', 'G', 'H'].map((c) => on(g, c)),
    [true, true, true],
  )
  assert.ok(g.world.interact(lamp.id))
  tap(g)
  assert.equal(g.checkpoints.inspect(0).state, 'ready')
  tap(g)
  step(g, 2)
  assert.ok(on(g, 'I'))
  const next = load(d)
  assert.ok(next.restore(JSON.parse(slot)))
  step(next, 5)
  assert.deepEqual(
    ['F', 'G', 'H', 'I'].map((c) => on(next, c)),
    [true, true, true, false],
  )
  assert.deepEqual(g.diagnostics.issues, [])
  assert.deepEqual(next.diagnostics.issues, [])
  g.dispose()
  next.dispose()
})

test('在实际追击、接触、战斗、结局对白中保留瞬时事件，结束后再触发下一组动作', async () => {
  const { ok, act, defend, spare, turn: round } = await import('./one-act.mjs')
  const d = script()
  d.map.behavior = 'chase'
  d.map.rover = { x: 390, y: 334 }
  d.map.turn = { x: 240, y: 334 }
  d.logic = [
    event('saw', [heard('pursuit.notice', 'stray')], [turn('I')]),
    event('ran', [heard('pursuit.contact', 'stray')], [turn('J')]),
    event('won', [heard('battle.won', '$hero')], [turn('K')]),
    event('wrong', [heard('battle.won', 'stray')], [turn('L')]),
  ]
  const g = load(d)
  for (let i = 0; i < 240 && !g.battle; i++) step(g)
  assert.ok(on(g, 'I'))
  assert.ok(g.battle?.story)
  assert.ok(!on(g, 'K'))
  round(g, act(0), defend)
  round(g, act(1), spare)
  assert.equal(g.battle.stage, 'won')
  for (let i = 0; i < 10 && (g.battle || g.world.dialogue); i++) g.step(1 / 60, off, ok)
  step(g, 2)
  assert.deepEqual(
    ['I', 'J', 'K', 'L'].map((c) => on(g, c)),
    [true, true, true, false],
  )
  assert.deepEqual(g.diagnostics.issues, [])
  g.dispose()
})

test('两份真实步行图集都带有 step 标记，按角色判定。原地静止、读取旧画面和转身不额外响铃', async () => {
  const { reed, kit } = await import('../src/maker/art/market/walk.ts')
  const d = script()
  const bind = (source) => ({ source, walkCycle: 48, runCycle: 64 })
  d.art = {
    format: 'ultra.art/1',
    sources: [
      { id: 'reed', name: '芦', asset: reed() },
      { id: 'kit', name: '栗', asset: kit() },
    ],
    bindings: { 'walker/lan': bind('reed'), 'walker/ember': bind('kit') },
  }
  d.logic = [
    event('reed', [heard('cue.step', '$hero')], [turn('A', 'toggle')]),
    event('kit', [heard('cue.step', '$ally1')], [turn('B')]),
    event('separate', [heard('msg.step')], [turn('C')]),
  ]
  const g = load(d)
  const strikes = []
  g.scope.on('user:pier.stride', (e) => strikes.push([e.target, e.data.frame, e.data.count]))
  step(g, 2)
  assert.deepEqual(strikes, [])
  for (let i = 0; i < 12; i++) g.step(1 / 60, new Set(['right']), off)
  assert.deepEqual(
    strikes.filter(([a]) => a === '$hero'),
    [
      ['$hero', 0, 1],
      ['$hero', 4, 1],
    ],
  )
  assert.ok(!on(g, 'A') && !on(g, 'C'))
  g.step(1 / 60, new Set(['down']), off)
  assert.equal(strikes.filter(([a]) => a === '$hero').length, 2)
  for (let i = 0; i < 12; i++) g.step(1 / 60, new Set(['down', 'back']), off)
  assert.ok(on(g, 'B'))
  step(g)
  const at = strikes.length
  assert.ok(g.restore(g.save()))
  step(g, 15)
  assert.equal(strikes.length, at)
  assert.deepEqual(g.diagnostics.issues, [])
  g.dispose()
})
test('事件反应的帧标记即使没有预设输出也能组合条件。相同名字的自定义消息隔离', async () => {
  const { library } = await import('./art-helper.mjs')
  const { reviseSprite } = await import('../src/author/index.ts')
  const d = fresh()
  d.art = library()
  const source = d.art.sources[0]
  source.asset = reviseSprite(source.asset, {
    clips: {
      ...source.asset.clips,
      tag: {
        frames: [
          { value: source.asset.clips.idle.frames[0].value, duration: 0.05 },
          { value: source.asset.clips.idle.frames[0].value, duration: 0.2, cue: '开门' },
        ],
      },
    },
  })
  d.art.bindings = { 'npc/guide': { source: source.id, routes: [{ input: 'arrive', clip: 'tag' }] } }
  d.logic = [
    event('open', [heard('cue.开门', 'guide')], [turn('D')]),
    event('other', [heard('cue.开门', '$hero')], [turn('E')]),
    event('message', [heard('msg.开门')], [turn('F')]),
  ]
  const g = load(d)
  step(g, 2)
  assert.ok(!on(g, 'D'))
  step(g, 2)
  assert.ok(on(g, 'D') && !on(g, 'E') && !on(g, 'F'))
  assert.deepEqual(g.diagnostics.issues, [])
  g.dispose()
})

test('动作可按成功、受阻、拦截或改写失败发出不同消息，只在源房间的下一次采样处理', () => {
  for (const result of ['applied', 'blocked', 'cancelled', 'fault']) {
    const d = script()
    d.logic = [
      event('source', [{ type: 'always' }], [{ ...turn('A'), onDone: '收到', onFail: '拒绝' }]),
      event('yes', [heard('msg.收到', '$hero')], [turn('B')]),
      event('no', [heard('msg.拒绝')], [turn('C')]),
    ]
    const g = load(d)
    const received = []
    g.scope.on('user:pier.ordered', (e) => {
      if (e.data.rule === 'source') received.push(e.data.result)
    })
    g.scope.on('user:pier.order', (e) => {
      if (e.data.rule !== 'source') return
      if (result === 'blocked') e.data.action = { ...e.data.action, type: 'call', actor: 'guide' }
      if (result === 'fault') e.data.action.type = 'unknown'
      if (result === 'cancelled') e.cancel()
    })
    step(g)
    assert.equal(on(g, 'B') || on(g, 'C'), false)
    assert.deepEqual(received, [result])
    step(g)
    assert.equal(on(g, 'B'), result === 'applied')
    assert.equal(on(g, 'C'), result !== 'applied')
    g.dispose()
  }
})
test('结果消息继承对象来源，可被单独改写且不改原动作。空名与脚本片段无法导入', () => {
  const d = script()
  d.logic = [event('first', [{ type: 'always' }], [{ ...send('go', '$ally1'), onDone: '好了' }])]
  const g = load(d)
  const seen = []
  g.scope.on('user:pier.message', (e) => seen.push([e.target, e.data]))
  g.scope.on('user:pier.order', (e) => {
    e.data.action.onDone = '替代'
  })
  step(g)
  assert.deepEqual(seen, [
    ['$ally1', 'go'],
    ['$ally1', '替代'],
  ])
  assert.equal(d.logic[0].actions[0].onDone, '好了')
  for (const invalid of ['', 'go()', '<a>', 'a'.repeat(33), null, []]) {
    d.logic[0].actions[0].onFail = invalid
    assert.throws(() => readDraft(d), /onFail/)
  }
})
