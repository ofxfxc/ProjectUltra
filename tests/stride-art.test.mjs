/** @file 真实里程、回退、镜像与旧式计时动作分开。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spriteGrid, advanceGait, restGait } from '../src/engine/index.ts'
import { walkingPoses, sampleSprite } from '../src/player/index.ts'
import { readArtBook, createSpriteAsset } from '../src/author/index.ts'
const clip = (ids, fps) => spriteGrid({ w: 1, h: 1, columns: 8 }, ids, fps)
const art = createSpriteAsset(
  { width: 8, height: 1, data: new Uint8Array(32).fill(255) },
  {
    'walk.right': clip([0, 1, 2, 3], 4),
    'run.right': clip([4, 5, 6, 7], 8),
    idle: clip([1, 3], 2),
  },
)
const style = { walkCycle: 48, runCycle: 64, rate: 3 }
const pick = (a, options = style) => sampleSprite(art, walkingPoses(a), 0.25, options)

test('从行走切换到不同帧率的奔跑时继承进度，转向镜像与任意重绘不影响支撑脚', () => {
  const a = { x: 0, y: 0, dir: 'left', walk: -1 }
  advanceGait(a, 1, 18)
  assert.equal(pick(a).frame.x, 1)
  assert.equal(pick(a).options.flipX, true)
  advanceGait(a, 0.125, 8, true)
  const same = pick(a)
  assert.equal(same.frame.x, 6)
  assert.deepEqual(pick(a), same)
  advanceGait(a, 1, 24, true)
  assert.equal(pick(a).frame.x, 7)
  advanceGait(a, 0.2, 6)
  assert.equal(pick(a).frame.x, 0)
  restGait(a)
  assert.equal(pick(a).frame.x, 3)
})
test('里程缺失、未开启、回退待机和进度型请求保持原有时钟，异常值显式报错', () => {
  const a = { x: 0, y: 0, dir: 'right', walk: 0.25 }
  assert.equal(pick(a).frame.x, 3)
  advanceGait(a, 0.25, 48)
  assert.equal(pick(a).frame.x, 0)
  assert.equal(pick(a, { rate: 1 }).frame.x, 2)
  assert.equal(pick({ ...a, dir: 'up' }).frame.x, 3)
  assert.equal(
    sampleSprite(art, [{ name: 'walk.right', progress: 0.5, walkPixels: 1, runPixels: 2 }], 100, style)
      .frame.x,
    2,
  )
  assert.throws(() => pick(a, { walkCycle: -1 }), /sprite.cycle/)
  assert.throws(() => pick({ ...a, runPixels: NaN }), /sprite.distance/)
})
test('图册保存周期配置，拒绝非法值', () => {
  for (const key of ['walkCycle', 'runCycle']) {
    const build = (v) =>
      readArtBook({
        format: 'ultra.art/1',
        sources: [{ id: 'art-1', name: '步', asset: art }],
        bindings: { 'walker/a': { source: 'art-1', [key]: v } },
      })
    for (const v of [0, 48, 4096]) assert.equal(build(v).bindings['walker/a'][key], v)
    for (const v of [-1, null, 0.5, 4097]) assert.throws(() => build(v), new RegExp(key))
  }
})
