/** @file 环境粒子的时钟、事件、重绘、故障隔离与作用域。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { EventScope, EventBus, advanceTime } from '../src/engine/index.ts'
import { layers } from '../src/player/index.ts'
import { WeatherField, weatherState, phenomena } from '../src/kit/index.ts'

function snow(options = {}) {
  const s = new EventScope(new EventBus(), 'ice')
  const sky = new WeatherField(s, { seed: 51, id: 'cloud', ...options })
  return {
    s,
    sky,
    tick: (n = 1, phase = 'world') => {
      for (let i = 0; i < n; i++) advanceTime(s.events, 1 / 60, phase)
    },
  }
}
const sample = (f) =>
  f.particles.items.map(({ kind, x, y, dx, size, age }) => [kind, x, y, dx, size, age])
function stage() {
  return {
    saves: 0,
    draws: 0,
    globalAlpha: 1,
    save() {
      this.saves++
    },
    restore() {
      this.saves--
      this.globalAlpha = 1
    },
    fillRect(...values) {
      assert.ok(values.every(Number.isFinite))
      this.draws++
    },
  }
}

test('房间天气初始铺满，游戏时钟与重绘分离，读档重新按原种子布置', () => {
  for (const kind of phenomena) {
    const { s, sky, tick } = snow()
    sky.change({ kind, density: 68, wind: -75, wash: 20 }, 0)
    const initial = sample(sky)
    assert.equal(initial.length > 0, kind !== 'clear')
    const c = stage()
    for (let i = 0; i < 4; i++) sky.draw(c)
    assert.equal(c.saves, 0)
    assert.ok(c.draws >= 4)
    assert.deepEqual(sample(sky), initial)
    tick(600)
    if (kind !== 'clear') assert.notDeepEqual(sample(sky), initial)
    assert.equal(sky.particles.dropped, 0)
    s.emit('game:restore', {})
    assert.deepEqual(sample(sky), initial)
    assert.equal(s.events.diagnostics.issues.length, 0)
    s.dispose()
    assert.equal(sky.particles.items.length, 0)
    const count = c.draws
    sky.draw(c)
    assert.equal(c.draws, count)
  }
})
test('插件可修改风速、取消变天、过滤单个雨滴并接管绘制，旧雨滴可在晴天落地溅起水花', () => {
  const { s, sky, tick } = snow()
  const order = []
  s.on('user:weather:before', (e) => {
    order.push(e.type)
    if (e.data.next.kind === 'snow') e.cancel()
    else e.data.next.wind = 60
  })
  s.on('user:weather:change', (e) => order.push(e.type))
  let splashes = 0
  s.on('particle:before', (e) => {
    if (e.data.seed.kind === 'rain' && e.data.seed.x < 384) e.cancel()
    if (e.data.seed.kind === 'splash') splashes++
  })
  assert.equal(sky.change({ kind: 'snow' }), false)
  assert.equal(sky.state.kind, 'clear')
  assert.ok(sky.change({ kind: 'rain', density: 100 }, 0))
  assert.equal(sky.state.wind, 60)
  assert.ok(sample(sky).every(([, x]) => x >= 384))
  assert.deepEqual(order, ['user:weather:before', 'user:weather:before', 'user:weather:change'])
  const draw = stage()
  let seen = 0
  layers.particle.wrap(s, ({ particle }) => {
    assert.equal(particle.group, 'cloud')
    seen++
  })
  sky.draw(draw)
  assert.equal(draw.draws, 0)
  assert.equal(seen, sample(sky).length)
  sky.change({}, 0.1)
  tick(150)
  assert.ok(splashes > 0)
  assert.equal(sample(sky).length, 0)
  s.dispose()
})

test('中途接管从当前色温和风速起步，切入战斗时暂停，容量上限生效', () => {
  const { s, sky, tick } = snow({ active: (v) => v === 'world', capacity: 4 })
  sky.change({ kind: 'rain', wind: 120, tint: '#000000', wash: 30 }, 0)
  assert.equal(sky.particles.items.length, 4)
  assert.ok(sky.particles.dropped > 0)
  sky.change({ kind: 'bubbles', wind: -120, tint: '#ffffff', wash: 10 }, 1)
  tick(30)
  assert.ok(Math.abs(sky.state.wind) < 1e-6)
  const mid = sky.state
  assert.ok(Math.abs(mid.wash - 20) < 1e-6)
  const saved = sample(sky)
  tick(45, 'battle')
  assert.deepEqual(sample(sky), saved)
  assert.deepEqual(sky.state, mid)
  sky.change({ kind: 'petals', wind: 60, wash: 0 }, 0.5)
  tick(15)
  assert.ok(Math.abs(sky.state.wind - 30) < 1e-6)
  tick(15)
  assert.deepEqual(sky.state, sky.target)
  assert.equal(sky.state.kind, 'petals')
  s.dispose()
})

test('错误配置先拒绝。回调内关闭及重入不产生泄漏或迟到的变更通知', () => {
  for (const patch of [{ wind: Infinity }, { kind: 'clouds' }, { tint: '#abc' }, { wash: 101 }])
    assert.throws(() => weatherState(patch))
  const { s, sky } = snow()
  assert.throws(() => sky.change({}, -0.1))
  s.on('user:weather:before', () => assert.equal(sky.change({ kind: 'snow' }), false))
  s.on('particle:born', () => sky.dispose())
  let count = 0
  s.on('user:weather:change', () => count++)
  assert.equal(sky.change({ kind: 'bubbles' }, 0), false)
  assert.equal(sky.change({ kind: 'clear' }), false)
  assert.equal(count, 0)
  assert.deepEqual(s.events.diagnostics.issues, [])
  s.dispose()
})
