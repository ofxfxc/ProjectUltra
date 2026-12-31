/** @file 把作者的条件与反应编译为引擎的普通招式。没有独立的回合循环或随机源。 */
import {
  allyEffect,
  departureSeal,
  type MoveProbe,
  type EnemyMove,
  type EnemyTurn,
  type Intent,
} from '../../engine/index.ts'
import type { Draft, Locale } from './draft.ts'
import { seriesTrack } from './series.ts'
import { actWords, actKey, statusKey } from './acts.ts'
import { firstId, members, phraseKey, type Role } from './members.ts'
import { wire } from './fixtures.ts'
import { captions, factChannel, signalFact, type Fact, type Fallback, type Rule } from './tactics.ts'

export const moveKey = (id: number) => 'rule-' + id
export const cycleKey = 'fallback'

/** @brief 同回合读取结算结果，上回合读取弹幕接触。开场没有上一波，即使比较零次也不会命中。 */
export function readFact(
  ctx: Pick<EnemyTurn, 'combat' | 'agent' | 'round' | 'previous'>,
  key: Fact,
  who?: string,
  ref?: number,
) {
  const { combat, previous } = ctx
  const agent = who === undefined ? ctx.agent : combat.agents.find((a) => a.id === who)
  if (!agent) return
  const { index, state: enemy } = agent
  if (signalFact(key)) return ctx.agent.memory.get(wire(factChannel(key))) === true ? 1 : 0
  switch (key) {
    case 'round':
      return ctx.round + 1
    case 'present':
      return combat.agents.filter((a) => a.active).length
    case 'readyCount':
      return combat.agents.filter((a) => a.canAttack).length
    case 'tiredCount':
      return combat.agents.filter((a) => a.active && a.state.tired).length
    case 'ready':
      return Number(agent.canAttack)
    case 'active':
      return Number(agent.active)
    case 'spared':
    case 'defeated':
    case 'pacified':
    case 'frozen':
      return Number(enemy.outcome === key)
    case 'tired':
      return Number(enemy.tired)
    case 'status':
      return Number(
        enemy.statuses.some((s) => ref === undefined || s.id === phraseKey(agent.id, statusKey(ref))),
      )
    case 'shield':
      return enemy.statuses.reduce((n, s) => n + (s.shield ?? 0), 0)
    case 'fatigue':
      return Math.min(100, Math.floor((enemy.fatigue * 100) / (enemy.fatigueLimit ?? 100)))
    case 'phase':
      return enemy.stage + 1
    case 'phaseTurn':
      return enemy.stageTurns + 1
    case 'byHp':
    case 'byMercy':
    case 'byTimeout':
      return enemy.crossing?.[key] ? 1 : 0
    // 读取目标自己的离场条件。ready 只说明本轮能出招，封锁和退场会使这两个判定失效。
    case 'spareable':
      return Number(agent.active && enemy.mercy >= 100 && !departureSeal(enemy, 'spare'))
    case 'pacifiable':
      return Number(agent.active && !!enemy.tired && !departureSeal(enemy, 'pacify'))
    case 'sealedSpare':
      return Number(!!departureSeal(enemy, 'spare'))
    case 'sealedPacify':
      return Number(!!departureSeal(enemy, 'pacify'))
    case 'performed':
      return combat.results.filter(
        (row) =>
          row.plan.command.kind === 'act' &&
          row.plan.command.target === index &&
          !row.blocked &&
          (ref === undefined || row.act === actKey(ref)),
      ).length
    case 'blocked':
      return combat.results.filter(
        (row) =>
          row.blocked &&
          row.plan.command.target === index &&
          !['item', 'defend'].includes(row.plan.command.kind) &&
          (row.plan.command.kind !== 'magic' ||
            !allyEffect(combat.party[row.plan.actor].skills[row.plan.command.index].effect)),
      ).length
    case 'aimed':
    case 'spoken':
      return combat.results.filter(
        ({ plan: { command } }) =>
          command.target === index && command.kind === (key === 'aimed' ? 'attack' : 'act'),
      ).length
    case 'struck':
      return previous?.bySource[index]?.hit
    case 'skimmed':
      return previous?.bySource[index]?.graze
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
              c.kind === 'damage' && c.side === 'enemy' && c.target === index ? n + c.amount : n,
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
export function matches(
  rule: Pick<Rule, 'tests' | 'mode'>,
  ctx: Pick<EnemyTurn, 'combat' | 'agent' | 'round' | 'previous'>,
  observe?: MoveProbe,
) {
  // 每个事实均为纯查询。即使第一项已经满足“任一”，仍为调试器保留本次所有读数。
  if (!rule.tests.length) return true
  const each = rule.mode === 'all'
  let ok = each
  for (const { fact, who, ref, op, value } of rule.tests) {
    const n = readFact(ctx, fact, who, ref)
    const hit = n !== undefined && (op === 'gte' ? n >= value : op === 'lte' ? n <= value : n === value)
    observe?.(fact, n, hit)
    if (hit !== each) ok = !each
  }
  return ok
}

/** @brief 每种语言独立回落。运行中切换语言后仍按词典解析，不拼接指令。 */
export function remarks(draft: Draft, locale: Locale) {
  const text: Record<string, string> = {}
  for (const { key, role } of members(draft)) {
    const lines = role.lines[locale]
    if (role.actSet) Object.assign(text, actWords(role.actSet, key, locale))
    if (key !== firstId)
      for (const [field, value] of Object.entries(lines)) text[phraseKey(key, field)] = value
    for (const r of role.tactics?.rules ?? []) {
      text[phraseKey(key, moveKey(r.id))] = r.say[locale].trim() ? r.say[locale] : lines.taunt
      for (const field of captions) {
        const message = r[field]?.[locale]
        if (message !== undefined)
          text[phraseKey(key, field + '-' + r.id)] = message.trim().replace(/\s+/g, ' ')
      }
    }
  }
  return text
}

/** @brief 单独出手时先筛掉候场者的招式，不抽取随机数、不扣可用次数。 */
export function canAct(draft: Draft, ctx: EnemyTurn) {
  if (draft.conduct !== 'solo' || !ctx.live) return true
  const pool = ctx.live.filter((a) => a.canAttack)
  return pool.length > 0 && pool[ctx.round % pool.length] === ctx.agent
}

/** @brief 没有指定波次时，各角色从不同位置开始轮换。举例中的编号不随换位变化。 */
export function choice(
  draft: Draft,
  key: string,
  role: Role,
  ctx: EnemyTurn,
  result: Fallback,
  rule?: Rule,
): Intent {
  const index = Number(key.slice(6))
  const offset = Number.isSafeInteger(index) ? index : 0
  // 单人轮值时按本人实际使用过几次轮换谱面推进，避免偶数队员只用到奇数谱面。
  const turn = draft.conduct === 'solo' ? ctx.agent.timesUsed(cycleKey) : ctx.round
  // 规则抢占、同伴先手和暂离战场不会消耗其他序列的步骤。
  const wave =
    typeof result === 'object'
      ? seriesTrack(result, key, rule?.id).at(ctx.agent.timesUsed(rule ? moveKey(rule.id) : cycleKey))
      : result === 'cycle'
        ? (turn + offset) % draft.waves.length
        : result
  return {
    wave: wave === 'rest' ? undefined : wave,
    target: rule?.target === 'auto' ? undefined : rule?.target,
    lines: [
      {
        text: '@' + phraseKey(key, rule ? moveKey(rule.id) : 'taunt'),
        voice: role.enemyVoice,
        speed: draft.rate,
        hold: 0.78,
      },
    ],
  }
}

/** @brief 最低层固定保留一个兜底意图。冷却或次数耗尽时可轮换、休息或指定一波。 */
export function repertoire(draft: Draft, key = firstId, role: Role = draft): EnemyMove[] | undefined {
  const t = role.tactics
  if (!t && !draft.foes?.length && draft.conduct !== 'solo') return
  const moves = (t?.rules ?? []).map(
    (rule): EnemyMove => ({
      id: moveKey(rule.id),
      priority: rule.priority,
      weight: rule.weight,
      cooldown: rule.cooldown,
      limit: rule.limit || undefined,
      when: (ctx, observe) => canAct(draft, ctx) && matches(rule, ctx, observe),
      intent: (ctx) => choice(draft, key, role, ctx, rule.wave, rule),
    }),
  )
  moves.push({
    id: cycleKey,
    priority: -1,
    when: (ctx) => canAct(draft, ctx),
    intent: (ctx) => choice(draft, key, role, ctx, t?.fallback ?? 'cycle'),
  })
  return moves
}
