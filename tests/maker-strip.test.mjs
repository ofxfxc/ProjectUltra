/** @file 大图按行生成，疏尾、透明边界和复用帧的节拍。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { strip } from '../src/maker/art/strip.ts'
import { spritePixels } from '../src/author/index.ts'

test('非正方形图集按行写入，最后一行和上边缘不串色。标记跟播放顺序而非取样帧', () => {
  const asset = strip(
    {
      w: 6,
      h: 3,
      count: 3,
      columns: 2,
      paint(p, i) {
        p.rect(0, -1, 5, 1, '#ff0000')
        p.rect(1, 2, 1, 1, ['#ff1100', '#22ffaa', '#66aabb'][i])
      },
    },
    { clip: [[2, 0, 2, 1], 10, false, { 2: 'ring' }] },
  )
  const { width, height, data } = spritePixels(asset)
  assert.deepEqual([width, height], [12, 6])
  assert.equal(data.filter((v, i) => i % 4 === 3 && v).length, 3)
  assert.equal(data[4 * (5 * width + 1)], 102)
  const f = asset.clips.clip.frames
  assert.deepEqual(f[0].value, { x: 0, y: 3, w: 6, h: 3 })
  assert.deepEqual(
    f.map((t) => t.cue),
    [undefined, undefined, 'ring', undefined],
  )
})
test('图集越界在分配大缓冲前拒绝；播放序号不能用最后一行的空格', () => {
  const input = { w: 2, h: 2, count: 3, columns: 2, paint: () => {} }
  assert.throws(() => strip({ ...input, w: 100000 }, {}), /strip.size/)
  assert.throws(() => strip({ ...input, h: 3 }, {}), /strip.size/)
  assert.throws(() => strip({ ...input, columns: 0 }, {}), /strip.size/)
  assert.throws(() => strip(input, { idle: [[3], 6] }), /strip.frame/)
})
