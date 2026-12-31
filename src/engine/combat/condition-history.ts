/** @file 记录一条行动对临时效果和倒地倒数的影响。只在正式结算时制作，不从绘制回调调用游戏逻辑。 */
import type { ActionResult, BattleStatus, ConditionChange } from './model.ts'
import type { BattleDraft } from './roster.ts'

type Effects = readonly Readonly<BattleStatus>[]
export const empty: Effects = Object.freeze([])

export function same(a: Readonly<BattleStatus>, b: Readonly<BattleStatus>) {
  return (
    a.id === b.id &&
    a.name === b.name &&
    a.turns === b.turns &&
    a.sustain === b.sustain &&
    a.attack === b.attack &&
    a.defense === b.defense &&
    a.regen === b.regen &&
    a.shield === b.shield &&
    a.harmful === b.harmful &&
    a.pause === b.pause &&
    a.awareness === b.awareness &&
    a.seal === b.seal
  )
}

export function matchingStatuses(a: Effects = empty, b: Effects = empty) {
  if (a === b) return true
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) if (!same(a[i], b[i])) return false
  return true
}

export function freezeStatuses(list: Effects): Effects {
  return list.length ? Object.freeze(list.map((s) => Object.freeze({ ...s }))) : empty
}

/**
 * @internal 同一条行动可以依次净化并加盾，只交付最终差异。临时效果实行整表替换，
 * 先记引用，在真的发生变化时才为结果建立不可变的前后快照。
 */
export function recordConditions(draft: BattleDraft, run: () => ActionResult): ActionResult {
  const allies = draft.heroes.map((h) => h.statuses)
  const down = draft.heroes.map((h) => h.down)
  const rivals = draft.foes.map((e) => e.statuses)
  const result = run()
  let deltas: ConditionChange[] | undefined
  const capture = (
    side: 'party' | 'enemy',
    index: number,
    previous: Effects,
    current: Effects,
    from = 0,
    to = 0,
  ) => {
    if (from === to && matchingStatuses(previous, current)) return
    ;(deltas ??= []).push(
      Object.freeze({
        side,
        index,
        previous: freezeStatuses(previous),
        current: freezeStatuses(current),
        ...(from !== to ? { down: Object.freeze({ from, to }) } : {}),
      }),
    )
  }
  draft.heroes.forEach((h, i) => capture('party', i, allies[i], h.statuses, down[i], h.down))
  draft.foes.forEach((e, i) => capture('enemy', i, rivals[i], e.statuses))
  if (deltas) result.conditions = Object.freeze(deltas)
  return result
}
