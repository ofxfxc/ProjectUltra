/** @file 把作者的条件与反应编译为引擎的普通招式。没有独立的回合循环或随机源。 */
import type { EnemyMove, EnemyTurn, Intent } from '../../engine/index.ts'
import type { Draft, Locale } from './draft.ts'
import { wire } from './fixtures.ts'
import { factChannel, signalFact, type Check, type Fact, type Fallback, type Rule } from './tactics.ts'

export const moveKey = (id: number) => 'rule-' + id
export const cycleKey = 'fallback'

/** @brief 同回合读取结算结果，上回合读取弹幕接触。开场没有上一波，即使比较零次也不会命中。 */
export function readFact(ctx: EnemyTurn, key: Fact) {
  const { combat, enemy, previous } = ctx
  if (signalFact(key)) return ctx.agent.memory.get(wire(factChannel(key))) === true ? 1 : 0
  switch (key) {
    case 'round':
      return ctx.round + 1
    case 'hp':
      return Math.ceil((100 * Math.max(0, enemy.hp)) / enemy.maxHp)
    case 'mercy':
      return enemy.mercy
    case 'tp':
      return combat.tp
    case 'standing':
      return combat.living.length
    case 'hurt':
      return combat.results.reduce(
        (sum, result) =>
          result.changes.reduce(
            (n, c) =>
              c.kind === 'damage' && c.side === 'enemy' && c.target === ctx.index ? n + c.amount : n,
            sum,
          ),
        0,
      )
    case 'hits':
      return previous?.counts.hit
    case 'grazes':
      return previous?.counts.graze
    case 'parries':
      return previous?.counts.parry
    case 'purifies':
      return previous?.counts.purify
    default: {
      const kinds = {
        attacks: 'attack',
        acts: 'act',
        defends: 'defend',
        spells: 'magic',
        items: 'item',
        spares: 'spare',
      }
      return combat.results.filter((r) => r.plan.command.kind === kinds[key]).length
    }
  }
}
export function matches(rule: Rule, ctx: EnemyTurn) {
  const test = ({ fact, op, value }: Check) => {
    const n = readFact(ctx, fact)
    if (n === undefined) return false
    return op === 'gte' ? n >= value : op === 'lte' ? n <= value : n === value
  }
  return !rule.tests.length || (rule.mode === 'all' ? rule.tests.every(test) : rule.tests.some(test))
}

/** @brief 每种语言独立回落。运行中切换语言后仍按词典解析，不拼接指令。 */
export function remarks(draft: Draft, locale: Locale) {
  return Object.fromEntries(
    (draft.tactics?.rules ?? []).map((r) => [
      moveKey(r.id),
      r.say[locale].trim() ? r.say[locale] : draft.lines[locale].taunt,
    ]),
  )
}

/** @brief 最低层固定保留一个兜底意图。冷却或次数耗尽时可轮换、休息或指定一波。 */
export function repertoire(draft: Draft): EnemyMove[] | undefined {
  const t = draft.tactics
  if (!t) return
  const send = (ctx: EnemyTurn, result: Fallback, rule?: Rule): Intent => ({
    wave: result === 'rest' ? undefined : result === 'cycle' ? ctx.round % draft.waves.length : result,
    target: rule?.target === 'auto' ? undefined : rule?.target,
    lines: [
      {
        text: rule ? '@' + moveKey(rule.id) : '@taunt',
        voice: draft.enemyVoice,
        speed: draft.rate,
        hold: 0.78,
      },
    ],
  })
  const moves = t.rules.map(
    (rule): EnemyMove => ({
      id: moveKey(rule.id),
      priority: rule.priority,
      weight: rule.weight,
      cooldown: rule.cooldown,
      limit: rule.limit || undefined,
      when: (ctx) => matches(rule, ctx),
      intent: (ctx) => send(ctx, rule.wave, rule),
    }),
  )
  moves.push({ id: cycleKey, priority: -1, intent: (ctx) => send(ctx, t.fallback) })
  return moves
}
