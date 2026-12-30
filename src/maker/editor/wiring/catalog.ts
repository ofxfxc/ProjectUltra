/** @file 反查全集信号。不模拟剧情，只枚举编辑器能确认的读写位置。 */
import type { Draft } from '../../project/draft.ts'
import { districts } from '../../project/atlas.ts'
import { members } from '../../project/members.ts'
import { signalFact, factChannel } from '../../project/tactics.ts'
import { missing } from '../../project/logic/references.ts'
import { effectOf } from '../../project/motion-events.ts'
import { channels, type Channel, type Write } from '../../project/signals.ts'
import type { Decision } from '../../project/speech.ts'
import type { Piece } from '../../project/pieces.ts'
import { isChannel } from '../../project/channel-names.ts'
import { endings } from '../../project/settlement.ts'

/** @brief 位置用房间和实例 ID 表示。只在一处物件内使用对白、回答和动作序号。 */
export type Address =
  | { kind: 'piece' | 'pose' | 'visible' | 'door'; room: string; id: string }
  | { kind: 'speech'; room: string; id: string; line: number; answer?: number }
  | { kind: 'plate'; room: string; cell: number }
  | { kind: 'floor'; room: string }
  | { kind: 'climate'; room: string; index: number }
  | { kind: 'lens' | 'logic'; room: string; id: string }
  | { kind: 'tactics'; foe: string; index: number }
  | { kind: 'payout'; battle: string; foe?: string; ending: (typeof endings)[number] }
  | { kind: 'motion'; slot: string; index: number }
export interface Port {
  key: Channel
  at: Address
  /** @brief 关闭或失去关联对象的规则可查，不能消除缺少写入源的提示。 */
  inactive: boolean
  /** @brief 未设置表示条件或事件订阅。 */
  write?: Write
}
export type Circuit = { inputs: Port[]; outputs: Port[] }
type Emit = (key: string | undefined, at: Address, write?: Write, inactive?: boolean) => void
function piece(add: Emit, room: string, p: Piece) {
  const { id } = p
  if (p.show === 'on' || p.show === 'off') add(p.watch, { kind: 'visible', room, id })
  add(p.pose, { kind: 'pose', room, id })
  if (p.act === 'door') add(p.route?.require, { kind: 'door', room, id })
  if (p.act !== 'idle' && p.write !== 'none') add(p.channel, { kind: 'piece', room, id }, p.write)
  if (p.act !== 'talk') return
  for (const [line, row] of (p.speech ?? []).entries()) {
    const record = (d: Decision, answer?: number) => {
      const at: Address = { kind: 'speech', room, id, line, ...(answer === undefined ? {} : { answer }) }
      for (const t of d.tests ?? []) add(t.key, at)
      if (d.send) add(d.send.channel, at, d.send.write)
    }
    record(row)
    row.answers?.forEach(record)
  }
}
function rooms(d: Draft, add: Emit) {
  for (const [room, page] of districts(d)) {
    for (const p of page.pieces ?? []) piece(add, room, p)
    const floor = page.map.ground
    if (floor) {
      for (const key of Object.keys(floor.layers)) add(key, { kind: 'floor', room })
      for (const t of floor.plates) add(t.channel, { kind: 'plate', room, cell: t.cell }, t.write)
    }
    for (const [index, t] of (page.climate ?? []).entries())
      add(t.when, { kind: 'climate', room, index })
    for (const s of page.lens?.shots ?? []) add(s.when, { kind: 'lens', room, id: s.id })
    for (const r of page.logic ?? []) {
      const at: Address = { kind: 'logic', room, id: r.id }
      const inactive = !r.enabled || missing(page, r).length > 0
      for (const t of r.tests) if (t.type === 'gate') add(t.key, at, undefined, inactive)
      for (const t of r.actions) if (t.type === 'wire') add(t.channel, at, t.write, inactive)
    }
  }
}
function battles(d: Draft, add: Emit) {
  for (const { key: foe, role } of members(d)) {
    for (const r of role.tactics?.rules ?? []) {
      const at: Address = { kind: 'tactics', foe, index: r.id }
      for (const t of r.tests) if (signalFact(t.fact)) add(factChannel(t.fact), at)
      if (r.send) add(r.send.channel, at, r.send.write)
    }
  }
  for (const group of d.lineups ?? []) {
    const publish = (foe?: string) => {
      const table = foe ? group.payouts?.[foe] : group.settlement
      if (!table) return
      for (const ending of endings) {
        const s = table[ending]?.signal
        if (s)
          add(
            s.channel,
            { kind: 'payout', battle: group.id, foe, ending },
            s.write,
            !!foe && !group.actors.includes(foe),
          )
      }
    }
    publish()
    for (const id of Object.keys(group.payouts ?? {})) publish(id)
  }
}
function art(d: Draft, add: Emit) {
  for (const [slot, binding] of Object.entries(d.art?.bindings ?? {})) {
    for (const [index, r] of (binding.routes ?? []).entries()) {
      const at: Address = { kind: 'motion', slot, index }
      for (const x of [r.input, r.until]) {
        const action = x && effectOf(x)
        if (action && 'channel' in action) add(action.channel, at)
      }
      for (const o of r.outputs ?? []) {
        const a = effectOf(o.signal)
        if (a && 'channel' in a) add(a.channel, at, a.write)
      }
    }
  }
}

/** @brief 一次遍历生成每条通道的两侧。重复的写入也保留，尤其是同一动作序列中的多次翻转。 */
export function wiring(d: Draft) {
  const result = {} as Record<Channel, Circuit>
  for (const c of channels) result[c] = { inputs: [], outputs: [] }
  const add: Emit = (key, at, write, inactive = false) => {
    if (!key || !isChannel(key)) return
    const target = write ? result[key].outputs : result[key].inputs
    target.push({ key, at, inactive, ...(write && { write }) })
  }
  rooms(d, add)
  battles(d, add)
  art(d, add)
  return result
}
export type Wiring = ReturnType<typeof wiring>

/** @brief 历史版本不可变，同一版本的模板、预览和检查面板可共用一次计算。 */
const cache = new WeakMap<Draft, Wiring>()
export function versionLinks(d: Draft) {
  const book = cache.get(d)
  if (book) return book
  const result = wiring(d)
  cache.set(d, result)
  return result
}
export function activeOutput(c: Circuit) {
  return c.outputs.some((p) => !p.inactive)
}
export function occupied(c: Circuit) {
  return !!(c.inputs.length || c.outputs.length)
}
