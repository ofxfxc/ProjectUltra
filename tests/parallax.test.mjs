import assert from 'node:assert/strict'
import test from 'node:test'
import { Projection } from '../src/engine/index.ts'
import { tileWindow } from '../src/engine/tiles/view.ts'
import { fieldCards, parallaxOffset } from '../src/kit/index.ts'

test('画面视差与 Tiled 以中心为原点的水平、垂直平移一致。负倍率与前景倍率相互独立', () => {
  const map = { tileWidth: 24, tileHeight: 24, parallaxOrigin: { x: 384, y: 216 } }
  for (const x of [-76, 0, 230, 629])
    for (const y of [-11, 44, 88])
      for (const fx of [-1, 0, 0.25, 1, 2.5]) {
        const factor = { x: fx, y: 0.375 }
        const layer = { x: 0, y: 0, width: 32, height: 18, parallax: factor }
        const out = tileWindow(map, layer, { x, y })
        const eye = new Projection({ x: x + 384, y: y + 216 })
        const actual = parallaxOffset(eye.pose, 0, { factor })
        assert.deepEqual(actual, { x: out.x || 0, y: out.y || 0 })
      }
})
test('画面漂移按绝对时钟取样，转一圈后循环回到原像素，不靠回放之前的步长', () => {
  for (const t of [0, 0.175, 5432, 456789]) {
    const scroll = {
      factor: { x: 0.25, y: 1 },
      velocity: { x: -20, y: 16 },
      turn: 600,
      tilt: 150,
      repeat: { x: 120, y: 32 },
    }
    const eye = new Projection({ x: 240, y: 136, tilt: Math.PI / 4, yaw: -Math.PI })
    const a = parallaxOffset(eye.pose, t, scroll)
    const b = parallaxOffset({ ...eye.pose, yaw: Math.PI }, t + 6, scroll)
    assert.deepEqual(a, b)
    assert.ok(a.x >= 0 && a.y >= 0 && a.x < 120 && a.y < 32)
  }
  const p = new Projection().pose
  assert.deepEqual(parallaxOffset(p, 35, {}), { x: 0, y: 0 })
  for (const n of [-1, 0.1, NaN, Infinity])
    assert.throws(() => parallaxOffset(p, 1, { repeat: { x: n } }), RangeError)
  assert.throws(() => parallaxOffset(p, 1, { tilt: NaN }), RangeError)
})
test('视差层独立于地图的遮挡、拾取和贴地缓存，不重复绘制为角色', () => {
  const item = (x) => ({ who: { kind: 'prop', id: 'prop-' + x }, x, y: 2, foot: 1, alpha: 1, plane: 0 })
  const all = [item(1), item(2), item(3), item(4)]
  const out = fieldCards(new Projection(), all, (e) =>
    e.x === 4
      ? undefined
      : {
          kind: e.x === 2 ? 'hidden' : 'ground',
          parallax: { front: e.x === 3 },
        },
  )
  assert.equal(out.terrain.length + out.panels.length, 0)
  assert.deepEqual(
    out.layers.map((e) => [e.item.x, e.layer.front]),
    [
      [1, false],
      [3, true],
    ],
  )
  assert.deepEqual(
    out.cards.map((e) => e.id),
    ['prop-4'],
  )
})

test('滚动底片复用独立的画笔版本，换帧、透明度、取景范围或未声明版本时重画', async (t) => {
  const { ParallaxPaint } = await import('../src/kit/field/parallax.ts')
  const canvas = () => ({
    getContext() {
      return { ...screen, canvas: this }
    },
  })
  const noop = () => {}
  const screen = {
    save: noop,
    restore: noop,
    clearRect: noop,
    fillRect: noop,
    translate: noop,
    createPattern: () => ({}),
    beginPath: noop,
  }
  const old = Object.getOwnPropertyDescriptor(globalThis, 'document')
  Object.defineProperty(globalThis, 'document', { value: { createElement: canvas }, configurable: true })
  t.after(() => {
    if (old) Object.defineProperty(globalThis, 'document', old)
    else delete globalThis.document
  })
  let calls = 0
  const brush = new ParallaxPaint()
  const item = {
    x: 24,
    y: 48,
    foot: 48,
    alpha: 1,
    draw: () => {
      calls++
    },
  }
  const layer = { repeat: { x: 160, y: 90 }, velocity: { x: 10 } }
  const pose = new Projection().pose
  const render = (stamp) => brush.draw(screen, pose, calls, 768, 432, { item, layer }, () => stamp)
  render('A')
  render('B')
  render('A')
  render('B')
  assert.equal(calls, 2)
  item.alpha = 0.5
  render('A')
  item.x = 25
  render('A')
  assert.equal(calls, 4)
  render()
  render()
  assert.equal(calls, 6)
  render({ local: 'A', x: 25, y: 48 })
  item.x = 26
  render({ local: 'A', x: 26, y: 48 })
  assert.equal(calls, 7)
  for (let i = 0; i < 20; i++) render(i)
  render('A')
  assert.equal(calls, 28)
  item.draw = () => {
    throw new Error('oops')
  }
  assert.throws(() => render('broken'), /oops/)
  assert.throws(() => render('broken'), /oops/)
})
