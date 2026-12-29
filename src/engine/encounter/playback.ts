import type { ActionResult, Resolution } from '../combat.ts'
import type { Encounter } from '../encounter.ts'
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

/** @brief 只对刚穿过的击打帧触发声音，重复绘制不造成重播。 */
export function cues(rows: readonly ActionResult[], from: number, to: number, notify: FeedbackSink) {
  rows.forEach((row, i) => {
    const at = i * beat + impactTime(row)
    if (at <= from || at > to) return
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

/** @brief 当前要绘制的敌人状态。age 是从反应开始到现在的秒数。 */
export interface EnemyPose {
  talking?: boolean
  expression?: string
  state: 'idle' | 'speak' | 'cast' | 'hurt' | 'dodge' | 'tired' | 'ready' | 'block' | Resolution
  age: number
  hp: number
  mercy: number
  tired: boolean
  amount: number
}

/** @brief 按真实的结算顺序回放，不能提前显示还未发生的治疗、倒地或离场。 */
export function playback(b: Encounter) {
  const heroes = b.combat.party.map((h) => ({ hp: h.hp, defending: h.defending }))
  const line = b.stage === 'speech' ? b.speech : undefined
  const foes: EnemyPose[] = b.combat.enemies.map((e, i) => ({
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
    tired: e.tired,
    age: 0,
    amount: 0,
  }))
  let tp = b.combat.availableTP
  let lines = 0
  const leaving = new Set<number>()
  if (b.stage === 'log') {
    b.combat.results.forEach((row, i) => {
      const age = b.elapsed - i * beat - impactTime(row)
      if (age < 0) tp += row.cost - row.gain
      else lines++
      for (const { side, target, amount, kind } of row.changes) {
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
          if (kind === 'tired') f.tired = false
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
      f.state = f.mercy >= 100 ? 'ready' : f.tired ? 'tired' : 'idle'
  })
  // 攻击奖励在扣费后入账，先播放攻击时隐藏还未腾出的点数。
  return { heroes, foes, tp: Math.min(100, tp), lines }
}
