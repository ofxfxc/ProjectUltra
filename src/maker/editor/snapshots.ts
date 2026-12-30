/** @file 历史只共享经 readDraft 校验过的地面。画笔、外部导入和撤销副本仍互相隔离。 */
import { district, districts } from '../project/atlas.ts'
import type { Draft } from '../project/draft.ts'
import { patchKeys, type Ground, type Plate } from '../project/ground.ts'

function tiles(a: number[] | undefined, b: number[]) {
  if (a) {
    let i = 0
    while (i < b.length && a[i] === b[i]) i++
    if (i === b.length) return a
  }
  Object.freeze(b)
  return b
}

function samePlate(a: Plate, b: Plate) {
  return a.cell === b.cell && a.edge === b.edge && a.channel === b.channel && a.write === b.write
}

/** @brief 相邻版本共享整张未变的地图。只改变一层图块时同样复用其他层和踏板。 */
function reuse(old: Ground | undefined, g: Ground) {
  g.base = tiles(old?.base, g.base)
  let same = old?.base === g.base
  for (const key of patchKeys) {
    const layer = g.layers[key],
      previous = old?.layers[key]
    if (layer) g.layers[key] = tiles(previous, layer)
    if (previous !== g.layers[key]) same = false
  }
  if (
    old &&
    old.plates.length === g.plates.length &&
    g.plates.every((p, i) => samePlate(p, old.plates[i]))
  ) {
    if (same) return old
    g.plates = old.plates
  } else {
    for (const p of g.plates) Object.freeze(p)
    Object.freeze(g.plates)
  }
  Object.freeze(g.layers)
  return Object.freeze(g)
}

/** @brief 仅对已复制、已校验的新状态执行。返回地面是否变化，供文本去重跳过大数组。 */
export function keepFloors(next: Draft, previous?: Draft) {
  let changed = false
  for (const [id, page] of districts(next)) {
    const map = page.map
    const before = previous && district(previous, id)?.map.ground
    if (map.ground) map.ground = reuse(before, map.ground)
    if (before !== map.ground) changed = true
  }
  return changed
}

/** @brief 对快照共享的图层只计一次。踏板对象独立估算，未改变的场景不重复收费。 */
export function floorBudget() {
  const seen = new Set<object>()
  return (d: Draft) => {
    let size = 0
    for (const [, page] of districts(d)) {
      const g = page.map.ground
      if (!g || seen.has(g)) continue
      seen.add(g)
      for (const sheet of [g.base, ...Object.values(g.layers), g.plates]) {
        if (seen.has(sheet)) continue
        seen.add(sheet)
        size += 128 + sheet.length * (sheet === g.plates ? 112 : 8)
      }
    }
    return size
  }
}
