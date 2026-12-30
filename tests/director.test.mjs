import test from 'node:test'
import assert from 'node:assert/strict'
import { EventBus, EventScope } from '../src/engine/index.ts'
import { SpriteDirector, layers, pluginKit } from '../src/player/index.ts'
import { reviseSprite } from '../src/author/index.ts'
import { library } from './art-helper.mjs'
const key = 'npc/lighthouse',
  hero = 'walker/lan'
function playbook() {
  const book = library(),
    asset = book.sources[0].asset
  const frame = (x, cue) => ({ value: { x, y: 0, w: 1, h: 1 }, cue, duration: 0.125 })
  book.sources[0].asset = reviseSprite(asset, {
    clips: {
      lamp: { frames: [frame(1, 'on'), frame(2, 'off')], repeat: 'loop' },
      knock: { frames: [frame(3, 'knock')], next: 'lamp' },
    },
  })
  const outputs = ['on', 'off', 'knock'].map((cue) => ({ cue, signal: 'sound/' + cue }))
  const routes = [
    { input: 'enter', clip: 'lamp', outputs },
    { input: 'visit', clip: 'knock', follow: true, outputs },
  ]
  book.bindings = {
    [key]: { source: 'art-1', routes },
    [hero]: { source: 'art-1', routes, rate: 50, dx: 14, dy: -22 },
  }
  return book
}
const owner = () => new EventScope(new EventBus(), 'test')
test('同一输入分发到两个位置，各自使用倍率和坐标。单次动作结束立即卸载图层，重新触发无累积', () => {
  const scope = owner(),
    book = playbook(),
    rows = []
  const director = new (pluginKit().SpriteDirector)(scope, book, {
    id: 'cue',
    phases: ['world'],
    output: (m) => rows.push([m.slot, m.signal]),
  })
  assert.equal(director.fire('unknown'), 0)
  assert.equal(director.fire('enter'), 2)
  book.bindings[key].routes[0].outputs[0].signal = 'bad'
  assert.equal(director.at(hero).pose.x, 14)
  assert.equal(director.at(hero).pose.y, -22)
  const step = (phase, dt) => scope.emit('simulation:step', { phase, dt, time: 0 })
  step('arena', 1)
  assert.deepEqual(rows, [])
  step('world', 0.25)
  assert.deepEqual(rows, [
    [key, 'sound/on'],
    [key, 'sound/off'],
    [hero, 'sound/on'],
    [hero, 'sound/off'],
  ])
  assert.equal(director.at(key), undefined)
  assert.equal(director.at(hero).frame, 1)
  step('world', 0.3)
  assert.equal(director.at(hero), undefined)
  assert.ok(!layers.npc.active(scope.events))
  const size = director.scope.size
  for (let i = 0; i < 100; i++) {
    assert.equal(director.fire('enter', [hero]), 1)
    director.step(0.6)
  }
  assert.equal(director.scope.size, size)
  scope.dispose()
  assert.equal(director.fire('enter'), 0)
  assert.deepEqual(scope.events.diagnostics.issues, [])
})
test('跨多个帧和后继标签触发，拦下替换后仍继续。停止和离场都不留时钟', () => {
  const scope = owner(),
    seen = []
  const d = new SpriteDirector(scope, playbook(), { id: 'test', output: (m) => seen.push(m.cue) })
  d.fire('visit', [key])
  const track = d.at(key)
  d.step(0.38)
  assert.deepEqual(seen, ['knock', 'on', 'off', 'on'])
  const off = scope.on('animation:before', (e) => e.cancel('locked'))
  assert.equal(d.fire('enter', [key]), 0)
  assert.equal(d.at(key), track)
  off()
  assert.equal(d.fire('enter', [key]), 1)
  assert.ok(track.scope.disposed)
  d.stop(key)
  assert.ok(!layers.sprite.active(scope.events))
  d.fire('visit')
  d.stop()
  assert.ok(!layers.sprite.active(scope.events))
  d.fire('visit')
  scope.dispose()
  assert.ok(!layers.sprite.active(scope.events))
  assert.deepEqual(scope.events.diagnostics.issues, [])
})
test('在标记处切换输出映射。新轨道不会在同一轮再次消费 dt', () => {
  const scope = owner(),
    seen = []
  const d = new SpriteDirector(scope, playbook(), {
    id: 'test',
    output: (m) => {
      seen.push(m.cue)
      if (m.cue === 'on' && m.input === 'enter') d.fire('visit', [key])
    },
  })
  d.fire('enter', [key])
  d.step(1)
  assert.deepEqual(seen, ['on'])
  assert.equal(d.at(key).name, 'knock')
  d.step(0.14)
  assert.deepEqual(seen, ['on', 'knock', 'on'])
  assert.deepEqual(scope.events.diagnostics.issues, [])
  scope.dispose()
})

test('常态按使用位置持有，临时受击不抹掉状态，拦下事件或离开作用域不会泄漏', () => {
  const scope = owner(),
    book = playbook()
  const [turn, clear] = book.bindings[key].routes
  turn.stance = 'knock'
  clear.stance = null
  const d = new SpriteDirector(scope, book, { id: 'stage' })
  const open = () => ({
    slots: [key],
    poses: [{ name: 'hurt', seconds: 0.2, mirror: true }, { name: 'idle' }],
  })
  const pose = open()
  d.adapt(pose)
  assert.deepEqual(pose, open())
  assert.equal(d.setStance('unused', 'knock'), false)
  assert.equal(d.setStance(key, 'missing'), false)
  assert.equal(d.fire('enter', [key]), 1)
  assert.equal(d.stance(key), 'knock')
  assert.equal(d.stance(hero), undefined)
  d.step(1)
  assert.ok(!d.at(key))
  assert.ok(!layers.npc.active(scope.events))
  d.adapt(pose)
  assert.deepEqual(pose.poses, [
    { name: 'knock.hurt', seconds: 0.2, mirror: true },
    { name: 'hurt', seconds: 0.2, mirror: true },
    { name: 'knock' },
    { name: 'idle' },
  ])
  const stop = scope.on('animation:before', (e) => e.cancel('blocked'))
  assert.equal(d.fire('visit', [key]), 0)
  assert.equal(d.stance(key), 'knock')
  stop()
  assert.equal(d.fire('visit', [key]), 1)
  assert.equal(d.stance(key), undefined)
  assert.ok(d.setStance(hero, 'lamp'))
  d.stop()
  assert.equal(d.stance(hero), 'lamp')
  scope.dispose()
  assert.equal(d.stance(hero), undefined)
  assert.equal(d.setStance(hero, 'lamp'), false)
})
test('画册拒绝指向丢失或伪造标签的常态', () => {
  const scope = owner()
  for (const value of ['', 'broken', '__proto__', 1, {}]) {
    const book = playbook()
    book.bindings[key].routes[1].stance = value
    assert.throws(() => new SpriteDirector(scope, book, { id: 'stage' }), /stance/)
  }
  assert.equal(scope.size, 0)
  scope.dispose()
})
