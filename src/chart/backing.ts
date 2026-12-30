/** @file 轨道之外的初始能力与八拍格。文件可只带轨道，作者明确选择时才整波交换。 */
import { assertInput, inputChoice, inputInteger, inputObject } from '../author/index.ts'
import type { SoulMode } from '../engine/index.ts'
import { controls } from './model.ts'

/** @brief 八格画笔，顺序与创作页一致。依次为普通、移动、静止、回复、TP、空。 */
export const brushes = ['o', 'b', 'a', '+', '*', '.'] as const
/** @brief 发射速度、拍长、基础伤害和框体倾斜角的整数边界。 */
export const backingBounds = {
  speed: [80, 300],
  beat: [300, 1250],
  damage: [1, 25],
  tilt: [0, 15],
} as const

/** @brief 八列从左到右播放。每列用八个字符记录弹道。举盾模式从上方开始顺时针排列。 */
export interface WaveBacking {
  mode: SoulMode
  speed: number
  beat: number
  damage: number
  tilt: number
  columns: string[]
}

/** @brief 仅复制波次设置。传入完整的乐谱也不包含图集、轨道或剧本信息。 */
export function readBacking(value: unknown): WaveBacking {
  const w = inputObject(value, 'wave')
  const columns = w.columns
  assertInput(Array.isArray(columns) && columns.length === 8, 'columns')
  return {
    mode: inputChoice(controls, w.mode, 'mode'),
    speed: inputInteger(w.speed, backingBounds.speed, 'speed'),
    beat: inputInteger(w.beat, backingBounds.beat, 'beat'),
    damage: inputInteger(w.damage, backingBounds.damage, 'damage'),
    tilt: inputInteger(w.tilt, backingBounds.tilt, 'tilt'),
    columns: Array.from(columns, (col: unknown) => {
      assertInput(
        typeof col === 'string' &&
          col.length === 8 &&
          Array.from(col).every((c) => brushes.some((brush) => brush === c)),
        'column',
      )
      return col
    }),
  }
}
