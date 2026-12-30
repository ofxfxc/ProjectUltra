import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, Memory, copyValue, pluginAPI } from '../src/engine/index.ts'
import { validateProject } from '../src/author/index.ts'
import { project } from '../src/example/project.ts'

const free = new Set(),
  ok = new Set(['ok'])
const key = (game) => game.step(1 / 60, free, ok)
const plugin = (id, setup, requires = []) => ({ id, api: pluginAPI, requires, setup })
const snap = (game) => JSON.parse(JSON.stringify(game.save()))

test('乱序插件按依赖安装。服务和作用域按逆序释放，多实例互不污染', () => {
  const log = []
  const counter = plugin('counter', (api) => {
    const state = { n: 0 }
    api.provide('count', state)
    api.on('user:up', () => state.n++)
    log.push('counter')
    return () => log.push('-counter')
  })
  const dependent = plugin(
    'fx',
    (api) => {
      const state = api.use('count')
      log.push('fx')
      api.every(0.5, () => state.n++)
      return () => log.push('-fx')
    },
    ['counter'],
  )
  const a = new Game({ ...project, plugins: [dependent, counter] }),
    b = new Game({ ...project, plugins: [counter] })
  assert.deepEqual(log, ['counter', 'fx', 'counter'])
  const entry = a.plugins.service('count')
  assert.notEqual(entry, b.plugins.service('count'))
  a.events.emit('user:up', null)
  a.step(1, free, free)
  assert.equal(entry.n, 3)
  assert.equal(a.plugins.uninstall('counter'), false)
  assert.equal(a.plugins.uninstall('counter', true), true)
  assert.deepEqual(log.slice(-2), ['-fx', '-counter'])
  assert.equal(a.plugins.service('count'), undefined)
  assert.equal(a.events.clock.pending, 0)
  a.events.emit('user:up', null)
  assert.equal(entry.n, 3)
  assert.equal(b.plugins.service('count').n, 0)
  b.dispose()
  b.dispose()
  assert.equal(b.scope.size, 0)
  assert.equal(log.length, 6)
})

test('重复、依赖缺失、循环、不兼容和安装失败有归因。注册到一半的状态会回收', () => {
  const bad = plugin('bad', (api) => {
    api.on('user:bad', () => {})
    api.after(1, () => {})
    api.memory.set('leak', true)
    api.provide('oops', 1)
    throw Error('bad content')
  })
  const g = new Game(project)
  const good = plugin('good', () => {})
  assert.deepEqual(
    g.plugins.install(
      plugin('left', () => {}, ['right']),
      plugin('right', () => {}, ['left']),
      bad,
      plugin('missing', () => {}, ['unknown']),
      good,
      good,
      { ...good, id: 'too-new', api: 999 },
    ),
    ['good'],
  )
  assert.ok(!g.events.wants('user:bad'))
  assert.equal(g.events.clock.pending, 0)
  assert.equal(g.plugins.service('oops'), undefined)
  assert.ok(g.memory.empty)
  const codes = new Set(g.diagnostics.issues.map((x) => x.code))
  for (const code of [
    'plugin-api',
    'plugin-duplicate',
    'plugin-setup',
    'plugin-cycle',
    'plugin-dependency',
  ])
    assert.ok(codes.has(code))
  assert.ok(
    validateProject({ ...project, plugins: [bad] }, { seconds: 0 }).issues.some((i) =>
      i.includes('bad content'),
    ),
  )
})

test('脚本数据按值隔离，拒绝不完整 JSON。加载失败不会部分更新', () => {
  const memory = new Memory()
  const space = memory.space('night')
  const original = { tags: ['cold'], n: 2 }
  space.set('A', original)
  space.set('__proto__', JSON.parse('{"__proto__":1}'))
  original.tags.push('melt')
  const v = space.get('A')
  v.n = 5
  assert.deepEqual(space.get('A'), { tags: ['cold'], n: 2 })
  const fork = memory.fork()
  fork.space('night').delete('A')
  assert.ok(space.has('A'))
  const before = memory.save()
  const circle = {}
  circle.a = circle
  for (const value of [
    undefined,
    Infinity,
    NaN,
    () => {},
    new Uint8Array(),
    new Date(),
    Array(2),
    circle,
    {
      get foo() {
        throw Error('getter')
      },
    },
  ]) {
    assert.throws(() => copyValue(value), /数据|数组|访问器/)
    assert.throws(() => memory.load({ x: { ok: 4 }, y: { no: value } }))
    assert.deepEqual(memory.save(), before)
  }
  memory.replace(fork)
  assert.equal(space.has('A'), false)
  memory.load(JSON.parse(JSON.stringify(before)))
  assert.deepEqual(memory.save(), before)
  assert.equal(space.get('__proto__').__proto__, 1)
  assert.equal({}.n, undefined)
})

