/** @file 将相对于物件的落点变成公开的地面查询。预览与开箱时读取同一规则。 */
import type { GroundSearch, Point, World } from '../../engine/index.ts'
import { integer, object, valid } from './schema.ts'

export const landingLimits = { dx: [-720, 720], dy: [-332, 332], radius: [0, 432] } as const
/** @brief 相对于来源物件的偏移。route 表示同一可达区域，clear 表示避开其他可见物件的图像。 */
export interface Landing {
  dx: number
  dy: number
  radius: number
  route: boolean
  clear: boolean
}

/** @brief 旧稿沿用朝屏幕中心偏移 43 像素的规则。 */
export function standardLanding(p: Point): Landing {
  return { dx: p.x < 384 ? 43 : -43, dy: 0, radius: 48, route: false, clear: false }
}

export function readLanding(input: unknown, name: string): Landing {
  const v = object(input, name)
  valid(typeof v.route === 'boolean' && typeof v.clear === 'boolean', name)
  return {
    dx: integer(v.dx, landingLimits.dx, name + '.dx'),
    dy: integer(v.dy, landingLimits.dy, name + '.dy'),
    radius: integer(v.radius, landingLimits.radius, name + '.radius'),
    route: v.route,
    clear: v.clear,
  }
}

/** @brief 不改变物件占地和交互半径，临时限制新生成物的脚底。 */
export function landingAt(w: World, p: Point & { landing?: Landing }) {
  const { dx, dy, radius, route, clear } = p.landing ?? standardLanding(p)
  const search: GroundSearch = { radius }
  if (route) search.from = { x: w.hero.x, y: w.hero.y }
  if (clear)
    search.avoid = w.npcs
      .filter((n) => !n.zone)
      .map((n) => {
        const gap = Math.max(39, 20 + (n.body?.w ?? 34) / 2)
        return { x: n.x - gap, y: n.y - 35, w: gap * 2, h: 70 }
      })
  return { at: { x: p.x + dx, y: p.y + dy }, search }
}
