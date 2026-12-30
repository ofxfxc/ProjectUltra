/** @file 逻辑条件选镜与手动切镜。只在显式更新时评估条件，绘制和拾取共享当前结果。 */
import { synchronous } from '../events/diagnostics.ts'
import { flatView, validatePose, type CameraPose } from './projection.ts'
import type { CameraRig } from './rig.ts'
import type { CameraMove } from './events.ts'

/** @brief 无条件镜头参加手动轮换。第一项为默认镜头，条件镜头按顺序取最后一项命中。 */
export interface CameraShot<T> {
  id: string
  /** @brief 每个镜头从标准平面补全，避免上一个镜头的旋转意外残留。 */
  pose: Partial<CameraPose>
  duration?: number
  ease?: CameraMove['ease']
  when?: (context: T) => boolean
  /** @brief 条件被选中时暂时禁止玩家轮换。插件仍可用直接切换命令。 */
  lock?: boolean
}

/** @brief 在相机轨道上管理命名镜头。区域进入、剧情改变和玩家切换都可被 camera:before 拦截。 */
export class CameraDirector<T> {
  readonly rig: CameraRig
  private readonly table = new Map<string, Readonly<CameraShot<T>>>()
  private readonly manual: string[] = []
  private automatic = ''
  private active = ''
  private busy = false

  constructor(rig: CameraRig, shots: readonly CameraShot<T>[]) {
    if (!shots.length || shots[0].when) throw new RangeError('请先提供一个默认镜头')
    this.rig = rig
    for (const row of shots) {
      if (typeof row.id !== 'string' || !row.id.trim() || this.table.has(row.id))
        throw new RangeError('镜头标识为空或重复')
      const pose = Object.freeze({ ...flatView, ...row.pose })
      validatePose(pose)
      if (!Number.isFinite(row.duration ?? 0) || (row.duration ?? 0) < 0)
        throw new RangeError('镜头时间无效')
      this.table.set(row.id, Object.freeze({ ...row, pose }))
      if (!row.when) this.manual.push(row.id)
    }
  }
  /** @brief 最近一次接受的逻辑镜头。轨道事件可单独修改实际镜头参数。 */
  get current() {
    return this.active
  }
  /** @brief 自动匹配的镜头。与手动选择分开保存，跨越条件边界后恢复自动控制。 */
  get matched() {
    return this.automatic
  }
  /** @brief 玩家当前可轮换的镜头，包括命中的区域镜头。 */
  get choices(): readonly string[] {
    const scoped = this.table.get(this.automatic)
    if (scoped?.lock) return [scoped.id]
    return scoped?.when ? [...this.manual, scoped.id] : this.manual.slice()
  }

  private switchTo(id: string, snap: boolean) {
    const next = this.table.get(id)
    if (!next || this.rig.scope.disposed) return false
    if (!this.rig.move(id, next.pose, snap ? 0 : (next.duration ?? 0), next.ease)) return false
    this.active = id
    return true
  }

  /** @brief 重新评估一次条件。未改变时不重启动画，已被拦截的请求不会每帧重试。 */
  update(context: T, snap = false) {
    if (this.busy || this.rig.scope.disposed) return false
    this.busy = true
    try {
      let next = this.manual[0]
      for (const { id, when } of this.table.values()) {
        if (!when) continue
        try {
          const result = when(context)
          synchronous(result)
          if (typeof result !== 'boolean') throw new TypeError('镜头条件必须返回布尔值')
          if (result) next = id
        } catch (error) {
          const { events, owner } = this.rig.scope
          events.diagnostics.fault('camera', this.rig.id + '/' + id, error, owner, events.current)
        }
      }
      if (next === this.automatic) return false
      this.automatic = next
      return this.active === next ? false : this.switchTo(next, snap)
    } finally {
      this.busy = false
    }
  }
  /** @brief 按名称发起一次切换。可用于剧情抢镜、强制回位或重新执行被拒的命令。 */
  select(id: string, snap = false) {
    if (this.busy) return false
    this.busy = true
    try {
      return this.switchTo(id, snap)
    } finally {
      this.busy = false
    }
  }
  /** @brief 轮换时忽略未满足条件的镜头，不能绕过锁定。 */
  cycle(direction: 1 | -1 = 1) {
    const choices = this.choices
    if (choices.length < 2) return false
    const current = choices.indexOf(this.active)
    return this.select(
      choices[current < 0 ? 0 : (current + choices.length + direction) % choices.length],
    )
  }
  /** @brief 保存自动匹配结果、实际选择和过渡进度。不要同时给同一轨道重复绑定快照。 */
  save() {
    return { version: 1, automatic: this.automatic, active: this.active, rig: this.rig.save() }
  }
  /** @brief 先校验逻辑镜头，再恢复轨道。未识别的名称和无效进度不能破坏正在播放的镜头。 */
  restore(input: unknown) {
    if (this.busy || this.rig.scope.disposed || !input || typeof input !== 'object') return false
    const { version, automatic, active, rig } = input as ReturnType<CameraDirector<T>['save']>
    const valid = (name: string) => name === '' || this.table.has(name)
    if (version !== 1 || !valid(active) || !valid(automatic) || !this.rig.restore(rig)) return false
    this.automatic = automatic
    this.active = active
    return true
  }
}
