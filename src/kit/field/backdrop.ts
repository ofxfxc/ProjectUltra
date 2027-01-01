/** @file 可折叠的布景跟随地表投影缓存。绘制和拾取顺序不可拆开。 */
import type { FieldPanel } from './panels.ts'
import { stampId, type InkVersion, type StampKey } from './stamp.ts'

/**
 * @brief 只把从绘制顺序起点到第一个动态面之前的布景放进地表缓存。
 * @details 后面的面仍能复用自己的图案，但不能提前混合或改写命中顺序。版本回调每面只求值一次。
 */
export function backdrop(
  layer: InkVersion | undefined,
  panels: readonly FieldPanel[],
  stamp?: StampKey,
) {
  const versions = panels.map((p) => stamp?.(p.item))
  if (layer === undefined || (typeof layer === 'number' && !Number.isFinite(layer)))
    return { versions, key: undefined, prefix: 0 }
  const rows: unknown[] = [layer]
  for (let i = 0; i < panels.length; i++) {
    const { bounds, face, id, item } = panels[i]
    const key = stampId(versions[i], bounds)
    if (!key) break
    rows.push([key, bounds.w, bounds.h, item.alpha, id, face.at, face.across, face.down])
  }
  return { versions, key: JSON.stringify(rows), prefix: rows.length - 1 }
}
