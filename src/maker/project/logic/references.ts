/** @file 物件按标识连线。所引用的镜头或布景暂时拆掉时保留原始定义，便于撤销和修复。 */
import { actorForSeat } from '../crew/model.ts'
import type { District } from '../atlas.ts'
import { travelLimits } from '../placement.ts'
import { pinned } from '../pin.ts'
import { forCompanion, type RoomRule } from './model.ts'

/** @brief 隐藏的物件仍可成为条件。随身挂件只有画面，不是可交互对象。 */
export function actors(page: District, interactive = false, count = 2) {
  const ids: string[] = interactive ? [] : Array.from({ length: count }, (_, i) => actorForSeat(i))
  if (page.map.guide !== false) ids.push('guide')
  if (page.map.behavior !== 'absent') ids.push('stray')
  for (const p of page.pieces ?? []) {
    if (pinned(p) || (interactive && p.act === 'idle')) continue
    ids.push(p.id)
    if (p.act === 'drop') ids.push(p.id + '-prize')
  }
  return ids
}

/** @brief 所有可接收移动指令的实例，包括旧版地图自带的巡逻者。 */
export function movers(page: District) {
  const ids = (page.pieces ?? []).filter((p) => p.motion && !pinned(p)).map((p) => p.id)
  if (page.map.behavior !== 'absent') ids.unshift('stray')
  return ids
}
export function needsMotion(type: string) {
  return ['patrol', 'journey', 'course', 'go', 'steer', 'follow'].includes(type)
}

/** @brief 找出缺失的连接。整条停用，防止对象删除后反向条件误触发。 */
export function missing(page: District, rule: RoomRule, count = 2) {
  const all = actors(page, false, count)
  const canCall = actors(page, true)
  const mobile = movers(page)
  const absent = new Set<string>()
  for (const part of [...rule.tests, ...rule.actions]) {
    if (
      'actor' in part &&
      !(part.type === 'heard' && part.actor === '*') &&
      !(needsMotion(part.type) ? mobile : part.type === 'call' ? canCall : all).includes(part.actor)
    )
      absent.add(part.actor)
    if ('member' in part && part.member !== undefined && part.member >= count)
      absent.add(actorForSeat(part.member))
    if (forCompanion(part)) {
      const index = part.ally ?? 1
      if (index >= count) absent.add(actorForSeat(index))
    }
    if ('other' in part && !all.includes(part.other)) absent.add(part.other)
    if ('shot' in part && !page.lens?.shots.some((s) => s.id === part.shot)) absent.add(part.shot)
    if (part.type === 'follow' && part.actor === part.other) absent.add(part.actor + ' → ' + part.other)
    if (part.type === 'course' && !page.paths?.some((p) => p.id === part.path)) absent.add(part.path)
    if (part.type === 'depart' || part.type === 'go') {
      const { x, y } = travelLimits(page.map)
      if (part.x < x[0] || part.x > x[1] || part.y < y[0] || part.y > y[1])
        absent.add('(' + part.x + ', ' + part.y + ')')
    }
    if (part.type === 'tile' && !page.map.ground) absent.add('ground')
  }
  return [...absent]
}

/** @brief 复制房间时，跟拍对象、条件与动作一同改用新物件的标识。 */
export function remapRules(
  rules: RoomRule[],
  ids: ReadonlyMap<string, string>,
  lens?: District['lens'],
) {
  const swaps = new Map(ids)
  for (const [a, b] of ids) swaps.set(a + '-prize', b + '-prize')
  for (const { track } of lens?.shots ?? [])
    if (track) track.actor = swaps.get(track.actor) ?? track.actor
  for (const rule of rules)
    for (const item of [...rule.tests, ...rule.actions]) {
      if ('actor' in item) item.actor = swaps.get(item.actor) ?? item.actor
      if ('other' in item) item.other = swaps.get(item.other) ?? item.other
    }
}
