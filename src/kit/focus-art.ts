/** @file 地图交互框的目标占位。无画册时保留原有的普通人物范围。 */
import type { Game, NPC, Point, Rect } from '../engine/index.ts'
import { spriteInkBounds } from '../player/sprite-bounds.ts'
import { lookupArt, artStyle, npcCostume } from '../player/wardrobe.ts'
import type { Costume } from '../player/costume.ts'
import { spriteBounds, sampleSprite } from '../player/sprite-art.ts'

function covering(a: Rect | undefined, b: Rect) {
  if (!a) return b
  const x = Math.min(a.x, b.x),
    y = Math.min(a.y, b.y)
  return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y }
}

/** @brief 画面坐标上的占位，独立于脚下碰撞盒。保留可见的整套动作以及画册的偏移量。 */
export function focusArt(
  game: Game,
  npc: NPC,
  foot: Point & { scale?: number },
  visible?: Rect,
  fit: 'frame' | 'clip' | 'visible' = 'frame',
  pose?: (npc: NPC) => Costume,
) {
  if (
    fit === 'visible' &&
    visible &&
    [visible.x, visible.y, visible.w, visible.h].every(Number.isFinite) &&
    visible.w > 0 &&
    visible.h > 0
  )
    return visible
  const look = pose?.(npc) ?? npcCostume(game, npc)
  const art = lookupArt(game.events, look.slots)
  if (!art) return visible
  const { binding } = art
  const asset = art.source.asset,
    style = artStyle(look, binding)
  let at: Rect | undefined
  if (fit !== 'frame') {
    const sample = sampleSprite(asset, look.poses, look.time, style)
    at = spriteInkBounds(asset, sample.name, sample.options)
  } else at = spriteBounds(asset, style)
  if (!at) return visible
  const scale = foot.scale ?? 1
  return covering(visible, {
    x: foot.x + (at.x + look.x - npc.x + (binding.dx ?? 0)) * scale,
    y: foot.y + (at.y + look.y - npc.y + (binding.dy ?? 0)) * scale,
    w: at.w * scale,
    h: at.h * scale,
  })
}
