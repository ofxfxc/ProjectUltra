import test from 'node:test'
import assert from 'node:assert/strict'
import { Combat, Encounter } from '../src/engine/index.ts'

const off = new Set()
const hero = { name: 'M', hp: 200, attack: 100, skills: [] }
const foe = { name: 'Echo', id: 'echo', hp: 20, acts: [] }
const step = (b, dt = 0, ...keys) => b.step(dt, off, new Set(keys))
const safe = () => ({ duration: 0.1, box: { left: 0, right: 100, top: 0, bottom: 100 } })
const defend = (b) => {
  b.choose(5)
  assert.equal(b.stage, 'log')
  step(b, 0, 'ok')
}
const strike = (b, i = 0) => {
  b.choose(0)
  b.choose(i)
  step(b, b.timing.next.at, 'ok')
  assert.equal(b.stage, 'log')
  step(b, 0, 'ok')
}

test('未配置策略的同种敌人保留不同身份，各自从第零帧开始发射；离场后只剩在场者', () => {
  const log = []
  const wave = (_round, _combat, agent) => ({
    ...safe(),
    pattern(a) {
      if (a.time === 0) {
        log.push([agent.id, a.source, a.time, a.globalTime])
        a.emit({ x: 5, y: 5, dx: 0, dy: 0 })
      }
    },
  })
  const spec = { enemies: [foe, foe], waves: [wave], rules: { transition: {} } }
  const b = new Encounter(spec, [hero])
  defend(b)
  assert.deepEqual(
    b.intents.map((x) => x.source),
    [0, 1],
  )
  assert.equal(b.arena.duration, 0.35)
  step(b, 0.37)
  assert.deepEqual(log, [
    ['echo', 0, 0, 0],
    ['echo-1', 1, 0, 0.25],
  ])
  assert.equal(b.lastWave.emitted, 2)
  strike(b)
  assert.deepEqual(
    b.intents.map((x) => x.source),
    [1],
  )
  step(b, 0.2)
  assert.equal(b.lastWave.emitted, 1)
  assert.deepEqual(log.at(-1), ['echo-1', 1, 0, 0])
  const shared = new Encounter({ ...spec, wavePolicy: 'shared' }, [hero])
  defend(shared)
  assert.deepEqual(
    shared.intents.map((i) => i.source),
    [0],
  )
})

test('双方在场可合击。任意一方离场会撤销自己的临时效果，改变幸存者记忆、台词和下一次攻击', () => {
  const calls = [],
    heroine = {
      ...foe,
      id: 'north',
      setup({ scope }) {
        scope.on('user:echo', () => calls.push('north'))
        return () => {
          calls.push('leave')
        }
      },
    }
  const survivor = {
    ...foe,
    id: 'south',
    setup({ scope, agent }) {
      scope.on('enemy:leave', (e) => agent.memory.set('reply', e.data.reason), { target: 'north' })
      scope.on('user:echo', () => calls.push('south'))
    },
    brain({ agent, live }) {
      return live.length === 2
        ? { wave: 0 }
        : { wave: 2, lines: [{ text: agent.memory.get('reply') ?? 'nothing' }] }
    },
  }
  const b = new Encounter(
    {
      enemies: [heroine, survivor],
      waves: [safe, safe, safe],
      rules: { transition: {} },
      coordinate: ({ live, intents }) => (live.length === 2 ? [{ source: 0, wave: 1 }] : intents),
    },
    [hero],
  )
  b.events.emit('user:echo', null)
  defend(b)
  assert.deepEqual(
    b.intents.map((x) => x.wave),
    [1],
  )
  step(b, 0.15)
  strike(b)
  b.events.emit('user:echo', null)
  assert.deepEqual(calls, ['north', 'south', 'leave', 'south'])
  assert.ok(b.enemies[0].scope.disposed)
  assert.ok(!b.enemies[1].scope.disposed)
  assert.equal(b.speech.full, 'defeated')
  assert.deepEqual(
    b.intents.map((i) => [i.source, i.wave]),
    [[1, 2]],
  )
  b.dispose()
  assert.equal(b.events.listening('user:echo'), false)
})

test('权重、条件、冷却和随机流按实例独立。重开战斗不继承临时记忆', () => {
  const who = {
    ...foe,
    seed: 17,
    moves: [
      {
        id: 'combo',
        cooldown: 1,
        when: ({ live }) => live.length > 1,
        weight: ({ round }) => (round % 2 === 0 ? 1 : 0),
        intent: { wave: 1 },
      },
      { id: 'single', weight: ({ round }) => (round % 2 === 0 ? 0 : 1), intent: { wave: 0 } },
    ],
  }
  const spec = { enemies: [who, who], waves: [safe, safe], rules: { transition: {} } }
  const b = new Encounter(spec, [hero])
  const [a, c] = b.combat.agents
  a.memory.set('v', 4)
  assert.ok(!c.memory.has('v'))
  assert.equal(a.dice.roll(), c.dice.roll())
  for (const id of [1, 0, 1]) {
    defend(b)
    assert.deepEqual(
      b.intents.map((x) => x.wave),
      [id, id],
    )
    assert.equal(a.lastMove, id ? 'combo' : 'single')
    step(b, 0.11)
    assert.equal(a.cooldown('combo'), id ? 1 : 0)
  }
  assert.ok(!new Encounter(spec, [hero]).combat.agents[0].memory.has('v'))
  assert.throws(
    () => new Combat([hero], [{ ...foe, moves: [{ id: 'x', weight: -1, intent: {} }] }]),
    RangeError,
  )
})

