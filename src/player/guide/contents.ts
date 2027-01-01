/** @file 把选中行已公开的数据显示为可读条目。不会根据战斗对象重建被隐藏的数值。 */
import type { TargetMeter, TargetView } from '../battle/targets.ts'
import { visibleBadges } from '../battle/badges.ts'
import { targetNotes } from '../battle/target-notes.ts'

/** @brief 每条的正文按实际字体换行，超过一页的条目继续显示标题。 */
export interface GuideEntry {
  id: string
  label: string
  value: string
  color?: string
  /** @brief 可选仪表。只使用已经应用样式和可见性规则的目标栏。 */
  meter?: Readonly<TargetMeter>
}
/** @brief 目标查看页的标题、类别和有序条目。自定义内容在排版与分页前提供。 */
export interface GuideCard {
  title: string
  tag: string
  rows: readonly GuideEntry[]
}
/** @brief 对名称、状态、阶段与试算只取样式公开的部分。不执行行动和敌人的反应脚本。 */
export function targetGuideCard(v: Readonly<TargetView>): GuideCard {
  const { style: s, battle: b, target: t } = v,
    tr = b.i18n
  const rows: GuideEntry[] = []
  const projected: GuideEntry[] = []
  const badges = visibleBadges(v) ?? []
  const locked = new Set<string>()
  for (const meter of s.meters ?? []) {
    const { id, title, text } = meter
    rows.push({ id: 'meter/' + id, label: title, value: text, color: meter.ink, meter: { ...meter } })
    if (meter.locked && badges.some((b) => b.text === meter.locked)) locked.add(meter.locked)
    else if (meter.locked)
      rows.push({
        id: 'lock/' + id,
        label: tr.t('guide.seal'),
        value: meter.locked,
        color: s.lockColor ?? '#ff8975',
      })
    if (meter.previewNote)
      projected.push({
        id: 'next/' + id,
        label: tr.t('guide.move'),
        value: meter.previewNote,
        color: '#b3f6ff',
      })
  }
  rows.push(...projected)
  if (v.tpEstimate) {
    const { before, after, perfect } = v.tpEstimate
    const label = tr.t('guide.tp')
    const premise = tr.t(perfect ? 'hint.ifPerfect' : 'hint.projected') + ' · '
    const value =
      (projected.some((r) => r.value.startsWith(premise)) ? '' : premise) + before + '% → ' + after + '%'
    rows.push({ id: 'team/tp', label, value, color: after > before ? '#ffdf7e' : '#ffb193' })
  }
  for (const badge of badges) {
    const name =
      badge.text ??
      (badge.id === 'ready' ? tr.t('guide.ready') : badge.id === 'tired' ? tr.t('guide.tired') : '')
    const effect =
      s.statusInfo === 'turns'
        ? badge.duration
        : s.statusInfo === 'effects'
          ? (badge.detail ?? badge.duration)
          : undefined
    if (!name && !effect) continue
    rows.push({
      id: 'mark/' + badge.id,
      label: tr.t(locked.has(name) ? 'guide.seal' : 'guide.status'),
      value: [name, effect].filter(Boolean).join(' · '),
      color: badge.color,
    })
  }
  const notes = targetNotes({ ...v, style: { ...s, meters: [], statusInfo: 'hidden' } })
  for (const note of notes)
    rows.push({ id: 'phase', label: tr.t('guide.info'), value: note, color: '#e9c1ff' })
  return {
    title: s.name ?? '',
    tag: tr.t(t.side === 'enemy' ? 'guide.enemy' : 'guide.party'),
    rows,
  }
}
