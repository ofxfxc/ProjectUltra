/** @file 分两步读取编队。先验证所有身份，再解析可向前引用的同伴条件。 */
import {
  firstId,
  isPersonalLook,
  capacity,
  foeFields,
  entrances,
  parts,
  type Guest,
  type Part,
  type Blocking,
  type Roster,
} from './members.ts'
import { maxCast } from './lineups.ts'
import { readBattleLook } from '../../player/index.ts'
import { ranges, partBounds, textLimits, blockingBounds } from './limits.ts'
import { integer, valid, pick, object, languages } from './schema.ts'
import { readGates } from './phases.ts'
import { readActs } from './read-acts.ts'
import { readTactics } from './tactics.ts'

function readBlocking(value: unknown): Blocking {
  const src = object(value, 'blocking')
  const pose: Blocking = {}
  for (const key of Object.keys(blockingBounds) as (keyof Blocking)[]) {
    if (src[key] !== undefined) pose[key] = integer(src[key], blockingBounds[key], 'blocking.' + key)
  }
  return pose
}

function readPart(value: unknown): Part {
  const p = object(value, 'part')
  return {
    direction: pick(entrances, p.direction, 'part.direction'),
    shift: integer(p.shift, partBounds.shift, 'part.shift'),
    delay: integer(p.delay, partBounds.delay, 'part.delay'),
  }
}

/** @brief 旧稿无编队设置时不产生附加字段。所有战斗规则中的角色引用都必须能解析。 */
export function readRoster(src: Record<string, unknown>, count: number) {
  const extra = src.foes === undefined ? [] : src.foes
  valid(Array.isArray(extra) && extra.length < (src.lineups === undefined ? capacity : maxCast), 'foes')
  const ids = new Set([firstId])
  const actors = Array.from(extra, (input, i) => {
    const raw = object(input, 'foes.' + i)
    const { id } = raw
    valid(
      typeof id === 'string' && /^enemy-[1-9][0-9]{0,5}$/.test(id) && !ids.has(id),
      'foes.' + i + '.id',
    )
    ids.add(id)
    return { raw, id }
  })
  function options(raw: Record<string, unknown>, id = firstId) {
    const local = raw.localLook === undefined ? undefined : readBattleLook(raw.localLook)
    const actSet = raw.actSet === undefined ? undefined : readActs(raw.actSet, id)
    valid(!local || Object.keys(local).every(isPersonalLook), 'localLook')
    return {
      ...(raw.spareGain === undefined
        ? {}
        : { spareGain: integer(raw.spareGain, [0, 100], 'spareGain') }),
      ...(raw.tiredAt === undefined ? {} : { tiredAt: integer(raw.tiredAt, [0, 100], 'tiredAt') }),
      ...(local && Object.keys(local).length ? { localLook: local } : {}),
      ...(raw.blocking === undefined ? {} : { blocking: readBlocking(raw.blocking) }),
      ...(raw.part === undefined ? {} : { part: readPart(raw.part) }),
      ...(actSet && { actSet }),
      ...(raw.gates !== undefined && {
        gates: readGates(raw.gates, id, integer(raw.hp, ranges.hp, id + '.hp'), actSet),
      }),
      ...(raw.tactics === undefined ? {} : { tactics: readTactics(raw.tactics, count, ids) }),
    }
  }
  const foes = actors.map(({ id, raw }): Guest => {
    const text = object(raw.lines, id + '.lines')
    const lines = {} as Guest['lines']
    for (const lang of languages) {
      const row = object(text[lang], id + '.' + lang)
      const l = (lines[lang] = {} as Guest['lines'][typeof lang])
      for (const key of foeFields) {
        const value = row[key]
        valid(
          typeof value === 'string' && value.length <= textLimits[key] && !/[\0\r]/.test(value),
          id + '.' + lang + '.' + key,
        )
        l[key] = value
      }
    }
    return {
      id,
      lines,
      hp: integer(raw.hp, ranges.hp, id + '.hp'),
      mercy: integer(raw.mercy, ranges.mercy, id + '.mercy'),
      enemyVoice: integer(raw.enemyVoice, ranges.enemyVoice, id + '.enemyVoice'),
      ...options(raw, id),
    }
  })
  const roster: Roster = {}
  if (foes.length) roster.foes = foes
  if (src.order !== undefined) {
    valid(
      Array.isArray(src.order) &&
        src.order.length === ids.size &&
        new Set(src.order).size === ids.size &&
        src.order.every((id) => ids.has(id)),
      'order',
    )
    roster.order = src.order.slice()
  }
  if (src.conduct !== undefined) roster.conduct = pick(parts, src.conduct, 'conduct')
  const main = options(src)
  const rows = [{ ...main, id: firstId }, ...foes]
  for (const role of rows) {
    for (const r of role.tactics?.rules ?? [])
      for (const [i, t] of r.tests.entries()) {
        if (t.ref === undefined) continue
        const page = rows.find((x) => x.id === (t.who ?? role.id))?.actSet
        valid(
          (t.fact === 'status' ? page?.statuses : page?.actions)?.some((x) => x.id === t.ref),
          role.id + '.tactics.rule-' + r.id + '.tests.' + i + '.ref',
        )
      }
  }
  return { ...roster, ...main }
}
