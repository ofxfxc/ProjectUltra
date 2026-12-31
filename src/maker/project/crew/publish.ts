/** @file 成品只带上场成员、已学法术和沿引用可达的状态。完整创作稿保留休息席。 */
import type { Crew } from './model.ts'

/** @brief 创建新的列表，不调整法术或状态的编号。换回旧阵容时仍使用草稿内的定义。 */
export function playingCrew(crew: Crew): Crew {
  const members = crew.members.slice(0, crew.count)
  const known = new Set(members.flatMap((m) => m.spells))
  const spells = crew.spells.filter((spell) => known.has(spell.id))
  const effects = new Set(spells.flatMap((s) => [s.dispel, s.apply]))
  const statuses = crew.statuses.filter((s) => effects.has(s.id))
  return { count: crew.count, members, spells, statuses }
}

/** @brief 返回面板中的席位或稳定编号，翻译缺漏可以准确定位。 */
export function* crewPhrases(crew: Crew) {
  for (const [i, m] of crew.members.entries()) {
    if (m.name) yield { key: 'crew.memberName' as const, id: i + 1, words: m.name, needed: true }
  }
  for (const s of crew.spells) {
    yield { key: 'crew.spellName' as const, id: s.id, words: s.name, needed: true }
    if (s.hint) yield { key: 'crew.spellHint' as const, id: s.id, words: s.hint, needed: false }
  }
  for (const s of crew.statuses)
    yield { key: 'crew.statusName' as const, id: s.id, words: s.name, needed: true }
}
