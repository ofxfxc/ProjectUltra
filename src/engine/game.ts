import { Loot } from './world/loot.ts'
import { Checkpoints, type CheckpointStore } from './archive.ts'
import { Exclusive } from './events/exclusive.ts'
import type { Arena } from './arena.ts'
import { panelPipeline } from './panels.ts'
import { PluginHost, type Plugin } from './plugins.ts'
import {
  advanceTime,
  routeActivity,
  EventBus,
  EventScope,
  Memory,
  type GameEvents,
} from './events/index.ts'
import { DelayedSignals, decodeTimers, type DelayedSignal } from './events/delayed.ts'
import { upgrade, type GameSave, type Migration } from './checkpoint.ts'
export type { GameSave, Migration } from './checkpoint.ts'
import { recruits, validateRecruits, victory, type Recruits } from './recruits.ts'
import { I18n, type Catalog } from './i18n.ts'
import { Campaign, type AwardOptions, type CampaignOptions, type Reward } from './campaign.ts'
import { World } from './world.ts'
import type { Prefabs } from './world/objects.ts'
import type { Room, Point, Event, Line } from './world.ts'
import { Encounter, type EncounterSpec, type FeedbackSink, type Retry } from './encounter.ts'
import type { Hero, Item, BattleRules } from './combat.ts'

/** @brief 游戏内容入口。id 应随不兼容的存档格式一起升级。 */
export interface Project extends CampaignOptions {
  id: string
  /** @brief 发布后只能向末尾追加迁移函数，已有步骤的序号保持稳定。 */
  migrations?: readonly Migration[]
  /** @brief 默认与备选语言，默认 zh-CN。 */
  locale?: string
  /** @brief 作者词典。角色名、对白、物品等字符串均可写作 @键名。 */
  locales?: Catalog
  /** @brief 由宿主选择并加载的受信任插件。 */
  plugins?: readonly Plugin[]
  /** @brief 游戏事件的随机种子，弹幕仍使用自己的种子。 */
  seed?: number
  battleRules?: BattleRules
  recruits?: Recruits
  rooms: Room[]
  prefabs?: Prefabs
  heroes: Hero[]
  items: Item[]
  encounters: Record<string, EncounterSpec>
}

/** @brief 区分剧情、地图试跑、独立战斗和普通训练。录制的回放保持自己的输入与脚本。 */
export type GameRole = 'story' | 'playtest' | 'trial' | 'practice'
/** @brief 宿主可追加仅在本次运行中生效的扩展，不会更改项目或存档。 */
export interface GameOptions {
  role?: GameRole
  /** @brief 可选的同步存储。浏览器适配器可在创建后再绑定。 */
  storage?: CheckpointStore
  extensions?: readonly Plugin[]
}

/** @brief 编排探索、剧情遭遇和资源继承。不读取 DOM 或本地存储。 */
export class Game extends Campaign {
  private readonly stepping = new Exclusive()
  readonly role: GameRole
  private readonly fields = new Set<Arena>()
  /** @brief 当前实例拥有的战场，包括训练和手动创建的局部战场。已撤销的作用域不会返回。 */
  get arenas(): readonly Arena[] {
    return Array.from(this.fields).filter((field) => !field.scope.disposed)
  }
  private readonly running = new Set<Encounter>()
  /** @brief 取得尚未释放的遭遇，供运行中加载的插件接管已有实例。 */
  get battles(): readonly Encounter[] {
    return [...this.running]
  }
  /** @brief 拾取物件时合并对象移除和奖励事务。 */
  readonly loot: Loot
  /** @brief 存档点与外壳共同使用的存储服务。 */
  readonly checkpoints: Checkpoints
  readonly world: World
  readonly events: EventBus<GameEvents>
  readonly scope: EventScope<GameEvents>
  readonly plugins: PluginHost
  /** @brief 非战斗页面的组合规则。默认运行器在输入与绘制时以相同上下文求值。 */
  readonly panels: ReturnType<typeof panelPipeline>
  readonly memory: Memory
  /** @brief 可跨房间与存档的延迟信号。战斗中读写使用当前尝试的队列。 */
  readonly timers: DelayedSignals
  private checkpointTimers?: DelayedSignal[]
  private checkpointSeed?: number
  private closing = false
  private readonly retrying = new Exclusive()
  readonly project: Project
  readonly i18n: I18n
  battle?: Encounter
  private notify: FeedbackSink

