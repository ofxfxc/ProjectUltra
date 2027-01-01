/** @file 验证独立的视觉设置、作用域覆盖和保持不变的战斗状态。 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Arena, Game } from '../src/engine/index.ts'
import { project } from '../src/example/project.ts'
import {
  styles,
  pluginKit,
  visualEffects,
  useVisuals,
  visualModes,
  drawArena,
} from '../src/player/index.ts'
import { drawSoul, heartShield } from '../src/player/arena/heart.ts'
import { reaction } from '../src/player/effects/reaction.ts'

const full = { motion: 'full', flashes: 'full' }
const low = { motion: 'reduced', flashes: 'reduced' }
const regular = { reduceMotion: false, reduceFlashes: false }
const reduced = { reduceMotion: true, reduceFlashes: true }
test('系统设置动态生效，显式选择可独立覆盖两项偏好。互不影响的实例、作用域支持乱序释放', (t) => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'matchMedia')
  t.after(() =>
    original
      ? Object.defineProperty(globalThis, 'matchMedia', original)
      : Reflect.deleteProperty(globalThis, 'matchMedia'),
  )
  const q = { matches: true }
  let count = 0
  globalThis.matchMedia = (s) => {
    count++
    assert.equal(s, '(prefers-reduced-motion: reduce)')
    return q
  }
  const a = new Game(project),
    b = new Game(project)
  t.after(() => {
    a.dispose()
    b.dispose()
  })
  const sample = () => visualEffects(a.events, 'battle')
  assert.deepEqual(sample(), reduced)
  q.matches = false
  assert.deepEqual(sample(), regular)
  assert.equal(count, 1)
  const old = useVisuals(a.scope, low)
  const top = a.scope.fork()
  const chosen = { motion: 'system', flashes: 'reduced' }
  useVisuals(top, chosen)
  assert.deepEqual(sample(), { ...regular, reduceFlashes: true })
  old()
  assert.deepEqual(sample(), { ...regular, reduceFlashes: true })
  assert.deepEqual(visualEffects(b.events, 'battle'), regular)
  chosen.motion = 'reduced'
  assert.deepEqual(sample(), reduced)
  top.dispose()
  assert.deepEqual(sample(), regular)
  useVisuals(top, low)
  assert.deepEqual(sample(), regular)
  assert.throws(() => useVisuals(a.scope, { motion: 'low' }), /无效/)
  globalThis.matchMedia = () => {
    throw Error('not available')
  }
  assert.deepEqual(sample(), regular)
  assert.ok(Object.isFrozen(sample()))
  assert.ok(Object.isFrozen(visualModes))
})
test('插件可为一个区域降低效果，不能以样式覆盖玩家的减弱设置。坏样式诊断后保持前值', (t) => {
  const g = new Game(project)
  t.after(() => g.dispose())
  const kit = pluginKit()
  useVisuals(g.scope, { ...low, motion: 'full' })
  const layer = kit.styles.visuals.patch(g.scope, (_, c) => ({
    reduceMotion: c.area === 'arena',
    reduceFlashes: false,
  }))
  assert.deepEqual(kit.visualEffects(g.events, 'arena'), reduced)
  assert.deepEqual(kit.visualEffects(g.events, 'title'), { ...regular, reduceFlashes: true })
  const bad = styles.visuals.patch(g.scope, () => ({ reduceMotion: 'yes' }), 10)
  assert.deepEqual(visualEffects(g.events, 'arena'), reduced)
  assert.ok(g.diagnostics.issues.length)
  bad()
  layer()
  assert.deepEqual(visualEffects(g.events, 'arena'), { ...regular, reduceFlashes: true })
})
test('减少受击位移与去闪独立，冻结、退场与投降结束时仍然不可见', () => {
  const pose = { age: 0.048, state: 'hurt' }
  assert.equal(reaction(pose).x, 13)
  assert.equal(reaction(pose, reduced).x, 3)
  const hit = { age: 0, state: 'hurt' }
  assert.equal(reaction(hit).opacity, 0.55)
  assert.equal(reaction(hit, reduced).opacity, 1)
  assert.equal(reaction(hit, { ...regular, reduceMotion: true }).opacity, 0.55)
  for (const state of ['frozen', 'defeated', 'spared', 'pacified'])
    assert.equal(reaction({ age: 2, state }, reduced).opacity, 0)
})
test('减少预警闪烁不遮住擦弹护盾。改样式与重绘不改变命中、TP、弹道和无敌时间', (t) => {
  const field = () => {
    const a = new Arena({ box: { left: 200, right: 500, top: 10, bottom: 250 }, duration: 6 })
    a.emit({ x: a.x + 16, y: a.y, dx: 0, dy: 0, radius: 4, damage: 1 })
    a.emit({ x: a.x + 80, y: a.y, dx: -7, dy: 0, radius: 8, damage: 1, warning: 1 })
    t.after(() => a.scope.dispose())
    return a
  }
  const a = field(),
    reference = field()
  const empty = new Set()
  const ticks = () => assert.deepEqual(a.update(1 / 60, empty), reference.update(1 / 60, empty))
  ticks()
  assert.equal(a.graze.count, 1)
  const fills = [],
    alpha = []
  const c = new Proxy(
    {
      fillRect() {
        fills.push(this.fillStyle)
      },
      stroke() {
        alpha.push(this.globalAlpha)
      },
      translate() {},
      rotate() {},
    },
    { get: (o, k) => o[k] ?? (() => {}) },
  )
  const normal = useVisuals(a.scope, full)
  heartShield(c, a, '#fa4', 1)
  assert.ok(fills.includes('#fff'))
  normal()
  useVisuals(a.scope, low)
  fills.length = 0
  heartShield(c, a, '#fa4', 1)
  assert.ok(fills.length > 0 && fills.every((f) => f === '#fa4'))
  const opts = {
    drawBullet(_c, b) {
      return b.warning === 0
    },
  }
  drawArena(c, a, opts)
  assert.ok(alpha.includes(0.9))
  for (let i = 0; i < 10; i++) {
    ticks()
    drawArena(c, a, opts)
  }
  for (const arena of [a, reference]) arena.emit({ x: a.x, y: a.y, dx: 0, dy: 0, radius: 5, damage: 1 })
  ticks()
  assert.ok(a.shield > 0)
  drawSoul(c, a, false, (_c, _a, _color, level) => assert.equal(level, 0.7))
  for (let i = 0; i < 80; i++) ticks()
  const values = (z) => [
    z.graze.count,
    z.x,
    z.y,
    z.shield,
    z.time,
    z.bullets.map((v) => [v.x, v.y, v.age]),
  ]
  assert.deepEqual(values(a), values(reference))
})
