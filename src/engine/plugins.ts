/** @file 受信任的同步插件。加载模块由宿主完成，纯逻辑层不接触网络或 DOM。 */
import type { Arena } from './arena.ts'
import type { Catalog } from './i18n.ts'
import { bindEach } from './events/bind.ts'
import { bindObjects, type ObjectLife } from './world/behaviour.ts'
import type { QueryTriggers } from './events/query.ts'
import type { RoomVisit } from './world/events.ts'
import type { EnemyLife, BattleEvents, MoveLife } from './encounter/events.ts'
import type { Encounter } from './encounter.ts'
import type { GameScope } from './events/game-events.ts'
import type { Game } from './game.ts'
import type { MemorySpace } from './events/memory.ts'
import type { Cancel } from './events/lifetime.ts'
import { EventScope } from './events/scope.ts'
import type { GameEvents } from './events/game-events.ts'
import { synchronous } from './events/diagnostics.ts'

/** @brief 宿主插件协议版本。与项目内容版本、存档迁移版本分开。 */
export const pluginAPI = 1

/** @brief 安装函数可返回清理函数。requires 声明必需插件的 id，顺序由宿主解析。 */
export interface Plugin {
  readonly id: string
  readonly api: typeof pluginAPI
  readonly version?: string
  readonly requires?: readonly string[]
  setup: (api: PluginContext) => void | Cancel
}

/** @brief 在一个游戏实例内注册可撤销的事件、定时器和共享服务。 */
export class PluginContext extends EventScope<GameEvents> {
  readonly game: Game
  constructor(game: Game, id: string) {
    super(game.events, id, game.scope)
    this.game = game
    const shared = game.memory.space(this.owner)
    const resolve = () => this.game.battle?.memory.space(this.owner) ?? shared
    this.memory = {
      get: (key) => resolve().get(key),
      set: (key, value) => resolve().set(key, value),
      has: (key) => resolve().has(key),
      delete: (key) => resolve().delete(key),
      keys: () => resolve().keys(),
    }
  }
  /** @brief 可长期保留的插件数据视图。剧情战斗中每次操作都访问当前草稿，独立试战请使用 battle.memory。 */
  readonly memory: MemorySpace
  /** @brief 挂载插件自己的词典，卸载或安装回滚时撤销。 */
  translations(pack: Catalog, priority = 0): Cancel {
    return this.game.i18n.overlay(pack, this, priority)
  }

  /** @brief 立即接管当前和后续房间。首次激活前安装的插件只收到一次 start。 */
  forRooms(install: (visit: RoomVisit, scope: GameScope) => void | Cancel, priority = 0): Cancel {
    return bindEach<GameEvents, RoomVisit>(
      this,
      (watch, visit) => {
        watch.on('room:enter', ({ data }) => visit(data, data.world.scene), { priority })
        const { world } = this.game
        if (world.active) visit({ world, room: world.room, reason: 'attach' }, world.scene)
      },
      install,
    )
  }

  /**
   * @brief 给当前和后续房间的每个有效对象安装行为。隐藏、替换、撤下、离场和卸载都会释放旧行为。
   * @param install 收到带作用域的对象。延迟操作请在执行时读取 life.npc 的最新坐标。
   * @param options 可额外指定刷新事件和优先级。默认早于普通房间入场脚本执行。
   */
  forObjects(
    install: (life: ObjectLife) => void | Cancel,
    options: QueryTriggers<GameEvents> = {},
  ): Cancel {
    return this.forRooms(
      ({ world }, scope) => bindObjects(world, scope, install, options),
      options.priority ?? 100,
    )
  }

  /** @brief 在已有与未来的战斗中各安装一次。战斗结束、主动撤销或卸载插件都会清理资源。 */
  forBattles(install: (battle: Encounter, scope: GameScope) => void | Cancel): Cancel {
    return bindEach<GameEvents, Encounter>(
      this,
      (watch, visit) => {
        watch.on('battle:start', ({ data: { battle } }) => visit(battle, battle.scope))
        for (const battle of this.game.battles) visit(battle, battle.scope)
      },
      install,
    )
  }

