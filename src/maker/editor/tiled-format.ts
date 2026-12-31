/** @file 整本地图的标识、字段和错误定位。所有读入数据在进入稿件前校验。 */
import type { Target } from '../project/placement.ts'

export type Row = Record<string, unknown>
type Reason = 'anchors' | 'batch' | 'unknownMap' | 'conflict' | 'paths'
export type Focus = { id: string; object?: string; actor?: Target }
export class WorldFormatError extends RangeError {
  readonly key: Reason
  readonly location: string
  readonly focus?: Focus
  constructor(key: Reason, location = '', focus?: Focus) {
    super(key + ' ' + location)
    this.key = key
    this.location = location
    this.focus = focus
  }
}
export function check(ok: unknown, key: Reason, at = ''): asserts ok {
  if (!ok) throw new WorldFormatError(key, at)
}
export function record(x: unknown): Row {
  check(x && typeof x === 'object' && !Array.isArray(x), 'batch')
  return x as Row
}
export function field(o: Row, k: string) {
  check(Array.isArray(o.properties), 'batch')
  const matched = o.properties.filter((p) => p?.name === k)
  check(matched.length === 1 && typeof matched[0].value === 'string', 'batch', k)
  return matched[0].value as string
}
