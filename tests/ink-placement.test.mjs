/** @file 可见像素包围盒、裁切还原和整套动画的相对位置。 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { createSpriteAsset } from '../src/author/index.ts'
import { inkPlacement } from '../src/chart/ink.ts'
import { readPicture } from '../src/chart/image.ts'
import { tickets } from '../src/maker/art/rail/fares.ts'

function clip(...frames) {
  return { frames: frames.map((value) => ({ duration: 0.1, value })), repeat: 'loop' }
}
test('裁切前坐标和片内相对位移在贴合后仍然保留。空白帧不占动画并集', () => {
  const data = new Uint8Array(8 * 4 * 4)
  data[3] = 1
  data[4 * 5 + 3] = 255
  const a = createSpriteAsset(
    { width: 8, height: 4, data },
    {
      swing: clip(
        { x: 0, y: 0, w: 2, h: 3, trim: { x: 1, y: 2, w: 8, h: 8 } },
        { x: 4, y: 0, w: 2, h: 3, trim: { x: 3, y: 3, w: 8, h: 8 } },
        { x: 1, y: 1, w: 7, h: 3 },
      ),
      blank: clip({ x: 1, y: 1, w: 7, h: 3 }),
    },
  )
  const [u, v, empty] = a.clips.swing.frames.map((x) => x.value)
  const pos = (frame, stretch) => inkPlacement(a, 'swing', frame, 12, 12, stretch)
  assert.deepEqual(pos(u, false), { source: { x: 0, y: 0, w: 1, h: 1 }, x: -6, y: -3, w: 3, h: 3 })
  assert.deepEqual(pos(v, false), { source: { x: 5, y: 0, w: 1, h: 1 }, x: 3, y: 0, w: 3, h: 3 })
  assert.deepEqual(pos(u, true), { source: { x: 0, y: 0, w: 1, h: 1 }, x: -6, y: -6, w: 3, h: 6 })
  assert.equal(pos(empty, true), undefined)
  assert.equal(inkPlacement(a, 'swing', v, 1, 1, true), undefined)
  assert.equal(inkPlacement(a, 'blank', a.clips.blank.frames[0].value, 10, 10, true), undefined)
})
test('积分图查找与逐个透明像素遍历一致，包括相邻图块边界和一像素宽的帧', () => {
  const width = 67,
    height = 55,
    data = new Uint8Array(width * height * 4)
  let k = 4
  const random = (n) => (k = (Math.imul(k, 1664525) + 1013904223) >>> 0) % n
  for (let i = 3; i < data.length; i += 4) data[i] = random(23) ? 0 : random(255) + 1
  const boxes = Array.from({ length: 96 }, () => {
    const x = random(width),
      y = random(height)
    return { x, y, w: 1 + random(width - x), h: 1 + random(height - y) }
  })
  const a = createSpriteAsset({ width, height, data }, { stamps: clip(...boxes) })
  for (const { value: f } of a.clips.stamps.frames) {
    let l = Infinity,
      t = Infinity,
      r = -1,
      b = -1
    for (let y = f.y; y < f.y + f.h; y++)
      for (let x = f.x; x < f.x + f.w; x++)
        if (data[4 * (x + width * y) + 3]) {
          l = Math.min(l, x)
          t = Math.min(t, y)
          r = Math.max(r, x)
          b = Math.max(b, y)
        }
    const result = inkPlacement(a, 'stamps', f, 200, 200, true)
    assert.deepEqual(result?.source, r < 0 ? undefined : { x: l, y: t, w: r - l + 1, h: b - t + 1 })
  }
})
test('车票占满长方形碰撞体，老谱面无须写入新字段，未知模式不能混入运行时', () => {
  const a = tickets()
  for (const { value } of a.clips.ticket.frames) {
    const { w, h } = inkPlacement(a, 'ticket', value, 23, 12, true)
    assert.deepEqual([w, h], [23, 12])
  }
  const style = { source: 'paper', clip: 'ticket', draw: 'instead', turn: 'body', scale: 100, rate: 100 }
  assert.deepEqual(readPicture(style, 'x'), style)
  assert.throws(() => readPicture({ ...style, fit: 'shrink' }, 'x'), /x\.fit/)
})

test('按锚点、镜像、裁切和非整数倍缩放测量动作。不返回可改写缓存的矩形', async () => {
  const { spriteInkBounds } = await import('../src/player/index.ts')
  const data = new Uint8Array(4 * 4 * 4)
  data[(4 * 1 + 2) * 4 + 3] = 255
  const sheet = createSpriteAsset(
    { width: 4, height: 4, data },
    {
      idle: clip({ x: 0, y: 0, w: 4, h: 4, trim: { x: 4, y: 2, w: 8, h: 10 } }),
      empty: clip({ x: 0, y: 0, w: 1, h: 1 }),
    },
  )
  const rect = spriteInkBounds(sheet, 'idle', { scale: 2 })
  assert.deepEqual(rect, { x: 4, y: -14, w: 2, h: 2 })
  rect.w = 0
  assert.deepEqual(spriteInkBounds(sheet, 'idle', { scale: 2, flipX: true, flipY: true }), {
    x: -6,
    y: 12,
    w: 2,
    h: 2,
  })
  assert.deepEqual(spriteInkBounds(sheet, 'idle', { scale: 0.5, anchor: { x: 0, y: 0 } }), {
    x: 3,
    y: 1,
    w: 1,
    h: 1,
  })
  assert.equal(spriteInkBounds(sheet, 'empty'), undefined)
  assert.throws(() => spriteInkBounds(sheet, 'missing'), /art.clip/)
  assert.throws(() => spriteInkBounds(sheet, 'idle', { scale: 0 }), /sprite.style/)
})