  /** @brief 按敌人实例安装。回调中的 scope 同时属于本插件和这名敌人。 */
  forEnemies(install: (life: EnemyLife) => void | Cancel): Cancel {
    return bindEach<GameEvents, EnemyLife>(
      this,
      (watch, visit) => {
        watch.on('enemy:enter', ({ data }) => visit(data, data.scope))
        for (const battle of this.game.battles)
          for (const life of battle.enemies) if (life.agent.active) visit(life, life.scope)
      },
      (life, scope) => install({ ...life, scope }),
    )
  }

  /** @brief 每名实际出手者每轮安装一次，包括插件加载时已经在场的招式。
   * @details 同一招拆出的多个意图放在 intents 中。安装的行为在下一次编队、角色退场、战斗结束或插件卸载时撤下。
   */
  forMoves(install: (life: MoveLife) => void | Cancel): Cancel {
    return bindEach<GameEvents, MoveLife>(
      this,
      (watch, visit) => {
        const discover = (battle: Encounter) => {
          for (const life of battle.moves) visit(life, life.scope)
        }
        watch.on('team:ready', ({ data }) => discover(data.battle))
        for (const battle of this.game.battles) discover(battle)
      },
      (life, scope) => install({ ...life, scope }),
    )
  }

  /** @brief 同时接管普通训练、剧情或手动构造的战场。离线录制与回放有独立实例。 */
  forArenas(install: (arena: Arena, scope: GameScope) => void | Cancel): Cancel {
    return bindEach<GameEvents, Arena>(
      this,
      (watch, visit) => {
        watch.on('arena:create', ({ data: { arena } }) => visit(arena, arena.scope))
        for (const arena of this.game.arenas) visit(arena, arena.scope)
      },
      install,
    )
  }

  /** @brief 接管战斗中的弹幕，包括加载时已经开始的波次。 */
  forWaves(install: (wave: BattleEvents['wave:start']) => void | Cancel): Cancel {
    return bindEach<GameEvents, BattleEvents['wave:start']>(
      this,
      (watch, visit) => {
        watch.on('wave:start', ({ data }) => visit(data, data.scope))
        for (const battle of this.game.battles) {
          const arena = battle.arena,
            scope = battle.waveScope
          if (arena && scope) visit({ battle, arena, scope }, scope)
        }
      },
      (wave, scope) => install({ ...wave, scope }),
    )
  }

  /** @brief 以唯一名称提供能力。随插件卸载自动撤销。 */
  provide<T>(name: string, service: T): Cancel {
    if (this.disposed) throw new Error('插件已卸载')
    return this.game.plugins.provide(this, name, service)
  }

  /** @brief 获得依赖提供的服务。缺失时抛出带服务名的异常。 */
  use<T>(name: string): T {
    const result = this.game.plugins.service<T>(name)
    if (result === undefined) throw new Error('未提供服务 ' + name)
    return result
  }
}
interface Active {
  scope: PluginContext
  requires: readonly string[]
}
const validId = (id: unknown): id is string =>
  typeof id === 'string' && /^[\w@][\w@./-]{0,127}$/.test(id)

/** @brief 按依赖顺序加载，按逆序卸载。有错误的插件和它的依赖方会被隔离。 */
export class PluginHost {
  private readonly game: Game
  private readonly installed = new Map<string, Active>()
  private readonly services = new Map<string, unknown>()
  private changing = false
  constructor(game: Game) {
    this.game = game
  }
  get ids() {
    return [...this.installed.keys()]
  }
  has(id: string) {
    return this.installed.has(id)
  }
  service<T>(name: string) {
    return this.services.get(name) as T | undefined
  }
  /** @internal 优先使用 PluginContext.provide。 */
  provide(scope: PluginContext, name: string, value: unknown): Cancel {
    if (!validId(name) || this.services.has(name) || value === undefined)
      throw new Error('服务名无效或重复 ' + name)
    this.services.set(name, value)
    return scope.own(() => {
      this.services.delete(name)
    })
  }
  private fail(id: string, code: string, error: unknown) {
    this.game.events.diagnostics.fault(code, 'plugin', error, id, this.game.events.current)
    return false
  }

