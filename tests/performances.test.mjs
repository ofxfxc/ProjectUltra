import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/engine/index.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { newPiece } from '../src/maker/project/pieces.ts'
import { wire, send } from '../src/maker/project/signals.ts'
import { enlist } from '../src/maker/casting.ts'
import { fresh } from '../src/maker/defaults.ts'
import { readDraft } from '../src/maker/project/draft.ts'
import { reviseSprite } from '../src/author/index.ts'
import { library } from './art-helper.mjs'

const off = new Set(),
  ok = new Set(['ok'])
const guide = 'npc/guide',
  foe = 'enemy/enemy-0'
const route = (input, ...signals) => ({
  input,
  clip: 'wave',
  outputs: signals.map((signal) => ({ cue: 'drop', signal })),
})
const bind = (...routes) => ({ source: 'art-1', routes })
function project(bindings, options, setup) {
  const d = fresh()
  const art = library(),
    old = art.sources[0].asset
  const value = old.clips.idle.frames[0].value
  art.sources[0].asset = reviseSprite(old, {
    clips: {
      ...old.clips,
      wave: {
        frames: [
          { value, duration: 0.04 },
          { value, duration: 0.1, cue: 'drop' },
        ],
        repeat: 'loop',
      },
    },
  })
  art.bindings = bindings
  d.art = art
  for (const wave of d.waves) {
    wave.columns.fill('........')
    wave.beat = 300
  }
  d.pieces = [{ ...newPiece('prop-gift', { x: 494, y: 334 }, 'take'), show: 'on', watch: 'B' }]
  setup?.(d)
  return makeGame(readDraft(d), options)
}
function tick(g, n = 5) {
  for (let i = 0; i < n; i++) g.step(1 / 60, off, off)
}
test('首次入场动画打开开关，开关启动下一位演员，再出现可领取的物件。读档不重复发标记', () => {
  const p = project({
    [guide]: bind(route('arrive', 'switch/A/on', 'sound/door')),
    'walker/lan': bind(route('switch/A/on', 'switch/B/toggle')),
  })
  const g = new Game(p),
    events = []
  g.events.on('user:pier.output', (e) => events.push([e.target, e.data.signal]))
  tick(g, 2)
  assert.ok(!g.world.has(wire('A')))
  tick(g, 1)
  assert.ok(g.world.has(wire('A')))
  assert.ok(!g.world.has(wire('B')))
  tick(g)
  assert.ok(g.world.npcs.some((x) => x.id === 'prop-gift'))
  assert.deepEqual(events, [
    [guide, 'switch/A/on'],
    [guide, 'sound/door'],
    ['walker/lan', 'switch/B/toggle'],
  ])
  send(g.world, 'A', 'on')
  tick(g, 30)
  assert.equal(events.length, 3)
  assert.ok(g.restore(g.save()))
  tick(g, 32)
  assert.equal(events.length, 3)
  assert.deepEqual(g.diagnostics.issues, [])
  g.dispose()
})
test('受信插件可拦截与转发，未识别输出不会执行。地图交互仅触发相应的角色', () => {
  const p = project({
    [guide]: bind(route('interact', 'other', 'switch/B/on'), route('jumpNow', 'switch/C/on')),
    'walker/lan': bind(route('interact', 'switch/H/on'), route('jumpNow', 'switch/G/on')),
  })
  const g = new Game(p)
  const effects = []
  g.events.on('user:pier.output', (e) => {
    effects.push(e.data.signal)
    if (e.data.signal === 'switch/B/on') e.cancel()
  })
  assert.ok(g.world.interact('guide'))
  tick(g, 14)
  assert.deepEqual(effects, ['other', 'switch/B/on'])
  assert.equal(g.world.has(wire('B')), false)
  g.events.emit('user:pier.input', { input: 'jumpNow' }, guide)
  tick(g)
  assert.equal(g.world.has(wire('C')), true)
  assert.equal(g.world.has(wire('G')), false)
  assert.deepEqual(g.diagnostics.issues, [])
  g.dispose()
})
const defend = { kind: 'defend', target: 0 }
function turn(b, command) {
  b.submit(command)
  b.submit(defend)
  for (let i = 0; i < 300 && !b.finished && b.stage !== 'command'; i++) b.step(0.04, off, ok)
}
test('试战与撤退不把关键帧影响写回场景，剧情胜利后提交，地图的响应可以再触发其他对象', () => {
  const p = project({
    [foe]: bind(route('start', 'switch/B/on')),
    [guide]: bind(route('win', 'switch/C/toggle')),
  })
  for (const reason of ['practice', 'leave', 'won']) {
    const g = new Game(p)
    let battle
    if (reason === 'practice') battle = g.encounter('dusk')
    else {
      g.world.interact('guide')
      for (let i = 0; i < 8 && !g.battle; i++) g.step(1 / 60, off, ok)
      battle = g.battle
    }
    tick(battle)
    assert.equal(battle.combat.agents[0].memory.get(wire('B')), true)
    assert.ok(!g.world.has(wire('B')))
    if (reason === 'practice') battle.dispose()
    else {
      if (reason === 'leave') assert.ok(battle.leave({ id: 'go' }))
      else {
        turn(battle, { kind: 'act', index: 0, target: 0 })
        turn(battle, { kind: 'act', index: 1, target: 0 })
        turn(battle, { kind: 'spare', target: 0 })
        assert.equal(battle.stage, 'won')
      }
      g.step(0.01, off, ok)
    }
    tick(g)
    assert.equal(g.world.has(wire('B')), reason === 'won')
    assert.equal(g.world.has(wire('C')), reason === 'won')
    assert.deepEqual(g.diagnostics.issues, [])
    g.dispose()
  }
})
test('选择攻击对象先触发选敌动作。查看目标本身不扣血也不执行攻击', () => {
  const g = new Game(
    project({ [foe]: bind(route('targetAttack', 'switch/E/toggle'), route('attack', 'switch/G/on')) }),
  )
  const b = g.encounter('dusk'),
    a = b.combat.agents[0]
  b.step(0.01, off, ok)
  assert.equal(b.stage, 'target')
  tick(b, 16)
  assert.equal(a.memory.get(wire('E')), true)
  assert.equal(a.memory.get(wire('G')), false)
  assert.equal(b.combat.enemies[0].hp, b.combat.enemies[0].maxHp)
  assert.deepEqual(g.diagnostics.issues, [])
  g.dispose()
})
test('退出选敌时可中断尚未到达标记的演出，已经触发的音效和开关不会被回滚或补发', () => {
  const p = project({
    [foe]: bind({ ...route('targetAttack', 'switch/E/toggle'), until: 'targetExit' }),
  })
  const g = new Game(p),
    b = g.encounter('dusk')
  const back = new Set(['back'])
  const actor = b.combat.agents[0]
  b.step(0.01, off, ok)
  assert.equal(b.stage, 'target')
  b.step(0.01, off, back)
  assert.equal(b.stage, 'command')
  tick(b, 50)
  assert.equal(actor.memory.get(wire('E')), false)
  b.step(0.01, off, ok)
  tick(b, 6)
  b.step(0.01, off, back)
  tick(b, 50)
  assert.equal(actor.memory.get(wire('E')), true)
  assert.deepEqual(g.diagnostics.issues, [])
  g.dispose()
})

