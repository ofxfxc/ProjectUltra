/** @file 窗口可能在文档加载前就有首帧。启动中收到系统关闭时，取消导航可能先于窗口销毁。 */
import type { BrowserWindow, Event } from 'electron'

/** @brief 只有首帧和文档都就绪才展示。主动关闭时不报告启动失败，仍打开的窗口继续报告加载错误。 */
export async function present(stage: BrowserWindow, url: string) {
  let loaded = false
  let painted = false
  let closing = false
  function detach() {
    stage.off('close', cancel)
    stage.off('ready-to-show', ready)
  }
  function cancel(event: Event) {
    if (event.defaultPrevented) return
    closing = true
    detach()
  }
  function reveal() {
    if (!loaded || !painted || closing) return
    detach()
    if (!stage.isDestroyed()) stage.show()
  }
  function ready() {
    painted = true
    reveal()
  }
  stage.on('close', cancel)
  stage.once('ready-to-show', ready)
  try {
    await stage.loadURL(url)
  } catch (error) {
    detach()
    if (!closing && !stage.isDestroyed()) throw error
    return
  }
  loaded = true
  reveal()
}
