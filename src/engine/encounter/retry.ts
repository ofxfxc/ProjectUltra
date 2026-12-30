/** @file 重新入场的增益只写入新战斗，不修改存档或遭遇定义。 */
import { Combat, type Hero, type Item, type BattleStatus } from '../combat.ts'
import { integer, requireStat, validateStatus } from '../combat/rules.ts'
import type { Diagnostics } from '../events/diagnostics.ts'
import type { I18n } from '../i18n.ts'
import type { EncounterSpec } from './model.ts'

/** @brief 连续战败后由玩家选择的援助，未配置则始终按原难度重试。 */
export interface RetryAid {
  /** @brief 连续失败多少次后开放，至少一次。 */
  after: number
  /** @brief 选择前向玩家展示的援助内容，可为翻译键。 */
  hint: string
  /** @brief 入场时全员恢复至最大生命，包括已倒下的成员。 */
  heal?: boolean
  /** @brief 入场 TP 下限，范围为 0 到 100。 */
  minimumTP?: number
  /** @brief 为入场时存活的每名成员独立附加的状态。 */
  status?: Readonly<BattleStatus>
}

/** @brief 仅记录本次剧情遭遇连续尝试的次数，重读存档会回到初次挑战。 */
export interface Retry {
  losses: number
  assisted?: boolean
}

export function prepareBattle(
  spec: EncounterSpec,
  heroes: Hero[],
  items: Item[],
  i18n: I18n,
  retry: Retry,
  diagnostics?: Diagnostics,
) {
  const aid = spec.retryAid
  requireStat(integer(retry.losses, 0, Number.MAX_SAFE_INTEGER - 1), 'losses')
  if (aid) {
    requireStat(integer(aid.after, 1) && !!aid.hint && integer(aid.minimumTP ?? 0, 0, 100), 'retryAid')
    if (aid.status) validateStatus(aid.status)
  }
  if (!retry.assisted)
    return new Combat(heroes, spec.enemies, items, spec.tp, i18n, spec.rules, diagnostics)
  if (!aid || retry.losses < aid.after) throw new RangeError('重试援助尚未解锁')
  requireStat(integer(spec.tp ?? 0, 0, 100), 'TP')
  const party = aid.heal ? heroes.map((h) => ({ ...h, hp: h.maxHp ?? h.hp })) : heroes
  const start = Math.max(spec.tp ?? 0, aid.minimumTP ?? 0)
  const combat = new Combat(party, spec.enemies, items, start, i18n, spec.rules, diagnostics)
  if (aid.status) for (let i = 0; i < party.length; i++) combat.affect('party', i, aid.status)
  return combat
}
