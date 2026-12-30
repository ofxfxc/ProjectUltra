/** @file 地图交互框的目标占位。无画册时保留原有的普通人物范围。 */
import type { Game, NPC, Point, Rect } from '../engine/index.ts'
import { lookupArt, artStyle } from '../player/wardrobe.ts'
import { costumeFrame } from '../player/costume.ts'
import { spriteBounds } from '../player/sprite-art.ts'

function covering(a: Rect | undefined, b: Rect) {
  if (!a) return b
  const x = Math.min(a.x, b.x),
    y = Math.min(a.y, b.y)
  return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y }
}

/** @brief 画面坐标上的占位，独立于脚下碰撞盒。保留可见的整套动作以及画册的偏移量。 */
export function focusArt(game: Game, npc: NPC, foot: Point & { scale?: number }, visible?: Rect) {
  const slots = ['npc/' + npc.id]
  if (npc.prefab) slots.push('prefab/' + npc.prefab)
  for (const tag of npc.tags ?? []) slots.push('tag/' + tag)
  const art = lookupArt(game.events, slots)
  if (!art) return visible
  const { binding } = art
  const at = spriteBounds(art.source.asset, artStyle(costumeFrame('npc'), binding))
  const scale = foot.scale ?? 1
  return covering(visible, {
    x: foot.x + (at.x + (binding.dx ?? 0)) * scale,
    y: foot.y + (at.y + (binding.dy ?? 0)) * scale,
    w: at.w * scale,
    h: at.h * scale,
  })
}
