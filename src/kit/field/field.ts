/** @file 把已有地图和角色画笔合成带深度与拾取数据的一帧。 */
import type { Game, Projection } from '../../engine/index.ts'
import type { Ink } from '../../player/paint.ts'
import { PixelStage, type PixelHit } from '../../player/space/stage.ts'
import type { PixelTexture } from '../../player/space/billboard.ts'
import { collectCast, paintCastItem, type Cast, type CastItem } from '../cast.ts'
import { fieldCards, type FieldAppearance } from './cards.ts'
import { image, InkSheet, paper } from './sheet.ts'

/** @brief 地面按地图坐标绘制。立体场景可使用同一张地面纹理铺台阶或竖起墙面。 */
export interface FieldPaint {
  terrain: (c: Ink) => void
  build?: (stage: PixelStage, floor: PixelTexture) => void
  /** @brief 缺省时保留背景画笔已绘制的天空。 */
  background?: number
  cast?: Cast
  appearance?: (item: CastItem) => FieldAppearance | undefined
}

/** @brief 复用画布、深度和动态演员图集。一次 draw、随后任意次 pick 均对应同一镜头快照。 */
export class ProjectedField {
  readonly stage: PixelStage
  private base?: Ink
  private batch?: InkSheet
  private ready = false
  constructor(width = 768, height = 432, pixel = 2) {
    this.stage = new PixelStage(width, height, pixel)
  }
  /** @brief 按逻辑屏幕坐标拾取。未完成第一帧或绘制出错时不返回过期目标。 */
  pick(x: number, y: number): PixelHit | undefined {
    return this.ready ? this.stage.pick(x, y) : undefined
  }

  /** @brief 将底图和地面物件一次投影，在三维几何体之间绘制角色，最后提交到目标画布。 */
  draw(c: Ink, game: Game, time: number, camera: Projection, paint: FieldPaint) {
    this.ready = false
    const stage = this.stage
    const { width: w, height: h } = stage
    const base = (this.base ??= paper(w, h))
    const batch = (this.batch ??= new InkSheet(Math.max(w, 768), Math.max(h, 432)))
    const cast = collectCast(base, game, time, paint.cast)
    const { terrain, cards } = fieldCards(camera, cast, paint.appearance)
    base.clearRect(0, 0, w, h)
    base.save()
    try {
      base.beginPath()
      paint.terrain(base)
      for (const item of terrain) paintCastItem(base, item)
    } finally {
      base.restore()
    }
    const floor = image(base)
    stage.begin(camera, paint.background)
    stage.surface(
      { at: { x: 0, y: 0, z: 0 }, across: { x: w, y: 0, z: 0 }, down: { x: 0, y: h, z: 0 } },
      floor,
      'field/floor',
    )
    paint.build?.(stage, floor)
    try {
      for (const { point, screen, id, bounds, order, front, item, appearance } of cards) {
        const { x, y, w: sw, h: sh } = bounds
        const { scale = 1, flip } = appearance
        const ax = point.x - x,
          ay = point.y - y
        const unit = scale * screen.scale
        const left = screen.x - (flip ? sw - ax : ax) * unit,
          top = screen.y - ay * unit
        if (left + sw * unit <= 0 || left >= w || top + sh * unit <= 0 || top >= h) continue
        batch.add(bounds, item.draw, (atlas, source) =>
          stage.sprite(point, atlas, id, {
            source,
            scale,
            flip,
            anchorX: flip ? 1 - ax / sw : ax / sw,
            anchorY: ay / sh,
            cutoff: 1,
            opacity: item.alpha,
            depthAt: order,
            through: 'field/floor',
            overlay: front,
          }),
        )
      }
      batch.flush()
    } finally {
      batch.clear()
    }
    stage.present(c)
    this.ready = true
  }
}
