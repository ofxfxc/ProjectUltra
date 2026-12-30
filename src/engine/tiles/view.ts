/** @file 地图可视区域与拾取。画面和输入都以逻辑像素计，坐标对齐只在图层原点做一次。 */
import { tileAt, type TileLayer, type TileMap } from '../tiled.ts'
import type { Point, Rect } from '../world/model.ts'
import type { TileBoard } from './board.ts'

/**
 * @brief 相机和视差作用后的 (0,0) 格子位置与可见格号范围。右、下边界不含在范围内。
 * @param camera 相机左上角的世界像素。
 */
export function tileWindow(map: TileMap, layer: TileLayer, camera: Point, width = 768, height = 432) {
  const { tileWidth: w, tileHeight: h } = map
  const dx = camera.x + width / 2 - (map.parallaxOrigin?.x ?? 0)
  const dy = camera.y + height / 2 - (map.parallaxOrigin?.y ?? 0)
  const x = Math.round(layer.x - camera.x + dx * (1 - (layer.parallax?.x ?? 1)))
  const y = Math.round(layer.y - camera.y + dy * (1 - (layer.parallax?.y ?? 1)))
  const firstX = layer.chunks?.bounds.x ?? 0,
    firstY = layer.chunks?.bounds.y ?? 0
  const left = Math.max(firstX, Math.floor(-x / w))
  const top = Math.max(firstY, Math.floor(-y / h))
  const right = Math.min(firstX + layer.width, Math.ceil((width - x) / w))
  const bottom = Math.min(firstY + layer.height, Math.ceil((height - y) / h))
  return { x, y, left, top, right, bottom }
}

/** @brief 为绘制和选格提供同一份格子值，保留运行中明确写入的零。 */
export function visibleTile(layer: TileLayer, col: number, row: number, board?: TileBoard) {
  return (layer.editable ? board?.get(layer.name, col, row) : undefined) ?? tileAt(layer, col, row)
}

/** @brief 一次指针取样，可将 layer.name、col、row 直接交给 world.tiles.paint。 */
export interface TileHit {
  layer: TileLayer
  col: number
  row: number
  /** @brief 当前有效的图块编号，value 保留翻转位，gid 已清除翻转位。 */
  value: number
  gid: number
  /** @brief 图块在视口中的完整像素矩形，可能部分位于屏幕外。 */
  screen: Rect
}

/** @brief 视口和可选的运行时改格数据。includeEmpty 允许在块间的空格落笔。 */
export interface PickTilesOptions {
  width?: number
  height?: number
  board?: TileBoard
  includeEmpty?: boolean
}

/**
 * @brief 从最上层前景到最底层查找点击的格子。按格取样，不检查图集透明像素。
 * @param point 逻辑视口中的指针位置。浏览器客户端坐标需先按画布的显示比例换算。
 * @returns 每层至多一个结果。边界使用左闭右开、上闭下开。
 */
export function pickTiles(
  map: TileMap,
  camera: Point,
  point: Point,
  options: PickTilesOptions = {},
): TileHit[] {
  const { width = 768, height = 432, board, includeEmpty = false } = options
  if (board && board.room !== map.room.id) throw RangeError('地图与格子板的房间不一致')
  const { x, y } = point
  const { tileWidth: w, tileHeight: h } = map
  const hits: TileHit[] = []
  if (
    ![x, y, width, height, camera.x, camera.y].every(Number.isFinite) ||
    x < 0 ||
    y < 0 ||
    x >= width ||
    y >= height
  )
    return hits
  for (const front of [true, false]) {
    for (let i = map.layers.length - 1; i >= 0; i--) {
      const layer = map.layers[i]
      if (layer.foreground !== front || layer.opacity <= 0) continue
      const view = tileWindow(map, layer, camera, width, height)
      const col = Math.floor((x - view.x) / w),
        row = Math.floor((y - view.y) / h)
      if (col < view.left || col >= view.right || row < view.top || row >= view.bottom) continue
      const value = visibleTile(layer, col, row, board)
      if (value === undefined) continue
      const gid = value & 0x0fffffff
      if (gid || includeEmpty)
        hits.push({
          layer,
          col,
          row,
          value,
          gid,
          screen: { x: view.x + col * w, y: view.y + row * h, w, h },
        })
    }
  }
  return hits
}
