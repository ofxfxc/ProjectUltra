import { upgrade, type GameSave, type Migration } from './checkpoint.ts'
export type { GameSave, Migration } from './checkpoint.ts'
import { recruits, validateRecruits, victory, type Recruits } from './recruits.ts'
import { I18n, type Catalog } from './i18n.ts'
import { Campaign, type CampaignOptions } from './campaign.ts'
import { World } from './world.ts'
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
  battleRules?: BattleRules
  recruits?: Recruits
  rooms: Room[]
  heroes: Hero[]
  items: Item[]
  encounters: Record<string, EncounterSpec>
}

/** @brief 编排探索、剧情遭遇和资源继承。不读取 DOM 或本地存储。 */
export class Game extends Campaign {
  readonly world: World
  readonly project: Project
  readonly i18n: I18n
  battle?: Encounter
  private notify: FeedbackSink

  /** @brief 由纯内容配置创建游戏；多个实例间不共享进度。 */
  constructor(
    project: Project,
    notify: FeedbackSink = () => {},
    i18n = new I18n(project.locale, project.locales),
  ) {
    super(project)
    if (!project.heroes.length) throw new RangeError('至少需要一名队员')
    this.project = project
    this.i18n = i18n
    this.world = new World(
      project.rooms,
      project.heroes.length - 1,
      (reward) => this.grant(reward),
      i18n,
      (cue) => {
        if (cue === 'notice') notify('notice')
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

  private startBattle(id: string, party: Hero[], bag: Item[], retry?: Retry) {
    const spec = this.project.encounters[id]
    if (!Object.hasOwn(this.project.encounters, id) || !spec) throw new RangeError('未知遭遇 ' + id)
    return new Encounter(
      this.project.battleRules
        ? { ...spec, rules: { ...this.project.battleRules, ...spec.rules } }
        : spec,
      party,
      bag,
      this.notify,
      this.i18n,
      retry,
    )
  }

  /**
   * @brief 失败后在原剧情游标就地重新挑战，战败时的道具消耗和状态全部丢弃。
   * @param assisted 是否请求作者定义的援助。未开放时返回 false，保留战败界面。
   */
  retry(assisted = false) {
    const battle = this.battle,
      id = this.world.encounter
    if (!id || !battle || battle.stage !== 'lost' || (assisted && !battle.aid)) return false
    this.battle = this.encounter(id, { losses: battle.attempt, assisted })
    this.notify(assisted ? 'heal' : 'ok')
    return true
  }

  /**
   * @brief 更新当前场景。胜利带回 HP 和物品数量，失败退回战前状态。
   * @return 回到地图时报告战斗结果。
   */
  step(dt: number, held: ReadonlySet<string>, pressed: ReadonlySet<string>, pointer?: Point) {
    if (!this.battle) {
      this.world.step(dt, held, pressed)
      if (this.world.encounter) this.battle = this.encounter(this.world.encounter)
      return
    }
    const { stage, combat } = this.battle
    if ((stage === 'won' || stage === 'lost') && pressed.has('ok')) {
      if (stage === 'won') {
        this.party.forEach((h, i) => (h.hp = combat.party[i].hp))
        this.bag.forEach((item, i) => (item.count = combat.items[i].count))
      }
      this.world.resume(
        stage === 'won',
        combat.enemies.every((enemy) => enemy.spared),
        stage === 'won' ? victory(this.world, combat.enemies, this.project.recruits) : {},
      )
      this.battle = undefined
      return stage
    }
    this.battle.step(dt, held, pressed, pointer)
  }

  /** @brief 返回可 JSON 序列化的存档。战斗中保存的是战前检查点。 */
  save(): GameSave {
    return {
      version: 1,
      revision: this.project.migrations?.length ?? 0,
      project: this.project.id,
      world: this.world.save(),
      campaign: this.saveAccount(),
      hp: this.party.map((h) => h.hp),
      items: this.bag.map((i) => i.count),
    }
  }

  /** @brief 验证存档并载入。失败时保留原状态，不接受其他项目的数据。 */
  restore(data: unknown): boolean {
    try {
      const save = upgrade(data, this.project.id, this.initialAccount(), this.project.migrations)
      if (!save) return false
      return this.commit(save)
    } catch {
      // 迁移、重建地图和创建战斗均在提交前完成。损坏存档不能破坏当前场景。
      return false
    }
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
      return false
    const valid = (v: number) => Number.isSafeInteger(v) && v >= 0
    if (
      !this.party.every((h, i) => valid(s.hp[i]) && s.hp[i] <= h.maxHp!) ||
      !s.hp.some((v) => v > 0) ||
      !this.bag.every((_, i) => valid(s.items[i]))
    )
      return false
    const account = s.campaign
    if (!this.validAccount(account)) return false
    // 先验证存档指向的剧情仍有对应遭遇，避免覆盖原进度。
    const check = new World(this.project.rooms, this.party.length - 1)
    if (
      !check.restore(s.world) ||
      (check.encounter && !Object.hasOwn(this.project.encounters, check.encounter)) ||
      (check.shop && !Object.hasOwn(this.project.shops ?? {}, check.shop))
    )
      return false
    const party = this.loadedParty(account, s.hp)
    const pending = check.encounter
      ? this.startBattle(
          check.encounter,
          party,
          this.bag.map((item, i) => ({ ...item, count: s.items[i] })),
        )
      : undefined
    if (!this.world.restore(s.world)) return false
    this.loadAccount(account, party)
    this.bag.forEach((item, i) => (item.count = s.items[i]))
    this.battle = pending
    return true
  }
}
