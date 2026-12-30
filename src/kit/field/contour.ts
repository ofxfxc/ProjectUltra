/** @file 从二维格子提取连续边段。纯几何，不依赖地形种类、纹理或相机。 */
import type { Rect } from '../../engine/index.ts'

/** @brief 格坐标沿边界而非格心计数。南北边朝右增长，东西边朝下增长。 */
export interface TileEdge {
  x: number
  y: number
  side: 'north' | 'south' | 'west' | 'east'
  span: number
}
/** @brief 隐藏区按行生成矩形，暴露的侧边按朝向与连续区间合并。 */
export interface TileContour {
  holes: Rect[]
  edges: TileEdge[]
}

/**
 * @brief 在一份采样上构造地面掩码和四向外壁。内洞也有向洞内的壁。
 * @param columns 横向格数
 * @param rows 纵向格数
 * @param open 返回 true 的格子镂空。不会在边界外调用，每格只读一次。
 */
export function tileContour(
  columns: number,
  rows: number,
  open: (x: number, y: number) => boolean,
): TileContour {
  if (
    ![columns, rows].every((n) => Number.isSafeInteger(n) && n > 0) ||
    !Number.isSafeInteger(columns * rows)
  )
    throw RangeError('地形轮廓尺寸无效')
  const holes: Rect[] = [],
    edges: TileEdge[] = []
  const mask = new Uint8Array(columns * rows)
  for (let y = 0; y < rows; y++) {
    let run: Rect | undefined
    for (let x = 0; x < columns; x++) {
      if (open(x, y)) {
        if (run) run.w++
        else {
          run = { x, y, w: 1, h: 1 }
          holes.push(run)
        }
      } else {
        mask[y * columns + x] = 1
        run = undefined
      }
    }
  }
  function scan(horizontal: boolean) {
    const across = horizontal ? columns : rows,
      down = horizontal ? rows : columns
    const stride = horizontal ? columns : 1
    for (let v = 0; v <= down; v++) {
      let last: TileEdge | undefined
      for (let u = 0; u < across; u++) {
        const x = horizontal ? u : v,
          y = horizontal ? v : u
        const i = y * columns + x
        const delta = (v === down ? 0 : mask[i]) - (v ? mask[i - stride] : 0)
        if (!delta) {
          last = undefined
          continue
        }
        const side = horizontal ? (delta > 0 ? 'north' : 'south') : delta > 0 ? 'west' : 'east'
        if (last && last.side === side) last.span++
        else {
          last = { x, y, side, span: 1 }
          edges.push(last)
        }
      }
    }
  }
  scan(true)
  scan(false)
  return { holes, edges }
}
