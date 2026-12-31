/** @file 给试跑和正式游戏装载相同的图集。没有画笔时引擎仍使用原判定和颜色。 */
import { readSpriteAsset, type ArtBook } from '../author/index.ts'
import type { Bullet, Plugin } from '../engine/index.ts'
import { drawAsset, sampleSpriteFrame, drawAssetRegion, wrapProjectile } from '../player/index.ts'
import { inkScale, invisible, inkPlacement } from './ink.ts'
import { pictureKind, pictureOf, type Picture } from './image.ts'

/** @brief 仅计算造型绘制的角度。改变图像朝向不使碰撞体或轨迹跟着转向。 */
export function tilt(b: Bullet, mode: Picture['turn']) {
  if (mode === 'upright') return 0
  if (mode === 'flight' && (b.dx || b.dy)) return Math.atan2(b.dy, b.dx)
  return b.angle
}
/** @brief 用原画库给发射轨安装可释放的造型插件，缺少图像时保留默认形状。 */
export function inkForShots(book: ArtBook): Plugin {
  const catalog = new Map(book.sources.map((s) => [s.id, readSpriteAsset(s.asset)]))
  const anchor = { x: 0.5, y: 0.5 }
  return {
    id: 'pier/art-shots',
    api: 1,
    setup(api) {
      wrapProjectile(
        api,
        pictureKind,
        ({ c, bullet: b }, next) => {
          const style = pictureOf(b)
          const sheet = style && catalog.get(style.source)
          if (!style || !sheet || !Object.hasOwn(sheet.clips, style.clip) || b.age < b.warning)
            return next()
          const h = b.shape?.type === 'rect' ? b.shape.height : b.radius * 2
          const w =
            b.shape?.type === 'rect'
              ? b.shape.width
              : b.shape?.type === 'capsule'
                ? b.shape.length + 2 * b.radius
                : h
          if (!(w && h)) return next()
          if (style.draw === 'over') next()
          const angle = tilt(b, style.turn)
          const x = Math.round(b.x),
            y = Math.round(b.y)
          if (angle) c.save()
          let hidden = false
          try {
            if (angle) {
              c.translate(x, y)
              c.rotate(angle)
            }
            if (style.fit === 'contain' || style.fit === 'stretch') {
              const factor = style.scale / 100
              const frame = sampleSpriteFrame(
                sheet,
                style.clip,
                (b.age - b.warning) * (style.rate / 100),
              )
              const dst = inkPlacement(
                sheet,
                style.clip,
                frame,
                w * factor,
                h * factor,
                style.fit === 'stretch',
              )
              if (!dst) hidden = true
              else {
                if (!angle) {
                  dst.x += x
                  dst.y += y
                }
                drawAssetRegion(c, sheet, dst.source, dst)
              }
            } else {
              const scale = (inkScale(sheet, style.clip, w, h) * style.scale) / 100
              const sample = drawAsset(
                c,
                sheet,
                angle ? 0 : x,
                angle ? 0 : y,
                [{ name: style.clip }],
                b.age - b.warning,
                {
                  anchor,
                  rate: style.rate / 100,
                  scale,
                },
              )
              hidden = invisible(sample.frame, scale)
            }
          } finally {
            if (angle) c.restore()
          }
          if (
            style.draw === 'beneath' ||
            (hidden && style.draw === 'instead' && b.rule !== 'decoration')
          )
            next()
        },
        -10,
      )
    },
  }
}