  /** @brief 由纯内容配置创建游戏；多个实例间不共享进度。 */
  constructor(
    project: Project,
    notify: FeedbackSink = () => {},
    i18n = new I18n(project.locale, project.locales),
    options: GameOptions = {},
  ) {
    const events = new EventBus<GameEvents>(project.seed)
    const scope = new EventScope(events, 'game')
    super(project, scope)
    if (!project.heroes.length) throw new RangeError('至少需要一名队员')
    this.project = project
    this.loot = new Loot(this, (reward, commit) => this.grant(reward, commit))
    this.role = options.role ?? 'story'
    this.events = events
    this.scope = scope
    this.checkpoints = new Checkpoints(this)
    if (options.storage) this.checkpoints.connect(options.storage)
    this.scope.on(
      'arena:create',
      ({ data: { arena } }) => {
        this.fields.add(arena)
        arena.scope.own(() => {
          this.fields.delete(arena)
        })
      },
      { priority: Number.MAX_SAFE_INTEGER },
    )
    this.timers = new DelayedSignals(this.scope)
    this.panels = panelPipeline(scope)
    this.plugins = new PluginHost(this)
    this.memory = new Memory((change) => {
      this.events.emit('memory:change', change, change.space)
    })
    this.i18n = i18n
    this.i18n.onLanguage(this.scope, (locale, previous) => {
      this.events.emit('locale:change', { game: this, locale, previous }, locale)
    })
    this.world = new World(
      project.rooms,
      project.heroes.length - 1,
      (reward) => this.grant(reward, undefined, true),
      i18n,
      (cue) => {
        if (cue === 'notice') notify('notice')
      },
      {
        owner: this.scope,
        events: this.events,
        memory: this.memory,
        deferStart: true,
        prefabs: project.prefabs,
      },
    )
    for (const room of project.rooms) {
      for (const npc of room.npcs ?? []) this.validateScript(npc.lines)
    }
    validateRecruits(project.recruits)
    for (const spec of Object.values(project.encounters)) {
      for (const e of spec.enemies) {
        if (e.recruit && !Object.hasOwn(project.recruits ?? {}, e.recruit))
          throw new RangeError('未知招募对象 ' + e.recruit)
      }
    }
    this.notify = notify
    if (project.plugins || options.extensions)
      this.plugins.install(...(project.plugins ?? []), ...(options.extensions ?? []))
    this.events.emit('game:start', { game: this }, project.id)
    this.world.activate()
  }

  /** @brief 撤销游戏、战斗与插件的所有临时资源。 */
  dispose() {
    if (this.closing) return
    this.closing = true
    for (const battle of this.battles) battle.dispose()
    this.events.emit('game:dispose', { game: this }, this.project.id)
    this.world.scene.dispose()
    this.plugins.dispose()
    this.scope.dispose()
  }

  /** @brief 游戏自有的错误与事件历史。 */
  get diagnostics() {
    return this.events.diagnostics
  }

  private validateScript(lines: readonly Line[]) {
    const check = (event: Event) => {
      if (event.reward) this.validateReward(event.reward)
      if (event.shop && event.encounter) throw new RangeError('同一事件不能同时打开商店和遭遇')
      if (event.shop && !Object.hasOwn(this.project.shops ?? {}, event.shop)) {
        throw new RangeError('未知商店 ' + event.shop)
      }
      if (event.add && !Object.values(event.add).every(Number.isSafeInteger))
        throw new RangeError('剧情变量增量必须是整数')
    }
    for (const line of lines) {
      check(line)
      if (line.auto && line.choices?.length) throw new RangeError('自动事件不能包含选项')
      for (const choice of line.choices ?? []) {
        check(choice)
        if (choice.lines) this.validateScript(choice.lines)
      }
    }
  }

