/** @file 试玩调试记录。只保留模拟帧、短标识和经过检查的动作，不保留游戏和插件对象。 */
import type { ChartEvent, Played } from '../../../chart/events.ts'
import { kinds, type CueKind } from '../../../chart/model.ts'
import type { GameScope, Signal, FollowerStatus } from '../../../engine/index.ts'
import { lookFields, type LookPart } from '../../../player/looks/model.ts'
import type { MoveLook } from '../../project/move-look.ts'
import { isChannel } from '../../project/channel-names.ts'
import type { Channel } from '../../project/signals.ts'
import type { Activation, OrderResult, FiredRule, ActionReport } from '../../project/logic/order.ts'
import type { StageRecord } from '../../project/circuit.ts'
import { tradeTopic } from '../../project/logic/receipts.ts'
import { isTopic } from '../../project/logic/topics.ts'
import type { MessageReceipt } from '../../project/logic/messages.ts'
import { limits } from '../../project/logic/model.ts'
import type { Order } from '../../project/logic/model.ts'
import { readOrder } from '../../project/logic/read.ts'

export type LookState = 'request' | 'applied' | 'blocked' | 'ended' | 'fault'
export type Note =
  | ({ kind: 'heard' } & MessageReceipt)
  | {
      kind: 'look'
      battle: string
      actor: string
      move: string
      round: number
      parts: LookPart[]
      result: LookState
    }
  | {
      kind: 'cue'
      wave: number
      cue: string
      effect: CueKind
      source?: number
      at: number
      result: Played
    }
  | { kind: 'map' | 'stage'; channel: Channel; before: boolean; after: boolean; by?: string }
  | { kind: 'rule'; rule: string; phase: Order['phase']; result: Activation; count: number }
  | { kind: 'order'; rule: string; index: number; action: Order; result: OrderResult }
  | { kind: 'companion'; index: number; status: FollowerStatus }
  | { kind: 'shot'; shot: string; reason: 'start' | 'complete' | 'cancelled' | 'replaced' }
  | { kind: 'room' }
  | { kind: 'battle'; battle: string; result: 'start' | 'won' | 'lost' | 'escaped' }
  | { kind: 'enemy'; battle: string; foe: string; result: 'spared' | 'pacified' | 'frozen' | 'defeated' }
export type RecordRow = Note & { frame: number; room: string; chain: string[]; id: number }
export type BreakOn = '' | '*' | 'mark' | 'look' | 'heard' | Channel
export const limit = 256