test('事件改写目标、取消一次伤害，弹幕期间保留命中归属，波次结束恰好清理一次', () => {
  const log = []
  const make = () => ({
    ...safe(),
    invincibility: 0,
    pattern(a) {
      if (!a.time) for (let i = 0; i < 2; i++) a.emit({ x: 50, y: 50, dx: 0, dy: 0, damage: 14 })
    },
  })
  const b = new Encounter({ enemies: [foe], waves: [make], rules: { transition: {} } }, [hero, hero])
  b.events.on('enemy:intent', (e) => {
    e.data.intent.target = 1
  })
  b.events.on('wave:start', ({ data }) => {
    data.scope.on('wave:contact', (e) => log.push(e.data.agent.id))
    data.scope.on('battle:damage', (e) => e.cancel(), { once: true })
    data.scope.on('battle:damage', (e) => {
      e.data.damage = 4
    })
    data.scope.own(() => log.push('clean'))
  })
  b.events.diagnostics.trace()
  b.events.on('battle:hurt', (e) => log.push(e.data.index))
  b.choose(5)
  defend(b)
  const lifetime = b.waveScope
  step(b, 0.2)
  assert.ok(lifetime.disposed)
  assert.deepEqual(log, ['echo', 'echo', 1, 'clean'])
  const trace = b.events.diagnostics
  const hurt = trace.history().find((r) => r.type === 'battle:hurt')
  assert.deepEqual(
    trace.causes(hurt.id).map((r) => r.type),
    ['wave:contact', 'battle:damage', 'battle:hurt'],
  )
  assert.deepEqual(b.lastWave.damage, [0, 2])
  assert.equal(b.lastWave.bySource[0].hit, 2)
})

test('错误的敌方策略不影响同场的正常决策或下一轮，实例启动失败会回收已装载监听', () => {
  const b = new Encounter(
    {
      enemies: [
        {
          ...foe,
          setup({ scope }) {
            scope.on('user:x', () => {})
            throw Error('bad setup')
          },
          brain() {
            throw Error('choose')
          },
        },
        foe,
      ],
      waves: [safe],
    },
    [hero],
  )
  defend(b)
  assert.equal(b.events.listening('user:x'), false)
  assert.deepEqual(
    b.events.diagnostics.issues.map((x) => x.code),
    ['battle-setup', 'strategy'],
  )
  assert.deepEqual(
    b.intents.map((x) => x.source),
    [1],
  )
})

test('一个实例交出错误波次、对白或状态只剔除这个意图。队友仍正常出手，错误含实例 ID', () => {
  for (const broken of [
    { wave: 99 },
    { lines: true },
    { lines: [{ text: 'never', hold: NaN }] },
    { wave: 0, inflict: { id: 'invalid' } },
  ]) {
    const b = new Encounter(
      { enemies: [{ ...foe, brain: () => broken }, foe], waves: [safe], rules: { transition: {} } },
      [hero],
    )
    defend(b)
    assert.deepEqual(
      b.intents.map((row) => row.source),
      [1],
    )
    assert.equal(b.events.diagnostics.issues[0].owner, 'echo')
    assert.equal(b.events.diagnostics.issues[0].code, 'intent')
    step(b, 0.12)
    assert.equal(b.stage, 'command')
  }
})
test('非法编队与受击目标回退到独立行动、轮换受击，异步回调无法拖垮同场波次', async () => {
  const hit = () => ({
    ...safe(),
    pattern(a) {
      if (a.time === 0) a.emit({ x: 50, y: 50, dx: 0, dy: 0, damage: 10 })
    },
  })
  const faulty = () => ({
    ...safe(),
    async pattern() {
      throw Error('late')
    },
  })
  const b = new Encounter(
    {
      enemies: [foe, foe],
      waves: [faulty, hit],
      rules: { transition: {} },
      hitTarget() {
        throw Error('no victim')
      },
    },
    [hero],
  )
  b.events.on('team:intents', (e) => {
    e.data.intents = null
  })
  b.events.on('wave:contact', (e) => {
    e.data.contact = { kind: '?' }
  })
  defend(b)
  step(b, 0.12)
  await Promise.resolve()
  assert.equal(b.stage, 'command')
  assert.equal(b.lastWave.bySource[1].hit, 1)
  assert.equal(b.lastWave.damage[0], 5)
  assert.deepEqual(
    b.events.diagnostics.issues.map((d) => d.code),
    ['coordinate', 'arena', 'contact', 'hit-target'],
  )
})

test('在命中或伤害请求中撤离，不再结算队伍剩余目标和同一物理步里的子弹', () => {
  for (const key of ['battle:damage', 'wave:contact']) {
    const wave = () => ({
      ...safe(),
      invincibility: 0,
      pattern(a) {
        if (!a.time)
          for (let i = 0; i < 3; i++) a.emit({ x: 50, y: 50, dx: 0, dy: 0, damage: 16, target: 'all' })
      },
    })
    const b = new Encounter({ enemies: [foe], waves: [wave], rules: { transition: {} } }, [hero, hero])
    let calls = 0
    let complete = false
    b.events.on('wave:end', () => {
      complete = true
    })
    b.events.on(key, () => {
      calls++
      b.leave({ id: 'interrupt' })
    })
    b.choose(5)
    defend(b)
    step(b, 0.12)
    assert.equal(b.stage, 'escaped')
    assert.equal(calls, 1)
    assert.equal(complete, false)
    assert.deepEqual(
      b.combat.party.map((x) => x.hp),
      [hero.hp, hero.hp],
    )
  }
})
