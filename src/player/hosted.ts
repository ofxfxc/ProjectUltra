/** @file 可选的宿主会话。只执行宿主给出的结果，身份、风控与服务端准入由运营方负责。 */

/** @brief 允许时须提供有限的有效期。单位为毫秒，从请求开始算。 */
export type PlayDecision = { allow: true; validForMs: number } | { allow: false }

/** @brief 拒绝、过期和无法取得结果分别处理。closed 不可重新启动。 */
export type SessionStatus =
  | 'idle'
  | 'checking'
  | 'active'
  | 'denied'
  | 'expired'
  | 'unavailable'
  | 'closed'

/** @brief 只要求会话能够独立暂停并卸载。Player 满足这个接口。 */
export interface HostedClient {
  readonly signal: AbortSignal
  suspend(owner: string): () => void
  dispose(): void
}

/** @brief 页面只拿到放行结论与有效期。协议转换、网络访问和凭据均留在宿主。 */
export interface SessionHost {
  /** @brief 重试、超时、撤销和关闭时收到取消信号。服务端应同时限制敏感操作。 */
  check(signal: AbortSignal): Promise<PlayDecision>
  /** @brief 第一次放行时才创建并启动播放器。启动失败应清理创建到一半的对象。 */
  start(): HostedClient
  /** @brief 单次请求上限，默认 15 秒。超时继续保持暂停，直到主动重试。 */
  timeoutMs?: number
}

function duration(value: number) {
  return Number.isSafeInteger(value) && value > 0 && value <= 0x7fffffff
}

/**
 * @brief 为需要外部准入的网页管理一个播放器。默认不联网，不创建游戏。状态变动会发出 change。
 * @details 续期、手动撤销或账号切换立即收回旧结论。只接受最新请求的结果，失败不沿用过期结论。
 * 这是页面生命周期控制，无法代替服务端认证、付费校验或防沉迷系统。独立离线游戏无需使用。
 */
export class HostedSession extends EventTarget {
  private readonly host: SessionHost
  private readonly timeout: number
  private current: SessionStatus = 'idle'
  private client?: HostedClient
  private release?: () => void
  private request?: AbortController
  private timer?: ReturnType<typeof setTimeout>
  private revision = 0

  constructor(host: SessionHost) {
    super()
    this.host = host
    this.timeout = host.timeoutMs ?? 15000
    if (!duration(this.timeout)) throw new RangeError('无效的会话检查时限')
  }

  /** @brief 仅公开当前阶段。将状态映射到宿主自己的本地化界面。 */
  get status() {
    return this.current
  }

  private notify(state: SessionStatus) {
    this.current = state
    this.dispatchEvent(new Event('change'))
  }

  /** @brief 先使旧请求失效。取消信号的监听者也可能同步地发起下一次检查。 */
  private invalidate() {
    const id = ++this.revision
    clearTimeout(this.timer)
    this.timer = undefined
    const old = this.request
    this.request = undefined
    try {
      if (this.client && !this.client.signal.aborted && !this.release) {
        const giveBack = this.client.suspend('host/session')
        if (typeof giveBack !== 'function') throw new TypeError('宿主未返回恢复操作')
        if (id === this.revision) this.release = giveBack
        else giveBack()
      }
    } catch {
      // 已经放行的客户端若无法暂停，结束该实例。不能继续显示仍在运行的游戏。
      this.dispose()
    } finally {
      old?.abort()
    }
    return id
  }

  private block(reason: 'expired' | 'unavailable' | 'denied') {
    if (this.current === 'closed') return
    const id = this.invalidate()
    if (id === this.revision && this.current !== reason) this.notify(reason)
  }

  /** @brief 收到外部暂停或会话撤销时立即锁住。保持当前游戏对象，下一次明确放行才能恢复。 */
  revoke() {
    this.block('denied')
  }

  /**
   * @brief 由宿主在进入页面、重试或续期时调用。并发时最后一次生效。
   * @details 请求期间暂停已启动的实例。不长期保存服务返回内容或报错正文。
   */
  check() {
    if (this.current === 'closed') return
    const id = this.invalidate()
    if (id !== this.revision) return
    const abort = new AbortController()
    this.request = abort
    const wall = Date.now(),
      monotone = performance.now()
    const elapsed = () => Math.max(Date.now() - wall, Math.ceil(performance.now() - monotone))
    this.timer = setTimeout(() => {
      if (id === this.revision) this.block('unavailable')
    }, this.timeout)
    this.notify('checking')
    if (id !== this.revision) return
    void this.decide(id, abort.signal, elapsed)
  }

  private async decide(id: number, signal: AbortSignal, elapsed: () => number) {
    try {
      const result = await this.host.check(signal)
      if (this.revision !== id) return
      clearTimeout(this.timer)
      this.timer = undefined
      this.request = undefined
      if (elapsed() >= this.timeout) return this.block('unavailable')
      if (result?.allow === false) return this.block('denied')
      if (result?.allow !== true || !duration(result.validForMs)) return this.block('unavailable')
      const ttl = result.validForMs
      if (ttl <= elapsed()) return this.block('expired')
      if (!this.client) {
        const client = this.host.start()
        if (this.revision !== id) {
          client.dispose()
          return
        }
        if (client.signal.aborted) return this.block('unavailable')
        this.client = client
        client.signal.addEventListener('abort', this.stop, { once: true })
      }
      const remaining = ttl - elapsed()
      if (remaining <= 0) return this.block('expired')
      this.timer = setTimeout(() => {
        if (id === this.revision) this.block('expired')
      }, remaining)
      const release = this.release
      this.release = undefined
      try {
        release?.()
      } catch {
        this.dispose()
        return
      }
      if (this.revision === id) this.notify('active')
    } catch {
      if (this.revision === id) this.block('unavailable')
    }
  }

  private readonly stop = () => this.dispose()

  /** @brief 退出账号或移除页面时卸载播放器，终止计时与请求。迟到的结果不能重开。 */
  dispose() {
    if (this.current === 'closed') return
    this.current = 'closed'
    ++this.revision
    clearTimeout(this.timer)
    this.timer = undefined
    this.request?.abort()
    this.request = undefined
    const client = this.client
    this.client = undefined
    this.release = undefined
    client?.signal.removeEventListener('abort', this.stop)
    try {
      if (client && !client.signal.aborted) client.dispose()
    } finally {
      this.notify('closed')
    }
  }
}