/** @brief 项目插件同样可以向开放通道派发事件。检查记录所需字段，不执行传进来的动作。 */
export function observeNotes(scope: GameScope, record: (e: Signal<unknown>, note: Note) => void) {
  scope.on('user:pier.heard', (e) => {
    const r = e.data as MessageReceipt | undefined
    if (
      !r ||
      typeof r.rule !== 'string' ||
      !/^[a-z][a-z0-9_-]{0,39}$/.test(r.rule) ||
      (!isTopic(r.topic) && !tradeTopic(r.topic)) ||
      !Number.isSafeInteger(r.index) ||
      r.index < 0 ||
      r.index >= limits.checks ||
      !Number.isSafeInteger(r.within) ||
      r.within < 0 ||
      r.within > limits.ms ||
      typeof r.actor !== 'string'
    )
      return
    record(e, {
      kind: 'heard',
      rule: r.rule,
      actor: r.actor.slice(0, 80),
      topic: r.topic,
      index: r.index,
      within: r.within,
    })
  })
  // 临时界面只记组件名。拒绝任意键，不保留插件传入的颜色表、函数、对象或战斗实例。
  for (const [key, result] of [
    ['user:pier.look', 'request'],
    ['user:pier.lookApplied', 'applied'],
    ['user:pier.lookBlocked', 'blocked'],
    ['user:pier.lookEnded', 'ended'],
  ] as const)
    scope.on(
      key,
      (e) => {
        const v = e.data as (MoveLook & { reason?: unknown }) | undefined
        if (
          !v ||
          typeof v.battle?.id !== 'string' ||
          v.battle.events !== scope.events ||
          typeof v.actor !== 'string' ||
          !/^enemy-(0|[1-9]\d{0,5})$/.test(v.actor) ||
          typeof v.move !== 'string' ||
          !/^rule-[1-9]\d{0,3}$/.test(v.move) ||
          !Number.isSafeInteger(v.round) ||
          v.round < 0
        )
          return
        const parts = (Object.keys(lookFields) as LookPart[]).filter(
          (p) => v.look && Object.hasOwn(v.look, p),
        )
        record(e, {
          kind: 'look',
          battle: v.battle.id.slice(0, 80),
          actor: v.actor,
          move: v.move,
          round: v.round,
          parts,
          result: result === 'blocked' && v.reason === 'fault' ? 'fault' : result,
        })
      },
      { priority: 1000 },
    )
  // 常规发射的后续组沿用同一条起拍记录，避免密集射击挤掉前因。每次反应仍有独立记录。
  scope.on('user:pier.cued', (e) => {
    const v = e.data as ChartEvent | undefined
    const cue = v?.cue
    if (
      !v ||
      !cue ||
      v.part !== 0 ||
      v.wave === undefined ||
      !Number.isSafeInteger(v.wave) ||
      v.wave < 0 ||
      !Number.isFinite(v.arena?.globalTime) ||
      !kinds.includes(cue.kind) ||
      !v.result ||
      !['applied', 'blocked', 'partial'].includes(v.result) ||
      typeof cue.id !== 'string' ||
      !/^[a-z][a-z0-9_-]{0,31}$/.test(cue.id)
    )
      return
    record(e, {
      kind: 'cue',
      wave: v.wave,
      cue: cue.id,
      effect: cue.kind,
      result: v.result,
      at: Math.round(v.arena.globalTime * 1000),
      ...(Number.isSafeInteger(v.source) && { source: v.source }),
    })
  })
  scope.on('user:pier.staged', (e) => {
    const r = e.data as StageRecord | undefined
    if (!r || !isChannel(r.channel) || typeof r.after !== 'boolean' || typeof r.before !== 'boolean')
      return
    record(e, {
      kind: 'stage',
      channel: r.channel,
      before: r.before,
      after: r.after,
      by: typeof r.source === 'string' ? r.source.slice(0, 96) : undefined,
    })
  })
  scope.on('user:pier.rule', (e) => {
    const r = e.data as FiredRule | undefined
    if (
      !r ||
      typeof r.rule !== 'string' ||
      !r.edge ||
      !['enter', 'pulse', 'leave'].includes(r.edge.phase) ||
      !['accepted', 'miss', 'spent', 'denied'].includes(r.result)
    )
      return
    record(e, {
      kind: 'rule',
      rule: r.rule.slice(0, 40),
      phase: r.edge.phase,
      result: r.result,
      count: Number.isSafeInteger(r.edge.count) ? r.edge.count : 1,
    })
  })
  scope.on('user:pier.ordered', (e) => {
    const r = e.data as ActionReport | undefined
    if (
      !r ||
      typeof r.rule !== 'string' ||
      !Number.isSafeInteger(r.index) ||
      !['applied', 'blocked', 'cancelled', 'fault'].includes(r.result)
    )
      return
    let action: Order
    try {
      action = readOrder(r.action, 'action')
    } catch {
      return
    }
    record(e, { kind: 'order', rule: r.rule.slice(0, 40), index: r.index, action, result: r.result })
  })
  scope.on('room:enter', (e) => record(e, { kind: 'room' }))
  scope.on('follower:state', (e) =>
    record(e, { kind: 'companion', index: e.data.index, status: e.data.status }),
  )
  scope.on('camera:start', (e) => record(e, { kind: 'shot', shot: e.data.id, reason: 'start' }))
  scope.on('camera:end', (e) => record(e, { kind: 'shot', shot: e.data.id, reason: e.data.reason }))
  scope.on('battle:start', (e) =>
    record(e, { kind: 'battle', battle: e.data.battle.id, result: 'start' }),
  )
  scope.on('battle:closed', (e) =>
    record(e, { kind: 'battle', battle: e.data.battle.id, result: e.data.result }),
  )
  scope.on('enemy:leave', (e) =>
    record(e, { kind: 'enemy', battle: e.data.battle.id, foe: e.data.agent.id, result: e.data.reason }),
  )
}
