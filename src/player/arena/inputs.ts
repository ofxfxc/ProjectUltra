/** @file 练习屏的输入显示。只呈现已执行的动作，不读取宿主的实体键盘。 */
import type { I18n, WaveRun } from '../../engine/index.ts'
import { frame, text, type Ink } from '../paint.ts'

const caps = [
  ['left', '←', 573, 43],
  ['down', '↓', 606, 43],
  ['right', '→', 639, 43],
  ['up', '↑', 606, 13],
  ['ok', '{bind:key.ok=Z}', 688, 28],
  ['back', '{bind:key.back=X}', 723, 28],
] as const

/** @brief 当前控制方、已执行帧数、六个按键及可选的指针坐标。留出中间的波次标题。 */
export function drawInputs(c: Ink, run: WaveRun, tr: I18n) {
  const input = run.lastInput
  const color = run.replaying ? '#61eeff' : '#ff8394'
  text(c, tr.t(run.replaying ? 'practice.replay' : 'practice.record'), 22, 23, 16, color, 'left', 156)
  text(c, run.frames + (run.total ? ' / ' + run.total : ''), 22, 49, 18, '#fff', 'left', 155)
  if (run.total) {
    c.fillStyle = '#30204b'
    c.fillRect(22, 64, 147, 3)
    c.fillStyle = color
    c.fillRect(22, 64, Math.floor((147 * run.frames) / run.total), 3)
  }
  for (const [key, label, x, y] of caps) {
    const active = input?.held.has(key)
    frame(c, x, y, 29, 26, active ? '#fff' : '#706781', active ? color : '#0a0612')
    text(c, tr.resolve(label), x + 14, y + 13, 17, active ? '#05020a' : '#d3c8e3', 'center', 23)
  }
  if (input?.pointer) {
    const { x, y } = input.pointer
    text(c, Math.round(x) + ' / ' + Math.round(y), 716, 65, 13, color, 'center', 91)
  }
}
