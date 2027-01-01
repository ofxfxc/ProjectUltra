/** @file 把一幕剧场的编队和谱面编译成标准遭遇。战斗规则和伤害归属仍由核心引擎处理。 */
import type { EncounterSpec, AttackIntent, TeamTurn } from '../../engine/index.ts'
import type { Draft } from './draft.ts'
import { lineupFor, onstage, firstBattle } from './lineups.ts'
import { members, phraseKey, staging } from './members.ts'
import { compileGates } from './phases.ts'
import { compileActs } from './acts.ts'
import { menuFor } from './menu.ts'
import { canAct, choice, repertoire } from './reactions.ts'
import { scoreWave } from './wave.ts'

/** @brief 所有弹体共享一个战场。领奏者决定心形和旋转，合奏者保留自己的谱面、伤害、速度和起拍。 */
function conductor(d: Draft, cast: ReturnType<typeof members>) {
  const parts = new Map(cast.map(({ key, role }) => [key, role.part ?? staging(Number(key.slice(6)))]))
  return ({ intents, round, combat }: TeamTurn): readonly AttackIntent[] => {
    const players = intents.filter((r) => typeof r.wave === 'number' && d.waves[r.wave])
    if (!players.length) return intents
    const leader = players[d.conduct === 'rotate' ? round % players.length : 0]
    const field = d.waves[leader.wave as number]
    return intents.map((row) => {
      if (typeof row.wave !== 'number' || !d.waves[row.wave]) return row
      const id = combat.agents[row.source]?.id
      const part = parts.get(id)
      if (!part) return row
      const score = d.waves[row.wave]
      const w = row === leader ? score : { ...score, mode: field.mode, tilt: 0 }
      const wave =
        w === score && !part.shift && part.direction === 'right'
          ? row.wave
          : scoreWave(w, part, row === leader, row.wave)
      return { ...row, wave, ...(part.delay ? { delay: (row.delay ?? 0) + part.delay / 1000 } : {}) }
    })
  }
}

/** @brief 每个敌人有独立名字、行动表、状态、声线、随机序列和招式冷却。 */
export function ensemble(draft: Draft, id = firstBattle): EncounterSpec {
  const row = lineupFor(draft, id)
  const d = row
    ? { ...draft, conduct: row.conduct ?? draft.conduct, menu: row.menu ?? draft.menu }
    : draft
  const tp = row?.tp ?? draft.tuning?.tp
  const cast = onstage(draft, id)
  return {
    flavor: row?.flavor ? '@' + id + '.flavor' : '@flavor',
    ...(row?.darkness !== undefined && { rules: { darkness: row.darkness } }),
    ...(tp === undefined ? {} : { tp }),
    menu: menuFor(d),
    waveNames: d.waves.map((w, i) => (w.names ? '@pattern.' + (i + 1) : '@rain')),
    waves: d.waves.map((w, i) => scoreWave(w, undefined, true, i)),
    enemies: cast.map(({ key, role }) => ({
      id: key,
      seed: ((Number(key.slice(6)) + 1) * 2654435761) >>> 0,
      name: '@' + phraseKey(key, 'moth'),
      hp: role.hp,
      ...(role.spareGain === undefined ? {} : { spareGain: role.spareGain }),
      ...(role.tiredAt === undefined ? {} : { tiredAt: role.tiredAt / 100 }),
      moves: repertoire(d, key, role),
      ...compileActs(key, role),
      ...compileGates(key, role),
    })),
    strategy(ctx) {
      if (!canAct(d, ctx)) return
      const { key, role } = cast[ctx.index] ?? cast[0]
      return choice(d, key, role, ctx, 'cycle')
    },
    ...(cast.length > 1 || cast[0]?.role.part ? { coordinate: conductor(d, cast) } : {}),
  }
}
