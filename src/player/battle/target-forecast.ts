/** @file 把静态结算结果投到已公开的目标读数上。自定义组件可以单独指定任何一栏的预测值。 */
import type { TargetRow, TargetStyle, TargetMeter, TargetView } from './targets.ts'

/** @brief 同一行只请求一次试算。自绘读数优先，不从隐藏栏反推出未公开的状态。 */
export function projectMeters(
  row: Readonly<TargetRow>,
  style: TargetStyle,
): Pick<TargetView, 'style' | 'tpEstimate'> {
  const enabled = style.forecast === 'candidates' || (row.selected && style.forecast === 'focused')
  if (
    !enabled ||
    !style.meters?.some((m) => m.next === undefined && (m.id === 'hp' || m.id === 'mercy'))
  )
    return { style }
  const { target, battle, button } = row
  const result = battle.previewTarget(button.opt)
  if (!result) return { style }
  const unit = target.side === 'party' ? result.party[target.index] : result.enemies[target.index]
  const mercy = target.side === 'enemy' ? result.enemies[target.index]?.mercy : undefined
  if (!unit) return { style }
  const precise = result.steps.some((s) => s.action === 'attack')
  const verb = battle.i18n.t(precise ? 'hint.ifPerfect' : 'hint.projected')
  const meters = style.meters.map((m): TargetMeter => {
    if (m.next !== undefined || m.text === '?') return m
    const hp = m.id === 'hp'
    const before = hp ? target.hp : m.id === 'mercy' ? target.mercy : undefined
    const after = hp ? unit.hp : mercy
    if (before === undefined || after === undefined || before === after) return m
    const cap = hp ? target.maxHp : 100
    // 修改过量纲或使用谜面时，只有作者知道分数的实际含义。
    if (Math.abs(m.fraction - Math.max(0, before) / cap) > 1e-9) return m
    const next = after / cap
    const text =
      m.text === before + '/' + cap
        ? after + '/' + cap
        : m.text === Math.ceil((100 * before) / cap) + '%'
          ? Math.ceil((100 * after) / cap) + '%'
          : undefined
    if (text === undefined && m.text !== '') return m
    return {
      ...m,
      next,
      ...(text &&
        row.selected &&
        text !== m.text && { previewNote: verb + ' · ' + m.title + ' ' + m.text + ' → ' + text }),
    }
  })
  const before = battle.combat.tp
  return {
    style: { ...style, meters },
    ...(row.selected && before !== result.tp
      ? { tpEstimate: { before, after: result.tp, perfect: precise } }
      : {}),
  }
}
