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
  /** @brief 整波分享时保留的本地化波名。仅影响目录和文字，不改变物理或回放。 */
  names?: Record<string, string>
  mode: SoulMode
  speed: number
  beat: number
  damage: number
  tilt: number
  columns: string[]
}

/** @brief 按 UTF-16 码元限制单个波名，便于与网页输入的 maxLength 一致。 */
export const waveNameLimit = 48
/** @internal 输入时拒绝隐藏的改向、换行和不完整的代理对。 */
export function waveNameValid(name: string) {
  return (
    name.length <= waveNameLimit &&
    !/[\x00-\x1f\x7f-\x9f\u061c\u200e\u200f\u2028-\u202e\u2066-\u2069\ud800-\udfff]/u.test(name)
  )
}
function readNames(value: unknown) {
  if (value === undefined) return
  const entries = Object.entries(inputObject(value, 'wave.names'))
  assertInput(entries.length <= 32, 'wave.names')
  const copy: Record<string, string> = {}
  for (const [key, name] of entries) {
    assertInput(
      /^[a-z]{2,8}(?:-[a-z0-9]{1,8}){0,4}$/i.test(key) &&
        typeof name === 'string' &&
        waveNameValid(name),
      'wave.names.' + key,
    )
    if (name.trim()) copy[key] = name
  }
  return Object.keys(copy).length ? copy : undefined
}

/** @brief 仅复制波次设置。传入完整的乐谱也不包含图集、轨道或剧本信息。 */
export function readBacking(value: unknown): WaveBacking {
  const w = inputObject(value, 'wave')
  const names = readNames(w.names)
  const columns = w.columns
  assertInput(Array.isArray(columns) && columns.length === 8, 'columns')
  return {
    ...(names && { names }),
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
