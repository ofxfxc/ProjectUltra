import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Frames } from '../src/player/frames.ts'

const png = (n) => ({ name: 'idle_' + n + '.png', src: 'data:image/png;base64,' + n })
const sources = [png(10), png(2), png(1)]

// 单元测试只模拟浏览器图像解码，使用原生画布的检查由浏览器执行。
function decoder(t) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'Image')
  globalThis.Image = class {
    naturalWidth = 8
    naturalHeight = 12
    async decode() {
      if (this.src === png(10).src) this.naturalHeight = 16
      if (this.src === png(0).src) throw new Error('decode failed')
    }
  }
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'Image', previous)
    else delete globalThis.Image
  })
}

function canvas() {
  return {
    imageSmoothingEnabled: true,
    calls: [],
    save() {
      this.saved = this.imageSmoothingEnabled
    },
    restore() {
      this.imageSmoothingEnabled = this.saved
    },
    drawImage(image, ...args) {
      assert.equal(this.imageSmoothingEnabled, false)
      this.calls.push([image.src, ...args])
    },
  }
}

test('按数字排序而不改变输入，支持不同帧高的底部对齐与最近邻缩放', async (t) => {
  decoder(t)
  const animation = await Frames.load(sources, { fps: 4 })
  assert.equal(animation.duration, 0.75)
  const c = canvas()
  for (const time of [0, 0.25, 0.5, 0.75]) animation.draw(c, 24, 80, time, 2)
  assert.equal(c.imageSmoothingEnabled, true)
  assert.deepEqual(
    sources.map((s) => s.name),
    ['idle_10.png', 'idle_2.png', 'idle_1.png'],
  )
  assert.deepEqual(c.calls, [
    [png(1).src, 16, 56, 16, 24],
    [png(2).src, 16, 56, 16, 24],
    [png(10).src, 16, 48, 16, 32],
    [png(1).src, 16, 56, 16, 24],
  ])
})

test('非循环动画停在末帧，自定义锚点，多次绘制可共享资源', async (t) => {
  decoder(t)
  const animation = await Frames.load(sources, { loop: false, anchor: { x: 0, y: 0.5 } })
  assert.equal(animation.fps, 8)
  assert.equal((await Frames.load(sources, { fps: 100 })).indexAt(0.29), 2)
  assert.equal(animation.indexAt(-10), 0)
  assert.equal(animation.indexAt(100), 2)
  const c = canvas()
  animation.draw(c, 12, 20, 100)
  animation.draw(c, 12, 20, 0)
  assert.deepEqual(c.calls, [
    [png(10).src, 12, 12, 8, 16],
    [png(1).src, 12, 14, 8, 12],
  ])
  assert.throws(() => animation.draw(c, 0, 0, 0, -1), RangeError)
  assert.throws(() => animation.indexAt(NaN), RangeError)
})

test('空序列、错误帧率、外部路径及解码失败均有明确错误', async (t) => {
  decoder(t)
  await assert.rejects(Frames.load([]), RangeError)
  await assert.rejects(Frames.load(sources, { fps: 0 }), RangeError)
  await assert.rejects(Frames.load([{ name: 'bad.png', src: 'bad.png' }]), /bad.png/)
  await assert.rejects(Frames.load([png(0)]), /idle_0.png/)
})
