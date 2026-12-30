import test from 'node:test'
import assert from 'node:assert/strict'
import { Arena, Encounter } from '../src/engine/index.ts'
const keys = new Set()
const base = { duration: 0.1, box: { left: 0, top: 0, right: 100, bottom: 100 } }
const shot = { x: 50, y: 50, dx: 0, dy: 0 }
const dt = 1 / 120

test('发射拦截没有副作用，被放行的实例从出生到移除保持身份和来源', () => {
  const a = new Arena(base),
    seen = []
  a.scope.on('bullet:before', (e) => {
    if (e.target === 1) e.cancel()
    else e.data.shot.damage = 10
  })
  let original
  a.scope.on('bullet:spawn', (e) => {
    original = e.target
    assert.equal(e.target, e.data.bullet)
  })
  a.scope.on(
    'bullet:overlap',
    (e) => {
      seen.push([a.source, e.data.distanceSquared])
      e.cancel('veil')
    },
    { once: true },
  )
  a.scope.on('bullet:contact', (e) => seen.push([e.data.bullet.id, e.data.contact.kind]))
  a.scope.on('bullet:remove', (e) => seen.push([e.data.bullet.id, e.data.reason]))
  a.within({ source: 1 }, () => {
    const b = a.emit(shot)
    assert.ok(!b.alive)
    assert.equal(b.id, 0)
  })
  assert.equal(original, undefined)
  a.within({ source: 2 }, () => assert.equal(a.emit(shot), original))
  assert.equal(shot.damage, undefined)
  assert.equal(a.emitted, 1)
  assert.equal(a.update(dt, keys).damage, 0)
  assert.equal(a.update(dt, keys).damage, 10)
  assert.deepEqual(seen, [
    [2, 0],
    [1, 'hit'],
    [1, 'consumed'],
  ])
  assert.equal(a.source, undefined)
  assert.deepEqual(a.events.diagnostics.issues, [])
})
test('分裂弹和消亡时的弹体在下一步入场，继承来源和目标', () => {
  const a = new Arena(base)
  const spawn = () => a.emit({ ...shot, x: 10 })
  a.within({ source: 3, target: 1 }, spawn)
  a.scope.on(
    'bullet:tick',
    (e) => {
      spawn()
      e.data.bullet.alive = false
    },
    { once: true },
  )
  a.scope.on('bullet:remove', spawn, { once: true })
  a.update(dt, keys)
  assert.deepEqual(
    a.bullets.map((b) => [b.id, b.source, b.target, b.age]),
    [
      [2, 3, 1, 0],
      [3, 3, 1, 0],
    ],
  )
  a.update(dt, keys)
  assert.equal(a.bullets[0].age, dt)
})
test('单独模拟按物理步推进事件时钟，可以临时拦截换心和战斗框变形', () => {
  const a = new Arena(base),
    life = a.scope.fork()
  let calls = 0
  life.on('arena:step', () => calls++)
  life.on('arena:reshape', (e) => e.cancel())
  life.on('arena:mode', (e) => {
    e.data.mode = 'shot'
  })
  a.setMode('dash')
  assert.equal(a.mode, 'shot')
  a.reshape({ right: 85 })
  assert.equal(a.box.right, 100)
  life.after(dt * 3, () => life.dispose())
  a.update(5 * dt, keys)
  assert.equal(calls, 2)
  assert.equal(a.events.listening('arena:step'), false)
  a.reshape({ right: 85 })
  assert.equal(a.box.right, 85)
  a.setMode('dash')
  assert.equal(a.mode, 'dash')
})
test('正式运行隔离坏弹体和攻击脚本，严格校验保留原始报错', () => {
  const pattern = () => {
    throw Error('bad pattern')
  }
  const a = new Arena({ ...base, pattern, faults: 'isolate' })
  const gone = []
  a.scope.on('bullet:remove', (e) => gone.push(e.data.reason))
  a.emit({
    ...shot,
    kind: 'tick',
    tick: (b) => {
      b.dx = NaN
    },
  })
  a.emit({
    ...shot,
    kind: 'impact',
    onEvent() {
      throw Error('bad sound')
    },
  })
  a.emit({ ...shot, x: 10, lifetime: dt })
  a.emit({ ...shot, x: 290 })
  assert.equal(a.update(dt * 4, keys).damage, 1)
  assert.deepEqual(gone, ['fault', 'consumed', 'expired', 'outside'])
  assert.deepEqual(
    a.events.diagnostics.issues.map((e) => e.site),
    ['pattern', 'tick/tick', 'contact/impact'],
  )
  assert.throws(() => new Arena({ ...base, pattern }).update(dt, keys), /bad pattern/)
})
test('多个敌人中一个波次工厂失败、一个发射脚本崩溃，第三个仍能完成并自动释放波次监听', () => {
  const calls = [],
    foe = { name: 'Ada', hp: 100, acts: [] }
  const b = new Encounter(
    {
      enemies: [foe, foe, foe],
      rules: { transition: {} },
      waves: [
        () => {
          calls.push(0)
          throw Error('factory')
        },
        () => {
          calls.push(1)
          return {
            ...base,
            pattern() {
              throw Error('attack')
            },
          }
        },
        () => {
          calls.push(2)
          return {
            ...base,
            pattern(a) {
              if (!a.time) a.emit({ ...shot, x: 5 })
            },
          }
        },
      ],
    },
    [{ name: 'Me', hp: 100, attack: 1, skills: [] }],
  )
  b.choose(5)
  b.step(0, keys, new Set(['ok']))
  const scope = b.arena.scope
  let n = 0
  scope.on('arena:step', () => n++)
  b.step(0.11, keys, keys)
  assert.deepEqual(calls, [0, 1, 2])
  assert.equal(n, 12)
  assert.equal(b.lastWave.emitted, 1)
  assert.equal(scope.disposed, true)
  assert.equal(b.events.listening('arena:step'), false)
  assert.deepEqual(
    b.events.diagnostics.issues.map((e) => e.message),
    ['factory', 'attack'],
  )
})

test('组合变形与重力指令能确认内核是否接受，销毁后的场地不再变形', () => {
  const a = new Arena(base)
  const life = a.scope.fork()
  for (const signal of ['arena:reshape', 'arena:mode', 'arena:morph']) life.on(signal, (e) => e.cancel())
  const change = () => [a.reshape({ right: 120 }), a.setMode('gravity'), a.morph()]
  assert.deepEqual(change(), [false, false, false])
  assert.equal(a.mode, 'free')
  assert.equal(a.box.right, 100)
  life.dispose()
  assert.deepEqual(change(), [true, true, true])
  assert.equal(a.mode, 'gravity')
  assert.equal(a.box.right, 120)
  a.scope.dispose()
  assert.deepEqual(change(), [false, false, false])
  const nested = new Arena(base)
  nested.scope.on('arena:mode', () => nested.scope.dispose())
  assert.equal(nested.setMode('gravity'), false)
  assert.equal(nested.mode, 'free')
})
