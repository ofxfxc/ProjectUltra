/** @file 对同一份输入叠加可撤销的纯函数。与一次性的事件分离，供重复采样的布局、相机和作者组件使用。 */
import { synchronous } from './diagnostics.ts'
import { Lifetime, type Cancel } from './lifetime.ts'

/** @brief 函数取得前一层的结果，返回一个新值。不要就地改写输入或在采样时推进游戏。 */
export type Transform<T, C> = (input: Readonly<T>, context: Readonly<C>) => T
type Layer<T, C> = { active: boolean; owner: string; priority: number; apply: Transform<T, C> }

/** @brief 高优先级最后覆盖，平级按注册顺序。某层失败时保留上一层的有效结果。 */
export class Pipeline<T, C = void> {
  private readonly layers: Layer<T, C>[] = []
  private readonly life: Lifetime
  private readonly name: string
  private readonly validate?: (output: T) => void
  private reading = false

  constructor(life: Lifetime, name: string, validate?: (output: T) => void) {
    this.life = life
    this.name = name
    this.validate = validate
  }

  get size() {
    return this.layers.length
  }

  /** @brief 宿主或贡献者任意一方退出都会移除本层。 */
  patch(apply: Transform<T, C>, owner: Lifetime = this.life, priority = 0): Cancel {
    if (typeof apply !== 'function' || !Number.isFinite(priority))
      throw new TypeError('无效的处理函数或优先级')
    if (owner.disposed || this.life.disposed) return () => {}
    const row = { active: true, owner: owner.owner, priority, apply }
    const life = new Lifetime(
      owner.owner,
      this.life.diagnostics,
      ...(owner === this.life ? [owner] : [this.life, owner]),
    )
    this.layers.push(row)
    this.layers.sort((a, b) => a.priority - b.priority)
    life.own(() => {
      row.active = false
      this.layers.splice(this.layers.indexOf(row), 1)
    })
    return () => life.dispose()
  }

  /** @brief 从新的初值求值，不积累上一帧的结果。 */
  sample(value: T, context: C): T {
    if (!this.layers.length) return value
    if (this.reading) throw new Error('不能递归读取 ' + this.name)
    this.reading = true
    try {
      for (const layer of this.layers.slice()) {
        if (!layer.active) continue
        try {
          const next = layer.apply(value, context)
          synchronous(next)
          this.validate?.(next)
          value = next
        } catch (error) {
          this.life.diagnostics.fault('pipeline', this.name, error, layer.owner)
        }
      }
      return value
    } finally {
      this.reading = false
    }
  }
}
