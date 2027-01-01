/** @file 一幕剧场的战斗节奏与资源规则。作者用整数和布尔值编辑，引擎接收普通 BattleRules。 */
import type { BattleRules, Command, Skill } from '../../engine/index.ts'
import { integer, object, valid, type Locale } from './schema.ts'

export const actions = [
  'act',
  'magic',
  'item',
  'defend',
  'spare',
  'pacify',
  'attack',
] as const satisfies readonly (Command['kind'] | 'pacify')[]
export type Action = (typeof actions)[number]
export const numbers = ['tp', 'defendTP', 'attackTP', 'hitTP', 'cost', 'downTurns'] as const
export const switches = [
  'darkness',
  'immediateTP',
  'fixed',
  'pacify',
  'singleTargets',
  'singleLists',
  'inspect',
] as const
/** @brief ranks 越小越先执行，同值保持选择次序。未指定的指令均为 0。 */
export type Tuning = Partial<Record<(typeof numbers)[number], number>> &
  Partial<Record<(typeof switches)[number], boolean>> & { ranks?: Partial<Record<Action, number>> }

export function defaults(dark = false) {
  return {
    tp: 0,
    defendTP: dark ? 2 : 16,
    attackTP: dark ? 2 : 6,
    hitTP: 2,
    cost: 16,
    downTurns: 3,
    darkness: false,
    immediateTP: true,
    fixed: false,
    pacify: false,
    singleTargets: true,
    singleLists: false,
    inspect: false,
  }
}

/** @brief 使用白名单读入。保留未配置状态，便于低收益战和普通战之间切换。 */
export function readTuning(raw: unknown): Tuning {
  const t = object(raw, 'tuning')
  const out: Tuning = {}
  for (const k of numbers) if (t[k] !== undefined) out[k] = integer(t[k], [0, 100], 'tuning.' + k)
  for (const k of switches) {
    const value = t[k]
    if (value !== undefined) {
      valid(typeof value === 'boolean', 'tuning.' + k)
      out[k] = value
    }
  }
  if (t.ranks !== undefined) {
    const phases = object(t.ranks, 'tuning.ranks')
    const ranks: Tuning['ranks'] = {}
    for (const k of actions)
      if (phases[k] !== undefined) ranks[k] = integer(phases[k], [0, 6], 'tuning.ranks.' + k)
    out.ranks = ranks
  }
  return out
}

/** @brief 先后相同的种类在同一批，跳过空批。不调整选令时的队员顺序。 */
export function battleSettings(t: Tuning = {}): BattleRules {
  const v = { ...defaults(t.darkness), ...t }
  const defer = Array.from({ length: 6 }, (_, i) =>
    actions.filter((a) => v.ranks?.[a] === i + 1),
  ).filter((group) => group.length)
  return {
    attackTP: v.fixed ? v.attackTP : true,
    transition: { enter: 0.5, exit: 0.28 },
    downTurns: v.downTurns,
    ...(t.defendTP === undefined ? {} : { defendTP: v.defendTP }),
    ...(t.hitTP === undefined ? {} : { hitTP: v.hitTP }),
    ...(v.darkness ? { darkness: true } : {}),
    ...(!v.immediateTP ? { immediateTP: false } : {}),
    ...(defer.length ? { defer } : {}),
  }
}

const names: Record<Locale, string> = { 'zh-CN': '安眠', en: 'Soothe', ja: '子守歌' }
export function spellName(locale: Locale) {
  return names[locale]
}

/** @brief 第二名队员可选配让疲惫的目标安静离场的魔法。无需修改技能菜单。 */
export function skills(t: Tuning = {}): Skill[] {
  const list: Skill[] = [{ name: '@heal', cost: 16, effect: { heal: 35 } }]
  if (t.pacify) list.push({ name: '@pierSoothe', cost: t.cost ?? 16, effect: { pacify: true } })
  return list
}
