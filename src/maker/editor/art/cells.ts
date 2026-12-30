/** @file 预览贴图的像素边界与命中共用同一个取整结果。素材过大时仍可输入格号。 */
export interface Cells {
  columns: number
  rows: number
}

interface Size {
  width: number
  height: number
}

/** @brief 整数倍放大、等比例缩小。细长图至少保留一个逻辑像素。 */
export function sheetWindow({ width: w, height: h }: Size) {
  const s = Math.min(368 / w, 240 / h)
  const scale = s >= 1 ? Math.floor(s) : s
  const width = Math.max(1, Math.round(w * scale))
  const height = Math.max(1, Math.round(h * scale))
  return {
    left: Math.round((384 - width) / 2),
    top: Math.round((256 - height) / 2),
    width,
    height,
    sx: width / w,
    sy: height / h,
  }
}

export function validCells({ width, height }: Size, { columns, rows }: Cells) {
  return (
    Number.isInteger(columns) &&
    Number.isInteger(rows) &&
    columns > 0 &&
    rows > 0 &&
    width % columns === 0 &&
    height % rows === 0
  )
}

/** @brief 从画布逻辑坐标拾取。右边和下边为开区间，格号 1 对应左上角。 */
export function cellAt(source: Size, grid: Cells, x: number, y: number) {
  if (!validCells(source, grid)) return
  const { left, top, width, height } = sheetWindow(source)
  const { columns, rows } = grid
  if (!(x >= left && y >= top && x < left + width && y < top + height)) return
  return (
    Math.floor(((x - left) * columns) / width) + Math.floor(((y - top) * rows) / height) * columns + 1
  )
}
