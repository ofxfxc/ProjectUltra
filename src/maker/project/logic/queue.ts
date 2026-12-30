/** @file 房间动作按声明次序排队。遇到对话、存档界面、战斗或切图就交还控制权。 */
import {
  worldCamera,
  topActivity,
  type Game,
  type GameScope,
  type World,
  type TriggerEdge,
} from '../../../engine/index.ts'
import { sfx } from '../../../player/index.ts'
import { send } from '../signals.ts'
import type { RoomRule, Order } from './model.ts'

type Pending = { id: string; index: number }
export function idle(w: World) {
  return !w.dialogue && !w.shop && !w.encounter && !topActivity(w.events)
}
function perform(a: Order, w: World) {
  switch (a.type) {
    case 'hold':
      w.orderFollower(0, { mode: 'stay', facing: a.dir === 'keep' ? undefined : a.dir })
      return
    case 'depart':
      w.orderFollower(0, {
        mode: 'go',
        target: { x: a.x, y: a.y },
        speed: a.speed,
        facing: a.dir === 'keep' ? undefined : a.dir,
      })
      return
    case 'recall':
      w.orderFollower(0, { mode: 'return', speed: a.speed })
      return
    case 'wire':
      send(w, a.channel, a.write)
      return
    case 'call':
      w.interact(a.actor)
      return
    case 'focus':
      worldCamera(w)?.director.select(a.shot, a.snap)
      return
    case 'sound':
      sfx(a.sound)
      return
  }
}

/** @brief 单次采样中，每个动作最多排队一次。超大步长跳过的偶数次翻转相互抵消。 */
export class Orders {
  private rows: Pending[] = []
  private offset = 0
  private readonly byId: Map<string, RoomRule>
  private readonly size: number
  constructor(rules: readonly RoomRule[]) {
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
      try {
        perform(this.byId.get(id)!.actions[index], w)
      } catch (error) {
        scope.diagnostics.fault(
          'room-action',
          id + '/' + index,
          error,
          scope.owner,
          scope.events.current,
        )
      }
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
