/** @file 把同一份行动表编译为引擎的 Act、BattleStatus 与字典。状态身份与译文、版面顺序无关。 */
import { I18n, type Act, type ActEffect, type BattleStatus, type Enemy } from '../../engine/index.ts'
import type { ActSet, ActSpec, StatusSpec } from './act-set.ts'
import { battleFlag } from './flags.ts'
import { performer } from './act-set.ts'
import { phraseKey, type Role } from './members.ts'
import type { Locale } from './schema.ts'

export const actKey = (id: number) => 'act-' + id
export const statusKey = (id: number) => 'state-' + id
export const actPhrase = (key: string, id: number, suffix: string) =>
  phraseKey(key, actKey(id) + '-' + suffix)
const word = (key: string, id: number, suffix: string) => '@' + actPhrase(key, id, suffix)
export function makeStatus(key: string, source: StatusSpec): BattleStatus {
  const { id, opening: _, name: __, turns, ...rest } = source
  return {
    id: phraseKey(key, statusKey(id)),
    name: '@' + phraseKey(key, statusKey(id)),
    turns: turns || 1,
    ...(!turns && { sustain: true }),
    ...rest,
  }
}

/** @brief 只有成功执行的行动产生效果。状态模板在进入结算时再次复制，不在角色之间共用计时。 */
export function compileActs(key: string, role: Role): Pick<Enemy, 'acts' | 'openingStatuses'> {
  const set = role.actSet
  if (!set)
    return {
      acts: [
        { name: '@' + phraseKey(key, 'dance'), mercy: role.mercy },
        { name: '@' + phraseKey(key, 'sing'), mercy: 100 - role.mercy, cost: 16 },
      ],
    }
  const statuses = new Map(set.statuses.map((s) => [s.id, makeStatus(key, s)]))
  const lookup = (n: number) => {
    const effect = statuses.get(n)
    if (!effect) throw new RangeError(key + '.status.' + n)
    return effect
  }
  const acts = set.actions.map((a): Act => {
    const condition = a.requires ? lookup(a.requires.status) : undefined
    const absent = !!a.requires?.absent
    const by = performer(a)
    const checks = a.tests?.map((test) => ({ key: battleFlag(test.key), on: !test.off }))
    const any = !!a.any
    const effect: ActEffect = {
      ...(a.damage && { damage: a.damage }),
      ...(a.fatigue && { fatigue: a.fatigue }),
      ...(a.heal && { healParty: a.heal }),
      ...(a.dispel && { dispel: lookup(a.dispel).id }),
      ...(a.apply && { status: lookup(a.apply) }),
      ...(a.support && { boostParty: lookup(a.support) }),
      ...(a.message && { message: word(key, a.id, 'message') }),
    }
    return {
      id: actKey(a.id),
      name: word(key, a.id, 'name'),
      cost: a.cost,
      mercy: a.mercy,
      hint: word(key, a.id, 'hint'),
      ...(a.actor === 'team' && { helpers: 'all' }),
      ...(by !== undefined && { by }),
      ...(a.actor === 'group' && a.group && a.group.length > 1 && { helpers: a.group.slice(1) }),
      ...((condition || checks?.length) && {
        when: (_, enemy, ctx) => {
          if (condition && enemy.statuses.some((s) => s.id === condition.id) === absent) return false
          if (!checks?.length) return true
          const satisfied = ({ key, on }: (typeof checks)[number]) =>
            (ctx.readMemory?.(key) === true) === on
          return any ? checks.some(satisfied) : checks.every(satisfied)
        },
        ...(a.lockedHint && { lockedHint: word(key, a.id, 'locked') }),
      }),
      ...(Object.keys(effect).length && { perform: () => ({ ...effect }) }),
    }
  })
  return { acts, openingStatuses: set.statuses.filter((s) => s.opening).map((s) => lookup(s.id)) }
}

/** @brief 未撰写提示的语言使用本语言的状态名和规则；运行中换语言无需重编行动。 */
export function actWords(set: ActSet, key: string, locale: Locale) {
  const map: Record<string, string> = {}
  const stateName = (id: number) => set.statuses.find((s) => s.id === id)?.name[locale].trim() || '—'
  const tr = new I18n(locale)
  const describe = (a: ActSpec) =>
    [
      a.dispel ? tr.t('hint.dispel', { name: stateName(a.dispel) }) : '',
      a.apply ? tr.t('hint.apply', { name: stateName(a.apply) }) : '',
      a.support ? tr.t('hint.support', { name: stateName(a.support) }) : '',
      a.heal ? tr.t('hint.healAll', { amount: a.heal }) : '',
      a.damage ? tr.t('hint.damage', { amount: a.damage }) : '',
      a.fatigue ? tr.t('hint.fatigue', { amount: a.fatigue }) : '',
      a.mercy ? tr.t('hint.mercy', { amount: a.mercy }) : '',
    ]
      .filter(Boolean)
      .join(' · ')
  const zh = locale === 'zh-CN',
    ja = locale === 'ja'
  for (const s of set.statuses) map[phraseKey(key, statusKey(s.id))] = stateName(s.id)
  for (const a of set.actions) {
    const label = (field: string) => actPhrase(key, a.id, field)
    const title = a.name[locale].trim() || '—'
    map[label('name')] = title
    if (a.message) map[label('message')] = a.message[locale].trim() || title
    map[label('hint')] = a.hint?.[locale].trim() || describe(a) || title
    if (a.tests?.length && a.lockedHint) {
      map[label('locked')] =
        a.lockedHint[locale].trim() ||
        (zh ? '尚未满足行动条件' : ja ? 'こうどうの条件を満たしていない' : 'Conditions not met')
    } else if (a.requires && a.lockedHint) {
      const name = stateName(a.requires.status)
      const fallback = a.requires.absent
        ? zh
          ? '先解除「' + name + '」'
          : ja
            ? '「' + name + '」を解除する'
            : 'Remove ' + name + ' first'
        : zh
          ? '需要「' + name + '」'
          : ja
            ? '「' + name + '」が必要'
            : 'Requires ' + name
      map[label('locked')] = a.lockedHint[locale].trim() || fallback
    }
  }
  return map
}
