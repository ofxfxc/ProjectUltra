/** @file 房间动作按声明次序排队。遇到对话、存档界面、战斗或切图就交还控制权。 */
import {
  topActivity,
  type Game,
  type GameScope,
  type World,
  type TriggerEdge,
} from '../../../engine/index.ts'
import type { Course } from '../movement.ts'
import { dispatch } from './order.ts'
import type { RoomRule } from './model.ts'

type Pending = { id: string; index: number }
export function idle(w: World) {
  return !w.dialogue && !w.shop && !w.encounter && !topActivity(w.events)
}

/** @brief 单次采样中，每个动作最多排队一次。超大步长跳过的偶数次翻转相互抵消。 */
export class Orders {
  private rows: Pending[] = []
  private offset = 0
  private readonly byId: Map<string, RoomRule>
  private readonly size: number
  private readonly paths: readonly Course[]
  constructor(rules: readonly RoomRule[], paths: readonly Course[] = []) {
    this.paths = paths
    this.byId = new Map(rules.map((row) => [row.id, row]))
    this.size = rules.reduce((n, r) => n + r.actions.length, 0)
  }
  add(rule: RoomRule, e: TriggerEdge) {
    for (const [index, a] of rule.actions.entries()) {
      if (a.phase !== e.phase) continue
      if (a.type === 'wire' && a.write === 'toggle' && e.count % 2 === 0) continue
      this.rows.push({ id: rule.id, index })
    }
  }
  /** @brief 动作本身可能存档，故在调用外部脚本前先移过当前项。 */
  flush(game: Game, scope: GameScope) {
    const w = game.world
    while (this.offset < this.rows.length) {
      if (scope.disposed || !idle(w) || game.battle) return false
      const { id, index } = this.rows[this.offset++]
      dispatch(scope, game, id, index, this.byId.get(id)!.actions[index], this.paths)
    }
    this.offset = 0
    this.rows.length = 0
    return !scope.disposed && idle(w) && !game.battle
  }
  save() {
    return this.rows.slice(this.offset).map((a) => ({ ...a }))
  }
  restore(raw: unknown) {
    if (!Array.isArray(raw) || raw.length > this.size) return false
    const rows: Pending[] = []
    const seen = new Set<string>()
    for (const r of raw) {
      const rule = this.byId.get(r?.id),
        i = r?.index
      if (!rule || !Number.isInteger(i) || i < 0 || i >= rule.actions.length || seen.has(r.id + '/' + i))
        return false
      seen.add(r.id + '/' + i)
      rows.push({ id: rule.id, index: i })
    }
    this.rows = rows
    this.offset = 0
    return true
  }
}
