/** @file 把一份外观装到共享画笔。判定、目标、消耗、时间和气泡分页仍来自真实战斗。 */
import type { GameScope, Encounter, SpeechFrame } from '../../engine/index.ts'
import { synchronous } from '../../engine/events/diagnostics.ts'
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

/**
 * @brief 在一个游戏的样式链中叠加局部战斗外观。可从事件监听器临时安装。
 * @param owner 绑定到插件、战斗或单一敌人的生命周期。
 * @param look 可序列化的外观。校验整份配置成功后才挂载。
 * @param options 可按战斗实例和组件状态筛选。无条件时影响同一游戏的所有战斗。
 * @return 立即撤下这层外观。所有者释放时也会自动撤下。
 */
export function applyBattleLook(owner: GameScope, look: BattleLook, options: LookOptions = {}) {
  const { when: test, priority = 0 } = options
  if (!Number.isFinite(priority) || (test !== undefined && typeof test !== 'function'))
    throw new TypeError('look.options')
  const { gauge, target, list, strike, bubble } = readBattleLook(look)
  const when =
    test &&
    ((context: LookContext) => {
      const result = test(context)
      synchronous(result)
      if (typeof result !== 'boolean') throw new TypeError('look.when')
      return result
    })
  const scope = owner.fork()
  if (gauge)
    styles.gauge.patch(
      scope,
      (s, row) => (!when || when({ part: 'gauge', ...row }) ? { ...s, ...gauge } : s),
      priority,
    )
  if (target)
    styles.target.patch(
      scope,
      (s, row) => (!when || when({ part: 'target', ...row }) ? restyleTarget(s, row, target) : s),
      priority,
    )
  if (list)
    styles.list.patch(
      scope,
      (s, row) => (!when || when({ part: 'list', ...row }) ? { ...s, ...list } : s),
      priority,
    )
  if (strike)
    styles.strike.patch(
      scope,
      (s, row) => (!when || when({ part: 'strike', ...row }) ? restyleStrike(s, row, strike) : s),
      priority,
    )
  if (bubble)
    styles.bubble.patch(
      scope,
      (s, row) => (!when || when({ part: 'bubble', ...row }) ? { ...s, ...bubble } : s),
      priority,
    )
  return () => scope.dispose()
}
