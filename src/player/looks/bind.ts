/** @file 把一份外观装到共享画笔。判定、目标、消耗、时间和气泡分页仍来自真实战斗。 */
import type { GameScope, Encounter, SpeechFrame } from '../../engine/index.ts'
import { synchronous } from '../../engine/events/diagnostics.ts'
import type { PartyCardContext } from '../battle/cards.ts'
import type { AimContext } from '../battle/aim.ts'
import type { ListRow } from '../battle/entries.ts'
import type { StrikeContext, StrikeStyle } from '../battle/timing.ts'
import type { TargetRow, TargetStyle, TargetMeter } from '../battle/targets.ts'
import type { TensionView } from '../battle/gauge.ts'
import { styles } from '../styles.ts'
import { readBattleLook, type BattleLook } from './model.ts'

/** @brief 每次绘制前可按当前行、发言人、目标或预算判断是否启用。 */
export type LookContext =
  | ({ part: 'gauge' } & Pick<TensionView, 'battle' | 'time' | 'readout'>)
  | ({ part: 'list' } & ListRow)
  | ({ part: 'target' } & TargetRow)
  | ({ part: 'card' } & PartyCardContext)
  | ({ part: 'aim' } & AimContext)
  | ({ part: 'strike' } & StrikeContext)
  | { part: 'bubble'; battle: Encounter; line: SpeechFrame }

/** @brief 条件按画面重新计算。高优先级后应用，不改动任何上一层的对象。 */
export interface LookOptions {
  priority?: number
  when?: (context: Readonly<LookContext>) => boolean
}

function restyleTarget(
  base: TargetStyle,
  row: Readonly<TargetRow>,
  look: NonNullable<BattleLook['target']>,
) {
  const { hp, mercy, selected, readout, columns, ...dimensions } = look
  const style = { ...base, ...dimensions }
  if (readout === 'conceal') style.forecast = 'hidden'
  if (selected && row.selected) style.color = selected
  if (base.meters && columns && columns !== 'native')
    style.meters = base.meters.filter(
      (m) =>
        (m.id !== 'hp' && m.id !== 'mercy') ||
        (columns === 'vitals' && m.id === 'hp') ||
        (columns === 'mercyOnly' && m.id === 'mercy'),
    )
  if (!hp && !mercy && (!readout || readout === 'native')) return style
  const format = (meter: TargetMeter) => {
    if (meter.id !== 'hp' && meter.id !== 'mercy') return meter
    const fill = (meter.id === 'hp' ? hp : mercy) ?? meter.fill
    if (readout === 'conceal') {
      const { limit, next, previewNote, ...rest } = meter
      return { ...rest, fill, fraction: 0, text: '?' }
    }
    let text = meter.text
    if (readout === 'bars' || (readout === 'focusNumbers' && !row.selected)) text = ''
    else if (meter.id === 'hp' && readout === 'hp') text = row.target.hp + '/' + row.target.maxHp
    else if (meter.id === 'hp' && readout === 'percent')
      text = Math.ceil((100 * Math.max(0, row.target.hp)) / row.target.maxHp) + '%'
    return { ...meter, fill, text }
  }
  if (style.meters) style.meters = style.meters.map(format)
  return style
}

function restyleStrike(
  base: StrikeStyle,
  row: Readonly<StrikeContext>,
  look: NonNullable<BattleLook['strike']>,
) {
  const { direction, goalPercent, ...attrs } = look
  const style = { ...base, ...attrs }
  if (goalPercent !== undefined) style.goal = goalPercent / 100
  if (direction && direction !== 'native')
    style.reverse =
      direction === 'reverse' ||
      (direction === 'odd' && row.index % 2 === 0) ||
      (direction === 'even' && row.index % 2 === 1)
  return style
}

export function selectedLook(options: LookOptions) {
  const { when, priority = 0 } = options
  if (!Number.isFinite(priority) || (when !== undefined && typeof when !== 'function'))
    throw new TypeError('look.options')
  return {
    priority,
    matches: (row: LookContext) => {
      if (!when) return true
      const result = when(row)
      synchronous(result)
      if (typeof result !== 'boolean') throw new TypeError('look.when')
      return result
    },
  }
}

/** @brief 解析完参与本次绘制的所有字段后，再决定表格列、排版与方向。 */
export function bindLooks(
  scope: GameScope,
  priority: number,
  get: (ctx: LookContext) => BattleLook | undefined,
  mask?: BattleLook,
) {
  if (!mask || mask.gauge)
    styles.gauge.patch(
      scope,
      (s, row) => {
        const style = get({ part: 'gauge', ...row })?.gauge
        return style ? { ...s, ...style } : s
      },
      priority,
    )
  if (!mask || mask.target)
    styles.target.patch(
      scope,
      (s, row) => {
        const style = get({ part: 'target', ...row })?.target
        return style ? restyleTarget(s, row, style) : s
      },
      priority,
    )
  if (!mask || mask.card)
    styles.card.patch(
      scope,
      (s, row) => {
        const style = get({ part: 'card', ...row })?.card
        return style ? { ...s, ...style } : s
      },
      priority,
    )
  if (!mask || mask.aim)
    styles.aim.patch(
      scope,
      (s, row) => {
        const style = get({ part: 'aim', ...row })?.aim
        return style ? { ...s, ...style } : s
      },
      priority,
    )
  if (!mask || mask.list)
    styles.list.patch(
      scope,
      (s, row) => {
        const style = get({ part: 'list', ...row })?.list
        return style ? { ...s, ...style } : s
      },
      priority,
    )
  if (!mask || mask.strike)
    styles.strike.patch(
      scope,
      (s, row) => {
        const style = get({ part: 'strike', ...row })?.strike
        return style ? restyleStrike(s, row, style) : s
      },
      priority,
    )
  if (!mask || mask.bubble)
    styles.bubble.patch(
      scope,
      (s, row) => {
        const style = get({ part: 'bubble', ...row })?.bubble
        return style ? { ...s, ...style } : s
      },
      priority,
    )
}

/**
 * @brief 在一个游戏的样式链中叠加局部战斗外观。可从事件监听器临时安装。
 * @param owner 绑定到插件、战斗或单一敌人的生命周期。
 * @param look 可序列化的外观。校验整份配置成功后才挂载。
 * @param options 可按战斗实例和组件状态筛选。无条件时影响同一游戏的所有战斗。
 * @return 立即撤下这层外观。所有者释放时也会自动撤下。
 */
export function applyBattleLook(owner: GameScope, look: BattleLook, options: LookOptions = {}) {
  const { matches, priority } = selectedLook(options)
  const value = readBattleLook(look)
  const scope = owner.fork()
  bindLooks(scope, priority, (row) => (matches(row) ? value : undefined), value)
  return () => scope.dispose()
}