test('独立试战、剧情检查点、读档和胜利各有准确的记忆与随机数边界', () => {
  const rolls = [],
    starts = [],
    releases = []
  const ledger = plugin('ledger', (api) => {
    const memory = api.memory
    api.on('battle:start', ({ data: { battle } }) => {
      starts.push(battle.id)
      const scope = api.fork(battle.scope)
      scope.after(99, () => {
        throw Error('orphan')
      })
      scope.own(() => releases.push(battle.id))
      battle.memory.space('ledger').set('heard', true)
      if (battle.story) {
        assert.equal(api.game.battle, battle)
        memory.set('count', (memory.get('count') ?? 0) + 1)
        rolls.push(api.events.dice.roll())
      }
    })
    api.on('battle:result', ({ data: { result } }) => memory.set('result', result))
  })
  const g = new Game({ ...project, plugins: [ledger], seed: 19 })
  const trial = g.encounter('moth')
  assert.ok(trial.memory.space('ledger').has('heard'))
  trial.dispose()
  assert.ok(g.memory.empty)
  const space = g.memory.space('ledger')
  space.set('count', 2)
  g.events.dice.roll()
  key(g)
  key(g)
  const checkpoint = snap(g)
  assert.equal(checkpoint.memory.ledger.count, 2)
  assert.equal(g.battle.memory.space('ledger').get('count'), 3)
  assert.ok(!g.restore({ ...checkpoint, memory: { ledger: { invalid: NaN } } }))
  assert.deepEqual(
    g.diagnostics.issues.map((i) => [i.code, i.site]),
    [['restore', 'memory']],
  )
  g.diagnostics.clear()
  assert.deepEqual(snap(g), checkpoint)
  assert.ok(g.restore(checkpoint))
  assert.equal(rolls[0], rolls[1])
  assert.equal(g.events.clock.pending, 1)
  const b = g.battle
  for (const name of ['行动', '棱镜蝶', '模仿振翅', '行动', '棱镜蝶', '模仿振翅', '饶恕', '棱镜蝶']) {
    const i = b.options.findIndex((o) => o.text === name)
    assert.ok(i >= 0)
    b.choose(i)
  }
  key(g)
  assert.equal(key(g), 'won')
  assert.equal(space.get('count'), 3)
  assert.equal(space.get('result'), 'won')
  assert.equal(g.events.clock.pending, 0)
  assert.deepEqual(starts, ['moth', 'moth', 'moth'])
  assert.deepEqual(releases, starts)
  assert.equal(g.diagnostics.issues.length, 0)
})

test('战败重试重放同一随机序列，战斗局部状态与监听随战败撤销', () => {
  const rolls = []
  const count = plugin('risk', (api) => {
    api.on('battle:start', ({ data: { battle } }) => {
      api.memory.set('out', true)
      rolls.push(api.events.dice.roll())
      api.fork(battle.scope).on('user:alarm', () => {})
    })
  })
  const g = new Game({
    ...project,
    plugins: [count],
    heroes: [{ ...project.heroes[0], hp: 1, maxHp: 90 }],
    encounters: {
      ...project.encounters,
      moth: {
        ...project.encounters.moth,
        rules: { transition: {} },
        waves: [
          () => ({
            box: { left: 0, right: 100, top: 0, bottom: 100 },
            duration: 1,
            pattern(a) {
              if (a.time === 0) a.emit({ x: 50, y: 50, dx: 0, dy: 0, damage: 300 })
            },
          }),
        ],
      },
    },
  })
  g.timers.set({ id: 'baseline', event: 'user:world', after: 10 })
  key(g)
  key(g)
  const checkpoint = snap(g)
  const lose = () => {
    g.timers.cancel('baseline')
    g.timers.set({ id: 'transient', event: 'user:battle', after: 2 })
    g.battle.choose(5)
    key(g)
    g.step(0.02, free, free)
    assert.equal(g.battle.stage, 'lost')
  }
  lose()
  assert.ok(g.retry())
  assert.deepEqual(g.timers.save(), checkpoint.timers)
  assert.equal(rolls[0], rolls[1])
  assert.deepEqual(snap(g), checkpoint)
  lose()
  assert.equal(key(g), 'lost')
  assert.deepEqual(g.timers.save(), checkpoint.timers)
  assert.ok(g.memory.empty)
  assert.ok(!g.events.wants('user:alarm'))
  assert.equal(g.events.dice.state, 1)
})

test('场景绑定覆盖首次激活、运行中接管、跨图、读档和插件退出；故障房间不影响下一次入场', () => {
  const visits = []
  function make(id) {
    return plugin(id, (api) => {
      api.forRooms(({ reason, room }, scope) => {
        visits.push(id + '+' + reason + '/' + room.id)
        scope.own(() => visits.push(id + '-'))
        if (room.id === 'bad') throw Error('broken background')
      })
    })
  }
  const rooms = ['open', 'bad', 'end'].map((id) => ({ id, spawn: { x: 100, y: 80 } }))
  const g = new Game({ ...project, rooms, plugins: [make('a')] })
  assert.deepEqual(visits, ['a+start/open'])
  g.plugins.install(make('b'))
  const save = g.save()
  assert.equal(visits[1], 'b+attach/open')
  assert.ok(g.world.travel('bad'))
  assert.ok(g.world.travel('end'))
  assert.equal(g.diagnostics.issues.filter((x) => x.code === 'binding').length, 2)
  assert.ok(g.restore(save))
  assert.ok(g.plugins.uninstall('a'))
  g.dispose()
  for (const key of ['a', 'b']) {
    const seen = visits.filter((x) => x.startsWith(key))
    assert.deepEqual(
      seen.slice(1),
      ['-', '+travel/bad', '-', '+travel/end', '-', '+restore/open', '-'].map((s) => key + s),
    )
  }
})

