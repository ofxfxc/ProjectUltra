import assert from 'node:assert/strict'
import test from 'node:test'
import { encodeQoi, decodeQoi } from '../src/author/index.ts'
const header = (width, height = 1, channels = 4) => [
  113,
  111,
  105,
  102,
  0,
  0,
  0,
  width,
  0,
  0,
  0,
  height,
  channels,
  0,
]
const pack = (width, payload) => Uint8Array.from([...header(width), ...payload, 0, 0, 0, 0, 0, 0, 0, 1])

test('QOI 1.0 的六种操作、回绕色差与非零偏移的输入', () => {
  const file = pack(8, [
    0xc0,
    0x55,
    0x80 | 35,
    0x69,
    0xfe,
    4,
    5,
    6,
    0xff,
    1,
    2,
    3,
    4,
    0xc0,
    0,
    (1 * 3 + 2 * 5 + 3 * 7 + 4 * 11) & 63,
  ])
  const view = Uint8Array.of(99, ...file, 100).subarray(1, -1)
  const { width, height, data, colorspace } = decodeQoi(view)
  assert.equal(width, 8)
  assert.equal(height, 1)
  assert.equal(colorspace, 0)
  assert.deepEqual(
    [...data],
    [
      0, 0, 0, 255, 255, 255, 255, 255, 0, 2, 3, 255, 4, 5, 6, 255, 1, 2, 3, 4, 1, 2, 3, 4, 0, 0, 0, 0,
      1, 2, 3, 4,
    ],
  )
  assert.deepEqual(decodeQoi(encodeQoi({ width, height, data })).data, data)
  // 3 通道标记不改变解码顺序。
  file[12] = 3
  assert.deepEqual(decodeQoi(file).data, data)
})

test('按 RGBA 保真往返。覆盖透明像素的不同颜色、重复长度边界和索引覆盖', () => {
  let seed = 12467
  const next = () => ((seed = Math.imul(seed, 1664525) + 1013904223) >>> 19) & 255
  for (const width of [1, 2, 61, 62, 63, 124, 255]) {
    const height = 23,
      data = new Uint8Array(width * height * 4)
    for (let i = 0; i < data.length; i += 4) {
      const x = (i / 4) % width,
        y = Math.floor(i / 4 / width)
      if (y === 0) data[i + 3] = 255
      else if (y === 1) continue
      else if (y === 2) data.set([x, 255 - x, 0, 0], i)
      else if (y === 3) data.set([(x % 2) * 64, 128, 128, 255], i)
      else if (y === 4) data.set([x, x + 1, x + 2, 255], i)
      else data.set([next(), next(), next(), next()], i)
    }
    const got = decodeQoi(encodeQoi({ width, height, data, colorspace: 1 }))
    assert.equal(got.width, width)
    assert.equal(got.height, height)
    assert.equal(got.colorspace, 1)
    assert.deepEqual([...got.data], [...data])
  }
  const one = encodeQoi({ width: 1, height: 1, data: new Uint8Array([0, 0, 0, 255]) })
  assert.deepEqual(one, pack(1, [192]))
  const clear = encodeQoi({ width: 63, height: 1, data: new Uint8Array(63 * 4) })
  assert.deepEqual(clear, pack(63, [0, 253]))
})

test('损坏的图集在分配大缓冲或执行绘制前被拒绝', () => {
  const image = pack(2, [0xff, 22, 33, 44, 55, 0x40])
  for (let i = 0; i < image.length; i++) assert.throws(() => decodeQoi(image.slice(0, i)), /QOI\./)
  for (const [i, b] of [
    [0, 0],
    [4, 255],
    [7, 0],
    [12, 2],
    [13, 4],
    [image.length - 1, 0],
  ]) {
    const bad = image.slice()
    bad[i] = b
    assert.throws(() => decodeQoi(bad), /QOI\./)
  }
  for (const bad of [
    pack(1, [0xfd]),
    pack(2, [0x80]),
    pack(1, [255, 0]),
    pack(2, [0, 0]),
    pack(1, [0, 1]),
  ])
    assert.throws(() => decodeQoi(bad), /QOI\./)
  assert.throws(() => decodeQoi(image, 1), /dimensions/)
  assert.throws(() => encodeQoi({ width: 1, height: 2, data: new Uint8Array(7) }), /data/)
  assert.throws(() => encodeQoi({ width: 1.5, height: 2, data: new Uint8Array(12) }), /dimensions/)
})
