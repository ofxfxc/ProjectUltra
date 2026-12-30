/** @file 在一张复用的离屏画布上生成角色帧。静态造型按最近使用时间淘汰，逐帧装饰可绕开缓存。 */
import type { Ink } from '../paint.ts'
import { synchronous } from '../../engine/events/diagnostics.ts'
import { area } from './raster.ts'
import type { PixelTexture } from './billboard.ts'

/** @brief 给同尺寸的行走帧、怪物姿势或插件物件生成纹理。首次绘制才创建画布。 */
export class PixelFrames<K = string> {
  private readonly cache = new Map<K, PixelTexture>()
  private ctx?: Ink
  private drawing = false
  readonly width: number
  readonly height: number
  readonly capacity: number
  constructor(width: number, height: number, capacity = 48) {
    area(width, height)
    if (!Number.isSafeInteger(capacity) || capacity < 0) throw RangeError('纹理缓存容量必须为非负整数')
    this.width = width
    this.height = height
    this.capacity = capacity
  }
  /** @brief 当前缓存帧数。 */
  get size() {
    return this.cache.size
  }
  /** @brief 主动淘汰某个造型。 */
  invalidate(key: K) {
    return this.cache.delete(key)
  }
  /** @brief 释放缓存的纹理和临时画布。 */
  clear() {
    this.cache.clear()
    this.ctx = undefined
  }
  /** @brief 传入 undefined 每次重绘。每个缓存键只应代表同一个造型，不要用连续的时间作键。 */
  draw(key: K | undefined, paint: (c: Ink) => void): PixelTexture {
    if (key !== undefined) {
      const hit = this.cache.get(key)
      if (hit) {
        this.cache.delete(key)
        this.cache.set(key, hit)
        return hit
      }
    }
    if (this.drawing) throw Error('不可从纹理画笔重新调用同一张画布')
    const { width, height } = this
    const c = (this.ctx ??= document
      .createElement('canvas')
      .getContext('2d', { willReadFrequently: true })!)
    if (c.canvas.width !== width || c.canvas.height !== height || typeof c.reset !== 'function') {
      c.canvas.width = width
      c.canvas.height = height
    } else c.reset()
    this.drawing = true
    try {
      c.imageSmoothingEnabled = false
      synchronous(paint(c))
      const rgba = c.getImageData(0, 0, width, height).data
      const frame = {
        width,
        height,
        pixels: new Uint32Array(rgba.buffer, rgba.byteOffset, width * height),
      }
      if (key !== undefined && this.capacity > 0) {
        if (this.size >= this.capacity) this.cache.delete(this.cache.keys().next().value!)
        this.cache.set(key, frame)
      }
      return frame
    } catch (e) {
      this.ctx = undefined
      throw e
    } finally {
      this.drawing = false
    }
  }
}