test('热装到波次中，插件、敌人与弹幕任意一方结束都会释放绑定，新波次无重复注册', () => {
  const g = new Game(project)
  const b = g.encounter('relay')
  const turn = () => {
    for (let i = 0; i < 3; i++) b.submit({ kind: 'defend', target: 0 })
    for (let i = 0; i < 24 && b.stage !== 'wave'; i++) key(b)
    assert.equal(b.stage, 'wave')
  }
  turn()
  const enemy = new Set(),
    waves = []
  const ext = plugin('react', (api) => {
    api.forEnemies(({ agent, scope }) => {
      enemy.add(agent)
      scope.own(() => enemy.delete(agent))
    })
    api.forWaves(({ arena, scope }) => {
      waves.push({ arena, scope })
    })
  })
  assert.deepEqual(g.plugins.install(ext), ['react'])
  assert.equal(enemy.size, 2)
  assert.equal(waves.length, 1)
  assert.equal(waves[0].arena, b.arena)
  for (let i = 0; i < 150 && b.stage === 'wave'; i++) b.step(0.08, free, free)
  assert.ok(waves[0].scope.disposed)
  turn()
  assert.equal(waves.length, 2)
  assert.ok(!waves[1].scope.disposed)
  assert.ok(g.plugins.uninstall('react'))
  assert.ok(waves[1].scope.disposed)
  assert.ok(!b.waveScope.disposed)
  assert.equal(enemy.size, 0)
  assert.equal(b.scope.disposed, false)
  assert.deepEqual(g.diagnostics.issues, [])
  g.dispose()
})

test('安装中断会复原所有已运行的独立战斗草稿和事件随机流', () => {
  const g = new Game(project)
  const battles = [g.encounter('relay'), g.encounter('moth')]
  const seed = g.events.dice.state
  const bad = plugin('bad', (api) => {
    api.forBattles((b) => {
      b.memory.space('ext').set('pollution', true)
      b.events.dice.roll()
    })
    throw Error('incompatible')
  })
  assert.deepEqual(g.plugins.install(bad), [])
  assert.equal(g.events.dice.state, seed)
  for (const b of battles) assert.equal(b.memory.space('ext').has('pollution'), false)
  g.dispose()
})
test('按出手者绑定。中途加载时接到在场意图，多路合奏只绑定一次，选招取消和卸载自动清理', () => {
  const g = new Game(project)
  const b = g.encounter('relay')
  const turn = () => {
    for (let i = 0; i < 3; i++) b.submit({ kind: 'defend', target: 0 })
    for (let i = 0; i < 40 && b.stage !== 'wave' && b.stage !== 'command'; i++) key(b)
  }
  b.scope.on(
    'team:intents',
    (e) => {
      e.data.intents = [...e.data.intents, ...e.data.intents]
    },
    { once: true },
  )
  turn()
  assert.equal(b.stage, 'wave')
  assert.ok(b.moves.length > 0)
  const count = b.moves.length,
    live = [],
    gone = []
  const mod = plugin('turns', (api) => {
    api.forMoves((life) => {
      live.push(life)
      return () => gone.push(life)
    })
  })
  assert.deepEqual(g.plugins.install(mod), ['turns'])
  assert.equal(live.length, count)
  for (const active of live) {
    assert.ok(Object.isFrozen(active.intents))
    assert.ok(active.intents.length >= 2)
    assert.ok(active.intents.every((r) => Object.isFrozen(r) && r.source === active.agent.index))
    assert.equal(active.battle, b)
  }
  for (let i = 0; i < 150 && b.stage === 'wave'; i++) b.step(0.08, free, free)
  assert.equal(gone.length, 0)
  b.scope.on('team:intents', (e) => e.cancel(), { once: true })
  turn()
  assert.equal(b.moves.length, 0)
  assert.ok(live.every((row) => row.scope.disposed))
  assert.equal(gone.length, count)
  for (let i = 0; i < 120 && (b.stage === 'log' || b.stage === 'speech'); i++) key(b)
  assert.equal(b.stage, 'command')
  turn()
  assert.ok(live.length > count)
  assert.ok(g.plugins.uninstall('turns'))
  assert.equal(gone.length, live.length)
  assert.ok(b.moves.every((row) => !row.scope.disposed))
  b.dispose()
  assert.ok(b.moves.every((row) => row.scope.disposed))
  assert.deepEqual(g.diagnostics.issues, [])
  g.dispose()
})
