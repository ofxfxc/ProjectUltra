/** @file 房间逻辑与排练参数。 */
import { part, numberControl, type Bounds } from '../inputs.ts'
export { part, keycap, numberControl } from '../inputs.ts'
/** @brief 每个参数使用稳定的控件编号，行结构变化时可恢复键盘焦点。 */
export class Controls {
  readonly wrap: HTMLElement
  readonly prefix: string
  private finish: () => void
  constructor(wrap: HTMLElement, prefix: string, finish: () => void) {
    this.wrap = wrap
    this.prefix = prefix
    this.finish = finish
  }
  split() {
    this.finish()
  }
  child(host: HTMLElement) {
    return new Controls(host, this.prefix, this.finish)
  }
  add(key: string, label: string, node: HTMLElement, style = '') {
    node.id = this.prefix + '-' + key
    const container = part('label', style)
    const name = part('span', '', label)
    if (style === 'logic-check') container.append(node, name)
    else container.append(name, node)
    this.wrap.append(container)
    return container
  }
  select<T extends string>(
    key: string,
    label: string,
    choices: readonly T[],
    current: T,
    name: (v: T) => string,
    write: (v: T) => void,
    style = '',
    allow?: (v: T) => boolean,
  ) {
    const node = part('select')
    for (const v of choices) {
      const o = new Option(name(v), v)
      o.disabled = allow ? !allow(v) : false
      node.add(o)
    }
    if (!choices.includes(current)) node.add(new Option('× ' + current, current))
    node.value = current
    const title = () => {
      node.title = node.selectedOptions[0]?.text ?? ''
    }
    title()
    node.onchange = () => {
      title()
      write(node.value as T)
    }
    this.add(key, label, node, style)
    return node
  }
  number(
    key: string,
    label: string,
    value: number,
    range: Bounds,
    write: (v: number, id: string) => void,
  ) {
    const node = part('input')
    this.add(key, label, node, 'logic-number')
    numberControl(node, value, range, (n) => write(n, node.id), this.finish)
    return node
  }
  tick(key: string, label: string, value: boolean, write: (v: boolean) => void) {
    const node = part('input')
    node.type = 'checkbox'
    node.checked = value
    node.onchange = () => write(node.checked)
    this.add(key, label, node, 'logic-check')
  }
}
