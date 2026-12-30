/** @file 通道条件、门与落脚点的数据契约。门可以连到出生点，也可以跟随目的地的一件物体。 */
import type { Direction } from '../../engine/index.ts'
import { patchKeys, type PatchKey } from './ground.ts'
import { integer, pick, object, valid } from './schema.ts'

export const cuts = ['iris', 'curtain', 'fade', 'instant'] as const
export const facings = ['up', 'right', 'down', 'left'] as const satisfies readonly Direction[]
export const strideRange = [0, 384] as const
export const homeId = 'pier'

/** @brief anchor 保存目标物件的稳定编号。移动目标后，门的出口与它一起移动。 */
export interface Route {
  to: string
  anchor?: string
  /** @brief 目标前方的首选落点距离。0 或省略时由引擎决定。 */
  stride?: number
  facing: Direction
  effect: (typeof cuts)[number]
  require?: PatchKey
  /** @brief 要求标记处于关闭状态。未设条件时忽略。 */
  unless?: boolean
}

/** @brief 结构检查与跨地图引用检查分开。允许互指与单向环路。 */
export function readRoute(raw: unknown, name: string): Route {
  const value = object(raw, name)
  const { to, anchor, unless } = value
  valid(typeof to === 'string', name + '.to')
  valid(anchor === undefined || typeof anchor === 'string', name + '.anchor')
  valid(unless === undefined || typeof unless === 'boolean', name + '.unless')
  return {
    to,
    ...(value.stride === undefined
      ? {}
      : { stride: integer(value.stride, strideRange, name + '.stride') }),
    ...(anchor === undefined ? {} : { anchor }),
    facing: pick(facings, value.facing, name + '.facing'),
    effect: pick(cuts, value.effect, name + '.effect'),
    ...(value.require === undefined
      ? {}
      : { require: pick(patchKeys, value.require, name + '.require'), ...(unless ? { unless } : {}) }),
  }
}
