/** @file 玩家页和工具页共用的像素缩放。处理最终显示，不重采样素材或改变碰撞坐标。 */

/**
 * @brief 放大时保留硬边，物理像素不足时让浏览器采样相邻像素，避免文字缺笔。
 * @param canvas CSS 宽高服从布局、位图保持逻辑分辨率的画布。
 * @returns 停止监听并恢复调用前的行内样式。建议由页面或组件持有。
 */
export function fitPixels(canvas: HTMLCanvasElement): () => void {
  const original = canvas.style.imageRendering
  const fit = () => {
    const scale = window.devicePixelRatio || 1
    const { width, height } = canvas.getBoundingClientRect()
    const crisp =
      Math.round(width * scale) >= canvas.width && Math.round(height * scale) >= canvas.height
    const value = crisp ? 'pixelated' : 'auto'
    if (canvas.style.imageRendering !== value) canvas.style.imageRendering = value
  }
  fit()
  const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fit) : undefined
  observer?.observe(canvas)
  window.addEventListener('resize', fit)
  return () => {
    observer?.disconnect()
    window.removeEventListener('resize', fit)
    canvas.style.imageRendering = original
  }
}