test('隔离试听跳过入场演出，保留交谈本身的动作和定向交互', () => {
  const g = new Game(
    project(
      {
        [guide]: bind(route('arrive', 'switch/A/on'), route('interact', 'switch/C/on')),
      },
      { arrival: false },
    ),
  )
  tick(g)
  assert.ok(g.world.travel('pier'))
  tick(g)
  assert.ok(g.world.interact('guide'))
  tick(g)
  assert.equal(g.world.has(wire('A')), false)
  assert.equal(g.world.has(wire('C')), true)
  assert.deepEqual(g.diagnostics.issues, [])
  g.dispose()
})

test('移动攻击目标时旧对象不再响应。触发标记来自当前目标，不同位置的信号互不串线', () => {
  const other = 'enemy/enemy-1'
  const p = project({}, undefined, (d) => {
    enlist(d)
    d.art.bindings = {
      [foe]: bind({ ...route('targetAttack', 'left'), until: 'targetExit' }),
      [other]: bind({ ...route('targetAttack', 'right'), until: 'targetExit' }),
      'card/lan': bind({ ...route('targetAttack', 'card'), until: 'targetExit' }),
    }
  })
  const g = new Game(p)
  const b = g.encounter('dusk')
  const signals = []
  b.events.on('user:pier.output', (e) => signals.push(e.target + '/' + e.data.signal))
  b.step(0.01, off, ok)
  assert.equal(b.stage, 'target')
  b.step(0.01, off, new Set(['down']))
  tick(b, 10)
  assert.deepEqual(signals.sort(), ['card/lan/card', other + '/right'].sort())
  b.step(0.01, off, new Set(['up']))
  tick(b, 10)
  assert.ok(signals.includes(foe + '/left'))
  assert.deepEqual(g.diagnostics.issues, [])
  g.dispose()
})
test('同伴离场和实际发射分别交给幸存者，同拍多发只有一个标记', () => {
  const other = 'enemy/enemy-1'
  const p = project({}, undefined, (d) => {
    enlist(d)
    d.art.bindings = {
      [foe]: bind(route('mateSpared', 'gone'), route('volley', 'left')),
      [other]: bind(route('mateSpared', 'sigh'), route('volley', 'right')),
    }
    for (const wave of d.waves) wave.columns[0] = 'oo....oo'
  })
  const g = new Game(p),
    b = g.encounter('dusk')
  const signals = []
  b.events.on('user:pier.output', (e) => signals.push(e.data.signal))
  for (const index of [0, 1]) turn(b, { kind: 'act', target: 0, index })
  turn(b, { kind: 'spare', target: 0 })
  assert.deepEqual(signals, ['left', 'right', 'left', 'right', 'sigh', 'right'])
  assert.deepEqual(g.diagnostics.issues, [])
  g.dispose()
})

test('同一记真实伤害分成本人、同伴与对手的不同动作，队员头像和立绘可以分别响应', () => {
  const p = project({
    'party/lan': bind(route('self/wound', 'wince'), route('ally/wound', 'look')),
    'card/lan': bind(route('self/wound', 'pain')),
    'party/ember': bind(route('self/wound', 'wince'), route('ally/wound', 'look')),
    [foe]: bind(route('opponent/wound', 'laugh')),
  })
  const g = new Game(p)
  const b = g.encounter('dusk')
  const observed = []
  g.events.on('user:pier.output', ({ target, data }) => observed.push([target, data.signal]))
  assert.equal(b.combat.pressure(0, 4), 4)
  tick(b, 4)
  assert.deepEqual(
    observed.sort(),
    [
      ['party/lan', 'wince'],
      ['card/lan', 'pain'],
      ['party/ember', 'look'],
      [foe, 'laugh'],
    ].sort(),
  )
  observed.length = 0
  assert.equal(b.combat.pressure(1, 4), 4)
  tick(b, 4)
  assert.deepEqual(
    observed.sort(),
    [
      ['party/ember', 'wince'],
      ['party/lan', 'look'],
      [foe, 'laugh'],
    ].sort(),
  )
  assert.deepEqual(g.diagnostics.issues, [])
  g.dispose()
})
