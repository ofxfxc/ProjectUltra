/** @file 在装载时预估造型画幅，避免每个角色每一帧都读取整张地图。 */
import type { Projection } from '../../../engine/index.ts'
import { mounted, unfolding } from './mount.ts'
import type { ArtBook } from '../../../author/index.ts'
import type { CastItem, FieldAppearance } from '../../../kit/index.ts'
import type { Piece } from '../pieces.ts'
import { scrolling } from './panorama.ts'
import { anchorForSeat, pinned } from '../pin.ts'

/** @brief 留出随角色转向的挂件、脚底阴影和警觉标志。较大背景应使用地表层。 */
export function wardrobeBounds(art: ArtBook | undefined, pieces: readonly Piece[]) {
  const sizes = new Map<string, { w: number; h: number; dx: number; dy: number }>()
  for (const [slot, style] of Object.entries(art?.bindings ?? {})) {
    if (!/^(walker|npc|prefab|tag)\//.test(slot)) continue
    const source = art?.sources.find((v) => v.id === style.source)
    if (!source) continue
    let w = 48,
      h = 52
    if (style.scale)
      for (const clip of Object.values(source.asset.clips))
        for (const f of clip.frames) {
          const frame = f.value.trim ?? f.value
          w = Math.max(w, frame.w * style.scale)
          h = Math.max(h, frame.h * style.scale)
        }
    sizes.set(slot, {
      w: w + Math.abs(style.dx ?? 0) * 2,
      h: h + Math.abs(style.dy ?? 0) * 2,
      dx: style.dx ?? 0,
      dy: style.dy ?? 0,
    })
  }
  const hangers = pieces.flatMap((p) => {
    const pin = pinned(p)
    if (!pin) return []
    const item = sizes.get('npc/' + p.id)
    const radius = Math.ceil(Math.hypot(item?.w ?? 48, item?.h ?? 52))
    return [{ to: pin.to, w: Math.abs(pin.dx) + radius, h: Math.abs(pin.dy) + pin.bob + radius }]
  })
  const objects = new Map(pieces.map((p) => [p.id, p]))
  const layers = new Map(pieces.filter((p) => p.scroll).map((p) => [p.id, scrolling(p)]))
  return ({ who }: CastItem, camera: Projection): FieldAppearance | undefined => {
    if (who.kind === 'prop') return
    const owner = who.kind === 'npc' ? who.npc.id : anchorForSeat(who.index)
    const slot =
      who.kind === 'npc' ? 'npc/' + owner : 'walker/' + (who.game.party[who.index].id ?? who.index)
    let area = sizes.get(slot)
    if (!area && who.kind === 'npc') {
      if (who.npc.prefab) area = sizes.get('prefab/' + who.npc.prefab)
      for (const tag of who.npc.tags ?? []) area ??= sizes.get('tag/' + tag)
    }
    let half = Math.max(72, Math.ceil((area?.w ?? 0) / 2) + 4),
      up = Math.max(112, (area?.h ?? 0) + 4),
      down = Math.max(32, Math.ceil((area?.h ?? 0) / 2) + 4)
    for (const pin of hangers)
      if (pin.to === owner) {
        half = Math.max(half, pin.w)
        up = Math.max(up, pin.h)
        down = Math.max(down, pin.h)
      }
    const w = Math.min(768, half * 2),
      h = Math.min(432, up + down)
    const p = objects.get(owner)
    const amount = unfolding(camera)
    const panel = p?.fold ? mounted(p.fold, amount) : undefined
    const lift = p?.lift ? p.lift * amount : undefined
    const parallax = layers.get(owner)
    // 循环轴由作者指定周期，另一个轴要容纳整张贴图。满屏时优先保留美术锚点，不能再预留脚下 16 像素。
    const x = -w / 2 + (parallax && w === 768 ? (area?.dx ?? 0) : 0)
    const y = parallax && h === 432 ? (area?.dy ?? 0) - h : -Math.min(up, h - 16)
    return {
      parallax,
      panel,
      upright: true,
      lift,
      kind: lift && p?.plane === 'floor' && !panel ? 'actor' : undefined,
      bounds: { x, y, w, h },
    }
  }
}
