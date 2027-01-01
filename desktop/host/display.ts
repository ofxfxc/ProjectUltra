/** @file 切换网页、铺满可用空间、整数像素三种显示方式。只影响外层尺寸，保留画布逻辑坐标和网页模态框。 */
import type { BrowserWindow, Screen } from 'electron'

export type Display = 'page' | 'fit' | 'pixel'
const stage = 'min(100vw, calc(100dvh * 16 / 9))'

/** @brief 按物理显示倍率计算 768 个像素的宽度，低于一倍时退回等比缩小。只匹配标准播放器的主画布。 */
export function styles(mode: Display, density: number) {
  if (mode === 'page') return ''
  const step = 768 / (Number.isFinite(density) && density > 0 ? density : 1)
  const width =
    mode === 'pixel' ? `min(${stage}, max(${step}px, round(down, ${stage}, ${step}px)))` : stage
  const root = 'body>main:has(>canvas[width="768"][height="432"])'
  return `${root}{width:${width}!important} ${root}>header,${root}>footer{display:none!important}`
}

/** @brief 每次切换按顺序替换一份样式表。移动到缩放倍率不同的屏幕或更改系统设置时重新取样。 */
export function display(window: BrowserWindow, screen: Screen) {
  const view = window.webContents
  let mode: Display = 'page'
  let last = '',
    key = '',
    sequence = Promise.resolve()
  const refresh = () => {
    if (window.isDestroyed()) return
    const scale = screen.getDisplayMatching(window.getBounds()).scaleFactor * view.getZoomFactor()
    const css = styles(mode, scale)
    if (css === last) return
    last = css
    sequence = sequence
      .then(async () => {
        if (view.isDestroyed() || css !== last) return
        if (key) {
          await view.removeInsertedCSS(key)
          key = ''
        }
        if (css) key = await view.insertCSS(css)
      })
      .catch(() => {
        if (!view.isDestroyed()) {
          last = ''
          console.warn('Unable to change player layout')
        }
      })
  }
  window.on('move', refresh)
  screen.on('display-metrics-changed', refresh)
  window.once('closed', () => screen.off('display-metrics-changed', refresh))
  return (choice: Exclude<Display, 'page'>) => {
    mode = mode === choice ? 'page' : choice
    refresh()
  }
}
