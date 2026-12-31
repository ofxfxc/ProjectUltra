/** @file 出场对象的投影、深度和临时裁片。布局为纯函数，便于离线检查遮挡。 */
import type { Projection, Rect, Point3, Projected } from '../../engine/index.ts'
import { actorBounds } from '../../player/effects/local-pose.ts'
import { foldPanel, type FieldPanel, type PanelPose } from './panels.ts'
import type { Parallax, ParallaxItem } from './parallax.ts'
import type { CastItem } from '../cast.ts'

/** @brief 物件可以贴到地上、竖立、画在前景或暂时隐藏。bounds 以物件脚底为原点。 */
export interface FieldAppearance {
  /** @brief 提供视差参数时仅绘制屏幕图层，跳过空间遮挡和拾取。 */
  parallax?: Parallax
  kind?: 'ground' | 'actor' | 'front' | 'hidden'
  /** @brief 指定后按物件锚点立起贴图，沿几何面逐像素处理遮挡。 */
  panel?: PanelPose
  /** @brief 按经过锚点的立面计算角色与地形之间的深度。 */
  upright?: boolean
  bounds?: Rect
  lift?: number
  scale?: number
  flip?: boolean
  /** @brief 省略时以 npc 或 walker 标识作为拾取 ID。 */
  id?: string
}

/** @brief 投影后的角色或道具。保留锚点、屏幕位置、排序深度以及拾取编号。 */
export interface FieldCard {
  item: CastItem
  id?: string
  bounds: Rect
  point: Point3
  screen: Projected
  order: Point3
  depth: number
  appearance: FieldAppearance
  front: boolean
}

const standard = { x: -72, y: -112, w: 144, h: 144 }

/** @brief 生成地表顺序与竖立对象队列。视角转动时按镜头深度重排，完全俯视时保留足底顺序。 */
export function fieldCards(
  camera: Projection,
  cast: readonly CastItem[],
  appearance?: (item: CastItem, camera: Projection) => FieldAppearance | undefined,
) {
  const terrain: CastItem[] = [],
    cards: FieldCard[] = [],
    panels: FieldPanel[] = [],
    layers: ParallaxItem[] = []
  for (const item of cast) {
    if (!item.alpha) continue
    const look = appearance?.(item, camera) ?? {}
    const kind = look.kind ?? (item.plane < 0 ? 'ground' : item.plane > 0 ? 'front' : 'actor')
    if (kind === 'hidden') continue
    if (look.parallax) {
      layers.push({ item, layer: look.parallax, bounds: look.bounds })
      continue
    }
    if (kind === 'ground' && !look.panel) {
      terrain.push(item)
      continue
    }
    const { x, y, foot, who } = item
    const point = { x, y: foot, z: look.lift ?? 0 }
    const order = { x, y, z: 0 }
    const source = look.bounds ?? standard
    const area = item.effects && !look.panel ? actorBounds(source, item.effects) : source
    const bounds = { x: Math.floor(x + area.x), y: Math.floor(foot + area.y), w: area.w, h: area.h }
    const id =
      look.id ??
      (who.kind === 'npc' ? who.npc.id : who.kind === 'walker' ? 'walker/' + who.index : who.id)
    if (look.panel) {
      panels.push({
        item,
        id,
        bounds,
        depth: camera.local(point).z,
        face: foldPanel(point, bounds, look.panel, look.scale, look.flip),
      })
      continue
    }
    const screen = camera.project(point)
    if (!screen) continue
    cards.push({
      item,
      id,
      bounds,
      point,
      screen,
      order,
      depth: camera.local(order).z,
      appearance: look,
      front: kind === 'front',
    })
  }
  cards.sort(
    (a, b) =>
      Number(a.front) - Number(b.front) ||
      a.item.plane - b.item.plane ||
      a.depth - b.depth ||
      a.item.y - b.item.y,
  )
  panels.sort((a, b) => a.depth - b.depth || a.item.plane - b.item.plane || a.item.y - b.item.y)
  return { terrain, cards, panels, layers }
}
