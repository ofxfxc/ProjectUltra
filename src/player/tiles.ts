import type { TileBoard } from '../engine/tiles/board.ts'
import { tileFrame, tileAt, type TileMap } from '../engine/tiled.ts'
import type { Point } from '../engine/world.ts'

/**
 * @brief 仅绘制相机可见的格子，保留图层透明度和翻转标记。
 * @param ctx 已按游戏逻辑尺寸设置的上下文。
 * @param map importTiled 返回的地图。
 * @param camera 相机左上角的世界坐标。
 * @param images 按 firstgid 提供的图集。尚未加载的图集暂时跳过。
 * @param foreground 传 true 时只绘制前景层，可在角色绘制后调用。
 * @param board 房间的 world.tiles。省略时绘制原图。
 * @param seconds 场景逻辑时间，单位为秒。前后景传相同值，省略时停在首帧。
 */
export function drawTiles(
  ctx: CanvasRenderingContext2D,
  map: TileMap,
  camera: Point,
  images: Readonly<Record<number, CanvasImageSource>>,
  foreground = false,
  seconds = 0,
  board?: TileBoard,
): void {
  const { tileWidth: w, tileHeight: h, tilesets } = map
  if (board && map.room.id !== board.room) throw RangeError('地图与格子板的房间不一致')
  if (!Number.isFinite(seconds * 1000) || seconds < 0) throw new RangeError('无效动画时间')
  const dxView = camera.x + ctx.canvas.width / 2 - (map.parallaxOrigin?.x ?? 0)
  const dyView = camera.y + ctx.canvas.height / 2 - (map.parallaxOrigin?.y ?? 0)
  ctx.save()
  ctx.imageSmoothingEnabled = false
  const alpha = ctx.globalAlpha
  for (const layer of map.layers) {
    if (layer.foreground !== foreground || layer.opacity <= 0) continue
    ctx.globalAlpha = alpha * layer.opacity
    // 用视口中心相对于地图视差原点的位移计算每一层，最后一次性对齐像素。
    const x0 = Math.round(layer.x - camera.x + dxView * (1 - (layer.parallax?.x ?? 1)))
    const y0 = Math.round(layer.y - camera.y + dyView * (1 - (layer.parallax?.y ?? 1)))
    const firstX = layer.chunks?.bounds.x ?? 0,
      firstY = layer.chunks?.bounds.y ?? 0
    const left = Math.max(firstX, Math.floor(-x0 / w))
    const top = Math.max(firstY, Math.floor(-y0 / h))
    const right = Math.min(firstX + layer.width, Math.ceil((ctx.canvas.width - x0) / w))
    const bottom = Math.min(firstY + layer.height, Math.ceil((ctx.canvas.height - y0) / h))
    for (let row = top; row < bottom; row++) {
      for (let col = left; col < right; col++) {
        const raw =
          (layer.editable ? board?.get(layer.name, col, row) : undefined) ?? tileAt(layer, col, row) ?? 0
        // 清除四个高位，包括正交地图不使用的六边形旋转位。
        const gid = raw & 0x0fffffff
        if (!gid) continue
        let i = tilesets.length - 1
        while (i >= 0 && tilesets[i].firstgid > gid) i--
        const set = tilesets[i]
        if (!set) continue
        const image = images[set.firstgid]
        const id = set.animations ? tileFrame(set, gid - set.firstgid, seconds) : gid - set.firstgid
        if (!image || (set.count !== undefined && id >= set.count)) continue
        const sx = set.margin + (id % set.columns) * (w + set.spacing)
        const sy = set.margin + Math.floor(id / set.columns) * (h + set.spacing)
        const x = x0 + col * w
        const y = y0 + row * h
        if (!(raw & 0xe0000000)) {
          ctx.drawImage(image, sx, sy, w, h, x, y, w, h)
          continue
        }
        // 先交换局部坐标轴，再做水平与垂直翻转。
        const dx = raw & 0x80000000 ? -w : w
        const dy = raw & 0x40000000 ? -h : h
        const diagonal = raw & 0x20000000
        ctx.save()
        ctx.transform(
          diagonal ? 0 : dx,
          diagonal ? dy : 0,
          diagonal ? dx : 0,
          diagonal ? 0 : dy,
          dx < 0 ? x + w : x,
          dy < 0 ? y + h : y,
        )
        ctx.drawImage(image, sx, sy, w, h, 0, 0, 1, 1)
        ctx.restore()
      }
    }
  }
  ctx.restore()
}
