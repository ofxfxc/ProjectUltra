/** @file 项目内稳定的物品、装备编号。仅在写入存档与内容迁移之后换算下标。 */
import type { GameSave } from './checkpoint.ts'
import type { Loadout } from './equipment.ts'

function validate(keys: unknown, scope: string): asserts keys is string[] {
  if (!Array.isArray(keys)) throw new RangeError(scope + ' 不是编号数组')
  const seen = new Set<string>()
  for (const key of keys) {
    if (typeof key !== 'string' || !key.trim() || seen.has(key))
      throw new RangeError(scope + ' 存在空白、缺失或重复的编号')
    seen.add(key)
  }
}
function order(list: readonly { id?: string }[], scope: string) {
  if (!list.length) return []
  if (!list.some((row) => row.id !== undefined)) return
  const ids = list.map((row) => row.id)
  validate(ids, scope)
  return Object.freeze(ids)
}
function mapping(old: unknown, current: readonly string[] | undefined, scope: string) {
  validate(old, scope)
  if (!current) throw new RangeError(scope + ' 缺少现用编号，无法对齐')
  const targetKeys = current
  const table = new Map(current.map((id, i) => [id, i]))
  const map = old.map((key) => table.get(key) ?? -1)
  function align(values: number[]) {
    if (!Array.isArray(values) || values.length !== map.length)
      throw new RangeError(scope + ' 目录长度不符')
    const updated: number[] = targetKeys.map(() => 0)
    for (let i = 0; i < map.length; i++) {
      const target = map[i]
      if (target === -1) {
        if (values[i] !== 0) throw new RangeError(scope + ' 的 ' + oldKeys[i] + ' 仍有库存，须先迁移')
      } else updated[target] = values[i]
    }
    return updated
  }
  const oldKeys = old
  function worn(slots: Loadout) {
    for (const key of ['weapon', 'armor', 'armor2'] as const) {
      const index = slots[key]
      if (index === undefined) continue
      if (!Number.isSafeInteger(index) || !Number.isSafeInteger(map[index]) || map[index] < 0)
        throw new RangeError('无法恢复装备 ' + key + '，请先迁移这个槽位')
      slots[key] = map[index]
    }
  }
  return { align, worn }
}
/** @internal 只在项目声明稳定编号的目录上写入映射，不改变旧版纯下标存档。 */
export class CatalogOrder {
  private readonly items?: readonly string[]
  private readonly gear?: readonly string[]
  constructor(items: readonly { id?: string }[], gear: readonly { id?: string }[]) {
    this.items = order(items, 'itemIds')
    this.gear = order(gear, 'gearIds')
  }
  itemIndex(id: string) {
    return this.items?.indexOf(id) ?? -1
  }
  gearIndex(id: string) {
    return this.gear?.indexOf(id) ?? -1
  }
  snapshot() {
    return {
      ...(this.items?.length ? { itemIds: this.items.slice() } : {}),
      ...(this.gear?.length ? { gearIds: this.gear.slice() } : {}),
    }
  }
  /** @brief 只对迁移后的私有副本进行重排。新物品从零开始，不重复发放初始奖励。 */
  apply(save: GameSave) {
    const a = save.campaign
    if (!a) return
    if (a.itemIds !== undefined) {
      const { align } = mapping(a.itemIds, this.items, 'itemIds')
      save.items = align(save.items)
      if (a.storage !== undefined) a.storage = align(a.storage)
      if (a.pending !== undefined) a.pending = align(a.pending)
    }
    if (a.gearIds !== undefined) {
      const { align, worn } = mapping(a.gearIds, this.gear, 'gearIds')
      a.gear = align(a.gear)
      if (!Array.isArray(a.equipped)) throw new RangeError('缺少装备栏')
      a.equipped.forEach(worn)
    }
  }
}
