/** @file 可编辑的敌人行动和持续效果。索引只决定显示次序，条件与应答始终引用本地稳定编号。 */
import type { Transmission } from './transmission.ts'
import type { FlagFilter } from './flags.ts'
import type { Translation } from './schema.ts'
import type { Role } from './members.ts'

export const maxActions = 12
export const maxActFlags = 8
export const maxStatuses = 8
export const awareness = ['awake', 'tired'] as const
export const exits = ['spare', 'pacify', 'peace'] as const
export const participants = ['any', 'lead', 'partner', 'team', 'group'] as const
export const actText = { name: 22, hint: 72, lockedHint: 72, message: 144 } as const
export const actNotes = ['hint', 'lockedHint', 'message'] as const
export const actRanges = {
  cost: [0, 100],
  mercy: [0, 100],
  fatigue: [0, 100],
  damage: [0, 999],
  heal: [0, 999],
} as const
export const statusRanges = {
  turns: [0, 99],
  attack: [-99, 99],
  defense: [-99, 99],
  shield: [0, 999],
  regen: [-99, 99],
} as const
export const effects = ['apply', 'dispel', 'support'] as const

/** @brief 独立于屏幕上的名称，同一模板能给敌人或己方队员施加状态。turns 为 0 时持续至解除。 */
export interface StatusSpec {
  id: number
  name: Translation
  turns: number
  opening?: true
  harmful?: true
  awareness?: (typeof awareness)[number]
  pause?: true
  seal?: (typeof exits)[number]
  attack?: number
  defense?: number
  shield?: number
  regen?: number
}

/** @brief 先核对剧情标记和敌人状态，再解除、施加和结算。省略 lockedHint 时隐藏暂不可用的行动。 */
export interface ActSpec extends FlagFilter {
  /** @brief 成功结算才暂存，敌人选招可以立即读取。已结算的本轮指令不会重算。 */
  send?: Transmission
  id: number
  name: Translation
  hint?: Translation
  lockedHint?: Translation
  message?: Translation
  actor?: (typeof participants)[number]
  /** @brief 指定席位。按队列从零递增，首位发起，其余参与者占用自己的本回合行动。 */
  group?: number[]
  cost: number
  mercy: number
  damage?: number
  fatigue?: number
  heal?: number
  requires?: { status: number; absent?: true }
  apply?: number
  dispel?: number
  support?: number
}

/** @brief 多人组合由队列最前的参与者发起。缺席不会把专属行动交给另一人。 */
export function performer(a: ActSpec) {
  switch (a.actor) {
    case 'lead':
      return 0
    case 'partner':
      return 1
    case 'group':
      return a.group?.[0]
  }
}
export interface ActSet {
  statuses: StatusSpec[]
  actions: ActSpec[]
}

/** @brief 转入详细编辑时复制原来的两项行动，旧值保留供撤回使用。 */
export function expandActs(role: Role): ActSet {
  function name(field: 'dance' | 'sing') {
    return { 'zh-CN': role.lines['zh-CN'][field], en: role.lines.en[field], ja: role.lines.ja[field] }
  }
  return {
    statuses: [],
    actions: [
      { id: 1, name: name('dance'), mercy: role.mercy, cost: 0 },
      { id: 2, name: name('sing'), mercy: 100 - role.mercy, cost: 16 },
    ],
  }
}

/** @brief 名称为必填，可选提示按语言回退。用于检查发行与清除不公开译文。 */
export function* actPhrases(set: ActSet) {
  for (const [i, s] of set.statuses.entries())
    yield { key: 'actBook.status' as const, index: i, words: s.name, needed: true }
  for (const [i, a] of set.actions.entries()) {
    yield { key: 'actBook.action' as const, index: i, words: a.name, needed: true }
    for (const field of actNotes) {
      const words = a[field]
      if (words)
        yield { key: ('actBook.' + field) as `actBook.${typeof field}`, index: i, words, needed: false }
    }
  }
}

/** @brief 显示顺序变化时保留引用。仅当没有引用时才允许删除。 */
export function usedStatus(set: ActSet, id: number) {
  return set.actions.findIndex((a) => a.requires?.status === id || effects.some((k) => a[k] === id))
}
