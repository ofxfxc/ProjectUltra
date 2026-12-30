/** @file 角色上附加的任意绘图层。只观察绘图命令与装饰器生存期。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { EventBus, EventScope } from '../src/engine/index.ts'
import { bindAttachment, layers } from '../src/player/index.ts'

function create() {
  const bus = new EventBus(),
    scope = new EventScope(bus, 'pins')
  const order = [],
    alpha = []
  const c = {
    save() {
      alpha.push(this.globalAlpha)
    },
    restore() {
      this.globalAlpha = alpha.pop()
    },
    translate(...v) {
      order.push(['at', ...v])
    },
    scale(...v) {
      order.push(['scale', ...v])
    },
    rotate(a) {
      order.push(['rotate', a])
    },
    globalAlpha: 0.5,
  }
  const v = {
    c,
    index: 1,
    game: {},
    battle: {},
    actor: { x: 50.5, y: 60 },
    npc: { x: 100, y: 120 },
    x: 234,
    y: 87,
  }
  const paint = (key, patch = {}) => layers[key].draw(bus, { ...v, ...patch }, () => order.push('base'))
  return { c, order, scope, bus, paint, alpha }
}
test('可分别绑定队员、场景物件、战斗伙伴与已经平移至中心的敌人', () => {
  for (const [key, x, y] of [
    ['walker', 51, 60],
    ['npc', 100, 120],
    ['party', 234, 87],
    ['enemy', 0, 0],
  ]) {
    const { c, order, scope, bus, paint, alpha } = create()
    const stop = bindAttachment(scope, key, {
      locate: (v) =>
        v.index
          ? {
              dx: 3,
              dy: -4,
              angle: 0.2,
              scale: 2,
              flip: true,
              opacity: 0.4,
              behind: key === 'npc',
              tag: 17,
            }
          : undefined,
      draw: (v, p) => order.push([v.c.globalAlpha, p.tag]),
    })
    paint(key, { index: 0 })
    paint(key)
    stop()
    paint(key)
    const ops = [
      ['at', x + 3, y - 4],
      ['rotate', 0.2],
      ['scale', -2, 2],
      [0.2, 17],
    ]
    assert.deepEqual(
      order,
      key === 'npc' ? ['base', ...ops, 'base', 'base'] : ['base', 'base', ...ops, 'base'],
    )
    assert.equal(c.globalAlpha, 0.5)
    assert.deepEqual(alpha, [])
    assert.ok(!layers[key].active(bus))
    assert.deepEqual(bus.diagnostics.issues, [])
  }
})
test('递归借用同一层只跳过当前挂件，释放作用域后立即撤下', () => {
  const { order, scope, bus, paint } = create()
  bindAttachment(scope, 'npc', { locate: () => ({}), draw: () => paint('npc') })
  paint('npc')
  scope.dispose()
  paint('npc')
  assert.deepEqual(order, ['base', ['at', 100, 120], 'base', 'base'])
  assert.deepEqual(bus.diagnostics.issues, [])
})
test('无效变换、异步与异常只记录一次，角色照常绘制', () => {
  for (const options of [
    { locate: () => ({ dx: NaN }), draw: () => {} },
    { locate: async () => ({}), draw: () => {} },
    { locate: () => ({ behind: true }), draw: async () => {} },
    {
      locate: () => ({}),
      draw() {
        throw Error('draw')
      },
    },
  ]) {
    const { order, scope, bus, paint, alpha } = create()
    bindAttachment(scope, 'walker', options)
    paint('walker')
    paint('walker')
    assert.deepEqual(
      order.filter((x) => x === 'base'),
      ['base', 'base'],
    )
    assert.deepEqual(alpha, [])
    assert.equal(bus.diagnostics.issues.length, 1)
  }
})
