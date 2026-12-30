/** @file 无脚本的练习输入格式。所有帧均以 60 Hz 计数。 */
import type { Point } from '../arena.ts'
import { practiceCount } from '../encounter/practice.ts'
import type { Project } from '../game.ts'

/** @brief 结果摘要。用于检测脚本或规则变更造成的可观察差异。 */
export interface WaveMark {
  time: number
  x: number
  y: number
  hits: number
  grazes: number
  saved: number
  tp: number
  emitted: number
  active: number
  jumps: number
}

/** @brief 连续相同输入折叠成一行。依次是帧数、六个按键的位图与可选的指针坐标。 */
export type InputRun =
  | readonly [ticks: number, buttons: number]
  | readonly [ticks: number, buttons: number, x: number, y: number]

/** @brief 可序列化的波次输入。仅保留游戏动作、项目编号、波次与结束摘要。 */
export interface WaveTape {
  format: 'ultra.wave/1'
  project: string
  encounter: string
  wave: number
  frames: number
  runs: readonly InputRun[]
  result: WaveMark
}

export const limit = 60 * 300
const keys = ['left', 'right', 'up', 'down', 'ok', 'back']
const table = Array.from(
  { length: 1 << keys.length },
  (_, n) => new Set(keys.filter((_, i) => n & (1 << i))),
)

export function buttons(held: ReadonlySet<string>) {
  let bits = 0
  for (let i = 0; i < keys.length; i++) if (held.has(keys[i])) bits |= 1 << i
  return bits
}

export function controls(run: InputRun) {
  return {
    // 可信脚本也可能误用 Set.add。永远不要把共享解码表传给外部回调。
    held: new Set(table[run[1]]),
    pointer: run.length === 4 ? { x: run[2], y: run[3] } : undefined,
  }
}

function valid(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= 1e6
}
function integer(value: unknown, min: number, max = limit): value is number {
  return valid(value) && Number.isSafeInteger(value) && value >= min && value <= max
}

/** @brief 与下一次激活关卡隔离。导出或导入时始终创建一份独立的按键数据。 */
export function record(runs: InputRun[], held: ReadonlySet<string>, p?: Point) {
  const code = buttons(held)
  if (p && (!valid(p.x) || !valid(p.y))) throw new RangeError('指针位置超出记录范围')
  const last = runs.at(-1)
  const merge = last && last[1] === code && last[2] === p?.x && last[3] === p?.y
  const count = merge ? last[0] + 1 : 1
  const at = merge ? runs.length - 1 : runs.length
  runs[at] = p ? [count, code, p.x, p.y] : [count, code]
}

const values = ['time', 'x', 'y', 'hits', 'grazes', 'saved', 'tp', 'emitted', 'active', 'jumps'] as const
export function matches(a: WaveMark, b: WaveMark) {
  return values.every((key) => Math.abs(a[key] - b[key]) <= 1e-6)
}

export function checkWave(project: Project, id: string, wave: number) {
  if (
    !Object.hasOwn(project.encounters, id) ||
    !Number.isSafeInteger(wave) ||
    wave < 0 ||
    wave >= practiceCount(project.encounters[id])
  )
    throw new RangeError('找不到对应的遭遇与波次')
}

/** @brief 在创建游戏或运行波次之前检查全部数据。只从白名单字段重建对象。 */
export function readTape(project: Project, data: unknown): WaveTape {
  const tape = data as WaveTape
  if (
    !tape ||
    tape.format !== 'ultra.wave/1' ||
    tape.project !== project.id ||
    typeof tape.encounter !== 'string' ||
    !integer(tape.frames, 1) ||
    !Array.isArray(tape.runs) ||
    !tape.runs.length ||
    tape.runs.length > tape.frames
  )
    throw new RangeError('回放格式、项目或时长无效')
  checkWave(project, tape.encounter, tape.wave)
  const runs: InputRun[] = []
  let total = 0
  for (const row of tape.runs) {
    if (!Array.isArray(row) || !integer(row[0], 1) || !integer(row[1], 0, table.length - 1))
      throw new RangeError('回放按键无效')
    total += row[0]
    if (total > tape.frames) throw new RangeError('回放时长不符')
    if (row.length === 2) runs.push([row[0], row[1]])
    else if (row.length === 4 && valid(row[2]) && valid(row[3]))
      runs.push([row[0], row[1], row[2], row[3]])
    else throw new RangeError('回放坐标无效')
  }
  if (total !== tape.frames) throw new RangeError('回放时长不符')
  const result = {} as WaveMark
  for (const key of values) {
    const n = tape.result?.[key]
    if (!Number.isFinite(n)) throw new RangeError('缺少有效的回放摘要 ' + key)
    result[key] = n
  }
  return {
    format: tape.format,
    project: tape.project,
    encounter: tape.encounter,
    wave: tape.wave,
    frames: total,
    runs,
    result,
  }
}
