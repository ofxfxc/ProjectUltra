/** @file 自带像素和动作的离线图集。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { drawAsset, sampleSprite, prepareSprite } from '../src/player/index.ts'
import { Animator, spriteGrid } from '../src/engine/index.ts'
import {
  createSpriteAsset,
  importAseprite,
  readSpriteAsset,
  spritePixels,
  spriteLimits,
} from '../src/author/index.ts'

function artist() {
  const data = new Uint8ClampedArray(16 * 8 * 4)
  for (let i = 0; i < data.length; i++) data[i] = (i + 33) % 256
  const raster = { width: 16, height: 8, data }
  const grid = { w: 4, h: 4, columns: 4 }
  const idle = spriteGrid(grid, [0, 1, 2, 1], 10)
  const hit = { ...spriteGrid(grid, [4, 7], 5), repeat: 1, next: 'idle' }
  return { raster, clips: { idle, hit } }
}
test('离线图集保存和重开。像素、动作和署名相互独立，快照在撤销历史中安全共享', () => {
  const { raster, clips } = artist()
  clips.hit.frames[1].cue = 'impact'
  const asset = createSpriteAsset(raster, clips, '@貘 · CC0')
  const serialized = JSON.parse(JSON.stringify(asset))
  const restored = readSpriteAsset(serialized)
  assert.deepEqual(restored, asset)
  assert.equal(restored.credit, '@貘 · CC0')
  assert.equal(readSpriteAsset(asset), asset)
  assert.deepEqual(spritePixels(restored).data, raster.data)
  serialized.clips.hit.frames[1].value.x = 0
  clips.hit.frames[1].value.x = 1
  spritePixels(restored).data.fill(0)
  assert.equal(restored.clips.hit.frames[1].value.x, 12)
  assert.throws(() => {
    restored.clips.hit.frames[1].value.x = 5
  }, TypeError)
  assert.deepEqual(spritePixels(restored).data, raster.data)
  const a = new Animator(restored.clips, 'hit')
  assert.equal(a.update(0.21)[0].cue, 'impact')
  a.update(0.2)
  assert.equal(a.name, 'idle')
})
test('Aseprite 去边图集保留未裁切画布、反向标签与持续时间。同名原型字段不能变成属性写入', () => {
  const { raster } = artist()
  const segments = importAseprite({
    frames: [0, 1].map((i) => ({
      frame: { x: i * 4, y: 0, w: 4, h: 8 },
      duration: 100 + i * 63,
      trimmed: true,
      sourceSize: { w: 10, h: 10 },
      spriteSourceSize: { x: i, y: 1, w: 4, h: 8 },
    })),
    meta: { frameTags: [{ name: '__proto__', from: 0, to: 1, direction: 'reverse' }] },
  })
  const copy = readSpriteAsset(JSON.parse(JSON.stringify(createSpriteAsset(raster, segments))))
  assert.equal(Object.getPrototypeOf(copy.clips), null)
  assert.deepEqual(Object.keys(copy.clips), ['__proto__'])
  const f = copy.clips.__proto__.frames[0]
  assert.deepEqual(f.value.trim, { x: 1, y: 1, w: 10, h: 10 })
  assert.equal(f.duration, 0.163)
  assert.ok(Object.isFrozen(f.value.trim))
})
test('错误定位到图集、标签和帧。拒绝非像素数据、超大图和裁切越界', () => {
  const { raster, clips } = artist()
  const a = createSpriteAsset(raster, clips)
  for (const [patch, why] of [
    [{ pixels: 'http://localhost' }, /base64/],
    [{ pixels: a.pixels + ' ' }, /base64/],
    [{ height: 7 }, /dimensions/],
    [{ height: 4097 }, /height/],
    [{ credit: 'z'.repeat(spriteLimits.credit + 1) }, /credit/],
    [{ clips: {} }, /tags/],
    [{ clips: { a: { frames: new Array(spriteLimits.frames + 1) } } }, /frames/],
    [{ clips: { idle: { ...clips.idle, next: 'wrong' } } }, /wrong/],
    [{ format: 'ultra.sprite/0' }, /format/],
  ])
    assert.throws(() => readSpriteAsset({ ...a, ...patch }), why)
  for (const [key, invalid] of [
    ['duration', -1],
    ['ease', 'bad'],
    ['value', { x: 13, y: 0, w: 4, h: 1 }],
    ['value', { x: 0, y: 0, w: 4, h: 1, trim: { x: 4, y: 1, w: 7, h: 4 } }],
  ]) {
    const b = JSON.parse(JSON.stringify(a))
    b.clips.idle.frames[1][key] = invalid
    assert.throws(() => readSpriteAsset(b), /clips\.idle\.1\./)
  }
})

test('按动作或时间采样。朝向、别名及回退独立，播到一次出招末尾不闪回', () => {
  const { raster, clips } = artist()
  clips.idle.pingPong = true
  const asset = createSpriteAsset(raster, clips)
  const request = [{ name: 'hurt', seconds: 0.25, mirror: true }, { name: 'idle' }]
  const first = sampleSprite(asset, request, 0.11, { aliases: { hurt: 'hit' }, fit: { w: 25, h: 19 } })
  assert.deepEqual(first.frame, { x: 12, y: 4, w: 4, h: 4 })
  assert.equal(first.options.scale, 4)
  assert.ok(first.options.flipX)
  const next = sampleSprite(asset, request, 0.11)
  assert.equal(next.name, 'idle')
  assert.equal(next.frame.x, 4)
  assert.equal(next.options.flipX, false)
  assert.equal(sampleSprite(asset, [{ name: 'idle', progress: 1 }], 0).frame.x, 4)
  assert.equal(sampleSprite(asset, [{ name: 'idle', progress: 0.69 }], 0).frame.x, 8)
  assert.equal(sampleSprite(asset, [], 0.05, { rate: 2 }).frame.x, 4)
  assert.equal(
    sampleSprite(asset, request, 0, { flipX: true, aliases: { hurt: 'hit' } }).options.flipX,
    false,
  )
  assert.throws(() => sampleSprite(asset, [], 0, { fit: { w: 0, h: 1 } }), /style/)
})

test('同图的多个对象只解一次纹理。脚底贴图和中心贴图共享纹理，透明裁切不改变缩放基准', () => {
  const { raster, clips } = artist()
  clips.hit.frames[1].value.trim = { x: 3, y: 4, w: 8, h: 12 }
  const a = createSpriteAsset(raster, clips)
  let count = 0
  const calls = []
  const c = {
    save() {},
    restore() {},
    translate(...v) {
      calls.push(v)
    },
    drawImage(image, ...v) {
      calls.push(v)
    },
  }
  const ctx = {
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    putImageData: (p) => {
      count++
      assert.deepEqual(p.data, raster.data)
    },
  }
  const old = globalThis.document
  try {
    globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
    prepareSprite(a)
    const fit = { w: 48, h: 40 }
    for (const anchor of [
      { x: 0.5, y: 1 },
      { x: 0.5, y: 0.5 },
    ]) {
      drawAsset(c, a, 20, 31, [{ name: 'hit', seconds: 0.25 }], 3, { fit, anchor })
    }
    assert.equal(count, 1)
    assert.deepEqual(calls, [
      [20, 31],
      [12, 4, 4, 4, -3, -24, 12, 12],
      [20, 31],
      [12, 4, 4, 4, -3, -6, 12, 12],
    ])
  } finally {
    if (old === undefined) delete globalThis.document
    else globalThis.document = old
  }
})
