/** @file 菜单内容的稳定快照与结构变化。指针位置和逐帧坐标另由焦点事件及按钮布局提供。 */
import type { Encounter } from '../encounter.ts'
import type { MenuContext } from './menu.ts'

/** @brief 一个稳定入口。index 是本次排序中的位置，key 用于跨帧追踪。 */
export interface MenuEntryState {
  readonly key: string
  readonly index: number
  readonly text: string
  readonly hint: string
  readonly disabled: boolean
  /** @brief 语义上的行动限制，可独立于提示文案监测。 */
  readonly obstacle?: import('../combat.ts').ActObstacle
  /** @brief 作者提供的封锁说明，按当前语言解析。 */
  readonly lockHint?: string
  /** @brief 逻辑高亮，不随视觉亮度或光标位置改变。 */
  readonly highlight?: boolean
  readonly cost?: number
}

/** @brief 当前逻辑页的全部入口，包含分页之外的内容。suspended 时保留路径，入口为空。 */
export interface MenuReadout {
  readonly actor: number
  readonly stage: MenuContext['stage']
  readonly path: readonly string[]
  readonly suspended: boolean
  readonly entries: readonly MenuEntryState[]
}

/** @brief 单个入口的变化。新增时没有 before，移除时没有 after。 */
export interface MenuEntryChange {
  readonly key: string
  readonly before?: MenuEntryState
  readonly after?: MenuEntryState
}

/** @brief 一次稳定边界内发生的全部菜单变化。离开选令阶段后 current 为空。 */
export interface MenuChange {
  readonly battle: Encounter
  readonly previous?: MenuReadout
  readonly current?: MenuReadout
  readonly changes: readonly MenuEntryChange[]
}

/** @brief 仅读取菜单，不派发消息，不向指令树写回任何状态。 */
export function menuReadout(battle: Encounter): MenuReadout | undefined {
  const { stage } = battle
  if (stage !== 'command' && stage !== 'branch' && stage !== 'detail' && stage !== 'target') return
  const entries = battle.options.map((o, index) =>
    Object.freeze({
      index,
      key: battle.optionKey(o),
      text: o.text,
      hint: o.hint,
      disabled: !!o.disabled,
      ...(o.obstacle && { obstacle: o.obstacle }),
      ...(o.disabled && o.lockHint !== undefined ? { lockHint: battle.i18n.resolve(o.lockHint) } : {}),
      ...(o.highlight && !o.disabled ? { highlight: true } : {}),
      ...(o.cost === undefined ? {} : { cost: o.cost }),
    }),
  )
  return Object.freeze({
    actor: battle.combat.actor,
    stage,
    path: Object.freeze([...battle.menuPath]),
    suspended: !!battle.menu.suspend,
    entries: Object.freeze(entries),
  })
}

function samePage(a?: MenuReadout, b?: MenuReadout) {
  if (!a || !b) return a === b
  return (
    a.actor === b.actor &&
    a.stage === b.stage &&
    a.path.length === b.path.length &&
    a.path.every((key, i) => key === b.path[i])
  )
}
function sameObstacle(a: MenuEntryState['obstacle'], b: MenuEntryState['obstacle']) {
  if (!a || !b) return a === b
  if (a.reason !== b.reason) return false
  if ('helper' in a) return 'helper' in b && a.helper === b.helper
  if ('needed' in a) return 'needed' in b && a.needed === b.needed
  return true
}
function same(a?: MenuEntryState, b?: MenuEntryState) {
  if (!a || !b) return a === b
  return (
    a.index === b.index &&
    a.key === b.key &&
    a.text === b.text &&
    a.hint === b.hint &&
    a.disabled === b.disabled &&
    sameObstacle(a.obstacle, b.obstacle) &&
    a.lockHint === b.lockHint &&
    a.highlight === b.highlight &&
    a.cost === b.cost
  )
}

/** @internal 仅为直接订阅者执行额外查询。先存后发，允许监听者在通知中提交新指令。 */
export class MenuChanges {
  private last?: MenuReadout
  publish(battle: Encounter) {
    if (!battle.events.listening('menu:change')) {
      this.last = undefined
      return
    }
    const previous = this.last,
      current = menuReadout(battle)
    const kept = samePage(previous, current)
    const from = previous?.entries ?? [],
      to = current?.entries ?? []
    if (
      kept &&
      previous?.suspended === current?.suspended &&
      from.length === to.length &&
      from.every((a, i) => same(a, to[i]))
    )
      return
    const changes: MenuEntryChange[] = []
    const left = new Map(from.map((entry) => [entry.key, entry]))
    for (const after of to) {
      const before = kept ? left.get(after.key) : undefined
      if (before) left.delete(after.key)
      if (!same(before, after))
        changes.push(Object.freeze({ key: after.key, ...(before ? { before } : {}), after }))
    }
    for (const before of left.values()) changes.push(Object.freeze({ key: before.key, before }))
    this.last = current
    battle.events.emit(
      'menu:change',
      { battle, previous, current, changes: Object.freeze(changes) },
      battle.id,
    )
  }
}
