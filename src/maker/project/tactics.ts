/** @file 选招规则的交换格式。只存数据，运行时转换成引擎的 EnemyMove。 */
import { seats } from './crew/model.ts'
import { readBattleLook, type BattleLook } from '../../player/index.ts'
import { integer, menus, object, pick, translated, valid, type Translation } from './schema.ts'
import { channels, writes, type Channel } from './pieces.ts'
import { members } from './members.ts'
import { readOutcome, usesWave, moveReferences, type Outcome, type Fallback } from './series.ts'
export type { Outcome, Fallback } from './series.ts'
import { maxOnstage } from './lineups.ts'
import { maxWaves } from './limits.ts'
import type { Draft, Score } from './draft.ts'

export const maxRules = 16
export const maxTests = 4
export const remarkLength = 112
export const noticeLength = 32
/** @brief 需要一起检查、翻译和裁剪的逐招文本字段。 */
export const captions = ['notice', 'menuLine', 'lockHint'] as const
export const ruleLines = ['say', ...captions] as const
export interface Transmission {
  channel: Channel
  write: (typeof writes)[number]
}
type SignalFact = `wire${Channel}`
const wireTests = Object.fromEntries(channels.map((key) => ['wire' + key, [0, 1] as const])) as Record<
  SignalFact,
  readonly [0, 1]
>
export function signalFact(fact: Fact): fact is SignalFact {
  return Object.hasOwn(wireTests, fact)
}
export const factChannel = (fact: SignalFact) => fact.slice(4) as Channel
export const checks = {
  round: [1, 999],
  hp: [0, 100],
  mercy: [0, 100],
  tp: [0, 100],
  hurt: [0, 999],
  attacks: [0, seats.length],
  acts: [0, seats.length],
  defends: [0, seats.length],
  spells: [0, seats.length],
  items: [0, seats.length],
  spares: [0, seats.length],
  hits: [0, 999],
  grazes: [0, 999],
  parries: [0, 999],
  purifies: [0, 999],
  standing: [0, seats.length],
  present: [0, maxOnstage],
  readyCount: [0, maxOnstage],
  tiredCount: [0, maxOnstage],
  ready: [0, 1],
  performed: [0, seats.length],
  blocked: [0, seats.length],
  status: [0, 1],
  shield: [0, 9999],
  fatigue: [0, 100],
  phase: [1, 99],
  phaseTurn: [1, 999],
  byHp: [0, 1],
  byMercy: [0, 1],
  byTimeout: [0, 1],
  spareable: [0, 1],
  pacifiable: [0, 1],
  sealedSpare: [0, 1],
  sealedPacify: [0, 1],
  active: [0, 1],
  tired: [0, 1],
  spared: [0, 1],
  defeated: [0, 1],
  pacified: [0, 1],
  frozen: [0, 1],
  aimed: [0, seats.length],
  spoken: [0, seats.length],
  struck: [0, 999],
  skimmed: [0, 999],
  ...wireTests,
} as const
export const ordering = ['gte', 'eq', 'lte'] as const
export const combine = ['all', 'any'] as const
export const aim = ['auto', 'weakest', 'strongest', 'rotate', 'all'] as const
export const pages = ['single', 'double'] as const
export const nextMenu = ['inherit', ...menus, 'reverse'] as const
export const seals = ['none', 'attack', 'act', 'item', 'magic', 'spare'] as const
export const bounds = { priority: [0, 9], weight: [1, 100], cooldown: [0, 99], limit: [0, 99] } as const
export type Fact = keyof typeof checks
/** @brief 这些数据可以按角色查。旧稿中 hits、grazes 统计整波，保留原义。 */
export function individual(fact: Fact) {
  return [
    'hp',
    'mercy',
    'hurt',
    'active',
    'ready',
    'tired',
    'spared',
    'defeated',
    'pacified',
    'frozen',
    'aimed',
    'spoken',
    'struck',
    'skimmed',
    'status',
    'performed',
    'blocked',
    'shield',
    'fatigue',
    'phase',
    'phaseTurn',
    'byHp',
    'byMercy',
    'byTimeout',
    'spareable',
    'pacifiable',
    'sealedSpare',
    'sealedPacify',
  ].includes(fact)
}
/** @brief ref 指 who（缺省为自己）行动或状态表里的稳定编号，省略即不限编号。 */
export type Check = {
  fact: Fact
  who?: string
  ref?: number
  op: (typeof ordering)[number]
  value: number
}

/** @brief limit 为 0 时不设上限。语句留空的语言沿用该语言的默认发言。 */
export interface Rule {
  id: number
  tests: Check[]
  mode: (typeof combine)[number]
  priority: number
  weight: number
  cooldown: number
  limit: number
  wave: Outcome
  target: (typeof aim)[number]
  menu: (typeof nextMenu)[number]
  lock: (typeof seals)[number]
  /** @brief 只在这招实际执行后的下一回合改变分页。目标和行动明细独立，缺省使用战斗设置。 */
  targetPage?: (typeof pages)[number]
  listPage?: (typeof pages)[number]
  say: Translation
  /** @brief 本招实际执行后，下一回合显示在本人的选敌行内。 */
  notice?: Translation
  /** @brief 下一回合的场景旁白与禁令说明。留空沿用原提示。 */
  menuLine?: Translation
  lockHint?: Translation
  /** @brief 选招生效后暂时替换界面，直至本角色离场或下次编队重新选招。 */
  look?: BattleLook
  send?: Transmission
}

