/** @file 会话内的整数输入。允许修改中的空文本，失焦时回到最后一次有效值。 */
import type { Session } from './state.ts'

/** @brief 输入控件不把无效中间值写进历史。连续有效输入共用一个撤销点。 */
export function numeric(
  session: Session,
  id: string,
  set: (n: number, group: string) => void | boolean,
) {
  const node = document.createElement('input')
  node.type = 'number'
  node.step = '1'
  node.inputMode = 'numeric'
  node.id = id
  let committed = 0
  node.oninput = () => {
    const n = node.valueAsNumber
    const valid = Number.isSafeInteger(n) && node.validity.valid
    node.setAttribute('aria-invalid', String(!valid))
    if (valid) {
      if (set(n, id) === false) node.setAttribute('aria-invalid', 'true')
      else committed = n
    }
  }
  node.onblur = () => {
    node.value = String(committed)
    node.removeAttribute('aria-invalid')
    session.history.split()
  }
  return {
    node,
    draw(value: number, [lo, hi]: readonly [number, number]) {
      committed = value
      node.min = String(lo)
      node.max = String(hi)
      node.title = lo + ' – ' + hi
      if (document.activeElement !== node || node.valueAsNumber !== value) {
        node.value = String(value)
        node.removeAttribute('aria-invalid')
      }
    },
  }
}
