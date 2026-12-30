/** @file 当前场景的可选快照。高频的动画、相机和速度只在实际存档时序列化。 */
import { copyValue, type SaveValue } from '../events/memory.ts'
import type { GameScope } from '../events/game-events.ts'
import type { Cancel, Lifetime } from '../events/lifetime.ts'
import { synchronous } from '../events/diagnostics.ts'

/** @brief 纯同步的局部状态读写。restore 应先完整检查格式与版本，再一次性提交，无效时返回 false。 */
export interface SceneSnapshot {
  save: () => SaveValue
  restore: (data: SaveValue) => boolean | void
}

/** @brief 当前房间内的模块名到快照。未安装模块的已读数据也能在同一场景中原样保留。 */
export type SceneData = Record<string, SaveValue>

function identifier(id: string) {
  if (!id || typeof id !== 'string' || id.length > 512) throw new RangeError('无效的场景组件 ID')
}

/** @internal 在提交世界存档前校验整个容器。 */
export function sceneData(raw: unknown): SceneData {
  const data = copyValue(raw)
  if (!data || typeof data !== 'object' || Array.isArray(data))
    throw new TypeError('场景组件存档必须是对象')
  for (const key of Object.keys(data)) identifier(key)
  return data as SceneData
}

/** @brief 房间的状态注册表。退出后旧注册表不再接受绑定。 */
export class SceneSnapshots {
  private readonly scene: GameScope
  private readonly pending: Map<string, SaveValue>
  private readonly live = new Map<string, { adapter: SceneSnapshot; owner: string }>()
  private writing = false
  /** @internal 由 World 在切换场景时构建。 */
  constructor(scene: GameScope, data: SceneData = {}) {
    this.scene = scene
    this.pending = new Map(Object.entries(data))
  }

  /** @brief 判断读档时有没有暂未被认领的数据，便于恢复动态装上的行为。 */
  waiting(id: string) {
    return this.pending.has(id)
  }

  /**
   * @brief 把一项运行状态绑定到房间，读档后同名组件第一次安装时恢复。释放时连同快照绑定一起撤下。
   * @details 已卸载插件不执行代码。读入组件失败会留下诊断与原始数据，模块可显式选择重新初始化。
   */
  bind(id: string, adapter: SceneSnapshot, owner?: Lifetime): Cancel {
    identifier(id)
    if (this.scene.disposed || owner?.disposed) return () => {}
    if (this.writing || this.live.has(id)) throw new Error('场景快照正在写入或已绑定 ' + id)
    if (typeof adapter?.save !== 'function' || typeof adapter.restore !== 'function')
      throw new TypeError('场景快照缺少读写函数')
    const scope = this.scene.fork(...(owner ? [owner] : []))
    const name = owner?.owner ?? this.scene.owner
    this.live.set(id, { adapter, owner: name })
    scope.own(() => {
      this.live.delete(id)
    })
    if (this.pending.has(id)) {
      try {
        const ok = adapter.restore(copyValue(this.pending.get(id)))
        synchronous(ok)
        if (ok === false) throw new RangeError('组件拒绝了存档格式 ' + id)
        if (!scope.disposed) this.pending.delete(id)
      } catch (error) {
        scope.dispose()
        this.scene.diagnostics.fault('snapshot-read', id, error, name, this.scene.events.current)
      }
    }
    return () => scope.dispose()
  }

  /** @brief 丢弃尚未绑定的旧数据。适用于作者确认过的不兼容版本。 */
  forget(id: string) {
    return this.pending.delete(id)
  }

  /** @internal 同一注册表不可重入。任何组件写入失败都中止本次存档，避免覆盖完整的旧档。 */
  collect(): SceneData | undefined {
    if (this.writing) throw new Error('不能递归写入场景快照')
    if (!this.pending.size && !this.live.size) return
    this.writing = true
    try {
      const values = new Map(this.pending)
      for (const [id, { adapter, owner }] of [...this.live]) {
        try {
          const value = adapter.save()
          synchronous(value)
          values.set(id, copyValue(value))
        } catch (error) {
          this.scene.diagnostics.fault('snapshot-write', id, error, owner, this.scene.events.current)
          throw error
        }
      }
      return sceneData(Object.fromEntries(values))
    } finally {
      this.writing = false
    }
  }
}
