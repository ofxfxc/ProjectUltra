/** @file 物件、台词和回答共用的剧情条件。读取时验证每一项，生成普通的引擎 Gate。 */
import type { Condition, Gate } from '../../engine/index.ts'
import { patchKeys, type PatchKey } from './ground.ts'
import { wire } from './signals.ts'
import { object, pick, valid } from './schema.ts'

export interface TestFlag {
  key: PatchKey
  off?: boolean
}

export interface FlagFilter {
  /** @brief 每个条件可单独取反。未填写表示无附加限制。 */
  tests?: TestFlag[]
  /** @brief 默认全部成立，设为 true 则任意一个成立即可。 */
  any?: boolean
}

/** @brief 战斗实例有独立的记忆空间，历史标记也使用创作页自己的前缀。 */
export function battleFlag(key: PatchKey) {
  return key === 'done' || key === 'safe' || key === 'quiet' ? 'pier.history.' + key : wire(key)
}
export function gateName(key: PatchKey) {
  return key === 'done' || key === 'safe' || key === 'quiet' ? key : wire(key)
}

export function marked(src: Record<string, unknown>, key: string, label: string) {
  const v = src[key]
  valid(v === undefined || typeof v === 'boolean', label + '.' + key)
  return !!v
}

export function readFilter(row: Record<string, unknown>, label: string, limit: number): FlagFilter {
  const out: FlagFilter = {}
  if (row.tests !== undefined) {
    const list = row.tests
    const path = label + '.tests'
    valid(Array.isArray(list) && list.length > 0 && list.length <= limit, path)
    out.tests = Array.from(list, (entry, i) => {
      const at = path + '.' + i,
        t = object(entry, at)
      return { key: pick(patchKeys, t.key, at + '.key'), ...(marked(t, 'off', at) ? { off: true } : {}) }
    })
  }
  if (marked(row, 'any', label) && out.tests) out.any = true
  return out
}

/** @brief 可与简单 requires 和 unless 叠加。编译后的条件不保留原稿引用。 */
export function flagsFor(filter: FlagFilter): Gate {
  if (!filter.tests?.length) return {}
  const tests = filter.tests.map(({ key, off }): Condition => {
    const flag = { flag: gateName(key) }
    return off ? { not: flag } : flag
  })
  return { when: filter.any ? { any: tests } : { all: tests } }
}
