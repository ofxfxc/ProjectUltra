/** @file 在独立阵容上试算数值。只支持无需调用作品脚本就能确定的指令。 */
import type { Roster } from './roster.ts'
import type { Orders } from './orders.ts'
import type { ActionResult, BattleChange, BattleStatus, Command, Resolution } from './model.ts'
import { present } from './rules.ts'
import { resolveQueue } from './resolve.ts'

/** @brief 按结算顺序记录一次行动，不返回原始命令的可变参数。 */
export interface ForecastStep {
  readonly actor: number
  readonly action: Command['kind']
  readonly target: number
  readonly cost: number
  readonly gain: number
  readonly blocked?: ActionResult['blocked']
  readonly changes: readonly Readonly<BattleChange>[]
}

/** @brief 本次输入及已经确认的指令全部执行后的战场。不包含还没选择的行动、敌方回合和回合末的持续结算。 */
export interface TurnForecast {
  readonly party: readonly {
    readonly hp: number
    readonly defending: boolean
    readonly statuses: readonly Readonly<BattleStatus>[]
  }[]
  readonly enemies: readonly {
    readonly hp: number
    readonly mercy: number
    readonly tired: boolean
    readonly outcome?: Resolution
    readonly statuses: readonly Readonly<BattleStatus>[]
  }[]
  readonly items: readonly number[]
  readonly tp: number
  readonly won: boolean
  readonly steps: readonly ForecastStep[]
}

function scripted(r: Roster, actor: number, c: Command) {
  const enemy = r.foes[c.target]
  switch (c.kind) {
    case 'act': {
      // 在调用 Orders.preview 前排除条件函数，否则仅查询可用性就会执行作者逻辑。
      const act = enemy?.acts[c.index]
      return !!(act?.when || act?.perform)
    }
    case 'attack':
      return !!enemy?.react
    case 'spare':
      return !!enemy?.onRefuse
    case 'magic': {
      const effect = r.heroes[actor]?.skills[c.index]?.effect
      if (!effect || effect.damage === undefined || effect.pacify) return false
      return effect.all ? r.foes.some((e) => present(e) && !!e.react) : !!enemy?.react
    }
    default:
      return false
  }
}

function freeze(statuses: readonly BattleStatus[]) {
  return Object.freeze(statuses.map((s) => Object.freeze({ ...s })))
}

/** @brief 检查所有已选行动，任何脚本可能影响结果时放弃整轮推算。跳过翻译、事件和实际交易。 */
export function forecast(
  r: Roster,
  orders: Orders,
  command: Command | undefined,
  quality: number | readonly number[],
): TurnForecast | undefined {
  if (command && scripted(r, orders.actor, command)) return
  const extra = command ? orders.preview(command) : undefined
  if (command && !extra) return
  if (orders.queue.some((p) => scripted(r, p.actor, p.command))) return
  const draft = r.fork()
  const rows = resolveQueue(draft, extra ? [...orders.queue, extra] : orders.queue, quality)
  const steps = rows.map(({ plan, changes, cost, gain, blocked }) =>
    Object.freeze({
      actor: plan.actor,
      action: plan.command.kind,
      target: plan.command.target,
      cost,
      gain,
      ...(blocked && { blocked }),
      changes: Object.freeze(changes.map((v) => Object.freeze({ ...v }))),
    }),
  )
  const party = draft.heroes.map(({ hp, defending, statuses }) =>
    Object.freeze({ hp, defending, statuses: freeze(statuses) }),
  )
  const enemies = draft.foes.map(({ hp, mercy, tired, outcome, statuses }) =>
    Object.freeze({
      hp,
      mercy,
      tired,
      ...(outcome && { outcome }),
      statuses: freeze(statuses),
    }),
  )
  return Object.freeze({
    party: Object.freeze(party),
    enemies: Object.freeze(enemies),
    items: Object.freeze(draft.bag.map((item) => item.count)),
    tp: draft.points,
    won: !draft.foes.some(present),
    steps: Object.freeze(steps),
  })
}
