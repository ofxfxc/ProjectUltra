/** @file 地图人物的屏幕占用范围。对白和交互提示用相同的脚底锚点。 */
import type { Point, Rect, World } from '../engine/index.ts'

/** @brief 768 × 432 平面地图下预留头顶、手臂和脚底阴影。 */
export function castBody({ x, y }: Point): Rect {
  return { x: x - 26, y: y - 56, w: 52, h: 65 }
}

/**
 * @brief 对话时需要避让的队伍和交谈对象。投影函数按脚底坐标返回屏幕矩形。
 * @details 投影返回 undefined 时忽略屏幕外的对象。隐藏物件和区域触发器没有图形。
 */
export function castAreas(world: World, project: (at: Point) => Rect | undefined = castBody): Rect[] {
  const areas: Rect[] = []
  function add(at: Point) {
    const rect = project(at)
    if (rect) areas.push(rect)
  }
  add(world.hero)
  for (const actor of world.followers) add(actor)
  const id = world.interlocutor
  const target = id && world.npcs.find((n) => n.id === id)
  if (target && !target.zone) add(target)
  return areas
}

/** @brief 先保留交谈对象的脸，再保留队长的脸。区域触发器不占用人物空间。 */
export function castFocus(world: World): Rect[] {
  const focus: Rect[] = []
  function face({ x, y }: Point) {
    focus.push({ x: x - 21, y: y - 56, w: 42, h: 38 })
  }
  const npc = world.interlocutor && world.npcs.find((n) => n.id === world.interlocutor)
  if (npc && !npc.zone) face(npc)
  face(world.hero)
  return focus
}
