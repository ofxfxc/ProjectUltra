import test from 'node:test'
import assert from 'node:assert/strict'
import { Particles, Game, advanceTime, EventScope, EventBus } from '../src/engine/index.ts'
import { layers, drawParticles } from '../src/player/index.ts'
import { project } from '../src/example/project.ts'

const seed = { x: 5, y: 4, dx: 20, dy: 10, ax: 4, ay: -10, lifetime: 1 }
const tick = (scope, dt, phase = 'world') => advanceTime(scope.events, dt, phase)
const owner = () => new EventScope(new EventBus(), 'rain')
test('同一场景的粒子使用独立随机流，按游戏状态选择暂停，积分与分帧无关', () => {
  const a = owner(),
    b = owner()
  const create = (scope) => {
    const p = new Particles(scope, {
      name: 'spark',
      seed: 82,
      capacity: 10,
      active: (phase) => phase === 'world',
    })
    p.burst(4, (i, r) => ({ ...seed, dx: Math.round(r.roll() * 8), data: i }))
    return p
  }
  const one = create(a),
    two = create(b)
  tick(a, 0.5)
  tick(a, 1, 'dialogue')
  tick(b, 0.25)
  tick(b, 0.25)
  assert.equal(a.events.dice.state, 1)
  assert.deepEqual(one.items, two.items)
  assert.equal(one.items[0].y, 7.75)
  one.drain()
  assert.equal(one.emit(seed), undefined)
  tick(a, 0.5)
  assert.equal(a.size, 0)
  assert.equal(one.scope.disposed, true)
  b.dispose()
  assert.equal(two.items.length, 0)
})
test('能拦截出生、修改属性并在消失时分裂。下一步才更新分裂产物，预算不会无限增长', () => {
  const life = owner(),
    events = life.events,
    p = new Particles(life, { capacity: 3 })
  const signals = []
  life.on(
    'particle:before',
    (e) => {
      if (e.data.seed.kind === 'blocked') e.cancel()
    },
    { target: 'rain' },
  )
  life.on('particle:born', (e) => signals.push('born ' + e.target.id))
  life.on('particle:tick', (e) => {
    e.data.particle.color = 'pink'
  })
  life.on('particle:end', (e) => {
    signals.push(e.data.reason + ' ' + e.target.id)
    p.emit(seed)
  })
  assert.equal(p.emit({ ...seed, kind: 'blocked' }), undefined)
  const first = p.emit(seed)
  tick(life, 1.1)
  assert.equal(first.alive, false)
  assert.equal(first.color, 'pink')
  assert.equal(p.items[0].age, 0)
  assert.deepEqual(signals, ['born 1', 'expired 1', 'born 2'])
  assert.equal(
    p.burst(3000, () => seed),
    2,
  )
  assert.equal(p.dropped, 2998)
  assert.equal(events.diagnostics.issues.length, 0)
})
test('单粒子故障隔离、绘制层可覆盖同组中的某一个，重复绘制不更新模拟', () => {
  const life = owner(),
    p = new Particles(life, {
      update(q) {
        if (q.id === 1) q.x = Infinity
      },
    })
  p.burst(3, () => seed)
  tick(life, 0.1)
  assert.equal(life.diagnostics.issues.at(-1).code, 'particle')
  assert.deepEqual(
    p.items.map((q) => q.id),
    [2, 3],
  )
  let count = 0
  const c = {
    save() {},
    restore() {},
    globalAlpha: 1,
    fillRect() {
      count++
    },
  }
  layers.particle.wrap(life, ({ particle }, next) => {
    if (particle.id === 3) next()
  })
  drawParticles(c, p)
  drawParticles(c, p)
  assert.equal(count, 2)
  assert.equal(p.items[0].age, 0.1)
})
test('回到检查点清除旧的粒子，不泄漏定时器，结束中的粒子场随即注销', () => {
  const g = new Game(project)
  const p = new Particles(g.scope),
    other = new Particles(g.scope)
  p.emit(seed)
  other.emit(seed)
  other.drain()
  assert.ok(g.restore(g.save()))
  assert.equal(p.items.length, 0)
  assert.equal(p.scope.disposed, false)
  assert.equal(other.scope.disposed, true)
  p.dispose()
  g.dispose()
  assert.equal(g.events.listening('simulation:step'), false)
})
