/** @file TMJ 和图集共用的有界解压器。仅在读入文件时依赖标准流。 */
/** @internal 调用方须先检查图层或扫描线声明的总字节数。超出即取消读取。 */
export async function inflateExact(
  codec: 'gzip' | 'zlib',
  input: Uint8Array<ArrayBuffer>,
  expected: number,
) {
  const stream = new Blob([input])
    .stream()
    .pipeThrough(new DecompressionStream(codec === 'gzip' ? 'gzip' : 'deflate'))
  const cursor = stream.getReader(),
    out = new Uint8Array(expected)
  let offset = 0
  try {
    while (true) {
      const { done, value } = await cursor.read()
      if (done) break
      if (offset + value.byteLength > expected) throw RangeError('解压长度超过声明长度')
      out.set(value, offset)
      offset += value.byteLength
    }
    if (offset !== expected) throw RangeError('解压长度不足')
    return out
  } finally {
    await cursor.cancel().catch(() => {})
    cursor.releaseLock()
  }
}
