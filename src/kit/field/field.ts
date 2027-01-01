/** @file 把已有地图和角色画笔合成带深度与拾取数据的一帧。 */
import type { Game, Projection } from '../../engine/index.ts'
import type { Ink } from '../../player/paint.ts'
import { PixelStage, type PixelHit } from '../../player/space/stage.ts'
import type { PixelTexture } from '../../player/space/billboard.ts'
import { collectCast, paintCastItem, type Cast, type CastItem } from '../cast.ts'
import { fieldCards, type FieldAppearance } from './cards.ts'
import { floorVersion, type StampKey } from './stamp.ts'
import { backdrop } from './backdrop.ts'
import { ParallaxPaint } from './parallax.ts'
import { Scenery } from './scenery.ts'
import { image, InkSheet, paper } from './sheet.ts'

/** @brief 地面按地图坐标绘制。立体场景可使用同一张地面纹理铺台阶或竖起墙面。 */
export interface FieldPaint {
  terrain: (c: Ink) => void
  build?: (stage: PixelStage, floor: PixelTexture) => void
  /** @brief 缺省时保留背景画笔已绘制的天空。 */
  background?: number
  /** @brief 地表画笔的内容版本。未提供时或贴地物件缺少内容版本时逐帧绘制。 */
  terrainKey?: string | number
  /** @brief 为反复出现的贴地动画帧保留至多 2 MiB 的基准与差异。需要稳定的 terrainKey 和 stampKey，build 应只读地面像素。 */
  cacheGroundFrames?: boolean
  /** @brief 可选的纯画笔缓存键。相同键与画幅须产生相同像素。LocalStamp 仅需局部像素相同，位置在画框内换算。返回 undefined 每次重画。 */
  stampKey?: StampKey
  /** @brief build 的内容版本。与 terrainKey 同时提供才会缓存投影，镜头和背景色变化自动失效。 */
  buildKey?: string | number
  cast?: Cast
  appearance?: (item: CastItem, camera: Projection) => FieldAppearance | undefined
}

/** @brief 复用画布、深度和动态演员图集。一次 draw、随后任意次 pick 均对应同一镜头快照。 */
export class ProjectedField {
  readonly stage: PixelStage
  private base?: Ink
  private batch?: InkSheet
  private readonly curtains = new ParallaxPaint()
  private readonly scenery = new Scenery()
  private ready = false
  constructor(width = 768, height = 432, pixel = 2) {
    this.stage = new PixelStage(width, height, pixel)
  }
  /** @brief 按逻辑屏幕坐标拾取。未完成第一帧或绘制出错时不返回过期目标。 */
  pick(x: number, y: number): PixelHit | undefined {
    return this.ready ? this.stage.pick(x, y) : undefined
  }

  /** @brief 最近一次成功绘制的拾取范围，供屏幕标注与交互提示避让。 */
  visibleBounds(id: string) {
    return this.ready ? this.stage.visibleBounds(id) : undefined
  }

  /** @brief 将底图和地面物件一次投影，在三维几何体之间绘制角色，最后提交到目标画布。 */
  draw(c: Ink, game: Game, time: number, camera: Projection, paint: FieldPaint) {
    this.ready = false
    const stage = this.stage
    const { width: w, height: h } = stage
    const base = (this.base ??= paper(w, h))
    const batch = (this.batch ??= new InkSheet(Math.max(w, 768), Math.max(h, 432)))
    const cast = collectCast(base, game, time, paint.cast, camera)
    const { terrain, cards, panels, layers } = fieldCards(camera, cast, paint.appearance)
    // 作者提供的静态缓存键不含临时姿态。只跳过本帧带有姿态或表情的物体。
    const key = paint.stampKey
    const stamp =
      key && cast.some((row) => row.effects)
        ? (row: CastItem) => (row.effects ? undefined : key(row))
        : key
    const floor = this.scenery.sample(
      floorVersion(paint.terrainKey, terrain, stamp),
      () => {
        base.clearRect(0, 0, w, h)
        base.save()
        try {
          base.beginPath()
          paint.terrain(base)
          for (const item of terrain) paintCastItem(base, item)
        } finally {
          base.restore()
        }
        return image(base)
      },
      paint.cacheGroundFrames && terrain.length ? paint.terrainKey : undefined,
    )
    const scene = backdrop(paint.buildKey, panels, stamp)
    const walls = (first: number, end: number) => {
      for (let i = first; i < end; i++) {
        const { item, bounds, id, face } = panels[i]
        batch.add(
          bounds,
          item.draw,
          (atlas, source) => stage.surface(face, atlas, id, { source, cutoff: 1, opacity: item.alpha }),
          scene.versions[i],
        )
      }
    }
    try {
      const included = this.scenery.project(
        stage,
        camera,
        paint.background,
        floor,
        scene.key,
        () => paint.build?.(stage, floor),
        () => {
          walls(0, scene.prefix)
          batch.flush()
        },
      )
      walls(included ? scene.prefix : 0, panels.length)
      for (const { point, screen, id, bounds, order, front, item, appearance } of cards) {
        const { x, y, w: sw, h: sh } = bounds
        const { scale = 1, flip } = appearance
        const ax = point.x - x,
          ay = point.y - y
        const unit = scale * screen.scale
        const left = screen.x - (flip ? sw - ax : ax) * unit,
          top = screen.y - ay * unit
        if (left + sw * unit <= 0 || left >= w || top + sh * unit <= 0 || top >= h) continue
        batch.add(
          bounds,
          item.draw,
          (atlas, source) =>
            stage.sprite(point, atlas, id, {
              source,
              scale,
              flip,
              anchorX: flip ? 1 - ax / sw : ax / sw,
              anchorY: ay / sh,
              cutoff: 1,
              opacity: item.alpha,
              depthAt: order,
              upright: appearance.upright,
              through: 'field/floor',
              overlay: front,
            }),
          stamp?.(item),
        )
      }
      batch.flush()
    } finally {
      batch.clear()
    }
    for (const layer of layers)
      if (!layer.layer.front) this.curtains.draw(c, camera.pose, time, w, h, layer, stamp)
    stage.present(c)
    for (const layer of layers)
      if (layer.layer.front) this.curtains.draw(c, camera.pose, time, w, h, layer, stamp)
    this.ready = true
  }
}
