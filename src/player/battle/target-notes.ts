/** @file 状态与阶段说明。对外只采纳样式层留下的标记，不反查已隐藏状态。 */
import type { BattleStatus, I18n, TargetReadout } from '../../engine/index.ts'
import type { TargetView } from './targets.ts'
import { visibleBadges } from './badges.ts'

const signed = (n: number) => (n > 0 ? '+' + n : String(n))

/** @internal 标记的公开补充文字。持续、封锁和暂停互不排斥，队伍状态省去敌方限定效果。 */
export function describeStatus(tr: I18n, s: Readonly<BattleStatus>, side: TargetReadout['side']) {
  const duration = s.sustain ? tr.t('hint.sustain') : tr.t('hint.duration', { count: s.turns })
  const parts = [duration]
  if (side === 'enemy') {
    if (s.pause) parts.push(tr.t('hint.pause'))
    if (s.seal) parts.push(tr.t('hint.limit.' + s.seal))
    if (s.awareness) parts.push(tr.t('hint.' + s.awareness))
  }
  if (s.shield) parts.push(tr.t('hint.shield', { n: s.shield }))
  if (s.attack) parts.push(tr.t('hint.power', { n: signed(s.attack) }))
  if (s.defense) parts.push(tr.t('hint.defense', { n: signed(s.defense) }))
  if (s.regen) parts.push(tr.t('hint.regen', { n: signed(s.regen) }))
  return { duration, detail: parts.join(' · ') }
}

/** @internal 触发门槛的最早回合与无条件转场的最后回合分开描述。结束段只标进度。 */
export function targetNotes(view: TargetView) {
  const {
    style,
    target,
    battle: { i18n: tr },
  } = view
  const notes: string[] = []
  if (view.selected) for (const m of style.meters ?? []) if (m.previewNote) notes.push(m.previewNote)
  if (style.phaseInfo && style.phaseInfo !== 'hidden' && target.stage !== undefined && target.phases) {
    const parts = [tr.t('hint.phase', { n: target.stage + 1, total: target.phases })]
    if (style.phaseInfo === 'clock') {
      const spent = target.stageTurns ?? 0
      const min = Math.max(1, (target.phaseMinimum ?? 1) - spent)
      const max = target.phaseLimit === undefined ? undefined : Math.max(1, target.phaseLimit - spent)
      if (max === min) parts.push(tr.t('hint.phaseAfter', { count: max }))
      else if (max && min > 1) parts.push(tr.t('hint.phaseRange', { min, max }))
      else if (max) parts.push(tr.t('hint.phaseLimit', { count: max }))
      else if (min > 1) parts.push(tr.t('hint.phaseWait', { count: min }))
    }
    notes.push(parts.join(' · '))
  }
  if (style.statusInfo && style.statusInfo !== 'hidden')
    for (const badge of visibleBadges(view) ?? []) {
      const description =
        style.statusInfo === 'turns' ? badge.duration : (badge.detail ?? badge.duration)
      if (description) notes.push(badge.text ? badge.text + ' · ' + description : description)
    }
  return notes
}
