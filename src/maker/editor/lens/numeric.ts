/** @file 镜头数值框允许连续编辑，提交前检查边界。 */
import type { LensBook } from './book.ts'
type Bounds = readonly [number, number]
interface Readout {
  node: HTMLInputElement
  show: (value: number, limits: Bounds) => void
}

/** @brief 允许编辑过程中的空白和小于最小值的数字。失焦时回填最近的合法值。 */
export function numberField(
  node: HTMLInputElement,
  book: LensBook,
  apply: (v: number, group: string) => void,
): Readout {
  let good = 0
  node.inputMode = 'numeric'
  node.oninput = () => {
    const n = node.valueAsNumber
    const valid =
      node.validity.valid &&
      Number.isSafeInteger(n) &&
      (node.id !== 'shot-distance' || n === 0 || n >= 360)
    if (valid) {
      node.removeAttribute('aria-invalid')
      apply(n, node.id)
    } else node.setAttribute('aria-invalid', 'true')
  }
  node.onblur = () => {
    book.split()
    node.value = String(good)
    node.removeAttribute('aria-invalid')
  }
  return {
    node,
    show(value, [lo, hi]) {
      good = value
      node.min = String(lo)
      node.max = String(hi)
      if (document.activeElement !== node || node.valueAsNumber !== value) {
        node.value = String(value)
        node.removeAttribute('aria-invalid')
      }
    },
  }
}