  protected get locked() {
    return !!this.battle || !!this.world.encounter
  }

  /**
   * @brief 按世界标记发放一次性奖励。标记随普通存档保留。
   * @details 先通过背包交易的校验，再提交标记。任一步被拦截或标记被改写，都不会发放奖励。
   * @return 仅当本次成功领取时为 true。
   */
  awardOnce(flag: string, reward: Reward, options: AwardOptions = {}) {
    const world = this.world
    if (!flag || this.locked || world.has(flag)) return false
    return this.grant(
      reward,
      (credit) => {
        if (this.locked || world !== this.world || world.has(flag)) return false
        return world.claimFlag(flag, () => {
          if (this.locked || this.world !== world) return false
          return credit()
        })
      },
      options.defer === true,
    )
  }

  /** @brief 所有物种的累计招募进度。 */
  get recruits() {
    return recruits(this.world, this.project.recruits)
  }

  /** @brief 由当前对话打开的商店。 */
  get shop() {
    const id = this.world.shop
    return id ? this.project.shops?.[id] : undefined
  }

  /** @brief 离店后执行本句奖励并恢复剧情。 */
  closeShop() {
    return this.world.closeShop()
  }

  /** @brief 根据遭遇 ID 实例化独立的战斗，可用于训练或剧情触发。 */
  encounter(id: string, retry?: Retry) {
    return this.startBattle(id, this.party, this.bag, retry)
  }

  private startBattle(
    id: string,
    party: Hero[],
    bag: Item[],
    retry?: Retry,
    story = false,
    memory = this.memory,
  ) {
    if (this.closing) throw new Error('游戏已释放')
    const spec = this.project.encounters[id]
    if (!Object.hasOwn(this.project.encounters, id) || !spec) throw new RangeError('未知遭遇 ' + id)
    const instance = new Encounter(
      this.project.battleRules
        ? { ...spec, rules: { ...this.project.battleRules, ...spec.rules } }
        : spec,
      party,
      bag,
      this.notify,
      this.i18n,
      retry,
      {
        id,
        events: this.events,
        memory,
        story,
        deferStart: true,
        validateDeployment: (changes) => {
          for (const enemy of changes.enemy?.add ?? []) {
            if (enemy.recruit && !Object.hasOwn(this.project.recruits ?? {}, enemy.recruit))
              throw new RangeError('未知招募对象 ' + enemy.recruit)
          }
        },
      },
    )
    this.running.add(instance)
    instance.scope.own(() => {
      this.running.delete(instance)
    })
    if (!story) instance.start()
    return instance
  }

  /**
   * @brief 失败后在原剧情游标就地重新挑战，战败时的道具消耗和状态全部丢弃。
   * @param assisted 是否请求作者定义的援助。未开放时返回 false，保留战败界面。
   */
  retry(assisted = false) {
    if (this.closing || this.restoring) return false
    return this.retrying.run(this.events, 'Game.retry', false, () => this.restartBattle(assisted))
  }

  private restartBattle(assisted: boolean) {
    const battle = this.battle,
      id = this.world.encounter
    if (!id || !battle || battle.stage !== 'lost' || (assisted && !battle.aid)) return false
    const attempt = battle.attempt + 1
    if (this.events.emit('battle:retry', { battle, attempt, assisted }, id).cancelled) return false
    if (this.closing || this.battle !== battle || battle.scope.disposed) return false
    const next = this.startBattle(id, this.party, this.bag, { losses: battle.attempt, assisted }, true)
    battle.dispose()
    if (this.checkpointTimers) this.timers.restore(this.checkpointTimers)
    this.events.dice.state = this.checkpointSeed ?? this.events.dice.state
    this.battle = next
    next.start()
    this.notify(assisted ? 'heal' : 'ok')
    return true
  }

