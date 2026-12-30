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

test('循环标记遵循非等时帧和往返顺序，大步长按位置合并，跨整圈不漏也不重复', async () => {
  const { Animator } = await import('../src/engine/index.ts')
  const { spriteCues } = await import('../src/player/index.ts')
  const path = {
    frames: [
      { value: 1, duration: 1, cue: 'a' },
      { value: 2, duration: 2, cue: 'b' },
      { value: 3, duration: 3, cue: 'c' },
    ],
    pingPong: true,
  }
  const a = new Animator({ ride: path }, 'ride')
  const hop = (u, v) => a.cycleCues('ride', u, v).map(({ cue, turn, count }) => [cue, turn, count])
  assert.deepEqual(hop(undefined, 0), [['a', 0, 1]])
  assert.deepEqual(hop(0, 0), [])
  assert.deepEqual(hop(0, 0.125), [['b', 0.125, 1]])
  assert.deepEqual(hop(0.125, 1), [
    ['c', 0.375, 1],
    ['b', 0.75, 1],
    ['a', 1, 1],
  ])
  assert.deepEqual(hop(0.75, 0.75 + 1e6), [
    ['a', 1, 1e6],
    ['b', 1.125, 1e6],
    ['c', 1.375, 1e6],
    ['b', 1.75, 1e6],
  ])
  for (const [l, r] of [
    [-1, 2],
    [0.2, 0.1],
    [NaN, 1],
    [1, Infinity],
  ])
    assert.throws(() => hop(l, r), /cycle/)
  const cue = (await import('../src/maker/art/market/walk.ts')).reed()
  const actor = { x: 0, y: 0, dir: 'left', walk: -1 }
  advanceGait(actor, 0.5, 18)
  const first = sampleSprite(cue, walkingPoses(actor), 0, style)
  assert.equal(first.turns, 0.375)
  assert.equal(spriteCues(cue, first)[0].cue, 'step')
  advanceGait(actor, 0.5, 8, true)
  const second = sampleSprite(cue, walkingPoses(actor), 0, style)
  assert.equal(second.turns, 0.5)
  assert.deepEqual(spriteCues(cue, second, first.turns), [
    { clip: 'run.right', frame: 4, cue: 'step', turn: 0.5, count: 1 },
  ])
  assert.deepEqual(spriteCues(cue, second, second.turns), [])
})

test('图集范围以最大未裁切帧为准，使用相同的 fit、镜像和原点且无需 DOM', async () => {
  const { spriteBounds } = await import('../src/player/index.ts')
  const sheet = createSpriteAsset(
    { width: 8, height: 8, data: new Uint8Array(256).fill(255) },
    {
      idle: clip([0, 1], 4),
      hop: {
        frames: [{ value: { x: 2, y: 2, w: 2, h: 3, trim: { x: 2, y: 1, w: 8, h: 6 } }, duration: 0.3 }],
      },
    },
  )
  assert.deepEqual(spriteBounds(sheet), { x: -4, y: -6, w: 8, h: 6 })
  const style = { fit: { w: 32, h: 14 }, anchor: { x: 0.25, y: 0 } }
  assert.deepEqual(spriteBounds(sheet, style), { x: -4, y: 0, w: 16, h: 12 })
  assert.deepEqual(spriteBounds(sheet, { ...style, flipX: true, flipY: true }), {
    x: -12,
    y: -12,
    w: 16,
    h: 12,
  })
  assert.equal(spriteBounds(sheet, { ...style, scale: 4 }).w, 32)
  assert.throws(() => spriteBounds(sheet, { anchor: { x: NaN, y: 0 } }), /sprite.style/)
})
