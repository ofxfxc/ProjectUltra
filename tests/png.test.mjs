/** @file 无画布的 PNG 互通。独立构造调色板、过滤和错误数据，避免编解码器的相同错误互相抵消。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { crc32, deflateSync } from 'node:zlib'
import { encodePng, decodePng } from '../src/author/index.ts'

function block(kind, bytes = []) {
  const data = Buffer.from(bytes)
  const out = Buffer.alloc(data.length + 12)
  out.writeUInt32BE(data.length)
  out.write(kind, 4)
  data.copy(out, 8)
  out.writeUInt32BE(crc32(out.subarray(4, -4)), out.length - 4)
  return out
}
function png({
  w = 1,
  h = 1,
  depth = 8,
  type = 6,
  extras = [],
  interlace = 0,
  rows = [0, 255, 0, 1, 8],
} = {}) {
  const header = Buffer.alloc(13)
  header.writeUInt32BE(w)
  header.writeUInt32BE(h, 4)
  header.set([depth, type, 0, 0, interlace], 8)
  const packed = deflateSync(Buffer.from(rows))
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    block('IHDR', header),
    ...extras,
    block('IDAT', packed.subarray(0, 2)),
    block('IDAT', packed.subarray(2)),
    block('IEND'),
  ])
}
const read = async (opts) => Array.from((await decodePng(png(opts))).data)
test('无需画布或请求即可往返归零和半透明区域的隐藏颜色，支持非零起点的视图', async () => {
  const width = 23,
    height = 31
  const data = Uint8Array.from({ length: width * height * 4 }, (_, i) =>
    i % 8 === 3 ? 0 : (i * 39 + (i % 5)) & 255,
  )
  const bytes = await encodePng({ width, height, data })
  const buf = new Uint8Array(bytes.length + 17)
  buf.set(bytes, 9)
  assert.deepEqual(await decodePng(buf.subarray(9, -8)), { width, height, data })
  await assert.rejects(encodePng({ width, height, data, colorspace: 1 }), /data/)
})
test('多 IDAT、低位灰度与索引色 tRNS，透明确认取原始样本，末字节的填充位不成为像素', async () => {
  const extras = [block('PLTE', [4, 5, 6, 7, 8, 9, 10, 11, 12]), block('tRNS', [0, 42])]
  assert.deepEqual(
    await read({ w: 3, type: 3, depth: 2, extras, rows: [0, 0b00011011] }),
    [4, 5, 6, 0, 7, 8, 9, 42, 10, 11, 12, 255],
  )
  assert.deepEqual(
    await read({ w: 3, type: 0, depth: 2, extras: [block('tRNS', [0, 1])], rows: [0, 0b00011011] }),
    [0, 0, 0, 255, 85, 85, 85, 0, 170, 170, 170, 255],
  )
  assert.deepEqual(
    await read({ type: 2, extras: [block('tRNS', [0, 8, 0, 9, 0, 5])], rows: [0, 8, 9, 5] }),
    [8, 9, 5, 0],
  )
  assert.deepEqual(await read({ type: 4, rows: [0, 7, 8] }), [7, 7, 7, 8])
  assert.deepEqual(await read({ type: 0, depth: 1, rows: [0, 128] }), [255, 255, 255, 255])
  assert.deepEqual(await read({ type: 0, depth: 4, rows: [0, 0x70] }), [119, 119, 119, 255])
})
test('Adam7 的小图跳过空子图，滤波器遇到子图边界时不继承上一条扫描线', async () => {
  assert.deepEqual(
    await read({
      w: 3,
      h: 3,
      type: 0,
      interlace: 1,
      rows: [0, 1, 2, 3, 1, 7, 2, 2, 2, 2, 6, 3, 4, 3, 4],
    }),
    Array.from({ length: 9 }, (_, i) => [i + 1, i + 1, i + 1, 255]).flat(),
  )
  assert.deepEqual(
    await read({ w: 2, h: 2, type: 0, rows: [0, 2, 3, 4, 4, 1] }),
    [2, 2, 2, 255, 3, 3, 3, 255, 6, 6, 6, 255, 7, 7, 7, 255],
  )
})
test('按头部限流。错误校验和、未知关键块、动画 PNG、16 位源和解压长度不一致均明确失败', async () => {
  const corrupt = png()
  corrupt[32] ^= 1
  await assert.rejects(decodePng(corrupt), /crc.IHDR/)
  await assert.rejects(decodePng(png().subarray(0, -1)), /end/)
  for (const [opts, reason] of [
    [{ w: 2048, h: 2048 }, /size/],
    [{ w: 0 }, /size/],
    [{ depth: 16 }, /depth/],
    [{ extras: [block('acTL')] }, /animated/],
    [{ extras: [block('TEST')] }, /critical/],
    [{ type: 3 }, /order/],
    [{ type: 3, extras: [block('PLTE', [9, 8, 7])], rows: [0, 3] }, /index/],
    [{ rows: [5, 2, 2, 2, 2] }, /filter/],
    [{ rows: [2] }, /解压长度/],
    [{ rows: Buffer.alloc(256000) }, /解压长度/],
  ]) {
    await assert.rejects(read(opts), reason)
  }
})
