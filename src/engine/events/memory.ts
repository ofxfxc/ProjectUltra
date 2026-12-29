/** @file 以名字空间保存可序列化的脚本状态。行为由插件重新注册，存档不含代码。 */

/** @brief 有限数、字符串、布尔值、空值及其数组或普通对象。 */
export type SaveValue =
  | null
  | boolean
  | number
  | string
  | readonly SaveValue[]
  | { readonly [key: string]: SaveValue }
/** @brief 第一层为插件或系统名，第二层为对象名或自定义键。 */
export type MemorySave = Record<string, Record<string, SaveValue>>
/** @brief 已提交的状态变更，缺失的值代表该键不存在。 */
export interface Change {
  space: string
  key: string
  before?: SaveValue
  value?: SaveValue
}

function checkName(name: string) {
  if (!name || typeof name !== 'string' || name.length > 512) throw new RangeError('无效的数据键')
}
function plain(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== 'object') return false
  const proto = Object.getPrototypeOf(value)
  return proto === Object.prototype || proto === null
}

/** @brief 检查并复制原始 JSON 数据，拒绝循环、稀疏数组、访问器和会被静默转成 null 的值。 */
export function copyValue(input: unknown): SaveValue {
  let count = 0
  function clone(value: unknown, depth: number): SaveValue {
    if (++count > 65536 || depth > 32) throw new RangeError('脚本数据过大或嵌套过深')
    if (
      value === null ||
      typeof value === 'boolean' ||
      typeof value === 'string' ||
      (typeof value === 'number' && Number.isFinite(value))
    )
      return value
    const array = Array.isArray(value)
    if (!array && !plain(value)) throw new TypeError('只能保存 JSON 数据')
    const keys = Reflect.ownKeys(value)
    if (array && keys.length !== value.length + 1) throw new TypeError('不能保存不连续的数组')
    const read = (k: string | symbol) => {
      const d = Object.getOwnPropertyDescriptor(value, k)
      if (!d?.enumerable || !('value' in d) || typeof k !== 'string')
        throw new TypeError('不能保存访问器、隐藏属性或符号')
      return clone(d.value, depth + 1)
    }
    if (array) return Array.from({ length: value.length }, (_, i) => read(String(i)))
    return Object.fromEntries(keys.map((k) => [k, read(k)]))
  }
  return clone(input, 0)
}

/** @brief 同一存档内某个名字空间的视图。读取与写入均复制数据，外部突变不会越过检查点。 */
export interface MemorySpace {
  has(key: string): boolean
  get(key: string): SaveValue | undefined
  set(key: string, value: SaveValue): void
  delete(key: string): boolean
  keys(): string[]
}

/** @brief 脚本记忆。通过 fork 创建战斗草稿，提交时整体替换所有名字空间。 */
export class Memory {
  private serial = 0
  /** @brief 内容或快照改变后单调递增，供地形和其他条件缓存失效。 */
  get revision() {
    return this.serial
  }
  private values = new Map<string, Map<string, SaveValue>>()
  private readonly notify?: (change: Change) => void
  constructor(notify?: (change: Change) => void) {
    this.notify = notify
  }
  get empty() {
    return !this.values.size
  }

  /** @brief 保留此视图是安全的。读档和回滚会透明切换其底层数据。 */
  space(name: string): MemorySpace {
    checkName(name)
    const store = () => this.values.get(name)
    const get = (key: string) => {
      const item = store()?.get(key)
      return item === undefined ? undefined : structuredClone(item)
    }
    return {
      get,
      keys: () => Array.from(store()?.keys() ?? []),
      has: (key) => store()?.has(key) ?? false,
      set: (key, value) => {
        checkName(key)
        const item = copyValue(value)
        const before = get(key)
        if (before === item) return
        const group = store() ?? new Map<string, SaveValue>()
        group.set(key, item)
        this.values.set(name, group)
        this.serial++
        this.notify?.({ space: name, key, before, value: structuredClone(item) })
      },
      delete: (key) => {
        const before = get(key)
        const group = store()
        if (!group?.delete(key)) return false
        if (!group.size) this.values.delete(name)
        this.serial++
        this.notify?.({ space: name, key, before })
        return true
      },
    }
  }

  /** @brief 独立的可序列化快照。 */
  save(): MemorySave {
    return structuredClone(
      Object.fromEntries(Array.from(this.values, ([k, v]) => [k, Object.fromEntries(v)])),
    )
  }

  /** @brief 原子加载。失败时抛出，保留此前状态。 */
  load(data: unknown) {
    if (!plain(data)) throw new TypeError('脚本记忆必须为普通对象')
    const values = new Map<string, Map<string, SaveValue>>()
    for (const [name, contents] of Object.entries(data)) {
      checkName(name)
      if (!plain(contents)) throw new TypeError('名字空间必须为普通对象')
      const group = new Map<string, SaveValue>()
      for (const [key, value] of Object.entries(contents)) {
        checkName(key)
        group.set(key, copyValue(value))
      }
      if (group.size) values.set(name, group)
    }
    this.values = values
    this.serial++
  }

  /** @brief 用独立的键表替换当前内容。只在内部共享不会被原地修改的值。 */
  replace(snapshot: Memory) {
    this.values = new Map(Array.from(snapshot.values, ([k, v]) => [k, new Map(v)]))
    this.serial++
  }
  fork(notify?: (change: Change) => void) {
    const copy = new Memory(notify)
    copy.replace(this)
    return copy
  }
}
