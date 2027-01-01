/** @file 贴地动画重回同一帧时，复用整组画笔合成后的像素。无需猜测特效和阴影的边界。 */
import type { PixelTexture } from '../../player/space/billboard.ts'
import type { InkVersion } from './stamp.ts'

// 各行只保留首尾变化之间的片段，包含中间可能消失的透明像素。
function difference(base: PixelTexture, frame: PixelTexture, space: number) {
  const { width, height, pixels } = base
  if (frame.width !== width || frame.height !== height) return
  const other = frame.pixels
  const rows: number[] = []
  let size = 0
  for (let start = 0; start < pixels.length; start += width) {
    let lo = start,
      hi = start + width
    while (lo < hi && pixels[lo] === other[lo]) lo++
    if (lo === hi) continue
    while (pixels[hi - 1] === other[hi - 1]) hi--
    size += 2 + hi - lo
    if (size > space) return
    rows.push(lo, hi)
  }
  const data = new Uint32Array(size)
  for (let i = 0, j = 0; i < rows.length; i += 2) {
    const from = rows[i],
      to = rows[i + 1]
    data[j++] = from
    data[j++] = to - from
    data.set(other.subarray(from, to), j)
    j += to - from
  }
  return data
}

function restore(base: PixelTexture, data: Uint32Array): PixelTexture {
  const pixels = base.pixels.slice()
  for (let i = 0; i < data.length; ) {
    const at = data[i++]
    const length = data[i++]
    const end = i + length
    pixels.set(data.subarray(i, end), at)
    i = end
  }
  return { width: base.width, height: base.height, pixels }
}

/**
 * @internal 只有反复出现的版本才进入循环缓存。连续的时间戳不会触发额外的像素比较。
 * 一组地面最多保留 24 个键，基准和差异合计不超过 2 MiB。超预算时沿用正常绘制。
 */
export class GroundCycle {
  private group?: InkVersion
  private base?: PixelTexture
  private readonly entries = new Map<InkVersion, 'seen' | 'skip' | Uint32Array>()
  private used = 0
  private readonly limit = 512 * 1024

  private clear() {
    this.group = undefined
    this.base = undefined
    this.entries.clear()
    this.used = 0
  }

  read(group: InkVersion, key: InkVersion, paint: () => PixelTexture): PixelTexture {
    if (this.group !== group) {
      this.clear()
      this.group = group
    }
    if (typeof key === 'string' && key.length > 8192) return paint()
    const entry = this.entries.get(key)
    this.entries.delete(key)
    if (entry instanceof Uint32Array && this.base) {
      this.entries.set(key, entry)
      return restore(this.base, entry)
    }
    const image = paint()
    if (this.entries.size === 24) {
      const first = this.entries.keys().next().value!
      const retired = this.entries.get(first)
      if (retired instanceof Uint32Array) this.used -= retired.length
      this.entries.delete(first)
      if (this.base && this.used === this.base.pixels.length) this.clearBase()
    }
    if (entry !== 'seen') {
      this.entries.set(key, entry ?? 'seen')
      return image
    }
    if (!this.base && image.pixels.length <= this.limit) {
      // 不保留调用方的整个底层图集，也不把缓存的基准暴露给后续绘制。
      this.base = { width: image.width, height: image.height, pixels: image.pixels.slice() }
      this.used = image.pixels.length
      this.entries.set(key, new Uint32Array())
      return image
    }
    const diff = this.base && difference(this.base, image, this.limit - this.used)
    this.entries.set(key, diff ?? 'skip')
    if (diff) this.used += diff.length
    return image
  }

  private clearBase() {
    for (const entry of this.entries.values()) if (entry instanceof Uint32Array) return
    this.base = undefined
    this.used = 0
  }
}