  /**
   * @brief 更新当前场景。胜利带回 HP 和物品数量，失败退回战前状态。
   * @return 回到地图时报告战斗结果。
   */
  step(dt: number, held: ReadonlySet<string>, pressed: ReadonlySet<string>, pointer?: Point) {
    if (this.restoring || this.closing) return
    return this.stepping.run(this.events, 'Game.step', undefined, () =>
      this.tick(dt, held, pressed, pointer),
    )
  }

  private tick(dt: number, held: ReadonlySet<string>, pressed: ReadonlySet<string>, pointer?: Point) {
    if (this.closing || !Number.isFinite(dt) || dt < 0) return
    if (routeActivity(this.events, dt, held, pressed, pointer)) return
    if (!this.battle) {
      this.world.step(dt, held, pressed)
      if (this.world.encounter) {
        this.checkpointSeed = this.events.dice.state
        this.checkpointTimers = this.timers.save()
        this.battle = this.startBattle(this.world.encounter, this.party, this.bag, undefined, true)
        this.battle.start()
      }
      return
    }
    const { stage, combat } = this.battle
    if ((stage === 'won' || stage === 'lost' || stage === 'escaped') && pressed.has('ok')) {
      const battle = this.battle
      advanceTime(this.events, dt, 'result')
      if (this.battle !== battle || battle.scope.disposed) return
      const result = this.events.emit('battle:result', { battle, result: stage }, battle.id)
      return this.events.causedBy(result.id, () => {
        if (this.closing || this.battle !== battle || battle.scope.disposed) return
        const exit = battle.departure
        if (stage === 'won' || stage === 'escaped') {
          if (exit?.keepMemory !== false) this.memory.replace(battle.memory)
          if (exit?.keepHP !== false && combat.party.some((p) => p.hp > 0)) {
            this.party.forEach((h, i) => (h.hp = combat.party[i].hp))
            // 只有临时援军站着时，离开战斗仍需一名能在地图上行动的队员。
            if (this.party.every((h) => !h.hp)) this.party[0].hp = 1
          }
          if (exit?.keepItems !== false)
            this.bag.forEach((item, i) => (item.count = combat.items[i].count))
        }
        battle.dispose()
        this.battle = undefined
        if (stage === 'lost' && this.checkpointSeed !== undefined)
          this.events.dice.state = this.checkpointSeed
        if (this.checkpointTimers && (stage === 'lost' || exit?.keepMemory === false))
          this.timers.restore(this.checkpointTimers)
        this.checkpointTimers = undefined
        this.checkpointSeed = undefined
        const members = Object.freeze(
          combat.agents.flatMap(({ id, index, state }) =>
            state.outcome ? [Object.freeze({ id, index, outcome: state.outcome })] : [],
          ),
        )
        const resolved = members.map(({ index }) => combat.enemies[index])
        this.world.resume(
          stage === 'won',
          resolved.length > 0 && resolved.every((enemy) => enemy.spared),
          stage === 'won' ? { ...victory(this.world, resolved, this.project.recruits), members } : {},
        )
        if (!this.closing)
          this.events.emit('battle:closed', { game: this, battle, result: stage }, battle.id)
        return stage
      })
    }
    this.battle.step(dt, held, pressed, pointer)
  }

  /** @brief 返回可 JSON 序列化的存档。战斗中保存的是战前检查点。 */
  save(): GameSave {
    const seed = this.checkpointSeed ?? this.events.dice.state
    const timers = this.checkpointTimers ? structuredClone(this.checkpointTimers) : this.timers.save()
    return {
      ...(timers.length ? { timers } : {}),
      ...(!this.memory.empty ? { memory: this.memory.save() } : {}),
      ...(seed !== (this.project.seed ?? 1) ? { seed } : {}),
      version: 1,
      revision: this.project.migrations?.length ?? 0,
      project: this.project.id,
      world: this.world.save(),
      campaign: this.saveAccount(),
      hp: this.party.map((h) => h.hp),
      items: this.bag.map((i) => i.count),
    }
  }

