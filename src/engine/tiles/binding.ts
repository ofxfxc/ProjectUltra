/** @file 在进度变化后按条件改格，同一批中的冲突由后面的规则覆盖。 */
import { bindQuery, type QueryTriggers } from '../events/query.ts'
import type { GameEvents, GameScope } from '../events/game-events.ts'
import type { World } from '../world.ts'
import type { Gate } from '../world/model.ts'
import type { TileEdit } from './surface.ts'

/** @brief 条件成立时覆盖这些格子。没有匹配规则时回到地图原值，显式写 0 表示擦除。 */
export interface TileRule extends Gate {
  edits: readonly TileEdit[]
}

/** @brief 持续跟随当前房间的地形绑定。dispose 只停止监听，已提交的改动仍保留。 */
export interface TileBinding {
  readonly disposed: boolean
  /** @brief true 表示上次更新被拦截。下一次触发或手动刷新时再试。 */
  readonly pending: boolean
  /** @brief 重新计算条件。force 为 true 时重新应用所有规则，覆盖手工改格。 */
  refresh: (force?: boolean) => void
  dispose: () => void
}

/**
 * @brief 按声明顺序叠加地形规则。开场立即计算，之后只在受管格的目标值变化时写入。
 * @param owner 额外限定本次绑定的拥有者，如插件、物件或演出。
 * @param world 绑定当前房间，离开或恢复存档后自动释放。跨房间使用 PluginKit.forRooms 安装。
 * @param rules 同一层同一格可由多条规则控制，最后一条满足条件的规则优先。
 * @param options 默认在 script:after 和 memory:change 后刷新，也可以换成项目自己的事件。
 * @return 手动刷新和解除绑定的控制器。所有改动仍经过 tile:before 校验与拦截。
 */
export function bindTiles(
  owner: GameScope,
  world: World,
  rules: readonly TileRule[],
  options: QueryTriggers<GameEvents> = {},
): TileBinding {
  const board = world.tiles
  const gates = rules.map(({ requires, unless, when }) => ({ requires, unless, when }))
  const slots: Omit<TileEdit, 'value'>[] = []
  const ids = new Map<string, number>()
  const commands = rules.map(({ edits }) =>
    edits.map(({ layer, col, row, value }) => {
      if (
        board.get(layer, col, row) === undefined ||
        (value !== undefined && (!Number.isSafeInteger(value) || value < 0 || value > 0xffffffff))
      )
        throw new RangeError('地形规则包含无效图块 ' + layer + ' [' + col + ', ' + row + ']')
      const key = JSON.stringify([layer, col, row])
      const id = ids.get(key) ?? slots.length
      if (id === slots.length) {
        ids.set(key, id)
        slots.push({ layer, col, row })
      }
      return { id, value }
    }),
  )
  let previous: (number | undefined)[] | undefined
  let pending = false,
    seq = 0
  const local = owner === world.scene ? owner.fork() : owner.fork(world.scene)
  try {
    const live = bindQuery(
      local,
      {
        name: 'bindTiles',
        on: ['script:after', 'memory:change'],
        ...options,
        select: () => [{ seq, active: gates.map((gate) => world.allows(gate)) }],
        key: (v) => v.seq + '|' + v.active.map(Number).join(''),
      },
      (match) => {
        const { active } = match.current
        const desired = new Array<number | undefined>(slots.length)
        for (let i = 0; i < commands.length; i++) {
          if (!active[i]) continue
          for (const { id, value } of commands[i]) desired[id] = value
        }
        const edits: TileEdit[] = []
        for (const [i, cell] of slots.entries()) {
          const value = desired[i]
          if (!previous || previous[i] !== value) edits.push({ ...cell, value })
        }
        pending = !!edits.length && !board.paint(edits)
        if (pending) seq++
        else previous = desired
      },
    )
    return {
      get disposed() {
        return live.disposed
      },
      get pending() {
        return !live.disposed && pending
      },
      refresh(force = false) {
        if (force) {
          previous = undefined
          seq++
        }
        live.refresh()
      },
      dispose: () => local.dispose(),
    }
  } catch (err) {
    local.dispose()
    throw err
  }
}
