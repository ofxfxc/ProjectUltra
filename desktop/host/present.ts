/** @file 窗口可能在文档完成加载之前已经有首帧。用户一看到窗口就应该能安全关闭。 */
import type { BrowserWindow } from 'electron'

/** @brief 等待首帧和文档两者就绪再展示。窗口销毁后不再继续，仍然打开的页面加载错误向上抛出。 */
export async function present(stage: BrowserWindow, url: string) {
  let loaded = false
  let painted = false
  function ready() {
    painted = true
    if (loaded && !stage.isDestroyed()) stage.show()
  }
  stage.once('ready-to-show', ready)
  try {
    await stage.loadURL(url)
  } catch (error) {
    stage.off('ready-to-show', ready)
    if (!stage.isDestroyed()) throw error
    return
  }
  loaded = true
  if (painted && !stage.isDestroyed()) stage.show()
}
