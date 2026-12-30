/** @file 将引擎实际发出的消息转成房间内的近期事件。监听随房间释放，不重放旧地图的交互。 */
import { EventWindow, type EventWatch, type GameScope, type World } from '../../../engine/index.ts'
import { markerOwner } from '../stride.ts'
import type { RoomRule } from './model.ts'
import { isTopic, messageName, watchId, type Topic } from './topics.ts'

/** @brief 供调试器定位接收方。记录到达并不等于整条规则已经成立。 */
export interface MessageReceipt {
  rule: string
  index: number
  actor: string
  topic: Topic
  within: number
}

/** @brief 房间中的事件按暂停后的游戏时间计时。对话或战斗期间到来的消息会等到能自由行动再取样。 */
export function messages(w: World, scope: GameScope, rules: RoomRule[]) {
  const slots = new Map<string, EventWatch>()
  const groups = new Set<string>()
  const routes = new Map<Topic, MessageReceipt[]>()
  for (const r of rules)
    for (const [index, t] of r.tests.entries()) {
      if (t.type !== 'heard') continue
      const route = routes.get(t.topic) ?? []
      route.push({ rule: r.id, index, topic: t.topic, actor: t.actor, within: t.within })
      routes.set(t.topic, route)
      const id = watchId(t)
      slots.set(id, {
        id,
        topic: t.topic,
        target: t.actor === '*' ? undefined : t.actor,
        duration: t.within / 1000,
      })
      groups.add(t.topic.split('.')[0])
    }
  if (!slots.size) return
  const recent = new EventWindow([...slots.values()])
  w.snapshots.bind(
    'pier/recent',
    {
      save: () => recent.save(),
      restore: (raw) => recent.restore(raw),
    },
    scope,
  )
  const see = (topic: string, source: string) => {
    // busy 和找不到物件等直接返回值没有结果事件，编辑器只列出真正可监听的主题。
    if (!isTopic(topic)) return
    if (!recent.record(topic, source) || !scope.events.listening('user:pier.heard')) return
    for (const info of routes.get(topic) ?? []) {
      if (scope.disposed) break
      if (info.actor === '*' || info.actor === source)
        scope.emit('user:pier.heard', { ...info, actor: source } satisfies MessageReceipt, info.rule)
    }
  }
  if (groups.has('use')) scope.on('npc:interact', ({ data }) => see(`use.${data.source}`, data.npc.id))
  if (groups.has('pursuit'))
    scope.on('npc:signal', ({ data }) => see(`pursuit.${data.signal}`, data.npc.id))
  if (groups.has('dialogue')) {
    scope.on('dialogue:line', ({ data }) => see('dialogue.line', data.npc))
    scope.on('dialogue:focus', ({ data }) => see('dialogue.focus', data.npc))
    scope.on('dialogue:commit', ({ data }) => see('dialogue.commit', data.npc))
    scope.on('dialogue:end', ({ data }) => see('dialogue.end', data.npc))
  }
  // 投放由母物件发起，领取时保留实际的地上物编号。此时原 NPC 可能已经不在可见列表里。
  if (groups.has('drop'))
    scope.on('drop:result', ({ data }) => {
      if (data.room === w.room.id) see(`drop.${data.result}`, data.id.replace(/-prize$/, ''))
    })
  if (groups.has('pickup'))
    scope.on('pickup:result', ({ data }) => see(`pickup.${data.result}`, data.npc.id))
  if (groups.has('save'))
    scope.on('checkpoint:result', ({ data }) => see(`save.${data.result}`, data.point))
  if (groups.has('battle'))
    scope.on('battle:closed', ({ data }) => {
      if (data.battle.story) see(`battle.${data.result}`, '$hero')
    })
  if (groups.has('cue')) {
    scope.on('npc:state', ({ data }) => {
      const name = messageName(data.cue)
      if (name && data.point !== undefined) see('cue.' + name, data.id)
    })
    scope.on('animation:cue', ({ data }) => {
      const name = messageName(data.cue)
      if (name) see(`cue.${name}`, markerOwner(data.track.id))
    })
    scope.on('user:pier.stride', ({ data, target }) => {
      if (!data || typeof data !== 'object' || !('cue' in data) || typeof target !== 'string') return
      const name = messageName(data.cue)
      if (name) see(`cue.${name}`, target)
    })
  }
  if (groups.has('msg'))
    scope.on('user:pier.message', ({ data, target }) => {
      const name = messageName(data)
      if (name && typeof target === 'string') see(`msg.${name}`, target)
    })
  return recent
}
