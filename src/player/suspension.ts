/** @file 多个独立的宿主可同时占用一个播放器。关窗或卸载只归还自己的占用。 */
type Release = () => void

/** @internal 仅在首项加入与末项归还时切换输入与音频。标识只用于调试，允许重复。 */
export class Suspensions {
  private readonly entries = new Map<Release, string>()
  private readonly changed: (held: boolean) => void
  private closed = false
  constructor(changed: (held: boolean) => void) {
    this.changed = changed
  }
  get active() {
    return this.entries.size !== 0
  }
  get owners(): readonly string[] {
    return [...this.entries.values()]
  }

  /** @brief 已取消的请求不产生状态切换，主动归还时一并解除信号监听。 */
  acquire(owner: string, until?: AbortSignal): Release {
    if (this.closed || until?.aborted) return () => {}
    if (!owner.trim()) throw new TypeError('暂停时需要说明来源')
    const release = () => {
      if (!this.entries.delete(release)) return
      until?.removeEventListener('abort', release)
      if (!this.active) this.changed(false)
    }
    until?.addEventListener('abort', release, { once: true })
    this.entries.set(release, owner)
    if (this.entries.size === 1) this.changed(true)
    return release
  }
  /** @brief 播放器销毁后，迟到的归还与取消都不再影响下一次运行。 */
  dispose() {
    this.closed = true
    for (const release of this.entries.keys()) release()
  }
}
