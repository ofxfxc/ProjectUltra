/** @file 稀疏正交图层。绝对格号可为负，原图和存档使用同一个坐标系。 */
import type { Rect } from '../world/model.ts'

/** @brief 左上角的格号与块尺寸。data 从左至右逐行排列，保留 GID 的全部高位标志。 */
export interface TileChunk {
  x: number
  y: number
  width: number
  height: number
  data: readonly number[] | Uint32Array
}

type Strip = { x: number; values: Uint32Array }

function validBox(x: number, y: number, w: number, h: number) {
  return w > 0 && h > 0 && [x, y, w, h, x + w, y + h, w * h].every(Number.isSafeInteger)
}

/**
 * @brief 只保存有来源的行段。行内按起点二分查找，两个远端小岛之间不分配背景数组。
 * @details 构造时复制并检查原图。后续变化交给 TileBoard，读档时可复用同一份原图。
 */
export class TileChunks {
  readonly bounds: Readonly<Rect>
  private readonly lines = new Map<number, Strip[]>()

  /**
   * @param chunks 不相交的矩形块，可乱序且尺寸各异。
   * @param bounds 可选的完整编辑范围，单位为格，须包含全部矩形块。空图层需要给定范围。
   */
  constructor(chunks: readonly TileChunk[], bounds?: Rect) {
    let left = Infinity,
      top = Infinity,
      right = -Infinity,
      bottom = -Infinity
    for (const { x, y, width: w, height: h, data } of chunks) {
      if (
        !validBox(x, y, w, h) ||
        (!Array.isArray(data) && !(data instanceof Uint32Array)) ||
        data.length !== w * h
      )
        throw new RangeError('分块坐标、尺寸或数据长度无效 ' + x + ',' + y)
      left = Math.min(left, x)
      top = Math.min(top, y)
      right = Math.max(right, x + w)
      bottom = Math.max(bottom, y + h)
      const cells = new Uint32Array(data.length)
      for (let i = 0; i < cells.length; i++) {
        const v = data[i]
        if (!Number.isInteger(v) || v < 0 || v > 0xffffffff)
          throw new RangeError('分块 GID 超出 32 位 ' + x + ',' + y + ' #' + i)
        cells[i] = v
      }
      for (let i = 0; i < h; i++) {
        const row = y + i
        let strips = this.lines.get(row)
        if (!strips) this.lines.set(row, (strips = []))
        strips.push({ x, values: cells.subarray(i * w, (i + 1) * w) })
      }
    }
    for (const [row, strips] of this.lines) {
      strips.sort((a, b) => a.x - b.x)
      let end = -Infinity
      for (const { x, values } of strips) {
        if (x < end) throw new RangeError('分块重叠 ' + x + ',' + row)
        end = x + values.length
      }
    }
    const { x, y, w, h } = bounds ?? { x: left, y: top, w: right - left, h: bottom - top }
    if (!validBox(x, y, w, h) || x > left || y > top || x + w < right || y + h < bottom)
      throw new RangeError('分块图层范围无效')
    this.bounds = Object.freeze({ x, y, w, h })
  }

  /** @brief 参数是原地图中的有符号格号。空格和缺块返回 0，超出编辑范围返回 undefined。 */
  get(col: number, row: number) {
    const { x, y, w, h } = this.bounds
    if (
      !Number.isInteger(col) ||
      !Number.isInteger(row) ||
      col < x ||
      row < y ||
      col >= x + w ||
      row >= y + h
    )
      return
    const strips = this.lines.get(row)
    if (!strips) return 0
    let left = 0,
      right = strips.length
    while (left < right) {
      const i = Math.floor((left + right) / 2)
      const strip = strips[i]
      if (col < strip.x) right = i
      else if (col >= strip.x + strip.values.length) left = i + 1
      else return strip.values[col - strip.x]
    }
    return 0
  }

  /** @brief 遍历原图非零格以建立碰撞索引，耗时只和实际提供的图块数有关。 */
  each(visit: (col: number, row: number, value: number) => void) {
    for (const [row, strips] of this.lines)
      for (const { x, values } of strips)
        for (let i = 0; i < values.length; i++) if (values[i]) visit(x + i, row, values[i])
  }
}
