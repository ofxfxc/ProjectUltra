/** @file 将行动时标、单位状态和对手意图转换为按参与者分组的动作。与绘制频率无关。 */
import type { ActionCue, BattleStatus, Encounter, GameScope, VitalsChange } from '../../engine/index.ts'
import { synchronous } from '../../engine/events/diagnostics.ts'

type Side = 'party' | 'enemy'
/** @brief 每一类通知都带原阵列下标。perform 只指行动者，assist 只指合作成员，marked 指真正将被弹幕瞄准的人。 */
export type UnitAction =
  | 'perform'
  | 'assist'
  | 'guard'
  | 'dodge'
  | 'wound'
  | 'heal'
  | 'fall'
  | 'rise'
  | 'ward'
  | 'break'
  | 'tired'
  | 'wake'
  | 'cast'
  | 'marked'

/** @brief 同时受到一招影响的多个实例合并为一组。action 来自逐击时标，vitals 来自菜单或弹幕步。 */
export interface UnitCue {
  readonly battle: Encounter
  readonly side: Side
  readonly indices: readonly number[]
  readonly kind: UnitAction
  readonly action?: ActionCue
  readonly vitals?: VitalsChange
}

function ward(from: number, to: number) {
  if (to > from) return 'ward'
  if (from > 0 && to === 0) return 'break'
}
function total(effects: readonly Readonly<BattleStatus>[]) {
  return effects.reduce((n, s) => n + (s.shield ?? 0), 0)
}

type Emit = (side: Side, indices: readonly number[], kind: UnitAction) => void
function impact(action: ActionCue, send: Emit) {
  const { result } = action
  if (result.blocked) return
  const groups: { side: Side; indices: number[]; kind: UnitAction }[] = []
  function put(side: Side, index: number, kind: UnitAction) {
    const group = groups.find((g) => g.kind === kind && g.side === side)
    if (!group) groups.push({ side, indices: [index], kind })
    else if (!group.indices.includes(index)) group.indices.push(index)
  }
  for (const { side, index, previous, current } of result.conditions ?? []) {
    const kind = ward(total(previous), total(current))
    if (kind) put(side, index, kind)
  }
  for (const { kind, side, target, amount } of result.changes) {
    switch (kind) {
      case 'defend':
        put(side, target, 'guard')
        break
      case 'damage':
        if (amount > 0) put(side, target, 'wound')
        break
      case 'dodge':
      case 'heal':
      case 'rise':
      case 'tired':
      case 'wake':
        put(side, target, kind)
        break
      case 'defeated':
      case 'frozen':
        put(side, target, 'fall')
        break
    }
  }
  for (const { side, indices, kind } of groups) send(side, indices, kind)
}

/** @brief 订阅角色演出。owner 可让这组监听随插件提前销毁。跳过的命中不补播，试算与绘制不发通知。 */
export function watchUnitCues(battle: Encounter, receive: (cue: UnitCue) => void, owner?: GameScope) {
  const scope = owner ? battle.scope.fork(owner) : battle.scope.fork()
  const push = (cue: UnitCue) => {
    if (!scope.disposed && cue.indices.length)
      synchronous(receive(Object.freeze({ ...cue, indices: Object.freeze([...cue.indices]) })))
  }
  scope.on('action:cue', ({ data: action }) => {
    if (action.battle !== battle) return
    const send: Emit = (side, indices, kind) => push({ battle, side, indices, kind, action })
    if (action.moment === 'start' && !action.result.blocked) {
      const { actor, helpers } = action.result.plan
      send('party', [actor], 'perform')
      send('party', helpers, 'assist')
    } else if (action.moment === 'impact') impact(action, send)
  })
  scope.on('battle:vitals', ({ data: vitals }) => {
    const { previous: p, current: c } = vitals
    // 行动已提前整轮结算，不能把这些读数再次当成一次实时受伤。
    if (vitals.battle !== battle || battle.stage === 'log' || !p || p.reserve || c.reserve) return
    const send = (kind: UnitAction) => push({ battle, side: c.side, indices: [c.index], kind, vitals })
    const shield = ward(p.shield, c.shield)
    if (shield) send(shield)
    if (p.hp > c.hp) send('wound')
    else if (p.hp < c.hp && p.hp > 0) send('heal')
    if (c.side === 'enemy' && p.side === 'enemy' && p.tired !== c.tired) send(c.tired ? 'tired' : 'wake')
    if (p.hp > 0 && !c.hp) send('fall')
    else if (!p.hp && c.hp > 0) send('rise')
  })
  scope.on('team:ready', ({ data }) => {
    if (data.battle !== battle) return
    const sources = new Set<number>(),
      victims = new Set<number>()
    for (const row of data.accepted) {
      if (row.wave === undefined) continue
      sources.add(row.source)
      if (row.target === 'all') for (const i of battle.combat.living) victims.add(i)
      else if (row.target !== undefined) victims.add(row.target)
    }
    push({ battle, side: 'enemy', indices: [...sources], kind: 'cast' })
    push({ battle, side: 'party', indices: [...victims], kind: 'marked' })
  })
  return () => scope.dispose()
}
