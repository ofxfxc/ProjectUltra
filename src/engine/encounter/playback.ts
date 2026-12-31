import { castPose, type CastPose } from './cast.ts'
import { freezeStatuses } from '../combat/condition-history.ts'
import { departureSeal, type BattleStatus, type ActionResult, type Resolution } from '../combat.ts'
import type { Encounter } from '../encounter.ts'
import type { ActionCue } from './events.ts'
import type { FeedbackSink } from './model.ts'

/** @brief 相邻两条指令的开始时间间隔，以秒计。 */
export const beat = 0.5

/** @brief 一条行动从起手到命中的时间。 */
export function impactTime(row: ActionResult) {
  switch (row.plan.command.kind) {
    case 'magic':
      return 0.24
    case 'attack':
      return 0.14
    case 'act':
      return 0.18
    default:
      return 0.1
  }
}

/** @brief 给表现层发送精确的行动时标。长帧越过多个时标时按实际顺序发送。 */
export function cuePoints(battle: Encounter, from: number, to: number, skipping = false) {
  if (!battle.events.wants('action:cue')) return
  const rows = battle.combat.results
  const active = () => battle.stage === 'log' && !battle.scope.disposed
  for (const [index, result] of rows.entries()) {
    if (!active()) return
    const send = (moment: ActionCue['moment'], at: number) => {
      if (active())
        battle.events.emit('action:cue', { battle, result, index, moment, at }, result.plan.command.kind)
    }
    const start = index * beat,
      end = start + beat
    const point = (at: number) => at > from + 1e-9 && at <= to + 1e-9
    if (point(start)) send('start', start)
    const impact = start + impactTime(result)
    if (point(impact)) send('impact', impact)
    if (point(end)) send('end', end)
    else if (skipping && end > to + 1e-9) send('skip', to)
  }
}

/** @brief 只对刚穿过的击打帧触发声音，重复绘制不造成重播。 */
export function cues(rows: readonly ActionResult[], from: number, to: number, notify: FeedbackSink) {
  rows.forEach((row, i) => {
    const at = i * beat + impactTime(row)
    if (at <= from + 1e-9 || at > to + 1e-9) return
    const has = (kind: ActionResult['changes'][number]['kind']) =>
      row.changes.some((c) => c.kind === kind)
    if (has('frozen')) notify('freeze')
    else if (has('dodge')) notify('evade')
    else if (has('damage')) notify('foeHit')
    else if (has('spared') || has('pacified')) notify('spare')
    else if (has('heal') || has('rise')) notify('heal')
    else if (has('defend')) notify('defend')
    else if (has('mercy') || has('status')) notify('pulse')
  })
}

/** @brief 按命中时刻取样的队员读数。状态和倒地倒数与画面上的生命同步。 */
export interface HeroPose {
  hp: number
  down: number
  defending: boolean
  statuses: readonly Readonly<BattleStatus>[]
}

/** @brief 当前要绘制的敌人状态。age 是从反应开始到现在的秒数。 */
export interface EnemyPose {
  /** @brief 当前演出时刻的临时效果，包含尚未击穿的护盾。 */
  statuses?: readonly Readonly<BattleStatus>[]
  cast?: CastPose
  talking?: boolean
  expression?: string
  state: 'idle' | 'speak' | 'cast' | 'hurt' | 'dodge' | 'tired' | 'ready' | 'block' | Resolution
  age: number
  hp: number
  mercy: number
  /** @brief 只影响饶恕标记。播放命中之前保持旧状态。 */
  spareSealed?: boolean
  tired: boolean
  amount: number
}

/** @brief 按真实的结算顺序回放，不能提前显示还未发生的治疗、倒地或离场。 */
export function playback(b: Encounter) {
  const heroes: HeroPose[] = b.combat.party.map((h) => ({
    hp: h.hp,
    down: h.down,
    defending: h.defending,
    statuses: freezeStatuses(h.statuses),
  }))
  const line = b.stage === 'speech' ? b.speech : undefined
  const foes: EnemyPose[] = b.combat.enemies.map((e, i) => ({
    cast: castPose(b, i),
    statuses: freezeStatuses(e.statuses),
    talking: line?.source === i && line.talking,
    expression: line?.source === i ? line.face : undefined,
    state:
      line?.source === i
        ? 'speak'
        : b.stage === 'wave' &&
            b.intents.some((intent) => intent.source === i && intent.wave !== undefined)
          ? 'cast'
          : 'idle',
    hp: e.hp,
    mercy: e.mercy,
    ...(departureSeal(e, 'spare') && { spareSealed: true }),
    tired: e.tired,
    age: 0,
    amount: 0,
  }))
  let tp = b.combat.availableTP
  let lines = 0
  const leaving = new Set<number>()
  if (b.stage === 'log') {
    // 从结算终态逆序撤回尚未命中的资源。同一人连续换盾时不能让更晚的一击覆盖前一击。
    for (let i = b.combat.results.length - 1; i >= 0; i--) {
      const row = b.combat.results[i]
      if (b.elapsed + 1e-9 >= i * beat + impactTime(row)) break
      for (const change of row.conditions ?? []) {
        if (change.side === 'party') {
          const h = heroes[change.index]
          h.statuses = change.previous
          if (change.down) h.down = change.down.from
        } else foes[change.index].statuses = change.previous
      }
    }
    b.combat.results.forEach((row, i) => {
      const offset = b.elapsed - (i * beat + impactTime(row))
      const age = Math.abs(offset) < 1e-9 ? 0 : offset
      if (age < 0) tp += row.cost - row.gain
      else lines++
      for (const { side, target, amount, kind, toggledSpare } of row.changes) {
        if (side === 'party') {
          if (age >= 0) continue
          const h = heroes[target]
          if (kind === 'heal' || kind === 'rise') h.hp -= amount
          if (kind === 'defend') h.defending = false
          continue
        }
        const f = foes[target]
        if (age < 0) {
          if (kind === 'damage') f.hp += amount
          if (kind === 'mercy') f.mercy -= amount
          if (kind === 'tired' || kind === 'wake') f.tired = !f.tired
          if (toggledSpare) f.spareSealed = !f.spareSealed
          continue
        }
        if (kind === 'damage' || kind === 'dodge' || kind === 'shield') {
          f.age = age
          f.amount = amount
          f.state =
            age < 0.36 ? (kind === 'damage' ? 'hurt' : kind === 'dodge' ? 'dodge' : 'block') : 'idle'
        }
        if (kind === 'frozen' || kind === 'defeated' || kind === 'spared' || kind === 'pacified') {
          leaving.add(target)
          f.age = age
          f.state = kind
        }
      }
    })
  }
  foes.forEach((f, i) => {
    const e = b.combat.enemies[i]
    if (b.stage !== 'log' && (!e.hp || e.spared)) {
      f.state = e.outcome ?? 'defeated'
      f.age = Infinity
    }
    if (!leaving.has(i) && f.state === 'idle')
      f.state = f.mercy >= 100 && !f.spareSealed ? 'ready' : f.tired ? 'tired' : 'idle'
  })
  // 攻击奖励在扣费后入账，先播放攻击时隐藏还未腾出的点数。
  return { heroes, foes, tp: Math.min(100, tp), lines }
}
