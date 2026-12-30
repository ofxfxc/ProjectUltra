/** @file 协调同一播放器里的剧情、试跑、战斗和普通训练实例。插件源码只在本次页面会话中保留。 */
import { synchronous } from '../engine/events/diagnostics.ts'
import {
  Lifetime,
  type GameScope,
  Game,
  type GameRole,
  type Plugin,
  type Project,
  type FeedbackSink,
  type I18n,
} from '../engine/index.ts'

/** @brief 同一份扩展在每个场景宿主中分别 setup，不共享作用域、进度或计时器。 */
export class Extensions {
  private readonly hosts = new Set<Game>()
  private readonly modules = new Map<string, Plugin>()
  private changing = false
  private readonly services = new Set<(game: Game) => void>()

  /** @brief 给当前和重开后的正式剧情绑定宿主服务。练习与地图试跑隔离。 */
  forStory(setup: (game: Game, scope: GameScope) => void) {
    return this.forRole('story', setup)
  }
  /** @brief 给指定用途的实例绑定服务。会立即接入已存在的实例，重开时在创建遭遇之前重绑。
   * @param role 只绑定相同用途的游戏。独立 WaveRun 自有回放沙盒，不纳入播放器的宿主。
   * @return 解除全部现有和未来绑定的函数。
   */
  forRole(role: GameRole, setup: (game: Game, scope: GameScope) => void) {
    const binding = new Lifetime('player/' + role)
    const attach = (game: Game) => {
      if (game.role !== role || game.scope.disposed) return
      const scope = game.scope.fork(binding)
      try {
        synchronous(setup(game, scope))
      } catch (error) {
        scope.dispose()
        game.diagnostics.fault(
          'service',
          role === 'story' ? 'Extensions.forStory' : 'Extensions.forRole/' + role,
          error,
          game.project.id,
        )
      }
    }
    this.services.add(attach)
    binding.own(() => this.services.delete(attach))
    for (const game of this.hosts) attach(game)
    return () => binding.dispose()
  }

  /** @brief 仅列出通过此接口安装的扩展，项目内置插件由项目作者管理。 */
  get ids() {
    return Array.from(this.modules.keys())
  }
  /** @brief 为独立录像锁定当前已加载的本地扩展列表。 */
  snapshot(): readonly Plugin[] {
    return [...this.modules.values()]
  }
  get size() {
    return this.hosts.size
  }

  /** @internal 保持作者的项目对象不变，重开时在 game:start 前完成安装。 */
  create(project: Project, notify: FeedbackSink, i18n: I18n, role: GameRole) {
    const game = new Game(project, notify, i18n, { role, extensions: [...this.modules.values()] })
    this.hosts.add(game)
    for (const install of this.services) install(game)
    game.scope.own(() => {
      this.hosts.delete(game)
    })
    return game
  }

  /** @brief 批量安装，先解析依赖。任一实例安装失败会卸载本次注册并恢复各实例的脚本记忆和事件随机流。 */
  install(...plugins: Plugin[]): string[] {
    if (!this.hosts.size || this.changing) throw new Error('播放器未初始化、已关闭或正在更改扩展')
    if (!plugins.length) return []
    const checkpoints = Array.from(this.hosts, (game) => ({
      game,
      memory: game.memory.fork(),
      dice: game.events.dice.state,
      delayed: game.timers.save(),
      drafts: game.battles.map((b) => ({ b, memory: b.memory.fork() })),
      installed: [] as string[],
    }))
    this.changing = true
    try {
      for (const snapshot of checkpoints) {
        const { game } = snapshot
        snapshot.installed = game.plugins.install(...plugins)
        if (snapshot.installed.length !== plugins.length) {
          const issue = game.diagnostics.issues.at(-1)
          throw new Error(
            [game.role, issue?.owner, issue?.code, issue?.message].filter(Boolean).join(' · '),
          )
        }
      }
      for (const plugin of plugins) this.modules.set(plugin.id, plugin)
      return checkpoints[0].installed
    } catch (error) {
      for (const { game, memory, dice, drafts, installed, delayed } of checkpoints.reverse()) {
        for (const id of installed.reverse()) game.plugins.uninstall(id, true)
        game.memory.replace(memory)
        game.events.dice.state = dice
        game.timers.restore(delayed)
        for (const row of drafts) row.b.memory.replace(row.memory)
      }
      throw error
    } finally {
      this.changing = false
    }
  }

  /** @brief 只有在没有依赖方时才卸载。cascade 允许递归移除本次会话安装的其他扩展。 */
  uninstall(id: string, cascade = false): boolean {
    if (!this.modules.has(id) || this.changing) return false
    const removed = new Set<string>()
    const collect = (key: string): boolean => {
      if (removed.has(key)) return true
      if (!this.modules.has(key)) return false
      removed.add(key)
      for (const game of this.hosts) {
        for (const dep of game.plugins.dependents(key)) if (!cascade || !collect(dep)) return false
      }
      return true
    }
    if (!collect(id)) return false
    this.changing = true
    try {
      for (const game of this.hosts) game.plugins.uninstall(id, cascade)
      for (const key of removed) this.modules.delete(key)
      return true
    } finally {
      this.changing = false
    }
  }

  /** @internal 页面停止时释放仍在运行的试跑和扩展。 */
  dispose() {
    for (const game of this.hosts) game.dispose()
    this.modules.clear()
    this.services.clear()
  }
}
