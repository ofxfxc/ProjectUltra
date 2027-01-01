/** @file 跨界面使用的短文本变量。有显式缺省值，作者预览和脚本清单无需运行插件。 */
import type { Lifetime } from './events/lifetime.ts'

/** @brief 变量名使用字母、数字、下划线、短横线或点号。值为普通文本或有限数字。 */
export type TextFields = Readonly<Record<string, string | number>>

// 不复用控制标记的内容，避免变量把演出指令带入逐字器。
const bound = /\{bind:([\w.-]+)=([^{}\r\n]+)\}/g
const argument = /\{([\w.-]+)\}/g
export const formatted = new RegExp(argument.source + '|' + bound.source, 'g')

/** @brief 取出所有变量的静态缺省文字。保留普通插值与演出标记。 */
export function fieldDefaults(text: string): string {
  return text.includes('{bind:')
    ? text.replace(bound, (_match, _name, fallback: string) => fallback)
    : text
}

function checked(data: TextFields) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw TypeError('无效的文本变量表')
  const output = new Map<string, string>()
  for (const [key, value] of Object.entries(data)) {
    if (
      !/^[\w.-]+$/.test(key) ||
      !(typeof value === 'string' ? !/[{}\r\n]/.test(value) : Number.isFinite(value))
    )
      throw TypeError('无效的文本变量 ' + key)
    output.set(key, String(value))
  }
  return output
}
interface Layer {
  priority: number
  values: Map<string, string>
}

/** @brief 只有显示值发生改变才通知排版系统。撤下遮蔽层会露出底层最近的值。 */
export class FieldLayers {
  private readonly layers: Layer[] = []
  private visible = new Map<string, string>()
  get(id: string) {
    return this.visible.get(id)
  }
  private refresh(notify: () => void) {
    const next = new Map<string, string>()
    for (const layer of this.layers) for (const [k, v] of layer.values) next.set(k, v)
    const old = this.visible
    if (old.size === next.size && Array.from(next).every(([key, value]) => old.get(key) === value))
      return
    this.visible = next
    notify()
  }
  bind(owner: Lifetime, priority: number, notify: () => void): (values: TextFields) => void {
    if (owner.disposed) return () => {}
    if (!Number.isFinite(priority)) throw new RangeError('无效的文本变量优先级')
    const layer: Layer = { priority, values: new Map() }
    this.layers.push(layer)
    this.layers.sort((a, b) => a.priority - b.priority)
    owner.own(() => {
      this.layers.splice(this.layers.indexOf(layer), 1)
      this.refresh(notify)
    })
    return (values) => {
      if (owner.disposed) return
      layer.values = checked(values)
      this.refresh(notify)
    }
  }
}
