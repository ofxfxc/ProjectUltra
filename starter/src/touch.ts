/** @file 同一套按键可呈十字形或横排。按面板本身的尺寸判定，浏览器嵌入、旋转设备时都能重排。 */
import { padDirection, type Input } from 'project-ultra'

/** @brief 手指沿方向盘滑动时持续更新。键盘和辅助工具可以分别激活每个方向。 */
export function bindControls(input: Input) {
  const pad = document.getElementById('directions')!
  const arrows = Array.from(pad.querySelectorAll<HTMLElement>('[data-key]'))
  const buttons = Array.from(document.querySelectorAll<HTMLElement>('[data-key]'))
  input.bindPad(pad, (x, y, box) => {
    if (box.width < box.height * 2) return padDirection(x, y)
    if (Math.abs(y) > 1.5 || Math.abs(x) > 1.1) return {}
    const slot = Math.max(0, Math.min(arrows.length - 1, Math.floor(((x + 1) * arrows.length) / 2)))
    return { x: arrows[slot].dataset.key }
  })
  for (const b of buttons) {
    const key = b.dataset.key!
    if (pad.contains(b))
      b.onclick = (event) => {
        if (event.detail === 0) input.tap(key)
      }
    else input.bindButton(b, key)
  }
  const keys = buttons
    .filter((b) => b.closest('footer'))
    .map((node) => ({ node, action: node.dataset.key!, down: false }))
  return () => {
    for (const key of keys) {
      const down = input.held.has(key.action)
      if (down !== key.down) {
        key.down = down
        key.node.toggleAttribute('data-held', down)
      }
    }
  }
}
