/** @file 脚本及地图引用检查。遍历所有分支，不依赖当前存档的可见性。 */
import type { Project, Choice, Gate, Rect, Condition, Line } from '../engine/index.ts'

import { checkOffset } from '../engine/world/body.ts'
import { checkInteraction } from '../engine/world/terrain.ts'

function rectangle(r: Rect) {
  return [r.x, r.y, r.w, r.h].every(Number.isFinite) && r.w > 0 && r.h > 0
}
function condition(c: Condition, ancestors = new Set<Condition>()): boolean {
  if (!c || typeof c !== 'object' || ancestors.has(c)) return false
  const stack = new Set(ancestors).add(c)
  const keys = ['flag', 'all', 'any', 'not', 'variable', 'test'].filter((k) => Object.hasOwn(c, k))
  if (keys.length !== 1) return false
  if ('test' in c) return typeof c.test === 'function'
  if ('flag' in c) return typeof c.flag === 'string' && !!c.flag
  if ('not' in c) return condition(c.not, stack)
  if ('variable' in c)
    return (
      typeof c.variable === 'string' &&
      !!c.variable &&
      (c.min === undefined || Number.isSafeInteger(c.min)) &&
      (c.max === undefined || Number.isSafeInteger(c.max)) &&
      (c.min === undefined || c.max === undefined || c.min <= c.max)
    )
  const children = 'any' in c ? c.any : c.all
  return Array.isArray(children) && children.every((child) => condition(child, stack))
}

/** @brief 检查脚本内的实际跳转目标、条件、声音和场景，不执行奖励或剧情。 */
export function inspectRooms(
  project: Project,
  issues: string[],
  hasScene?: (id: string) => boolean,
  hasVoice?: (id: number) => boolean,
) {
  const rooms = new Set(project.rooms.map((r) => r.id))
  function gate(event: Gate, path: string) {
    if (event.when !== undefined && !condition(event.when)) issues.push(path + '.when 条件无效')
    if (event.requires && event.unless === event.requires)
      issues.push(path + ' 同时要求和排除了 ' + event.requires)
  }
  let lines = 0
  function inspectEvent(event: Line | Choice, path: string, visited: Set<Line | Choice>) {
    if (visited.has(event)) {
      issues.push(path + ' 循环引用上层对话')
      return
    }
    visited.add(event)
    gate(event, path)
    if (typeof event.text !== 'string') issues.push(path + '.text 需要文本')
    if (
      event.encounter !== undefined &&
      (!event.encounter || !Object.hasOwn(project.encounters, event.encounter))
    )
      issues.push(path + '.encounter 找不到遭遇 ' + event.encounter)
    if (event.shop !== undefined && (!event.shop || !Object.hasOwn(project.shops ?? {}, event.shop)))
      issues.push(path + '.shop 找不到商店 ' + event.shop)
    if ('choices' in event)
      event.choices?.forEach((choice, i) => inspectEvent(choice, path + '.choices[' + i + ']', visited))
    if ('lines' in event)
      event.lines?.forEach((line, i) => {
        lines++
        inspectEvent(line, path + '.lines[' + i + ']', visited)
      })
    if ('scene' in event && event.scene && hasScene && !hasScene(event.scene))
      issues.push(path + '.scene 找不到过场 ' + event.scene)
    if (
      'speed' in event &&
      event.speed !== undefined &&
      (!Number.isFinite(event.speed) || event.speed <= 0)
    )
      issues.push(path + '.speed 无效打字速度')
    if (
      'voice' in event &&
      event.voice !== undefined &&
      (!Number.isSafeInteger(event.voice) || event.voice < 0)
    )
      issues.push(path + '.voice 无效声线')
    else if ('voice' in event && event.voice !== undefined && hasVoice && !hasVoice(event.voice))
      issues.push(path + '.voice 未注册声线 ' + event.voice)
    visited.delete(event)
  }
  for (const room of project.rooms) {
    const path = 'rooms.' + room.id
    if (!room.id) issues.push('房间缺少 ID')
    if (room.bounds && !rectangle(room.bounds)) issues.push(path + '.bounds 房间范围无效')
    for (const [kind, list] of [
      ['solids', room.solids],
      ['exits', room.exits],
    ] as const)
      list?.forEach((item, i) => {
        const ref = path + '.' + kind + '[' + i + ']'
        gate(item, ref)
        if (!rectangle(item)) issues.push(ref + ' 矩形无效')
        if (kind === 'exits' && (!('to' in item) || typeof item.to !== 'string' || !rooms.has(item.to)))
          issues.push(ref + '.to 找不到房间 ' + ('to' in item ? String(item.to) : ''))
      })
    for (const npc of room.npcs ?? []) {
      const ref = path + '.npcs.' + npc.id
      if (!npc.id || ![npc.x, npc.y].every(Number.isFinite)) issues.push(ref + ' NPC ID 或位置无效')
      if (npc.zone && !rectangle(npc.zone)) issues.push(ref + '.zone 触发区无效')
      if (npc.useOffset !== undefined) {
        try {
          checkOffset(npc)
        } catch {
          issues.push(ref + '.useOffset 交互中心无效')
        }
      }
      if (npc.interaction !== undefined) {
        try {
          checkInteraction(npc.interaction)
        } catch {
          issues.push(ref + '.interaction 手动交互规则无效')
        }
      }
      gate(npc, ref)
      npc.lines.forEach((line, i) => {
        lines++
        inspectEvent(line, ref + '.lines[' + i + ']', new Set())
      })
    }
  }
  return lines
}
