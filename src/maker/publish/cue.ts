/** @file 内容审读用的定位信息。只记作者已填写的规则，条件之间的动态关系仍由游戏确定。 */
import type { FlagFilter } from '../project/flags.ts'
import type { Transmission } from '../project/transmission.ts'

/** @brief key 对应公开词典，parent 追溯上层对白或物件。多处引用同一键时保留每个位置。 */
export interface Cue {
  key: string
  kind: string
  place?: string
  actor?: string
  parent?: string
  trigger?: string
  when?: string
  effects?: string
}
export const join = (...bits: (string | undefined | false)[]) => bits.filter(Boolean).join(' · ')
export function flags(f: FlagFilter) {
  return f.tests?.map((t) => (t.off ? '!' : '') + t.key).join(f.any ? ' | ' : ' & ')
}
export function write(signal?: Transmission) {
  if (signal) return signal.channel + ' ← ' + signal.write
}
