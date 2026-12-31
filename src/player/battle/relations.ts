/** @file 从真实参战者选择动画位置。只按阵营和原阵列下标建立关系，显示名、当前分页与站位都不参与判定。 */
import type { Encounter } from '../../engine/index.ts'
import type { SpriteDirector } from '../director.ts'

type Side = 'party' | 'enemy'
type Selection = number | readonly number[]

/** @brief self 是本次动作涉及的全部个体，ally 是同阵营其他活跃个体，opponent 是对方活跃个体。 */
export type BattleRelation = 'self' | 'ally' | 'opponent'

/** @brief 选择可参与一次演出的槽位。主体可以刚倒地。旁观者必须仍在场，候补不参与。 */
export function battleSlots(
  b: Encounter,
  side: Side,
  indices: Selection,
  relation: BattleRelation = 'self',
): string[] {
  const { combat } = b
  const selected = new Set(typeof indices === 'number' ? [indices] : indices)
  const party = side === 'party'
  const source = party ? combat.party : combat.enemies
  for (const i of selected)
    if (!Number.isInteger(i) || !source[i] || source[i].reserve) selected.delete(i)
  const out: string[] = []
  if (!selected.size) return out
  const same = relation !== 'opponent'
  const heroes = same === party
  const size = heroes ? combat.party.length : combat.agents.length
  for (let i = 0; i < size; i++) {
    if (same && selected.has(i) !== (relation === 'self')) continue
    if (heroes) {
      const h = combat.party[i]
      if (h.reserve || (!h.hp && relation !== 'self')) continue
      const id = h.id ?? String(i)
      out.push('party/' + id, 'card/' + id, 'trail/' + id)
    } else {
      const a = combat.agents[i]
      if (!a.active && relation !== 'self') continue
      out.push('enemy/' + a.id)
    }
  }
  return out
}

const relations: readonly BattleRelation[] = ['self', 'ally', 'opponent']

/** @brief 从同一视角派发任意输入。例如动作名 nod 会分发 self/nod、ally/nod、opponent/nod。组内重复下标只触发一次。 */
export function fireBattleArt(
  d: SpriteDirector,
  b: Encounter,
  side: Side,
  indices: Selection,
  input: string,
) {
  if (!input || b.scope.disposed || d.scope.disposed) return 0
  const jobs: { key: string; slots: string[] }[] = []
  for (const rel of relations) {
    const key = rel + '/' + input
    if (d.listens(key)) jobs.push({ key, slots: battleSlots(b, side, indices, rel) })
  }
  let count = 0
  for (const job of jobs) {
    if (b.scope.disposed || d.scope.disposed) break
    if (job.slots.length) count += d.fire(job.key, job.slots)
  }
  return count
}