  private restoring = false

  /** @brief 验证存档并载入。失败时保留原状态，不接受其他项目的数据。 */
  restore(data: unknown): boolean {
    if (
      this.restoring ||
      this.stepping.running ||
      this.retrying.running ||
      this.closing ||
      this.events.current !== undefined ||
      this.events.clock.advancing
    )
      return this.invalid('state', '请在两次模拟步之间加载进度')
    let site = 'migration'
    this.restoring = true
    try {
      const save = upgrade(data, this.project.id, this.initialAccount(), this.project.migrations)
      if (!save) return this.invalid('header', '存档的项目、版本或修订号不兼容')
      site = 'catalog'
      this.order.apply(save)
      site = 'rebuild'
      return this.commit(save)
    } catch (error) {
      return this.invalid(site, error)
    } finally {
      this.restoring = false
    }
  }

  private invalid(site: string, error: unknown) {
    this.diagnostics.fault('restore', site, error, this.project.id, this.events.current)
    return false
  }

  private commit(s: GameSave) {
    if (
      s.version !== 1 ||
      s.project !== this.project.id ||
      !Array.isArray(s.hp) ||
      s.hp.length !== this.party.length ||
      !Array.isArray(s.items) ||
      s.items.length !== this.bag.length
    )
      return this.invalid('roster', '队伍或道具栏长度不匹配')
    const valid = (v: number) => Number.isSafeInteger(v) && v >= 0
    if (
      !this.party.every((h, i) => valid(s.hp[i]) && s.hp[i] <= h.maxHp!) ||
      !s.hp.some((v) => v > 0) ||
      !this.bag.every((_, i) => valid(s.items[i]))
    )
      return this.invalid('stats', 'HP 或物品数量超出范围')
    const seed = s.seed === undefined ? (this.project.seed ?? 1) : s.seed
    if (!Number.isSafeInteger(seed) || seed < 0 || seed > 0xffffffff)
      return this.invalid('seed', '无效的随机种子')
    let timers: DelayedSignal[]
    try {
      timers = decodeTimers(s.timers === undefined ? [] : s.timers)
    } catch (error) {
      return this.invalid('timers', error)
    }
    const memory = new Memory()
    try {
      if (s.memory !== undefined) memory.load(s.memory)
    } catch (error) {
      return this.invalid('memory', error)
    }
    const account = s.campaign
    if (!this.validAccount(account, s.items))
      return this.invalid('campaign', '钱包、背包、寄存或装备状态无效')
    // 先验证存档指向的剧情仍有对应遭遇，避免覆盖原进度。
    let check: ReturnType<World['prepareRestore']>
    try {
      check = this.world.prepareRestore(s.world, memory)
    } catch (error) {
      return this.invalid('world', error)
    }
    if (!check) return this.invalid('world', '房间、位置、跟随轨迹、地图对象或剧情游标无效')
    if (check.encounter && !Object.hasOwn(this.project.encounters, check.encounter))
      return this.invalid('encounter', '找不到存档所需的遭遇 ' + check.encounter)
    if (check.shop && !Object.hasOwn(this.project.shops ?? {}, check.shop))
      return this.invalid('shop', '找不到存档所需的商店 ' + check.shop)
    const party = this.loadedParty(account, s.hp)
    const pending = check.encounter
      ? this.startBattle(
          check.encounter,
          party,
          this.bag.map((item, i) => ({ ...item, count: s.items[i] })),
          undefined,
          true,
          memory,
        )
      : undefined
    this.battle?.dispose()
    check.commit()
    this.events.restart(seed)
    this.timers.restore(timers)
    this.checkpointTimers = pending ? timers : undefined
    this.memory.replace(memory)
    this.checkpointSeed = pending ? seed : undefined
    this.loadAccount(account, party)
    this.bag.forEach((item, i) => (item.count = s.items[i]))
    this.battle = pending
    this.events.emit('game:restore', { game: this }, this.project.id)
    this.world.activate('restore')
    pending?.start()
    return true
  }
}