export type Tactics = { rules: Rule[]; fallback: Fallback }

/** @brief id 在同一份表内唯一。增加、删除相邻项时不重排现有招式编号。 */
export function nextRule(rules: readonly Rule[], wave: number): Rule {
  const ids = new Set(rules.map((r) => r.id))
  let id = 1
  while (ids.has(id)) id++
  return {
    id,
    tests: [],
    mode: 'all',
    priority: 0,
    weight: 1,
    cooldown: 0,
    limit: 0,
    wave,
    target: 'auto',
    menu: 'inherit',
    lock: 'none',
    say: { 'zh-CN': '', en: '', ja: '' },
  }
}

export function readCheck(raw: unknown, name: string, ids?: ReadonlySet<string>): Check {
  const c = object(raw, name)
  const fact = pick(Object.keys(checks) as Fact[], c.fact, name + '.fact')
  if (c.who !== undefined)
    valid(individual(fact) && typeof c.who === 'string' && ids?.has(c.who), name + '.who')
  if (c.ref !== undefined) valid(fact === 'status' || fact === 'performed', name + '.ref')
  return {
    fact,
    ...(c.ref === undefined ? {} : { ref: integer(c.ref, [1, 9999], name + '.ref') }),
    ...(c.who === undefined ? {} : { who: c.who }),
    op: pick(ordering, c.op, name + '.op'),
    value: integer(c.value, checks[fact], name + '.value'),
  }
}

/** @brief 逐项复制，所有非休息选项都必须引用当前工程内的弹幕。 */
export function readTactics(value: unknown, count: number, ids?: ReadonlySet<string>): Tactics {
  const t = object(value, 'tactics')
  const fallback = t.fallback === 'cycle' ? 'cycle' : readOutcome(t.fallback, count, 'tactics.fallback')
  valid(
    Array.isArray(t.rules) &&
      (t.rules.length > 0 || typeof fallback === 'object') &&
      t.rules.length <= maxRules,
    'tactics.rules',
  )
  const ruleIds = new Set<number>()
  const rules: Rule[] = t.rules.map((raw, i) => {
    const name = 'tactics.rules.' + i
    const r = object(raw, name)
    const id = integer(r.id, [1, 9999], name + '.id')
    valid(!ruleIds.has(id), name + '.id')
    ruleIds.add(id)
    valid(Array.isArray(r.tests) && r.tests.length <= maxTests, name + '.tests')
    const look = r.look === undefined ? undefined : readBattleLook(r.look)
    const send = r.send === undefined ? undefined : object(r.send, name + '.send')
    const read = (key: keyof typeof bounds) => integer(r[key], bounds[key], name + '.' + key)
    return {
      id,
      mode: pick(combine, r.mode, name + '.mode'),
      tests: r.tests.map((c, j) => readCheck(c, name + '.tests.' + j, ids)),
      priority: read('priority'),
      weight: read('weight'),
      cooldown: read('cooldown'),
      limit: read('limit'),
      target: pick(aim, r.target, name + '.target'),
      wave: readOutcome(r.wave, count, name + '.wave'),
      lock: pick(seals, r.lock, name + '.lock'),
      menu: pick(nextMenu, r.menu, name + '.menu'),
      ...(r.targetPage !== undefined && { targetPage: pick(pages, r.targetPage, name + '.targetPage') }),
      ...(r.listPage !== undefined && { listPage: pick(pages, r.listPage, name + '.listPage') }),
      say: translated(r.say, remarkLength, name + '.say'),
      ...Object.fromEntries(
        captions
          .filter((k) => r[k] !== undefined)
          .map((k) => [
            k,
            translated(r[k], k === 'notice' ? noticeLength : remarkLength, name + '.' + k),
          ]),
      ),
      ...(look && Object.keys(look).length && { look }),
      ...(send
        ? {
            send: {
              channel: pick(channels, send.channel, name + '.send.channel'),
              write: pick(writes, send.write, name + '.send.write'),
            },
          }
        : {}),
    }
  })
  return { rules, fallback }
}

/** @brief 禁止直接删掉仍被引用的波次，避免让另一个攻击静悄悄顶替它。 */
export function linked(t: Tactics | undefined, index: number) {
  return usesWave(t?.fallback, index) || !!t?.rules.some((r) => usesWave(r.wave, index))
}

/** @brief 在同一条撤销记录中插入或删除一波，同时迁移所有引用。 */
export function changeWave(d: Draft, index: number, insert?: Score) {
  const lineup = members(d)
  if (!Number.isInteger(index) || index < 0 || index > d.waves.length) return false
  if (insert) {
    if (d.waves.length >= maxWaves) return false
    d.waves.splice(index, 0, insert)
  } else {
    if (
      d.waves.length <= 1 ||
      index >= d.waves.length ||
      lineup.some(({ role }) => linked(role.tactics, index))
    )
      return false
    d.waves.splice(index, 1)
  }
  const shift = (x: Outcome) => moveReferences(x, index, insert ? 1 : -1)
  for (const { role } of lineup) {
    const table = role.tactics
    if (!table) continue
    if (table.fallback !== 'cycle') table.fallback = shift(table.fallback)
    for (const r of table.rules) r.wave = shift(r.wave)
  }
  return true
}
