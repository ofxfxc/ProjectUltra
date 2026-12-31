/** @file 立绘标记以虚拟画布的整数几何为准；样式、排版和菜单事件互不回写。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { Encounter } from '../src/engine/index.ts'
import { styles, layers, drawBattle, pluginKit, aimLayout, paintAim } from '../src/player/index.ts'

const box = { x: 440, y: 68, w: 116, h: 120 }
const close = (a, b) => Math.abs(a - b) < 1e-6
test('自动择边计算整段摆动。临边优先换侧，作者仍可指定方向和偏移', () => {
  assert.equal(pluginKit().aimLayout, aimLayout)
  assert.equal(pluginKit().paintAim, paintAim)
  const { bounds: l } = aimLayout(box)
  const blocks = [{ x: l.x + l.w - 1, y: l.y, w: 5, h: l.h }]
  for (let i = 0; i <= 70; i++) {
    const r = aimLayout(box, {}, blocks, i / 70)
    assert.equal(r.side, 'right')
    assert.ok(r.marker.x >= r.bounds.x && r.marker.x + r.marker.w <= r.bounds.x + r.bounds.w)
  }
  assert.equal(aimLayout({ ...box, x: 20 }).side, 'right')
  const at = aimLayout(box, { side: 'top', dx: -2, dy: 4, pulse: 0, size: 16, gap: 0 }, blocks, 15)
  assert.deepEqual(at.marker, { x: 488, y: 56, w: 16, h: 16 })
  const outside = aimLayout({ ...box, x: -440, y: -110 })
  assert.ok(outside.bounds.x >= 0 && outside.bounds.y >= 0)
  for (const shape of ['diamond', 'brackets']) {
    const high = { ...box, y: 2 }
    const fixed = { shape, side: 'top' }
    assert.ok(aimLayout(high, fixed).bounds.y >= 2)
    assert.ok(aimLayout(high, { ...fixed, contain: false }).bounds.y < 0)
  }
  const frame = aimLayout(box, { shape: 'brackets', gap: 4, pulse: 0 })
  assert.deepEqual(frame.marker, { x: 436, y: 64, w: 124, h: 128 })
})
test('像素箭头和空心符号在四个方向都不超出通报的占区，角标不填中央', () => {
  for (const shape of ['arrow', 'chevron', 'diamond', 'brackets', 'hidden']) {
    for (const side of ['left', 'right', 'top', 'bottom']) {
      const style = { side, shape, size: 17, pulse: 0 }
      const g = aimLayout(box, style)
      let m = [1, 0, 0, 1, 0, 0],
        count = 0
      const { x, y, w, h } = g.bounds
      const c = {
        save() {},
        restore() {},
        transform(...mat) {
          m = mat
        },
        fillRect(left, top, width, height) {
          count++
          for (const a of [left, left + width])
            for (const b of [top, top + height]) {
              const px = a * m[0] + b * m[2] + m[4],
                py = a * m[1] + b * m[3] + m[5]
              assert.ok(px >= x && px <= x + w && py >= y && py <= y + h)
              assert.ok(Number.isInteger(px) && Number.isInteger(py))
            }
          if (shape === 'brackets') assert.ok(width <= 21 && height <= 21)
        },
      }
      paintAim({ c, style, ...g })
      assert.equal(count > 0, shape !== 'hidden')
    }
  }
})

test('选中的站位和菜单共用目标快照，坏插件回退，重绘不重新触发目标事件', () => {
  const b = new Encounter(
    { enemies: ['c', 'a'].map((id) => ({ id, name: id, hp: 40, acts: [] })), waves: [() => ({})] },
    [{ name: 'A', attack: 1, hp: 10, skills: [] }],
  )
  const c = new Proxy(
    {
      font: '12px',
      globalAlpha: 1,
      measureText(t) {
        return { width: [...t].length * 12 }
      },
    },
    { get: (t, k) => t[k] ?? (() => {}) },
  )
  const seen = [],
    lit = [],
    menu = []
  const skin = { colors: ['#fff'], drawParty() {}, drawEnemy() {}, background() {} }
  const render = () => drawBattle(c, b, 1.2, skin)
  b.events.on('menu:target', (e) => menu.push(e.data.current?.id))
  layers.aim.wrap(b.scope, (v, next) => {
    seen.push(v)
    next()
  })
  layers.enemy.wrap(b.scope, (v, next) => {
    lit.push([v.index, c.globalAlpha])
    next()
  })
  const child = b.scope.fork()
  styles.aim.patch(child, (s, v) =>
    v.target.id === 'a' ? { ...s, shape: 'diamond', others: 23, size: 23 } : s,
  )
  styles.aim.patch(child, (s) => ({ ...s, others: -1 }))
  styles.formation.patch(child, (p, row) =>
    row.index ? { ...p, scale: 0.5, x: 590, y: 100, extent: { x: -24, y: -96, w: 80, h: 160 } } : p,
  )
  b.choose(0)
  b.focus(1)
  const before = menu.slice()
  render()
  const last = seen.at(-1)
  assert.deepEqual(last.body, { x: 578, y: 52, w: 40, h: 80 })
  assert.equal(last.marker.w, 23)
  assert.equal(last.target.action, 'attack')
  assert.ok(close(lit[0][1], 0.23))
  assert.equal(lit[1][1], 1)
  assert.ok(b.events.diagnostics.issues.some((issue) => issue.site === 'style.aim'))
  child.dispose()
  render()
  assert.equal(seen.at(-1).marker.w, 18)
  assert.deepEqual(menu, before)
  assert.equal(seen.length, 2)
  assert.equal(seen.at(-1).target.id, 'a')
})