  /** @brief 同一批次可以乱序提交。返回本次成功安装的 id，重复、缺失依赖或循环引用写入诊断。 */
  install(...plugins: Plugin[]) {
    if (this.changing || this.game.scope.disposed) throw new Error('当前无法更改插件')
    const pending = new Map<string, Plugin>()
    const loaded: string[] = []
    this.changing = true
    try {
      for (const plugin of plugins) {
        if (
          !validId(plugin?.id) ||
          plugin.api !== pluginAPI ||
          typeof plugin.setup !== 'function' ||
          (plugin.requires !== undefined &&
            (!Array.isArray(plugin.requires) || !plugin.requires.every(validId)))
        ) {
          this.fail(String(plugin?.id ?? '?'), 'plugin-api', '无效的插件描述或 API 版本')
          continue
        }
        if (this.has(plugin.id) || pending.has(plugin.id)) {
          this.fail(plugin.id, 'plugin-duplicate', '插件已注册')
          continue
        }
        pending.set(plugin.id, plugin)
      }
      const path = new Set<string>()
      const visit = (id: string): boolean => {
        if (this.has(id)) return true
        if (path.has(id)) return this.fail(id, 'plugin-cycle', [...path, id].join(' → '))
        const plugin = pending.get(id)
        if (!plugin) return false
        path.add(id)
        pending.delete(id)
        const requires = [...new Set(plugin.requires)]
        const missing = requires.find((dep) => !visit(dep))
        path.delete(id)
        if (missing) return this.fail(id, 'plugin-dependency', '无法加载依赖 ' + missing)
        const scope = new PluginContext(this.game, id)
        const before = this.game.memory.fork()
        const seed = this.game.events.dice.state
        const delayed = this.game.timers.save()
        const drafts = this.game.battles.map((battle) => ({ battle, before: battle.memory.fork() }))
        try {
          const release = plugin.setup(scope)
          synchronous(release)
          if (release !== undefined && typeof release !== 'function')
            throw new Error('setup 只能返回清理函数或 undefined')
          if (release) scope.own(release)
          if (scope.disposed) throw new Error('安装期间作用域已结束')
        } catch (error) {
          scope.dispose()
          this.game.memory.replace(before)
          this.game.events.dice.state = seed
          this.game.timers.restore(delayed)
          for (const draft of drafts) draft.battle.memory.replace(draft.before)
          return this.fail(id, 'plugin-setup', error)
        }
        this.installed.set(id, { scope, requires })
        loaded.push(id)
        this.game.events.emit('plugin:load', { id }, id)
        return true
      }
      for (const id of pending.keys()) visit(id)
    } finally {
      this.changing = false
    }
    return loaded
  }

  /** @brief 查询直接依赖当前插件的已安装插件。 */
  dependents(id: string) {
    return Array.from(this.installed, ([key, plugin]) =>
      plugin.requires.includes(id) ? key : undefined,
    ).filter((key): key is string => key !== undefined)
  }

  /** @brief 存在依赖方时默认拒绝卸载。cascade=true 会先移除依赖方。 */
  uninstall(id: string, cascade = false): boolean {
    if (!this.has(id) || this.changing) return false
    const remove = (key: string): boolean => {
      const current = this.installed.get(key)
      if (!current) return true
      for (const [other, active] of this.installed) {
        if (active.requires.includes(key) && (!cascade || !remove(other))) return false
      }
      this.game.events.emit('plugin:unload', { id: key }, key)
      current.scope.dispose()
      this.installed.delete(key)
      return true
    }
    this.changing = true
    try {
      return remove(id)
    } finally {
      this.changing = false
    }
  }
  /** @brief 逆序卸载，仅清理这个游戏实例。 */
  dispose() {
    for (const id of this.ids.reverse()) this.uninstall(id, true)
  }
}
