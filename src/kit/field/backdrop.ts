/** @file 可折叠的布景跟随地表投影缓存。绘制和拾取顺序不可拆开。 */
import type { FieldPanel } from './panels.ts'
import { stampId, type InkVersion, type StampKey } from './stamp.ts'

/**
 * @brief 同一批布景都具备有效版本时，才与底图一起保留。
 * @details 任意一个面不确定，就让所有面照原顺序绘制，不能把半透明的后置面提前到动态面之前。
 */
export function backdrop(
  layer: InkVersion | undefined,
  panels: readonly FieldPanel[],
  stamp?: StampKey,
) {
  const versions = panels.map((p) => stamp?.(p.item))
  if (layer === undefined || (typeof layer === 'number' && !Number.isFinite(layer)))
    return { versions, key: undefined, bake: false }
  const base = JSON.stringify([layer])
  if (!panels.length) return { versions, key: base, bake: false }
  const rows: unknown[] = [layer]
  for (let i = 0; i < panels.length; i++) {
    const { bounds, face, id, item } = panels[i]
    const key = stampId(versions[i], bounds)
    if (!key) return { versions, key: base, bake: false }
    rows.push([key, bounds.w, bounds.h, item.alpha, id, face.at, face.across, face.down])
  }
  return { versions, key: JSON.stringify(rows), bake: true }
}
