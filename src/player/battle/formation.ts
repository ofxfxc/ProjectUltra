/** @file 双方阵型。立绘、光标、伤害、攻击轨迹和气泡共用同一个采样结果。 */
import type { Encounter, Point, Rect } from '../../engine/index.ts'
import { styles } from '../styles.ts'
import { costumeBounds } from '../wardrobe.ts'

/** @brief 立绘中心与缩放。clearance 可指定左侧给身体让出的距离。 */
export interface EnemyPlacement extends Point {
  scale: number
  clearance?: number
  /** @brief 相对中心且尚未缩放的立绘占区。选敌标记和说明会随姿势移动并给画面让位。 */
  extent?: Rect
  /** @brief 在场人数或排位改变时的过渡秒数，默认 0.24。设为 0 可立即定位。 */
  reflow?: number
}

/** @brief shift 从站定的 0 到闪避期间的 1，entrance 为尚未完成的入场比例。 */
export interface FormationContext {
  battle: Encounter
  index: number
  slot: number
  count: number
  shift: number
  entrance: number
}

/** @brief 当前占据敌方舞台的稳定下标。刚刚结束战斗的个体保留原位直至整段行动播完。 */
export function enemySlots(battle: Encounter): number[] {
  const { combat } = battle
  const leaving = new Set<number>()
  if (battle.stage === 'log')
    for (const row of combat.results)
      for (const change of row.changes) if (change.side === 'enemy') leaving.add(change.target)
  const slots: number[] = []
  combat.enemies.forEach((e, i) => {
    if (!e.reserve && (!e.outcome || leaving.has(i))) slots.push(i)
  })
  return slots
}

/** @brief 队员脚下坐标和缩放。 */
export interface PartyPlacement extends Point {
  scale: number
}

/** @brief index 始终是队伍中的稳定下标，slot 为本次显示的站位。 */
export interface PartyFormationContext {
  battle: Encounter
  index: number
  slot: number
  count: number
  entrance: number
}

/** @brief 默认的队员站位。三人以上排成多列，给左侧 TP 条和中央战斗框留出空间。 */
export function partyAnchor(count: number, slot: number): PartyPlacement {
  const columns = Math.max(1, Math.ceil(count / 3))
  const rows = Math.min(3, count - Math.floor(slot / 3) * 3)
  const scale = columns === 1 ? 1 : Math.min(0.82, 1.76 / columns)
  const x =
    columns === 1
      ? slot === 1
        ? 178
        : 126
      : 117 + Math.round((Math.floor(slot / 3) * 86) / (columns - 1))
  return { x, y: Math.round(156 + ((slot % 3) - (rows - 1) / 2) * 76), scale }
}

/**
 * @brief 一列最多三人，取完整画幅预留进攻和跳跃空间。整列共用上限，换动作不改变人物大小。
 * @details 高个子先下移脚底，仍超出时再等比缩小。换阵取新的在场编号，再交给作者的站位样式。
 */
function fitColumn(battle: Encounter, slots: readonly number[], slot: number, at: PartyPlacement) {
  const first = slot - (slot % 3)
  const rows = Math.min(3, slots.length - first)
  if (!rows) return at
  const start = partyAnchor(slots.length, first).y
  const end = start + 76 * (rows - 1)
  const room = rows === 3 ? 108 : rows === 2 ? 142 : 184
  let scale = at.scale
  let top = start
  for (let j = 0; j < rows; j++) {
    const i = slots[first + j]
    const id = battle.combat.party[i]?.id ?? String(i)
    const box = costumeBounds(battle.events, 'party/' + id, 'party')
    if (!box) continue
    const height = 12 - box.y
    const baseline = rows === 1 ? room : room + ((end - room) * j) / (rows - 1)
    if (height > 0) scale = Math.min(scale, (Math.floor(baseline) - 4) / height)
    // 第 j 行的位置是首尾两行的线性插值。反推首行最小高度，不遗漏中间的大幅角色。
    const t = rows === 1 ? 0 : j / (rows - 1)
    if (t < 1) top = Math.min(room, Math.max(top, Math.ceil((height * scale + 4 - end * t) / (1 - t))))
  }
  const y = rows === 1 ? top : Math.round(top + ((end - top) * (slot - first)) / (rows - 1))
  return { ...at, y, scale }
}

/** @brief 查询队员站位并应用样式。移动、受击和出招在此基础上叠加。 */
export function partyPlacement(
  battle: Encounter,
  index: number,
  entrance = 0,
  slots: readonly number[] = battle.combat.fielded,
): PartyPlacement {
  const slot = Math.max(0, slots.indexOf(index))
  const count = Math.max(1, slots.length)
  const at = fitColumn(battle, slots, slot, partyAnchor(count, slot))
  return styles.party.resolve(
    battle.events,
    { ...at, x: at.x - Math.round(12 * entrance * entrance) },
    { battle, index, slot, count, entrance },
  )
}

/** @brief 默认站位，无需创建战斗，可用于美术工具和对白预览。 */
export function foeAnchor(count: number, index: number, shift = 0, entrance = 0): Point {
  const single = count === 1
  const column = count > 3 ? Math.floor(index / 3) : 0
  const rows = count > 3 ? Math.min(3, count - column * 3) : count
  const last = Math.max(1, Math.ceil(count / 3) - 1)
  const rest = single ? 560 : count > 3 ? 480 + (column * 194) / last : index % 2 === 0 ? 572 : 511
  const dodge = single ? 643 : count > 3 ? 555 + (column * 140) / last : 609
  return {
    x: Math.round(rest + (dodge - rest) * shift + 28 * entrance * entrance),
    y: single
      ? Math.round(102 + 11 * shift)
      : Math.round((((index % 3) + 0.5) * (240 + 20 * shift)) / rows),
  }
}

/** @brief 将当前遭遇的样式按一次采样合并。传入相同的过渡进度可以将插件特效对齐到敌人。 */
export function enemyPlacement(
  battle: Encounter,
  index: number,
  shift = 0,
  entrance = 0,
  slots: readonly number[] = enemySlots(battle),
): EnemyPlacement {
  const n = Math.max(1, slots.length)
  const slot = Math.max(0, slots.indexOf(index))
  const rest = n === 1 ? 1 : n === 2 ? 0.54 : n === 3 ? 0.37 : Math.min(0.32, 0.88 / Math.ceil(n / 3))
  const scale = rest + ((n === 1 ? 0.75 : Math.min(0.31, rest)) - rest) * shift
  const at = foeAnchor(n, slot, shift, entrance)
  const pose = styles.formation.resolve(
    battle.events,
    { ...at, scale },
    { battle, index, slot, count: n, shift, entrance },
  )
  return { ...pose, clearance: pose.clearance ?? Math.round(116 * pose.scale) }
}
