/** @file 用户自行提供 256 像素方形图标。Windows 容器保留相同 PNG 字节。 */
import { readFile, stat } from 'node:fs/promises'

import { crc32, inflateSync } from 'node:zlib'

/** @brief 在组装 ICO 前检查 PNG 块边界、校验值和实际行数。只接受普通的非交错 PNG。 */
function validate(png: Buffer) {
  const data: Buffer[] = []
  let offset = 8
  while (offset < png.length) {
    if (offset + 12 > png.length) throw Error('PNG 块不完整')
    const n = png.readUInt32BE(offset),
      end = offset + 8 + n
    const type = png.toString('ascii', offset + 4, offset + 8)
    if (end + 4 > png.length || crc32(png.subarray(offset + 4, end)) !== png.readUInt32BE(end))
      throw Error('PNG 校验不符')
    if (type === 'IDAT') data.push(png.subarray(offset + 8, end))
    if ((type === 'IHDR' && offset !== 8) || (type === 'IEND' && end + 4 !== png.length))
      throw Error('PNG 头或尾重复')
    offset = end + 4
  }
  const stride = 256 * 4 + 1,
    limit = stride * 256
  try {
    const raw = inflateSync(Buffer.concat(data), { maxOutputLength: limit })
    if (raw.length !== limit) throw Error()
    for (let i = 0; i < limit; i += stride) if (raw[i] > 4) throw Error()
  } catch {
    throw Error('PNG 像素数据损坏')
  }
}

/** @brief 将已导出的单幅 PNG 装进 ICO 的一项。不缩放、不重采样。 */
export function iconFile(png: Buffer) {
  if (
    png.length < 45 ||
    png.length > 2 * 1024 * 1024 ||
    png.subarray(0, 16).toString('hex') !== '89504e470d0a1a0a0000000d49484452' ||
    png.readUInt32BE(16) !== 256 ||
    png.readUInt32BE(20) !== 256 ||
    png[24] !== 8 ||
    png[25] !== 6 ||
    png[26] !== 0 ||
    png[27] !== 0 ||
    png[28] !== 0 ||
    png.subarray(-12).toString('hex') !== '0000000049454e44ae426082'
  )
    throw Error('请选择 256 × 256 的 8 位 RGBA 非交错 PNG 图标')
  validate(png)
  const head = Buffer.alloc(22)
  head.writeUInt16LE(1, 2)
  head.writeUInt16LE(1, 4)
  head.writeUInt16LE(1, 10)
  head.writeUInt16LE(32, 12)
  head.writeUInt32LE(png.length, 14)
  head.writeUInt32LE(head.length, 18)
  return Buffer.concat([head, png])
}

export async function readIcon(path: string) {
  const meta = await stat(path)
  if (!meta.isFile() || meta.size > 2097152) throw Error('图标文件应不超过 2 MiB')
  const png = await readFile(path)
  return { png, ico: iconFile(png) }
}
