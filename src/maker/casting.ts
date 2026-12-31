/** @file 创作器里的编队操作。出手顺序、台词和对手 ID 分开管理。 */
import { copyBinding, readArtBook } from '../author/index.ts'
import { sections } from './project/mix.ts'
import { companion } from './defaults.ts'
import { languages, ranges, textLimits, type Draft } from './project/draft.ts'
import { maxCast, maxOnstage, lineupFor, firstBattle } from './project/lineups.ts'
import { capacity, firstId, findRole, members, verse, staging, type Guest } from './project/members.ts'

/** @brief 新成员独立拷贝选招表，只共享不可变的像素数据。旧编号不覆盖仍保留的美术绑定。 */
export function enlist(d: Draft, copy?: string, battle = firstBattle) {
  if (members(d).length >= (d.lineups ? maxCast : capacity)) return
  const group = lineupFor(d, battle)
  if (d.lineups && !group) return
  const source = copy ? findRole(d, copy) : undefined
  if (copy && !source) return
  let n = 1
  while (findRole(d, 'enemy-' + n) || d.art?.bindings['enemy/enemy-' + n]) n++
  const id = 'enemy-' + n
  const lines = {} as Guest['lines']
  for (const tag of languages) {
    const row = source ? verse(source.lines[tag]) : companion(n, tag)
    const suffix = ' ' + (n + 1)
    if (source || members(d).some((a) => a.role.lines[tag].moth === row.moth))
      row.moth =
        Array.from(row.moth)
          .reduce((s, c) => (s.length + c.length <= textLimits.moth - suffix.length ? s + c : s), '')
          .trimEnd() + suffix
    lines[tag] = row
  }
  const role: Guest = {
    id,
    lines,
    hp: source?.hp ?? d.hp,
    mercy: source?.mercy ?? d.mercy,
    enemyVoice: source?.enemyVoice ?? (d.enemyVoice + n * 3) % (ranges.enemyVoice[1] + 1),
    ...(source?.spareGain === undefined ? {} : { spareGain: source.spareGain }),
    ...(source?.tiredAt === undefined ? {} : { tiredAt: source.tiredAt }),
    ...(source?.gates && { gates: structuredClone(source.gates) }),
    ...(source?.actSet && { actSet: structuredClone(source.actSet) }),
    ...(source?.tactics ? { tactics: structuredClone(source.tactics) } : {}),
    ...(source?.localLook && { localLook: structuredClone(source.localLook) }),
    ...(source?.blocking && { blocking: { ...source.blocking } }),
    part: source?.part ? { ...source.part } : staging(n),
  }
  if (copy && d.art) {
    const art = d.art.bindings
    const prior = art['enemy/' + copy]
    if (prior)
      d.art = readArtBook({ ...d.art, bindings: { ...art, ['enemy/' + id]: copyBinding(prior) } })
  }
  ;(d.foes ??= []).push(role)
  d.order?.push(id)
  if (group && group.actors.length < maxOnstage) group.actors.push(id)
  return id
}

/** @brief 找出会因移除该角色而失去比较目标的第一条规则。 */
export function usedBy(d: Draft, id: string) {
  for (const { key, role } of members(d)) {
    if (key === id) continue
    const index = role.tactics?.rules.findIndex((r) => r.tests.some((t) => t.who === id)) ?? -1
    if (index >= 0) return { key, index }
  }
}

/** @brief 编配里的明确角色引用不能在移除角色时自动改指编队首位。 */
export function scoreUse(d: Draft, id: string) {
  for (const group of d.lineups ?? []) {
    for (const part of sections) {
      if (group.mix?.[part]?.tests.some((t) => t.who === id)) return { battle: group.id, part }
    }
  }
}

/** @brief 定位关心这个角色状态的战斗背景。 */
export function backdropUse(d: Draft, id: string) {
  for (const group of d.lineups ?? [])
    for (const row of group.backdrop?.layers ?? [])
      if (row.tests.some((t) => t.who === id)) return { battle: group.id, layer: row.id }
}

/** @brief 删除对手只撤下这个使用位置。图像仍留在画册供其他动作使用。 */
export function releaseRole(d: Draft, id: string) {
  if (d.lineups?.some((a) => a.actors.includes(id))) return false
  if (
    id === firstId ||
    !d.foes ||
    !findRole(d, id) ||
    usedBy(d, id) ||
    scoreUse(d, id) ||
    backdropUse(d, id)
  )
    return false
  for (const g of d.lineups ?? []) {
    if (!g.payouts) continue
    delete g.payouts[id]
    if (!Object.keys(g.payouts).length) delete g.payouts
  }
  d.foes = d.foes.filter((row) => row.id !== id)
  if (d.order) d.order = d.order.filter((key) => key !== id)
  if (d.art) delete d.art.bindings['enemy/' + id]
  if (!d.foes.length) {
    delete d.foes
    delete d.order
    delete d.conduct
  }
  return true
}

/** @brief 交换两个邻位。原有招式、素材和队友条件仍指向各自的使用者。 */
export function moveRole(d: Draft, key: string, delta: -1 | 1) {
  const order = members(d).map((a) => a.key)
  const i = order.indexOf(key)
  if (i < 0 || !order[i + delta]) return false
  order.splice(i, 1)
  order.splice(i + delta, 0, key)
  d.order = order
  return true
}
