/** @file 模拟 CSS 布局变窄、浏览器缩放、组件卸载。实际设备像素取样由浏览器验收。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { fitPixels } from '../src/player/index.ts'

test('只有物理像素足够时才用最近邻，改变画布显示大小不改变位图或留下观察器', () => {
  const size = { width: 768, height: 432 }
  const canvas = {
    ...size,
    style: { imageRendering: '' },
    getBoundingClientRect: () => size,
  }
  let resize = null
  const events = new EventTarget()
  const before = { window: globalThis.window, ResizeObserver: globalThis.ResizeObserver }
  try {
    globalThis.window = Object.assign(events, { devicePixelRatio: 1 })
    globalThis.ResizeObserver = class {
      constructor(fn) {
        this.callback = fn
      }
      observe(node) {
        assert.equal(node, canvas)
        resize = this.callback
      }
      disconnect() {
        resize = null
      }
    }
    const detach = fitPixels(canvas)
    assert.equal(canvas.style.imageRendering, 'pixelated')
    size.width = 390
    size.height = 219.375
    resize()
    assert.equal(canvas.style.imageRendering, 'auto')
    events.devicePixelRatio = 2
    events.dispatchEvent(new Event('resize'))
    assert.equal(canvas.style.imageRendering, 'pixelated')
    assert.equal(canvas.width, 768)
    assert.equal(canvas.height, 432)
    detach()
    assert.equal(resize, null)
    events.dispatchEvent(new Event('resize'))
    assert.equal(canvas.style.imageRendering, '')
  } finally {
    for (const [id, original] of Object.entries(before)) {
      if (original === undefined) delete globalThis[id]
      else globalThis[id] = original
    }
  }
})
