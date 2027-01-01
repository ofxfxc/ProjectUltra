/** @file 探索引擎入口。仅接受经过归一化的动作，独立于 DOM、绘图和战斗实现。 */
import { validGait } from './world/gait.ts'
import { buildBoards, type Board, type TileBoard } from './tiles/board.ts'
import type { TileDelta } from './tiles/surface.ts'
import { SceneSnapshots, sceneData, type SceneData } from './world/snapshots.ts'
import { Exclusive } from './events/exclusive.ts'
import {
  routeActivity,
  topActivity,
  advanceTime,
  EventBus,
  EventScope,
  Pipeline,
  type Lifetime,
  Memory,
  type GameBus,
  type GameScope,
} from './events/index.ts'
import { Objects, type Entity, type ObjectChange, type Prefab, type Prefabs } from './world/objects.ts'
import type { ObjectRequest } from './world/events.ts'
import { Narration } from './world/narration.ts'
import type { Reward } from './campaign.ts'
import { Field, permanent } from './world/field.ts'
import { base as defaultBody, checkBody, checkOffset } from './world/body.ts'
import { checkInteraction, facing } from './world/terrain.ts'
import type { NpcCommand } from './world/itinerary.ts'
import { npcStatus } from './world/journey.ts'
import type { AgentSave, SignalSink } from './world/pursuit.ts'
export type { AgentSave, SignalSink, Behaviour, FieldSignal } from './world/pursuit.ts'
import type { Progress } from './world/progress.ts'
import { I18n } from './i18n.ts'
import { Conversation, type Cursor } from './world/dialogue.ts'
import type { FollowerOrder, FollowerSave } from './world/orders.ts'
import { steering } from './world/steering.ts'
import { PressureWatch, probe } from './world/pressure.ts'
import { walking, drive } from './world/drive.ts'
import { nearest, Party, walkable } from './world/motion.ts'
import type {
  Actor,
  Direction,
  Footprint,
  Interaction,
  NPC,
  Point,
  Rect,
  Room,
  Verdict,
  Gate,
  Event,
} from './world/model.ts'

export type {
  Actor,
  Choice,
  Condition,
  Event,
  Presentation,
  Dialogue,
  Direction,
  Exit,
  Line,
  NPC,
  Point,
  Rect,
  Room,
} from './world/model.ts'

/** @brief 可直接 JSON 序列化的进度。版本号用于拒绝不兼容的存档。 */
export interface WorldSave {
  version: 1
  room: string
  hero: Point & { dir: Direction }
  trail: Footprint[]
  /** @brief 当前房间内暂离队列的成员。缺省时全部按足迹跟随。 */
  escorts?: FollowerSave[]
  flags: string[]
  variables?: Record<string, number>
  conversation?: Cursor
  agents?: AgentSave[]
  components?: SceneData
  objects?: ObjectChange[]
  tiles?: TileDelta[]
  speaker?: Entity | 'base'
}

function validPoint(room: Room, point: Point) {
  return !!point && Number.isFinite(point.x) && Number.isFinite(point.y) && walkable(room, point)
}

/** @brief 宿主可共享事件总线、脚本记忆，并推迟首次入场到所有插件装载之后。 */
export interface WorldContext {
  owner?: Lifetime
  events?: GameBus
  memory?: Memory
  deferStart?: boolean
  prefabs?: Prefabs
}

/** @brief 在房间中移动队伍、推进对话、请求遭遇。关卡数据由调用者提供。 */
export class World {
  private readonly stepping = new Exclusive()
  readonly i18n: I18n
  private readonly rooms = new Map<string, Room>()
  private readonly pressure = new PressureWatch()
  private field: Field
  private boards: Map<string, Board>
  private readonly refreshTiles = (board: Board) => {
    if (this.field.board === board) this.field.refresh(this.party)
  }
  /** @brief 当前房间的逻辑格子。只读查询无事件副作用。 */
  get tiles(): TileBoard {
    return this.field.board
  }
  /** @brief 可在别处修改指定房间的格子。读档后需重新取引用。 */
  grid(room: string): TileBoard | undefined {
    return this.boards.get(room)
  }
  private objects: Objects
  private readonly forms: Map<string, Prefab>
  private origin?: Entity | 'base'
  private party: Party
  private progress: Progress
  readonly events: GameBus
  readonly memory: Memory
  /** @brief 调整手动交互对象的候选规则，供按键与提示共同查询。覆盖函数应保持纯净。 */
  readonly interactions: Pipeline<Interaction, { world: World; npc: NPC; distance: number }>
  /** @brief room 指正在查询的房间。以脚底为局部原点修改物件占地。返回 null 仅使其可穿过，不改变互动、接触与绘图。 */
  readonly bodies: Pipeline<Rect | null, { world: World; npc: Readonly<NPC>; room?: string }>
  /** @brief 覆盖同伴位置和动作，索引和人数保持不变。绘图、感知和脚本读取同一结果。 */
  readonly formation: Pipeline<readonly Readonly<Actor>[], World>
  private location: GameScope
  private bindings: SceneSnapshots
  /** @brief 绑定当前场景中需要在中途读档时恢复的控制器、动画或插件状态。 */
  get snapshots() {
    return this.bindings
  }
  private readonly narration: Narration
  private moving?: 'leaving' | 'entering'
  /** @brief 当前场景是否已经派发入场事件且尚未释放。 */
  get active() {
    return this.ready && !this.location.disposed
  }
  private ready = false
  /** @brief 房间切换和读档时自动结束的本地作用域。 */
  get scene() {
    return this.location
  }
  /** @brief 当前发起剧本的地图实例 ID。独立于台词上的发言人，也不受翻译影响。 */
  get interlocutor(): string | undefined {
    return this.script?.active ? this.script.id : undefined
  }
  /** @brief 对话游标每次切换时增加，可区分文案相同的连续台词。 */
  get lineRevision() {
    return this.narration.serial
  }
  private get script() {
    return this.narration.script
  }
  private get patrols() {
    return this.field.patrols
  }
  private readonly signal: SignalSink

  /**
   * @brief 从首个房间开始，预先校验标识、出口指向和出生位置。
   * @param rooms 房间列表，运行期间请保持内容不变。
   * @param grant 处理物品奖励的宿主回调，使用 Game 时自动接入钱包与背包。
   * @param followerCount 跟随主角的队员人数，默认零人。
   */
  constructor(
    rooms: readonly Room[],
    followerCount = 0,
    grant: (reward: Reward) => void = () => {},
    i18n = new I18n(),
    signal: SignalSink = () => {},
    context: WorldContext = {},
  ) {
    this.i18n = i18n
    this.events = context.events ?? new EventBus()
    this.memory = context.memory ?? new Memory()
    this.narration = new Narration(this, grant)
    const owner = context.owner ?? new EventScope(this.events, 'world')
    this.interactions = new Pipeline(owner, 'world.interactions', checkInteraction)
    this.bodies = new Pipeline<Rect | null, { world: World; npc: Readonly<NPC>; room?: string }>(
      owner,
      'world.bodies',
      (r) => {
        if (r !== null) checkBody(r)
      },
    )
    this.formation = new Pipeline<readonly Readonly<Actor>[], World>(
      owner,
      'world.formation',
      (items) => {
        if (!Array.isArray(items) || items.length !== followerCount) throw RangeError('队员数量不匹配')
        for (const item of items) {
          if (
            !item ||
            ![item.x, item.y, item.walk].every(Number.isFinite) ||
            !validGait(item) ||
            !['up', 'down', 'left', 'right'].includes(item.dir) ||
            (item.running !== undefined && typeof item.running !== 'boolean')
          )
            throw new TypeError('队形含无效角色')
        }
      },
    )
    this.signal = (cue, npc) => {
      this.events.emit('npc:signal', { world: this, signal: cue, npc }, npc.id)
      signal(cue, npc)
    }
    this.progress = this.narration.progress()
    if (!rooms.length) throw Error('至少需要一个房间')
    if (!Number.isSafeInteger(followerCount) || followerCount < 0)
      throw RangeError('队员人数必须为非负整数')
    for (const room of rooms) {
      if (this.rooms.has(room.id)) throw Error('重复的房间 ID ' + room.id)
      for (const n of room.npcs ?? []) {
        if (n.interaction !== undefined) checkInteraction(n.interaction)
        checkOffset(n)
        if (n.body !== undefined) checkBody(n.body)
      }
      const ids = room.npcs?.map((n) => n.id) ?? []
      if (new Set(ids).size !== ids.length) throw Error('房间中有重复的 NPC ID ' + room.id)
      if (!validPoint(permanent(room), room.spawn)) throw Error('出生点越界或被遮挡 ' + room.id)
      this.rooms.set(room.id, room)
    }
    for (const room of rooms) {
      for (const exit of room.exits ?? []) {
        const destination = this.rooms.get(exit.to)
        if (!destination) throw Error('找不到目标房间 ' + exit.to)
        if (exit.spawn && !validPoint(permanent(destination), exit.spawn))
          throw Error('出口落点无效 ' + exit.to)
      }
    }
    this.forms = new Map(Object.entries(context.prefabs ?? {}))
    this.objects = new Objects(this.rooms, this.forms)
    this.boards = buildBoards(this, this.rooms, this.refreshTiles)
    this.field = new Field(rooms[0], this.progress, this.boards.get(rooms[0].id)!)
    this.party = new Party(followerCount, this.room, this.npcs)
    this.field.refresh(this.party)
    this.location = new EventScope(this.events, 'room/' + this.room.id)
    this.bindings = new SceneSnapshots(this.location)
    if (!context.deferStart) this.activate()
  }

  /** @brief 发出一次入场事件。恢复存档时不会重放对话效果。 */
  activate(reason: 'start' | 'travel' | 'restore' = 'start', from?: string) {
    if (this.ready) return
    this.ready = true
    this.events.emit('room:enter', { world: this, room: this.room, reason, from }, this.room.id)
  }

  /** @brief 当前房间与实际生效的阻挡区域。 */
  get room() {
    return this.field.room
  }

  /** @brief 当前地形的寻路快照，与巡逻员共用。改格、开门、换房间或读档后请再次取值。 */
  get navigation() {
    return this.field.patrols.navigation
  }

  /** @brief 主角的脚底坐标、朝向和动画时间。 */
  get hero(): Readonly<Actor> {
    return this.party.hero
  }

  /** @brief 跟随队伍，索引零的角色距离主角最近。 */
  get followers(): readonly Readonly<Actor>[] {
    const actors = this.party.escorts.visible
    return this.formation.size ? this.formation.sample(actors, this) : actors
  }

  /** @brief 指挥一名队员离开足迹、原地等候或自动归队。索引从零开始，不包括队长。跨房间时全员重新集合。 */
  orderFollower(index: number, order: FollowerOrder): boolean {
    return this.party.escorts.order(this, index, order)
  }

  /** @brief 预查一次独立行走的路线，包含地图障碍与实体 NPC。返回折线不含起点。 */
  followerPath(from: Point, to: Point) {
    return this.party.escorts.path(this, from, to)
  }

  /** @brief 队员当前移动状态。编号不存在时返回 undefined。 */
  followerStatus(index: number) {
    return this.party.escorts.state(index)
  }

  /** @brief 用脚底所在位置和当前地形重新排队，保留队长与队员实例，不触发进出房间。 */
  regroup(direction: Direction = this.hero.dir): void {
    if (!['up', 'down', 'left', 'right'].includes(direction)) throw RangeError('无效的队形朝向')
    this.party.regroup(this.room, this.npcs, direction)
  }

  /** @brief 当前保留的队伍移动轨迹，第一项是最近的足迹。 */
  get trail(): readonly Readonly<Footprint>[] {
    return this.party.trail
  }

  /** @brief 当前可见的交互对象，也参与移动碰撞。 */
  get npcs(): readonly NPC[] {
    return this.selectObjects((npc) => npc)
  }

  /**
   * @brief 遍历当前有效的 NPC、区域与物件。坐标取运行中角色，身份使用房间定义。
   * @param map 只读投影。第二个参数在巡逻、增减无关物件时不变，同 ID 替换时改变。
   */
  selectObjects<T>(map: (npc: NPC, definition: Readonly<NPC>) => T): T[] {
    return this.projectObjects(this.field, map)
  }

  private projectObjects<T>(field: Field, map: (npc: NPC, definition: Readonly<NPC>) => T): T[] {
    const out: T[] = []
    for (const n of field.room.npcs ?? []) {
      if (!this.progress.allows(n) || (n.hiddenBy && this.has(n.hiddenBy))) continue
      const npc = field.patrols.resolve(n)
      if (!this.bodies.size || npc.zone) {
        out.push(map(npc, n))
        continue
      }
      const local = npc.passable ? null : { ...(npc.body ?? defaultBody) }
      const body = this.bodies.sample(local, { world: this, npc, room: field.room.id })
      out.push(
        map(
          body === local
            ? npc
            : body === null
              ? { ...npc, passable: true }
              : { ...npc, body, passable: false },
          n,
        ),
      )
    }
    return out
  }

  /** @brief 以主角脚底盒探测一点，返回首个阻挡来源。from 提供脱离已有重叠物件的位置。 */
  obstacle(point: Point, from?: Point) {
    if (![point.x, point.y, ...(from ? [from.x, from.y] : [])].every(Number.isFinite))
      throw RangeError('探测点必须是有限坐标')
    return probe(this.room, this.field.board, this.npcs, point, from)
  }

  /**
   * @brief 按给定次序找出目标房间首个适合落脚的点。省略列表只检查出生点。
   * @details 按重新进入房间时的地形、标记、物件和巡逻起点探测，不切换场景或发送旅行事件。
   * 结果是独立坐标。进入回调仍可拦截旅行、改换目的地或更新碰撞。
   * @param id 目标房间的固定编号。
   * @param candidates 有限个候选点，也可使用惰性生成器。
   * @return 第一个合法点。房间未知、世界已退出或没有空位时返回 undefined。
   */
  landing(id: string, candidates?: Iterable<Readonly<Point>>): Point | undefined {
    const room = this.objects.room(id)
    if (!room || this.location.disposed) return
    const field = new Field(room, this.progress, this.boards.get(id)!)
    field.refresh()
    const npcs = this.projectObjects(field, (n) => n)
    for (const p of candidates ?? [room.spawn]) {
      if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y)) continue
      if (!probe(field.room, field.board, npcs, p)) return { x: p.x, y: p.y }
    }
  }

  /** @brief 按 NPC 的 ID 读取实时位置、朝向、路径索引和警觉状态。 */
  agent(id: string) {
    return this.patrols.read(id)
  }
  /** @brief 给立绘、挂件和自绘图层使用的朝向。交谈结束后恢复原姿势，警戒仍按真实朝向判断。 */
  npcFacing(npc: NPC): Direction | undefined {
    const a = this.agent(npc.id)
    const dir = a?.dir ?? npc.patrol?.facing
    const talk = npc.patrol?.talk
    if (npc.id !== this.interlocutor || !talk || talk === 'keep') return dir
    if (talk !== 'hero') return talk
    const dx = this.hero.x - (a ?? npc).x,
      dy = this.hero.y - (a ?? npc).y
    return dx || dy ? facing(dx, dy) : dir
  }

  /** @brief 给有 patrol 的角色安排一段路线、持续跟随、停步或恢复巡逻。npc:drive 仍可单步接管。 */
  orderNpc(id: string, command: NpcCommand) {
    return this.patrols.order(this, id, command)
  }
  /** @brief 查询临时行动的进度。没有移动代理时返回 undefined，警觉状态另外读取 agent(id).state。 */
  npcStatus(id: string) {
    const actor = this.agent(id)
    return actor ? npcStatus(actor) : undefined
  }

  /** @brief 注册额外的模板，注销后现有实例仍能使用，包含它的存档需要对应插件才能载入。 */
  registerPrefab(key: string, factory: Prefab) {
    if (!key || this.forms.has(key)) throw new RangeError('对象模板名无效或重复 ' + key)
    this.forms.set(key, factory)
    return () => {
      if (this.forms.get(key) === factory) this.forms.delete(key)
    }
  }
  /** @brief 查询某个房间的持久化实例描述，不暴露底层可变对象。 */
  entity(id: string, room = this.room.id) {
    const entry = this.objects.get(room, id)
    if (entry && 'prefab' in entry) return structuredClone(entry)
  }
  /** @brief 创建或替换可交互对象，默认在当前房间。传入其他 room 可安排异地后果。 */
  place(value: Omit<Entity, 'room'> & { room?: string }) {
    const { id, room = this.room.id } = value
    return this.mutate({ action: 'put', world: this, id, room, instance: { ...value, room } })
  }
  /** @brief 仅投放到未占用的 ID，保留隐藏对象和已移除的原始对象。 */
  spawn(value: Omit<Entity, 'room'> & { room?: string }) {
    const { id, room = this.room.id } = value
    const origin = room === this.room.id ? this.scene : undefined
    return this.mutate(
      { action: 'put', world: this, id, room, instance: { ...value, room } },
      (before) => !origin?.disposed && !before && !this.objects.get(room, id),
    )
  }

  /** @internal 由奖励事务在移除对象通过校验后同步入账。 */
  claim(id: string, credit: (source: NPC) => boolean) {
    return this.mutate(
      { action: 'remove', world: this, id, room: this.room.id },
      (before) => !!before && credit(before),
    )
  }

  /** @brief 移除指定对象，离开房间和存档后仍然生效。 */
  remove(id: string, room = this.room.id) {
    return this.mutate({ action: 'remove', world: this, id, room })
  }
  /** @brief 清除实例覆盖，恢复原始地图中的对象或空位。 */
  resetObject(id: string, room = this.room.id) {
    return this.mutate({ action: 'reset', world: this, id, room })
  }

  private mutate(request: ObjectRequest, ready?: (before?: NPC) => boolean): boolean {
    const { id, room, action } = request
    return (
      this.events.request(
        'object:before',
        request,
        () => {
          const find = (source: Objects) => source.room(room)?.npcs?.find((n) => n.id === id)
          const before = find(this.objects)
          if ((action === 'remove' && !before) || (action === 'reset' && !this.objects.get(room, id)))
            return false
          try {
            if (request.instance && (request.instance.id !== id || request.instance.room !== room))
              throw new Error('不能更改对象目标')
            const next = this.objects.change(room, id, action, request.instance)
            const field = new Field(next.room(room)!, this.progress, this.boards.get(room)!)
            if (room === this.room.id) {
              field.patrols.inherit(this.patrols, id)
              field.refresh(this.party)
            }
            if (ready && !ready(before)) return false
            if (room === this.room.id) {
              if (this.script?.id === id && !this.origin) this.origin = this.entity(id, room) ?? 'base'
              this.field = field
            }
            this.objects = next
            this.events.emit(
              'object:change',
              { ...request, id, room, action, before, after: find(next) },
              id,
            )
            return true
          } catch (error) {
            this.events.diagnostics.fault('object', action, error, room + '/' + id, this.events.current)
            return false
          }
        },
        id,
      ) ?? false
    )
  }

  /** @brief 当前手动交互的对象、最终规则和实际距离。 */
  get focus() {
    return nearest(
      this.room,
      this.hero,
      this.npcs,
      this.interactions.size
        ? (npc, distance) =>
            this.interactions.sample({ ...npc.interaction }, { world: this, npc, distance })
        : undefined,
    )
  }

  /** @brief 当前手动交互对象。默认选择 68 像素内最近的可见对象。 */
  get nearby() {
    return this.focus?.npc
  }

  /** @brief 不读取台词或求值选项条件，判断是否在显示对白。进入遭遇或店铺时为 false。 */
  get speaking() {
    return this.script?.speaking ?? false
  }

  /** @brief 正在显示的台词和选项，未显示时返回 undefined。 */
  get dialogue() {
    const line = this.script?.dialogue
    if (!line) return
    return {
      ...line,
      speaker: this.i18n.resolve(line.speaker),
      text: this.i18n.resolve(line.text),
      choices: line.choices.map((choice) => ({ ...choice, text: this.i18n.resolve(choice.text) })),
    }
  }

  /** @brief 直接移动分支光标。可供触摸和无障碍菜单使用，不执行确认。 */
  selectChoice(index: number): boolean {
    return this.narration.focus(index)
  }

  /** @brief 外部战斗模块应处理的遭遇 ID，结束后调用 resume。 */
  get encounter() {
    return this.script?.encounter
  }

  /** @brief 打开的商店 ID，未打开时为空。 */
  get shop() {
    return this.script?.shop
  }

  /** @brief 关闭当前商店并继续对话。 */
  closeShop(): boolean {
    const closed = this.narration.closeShop()
    this.field.refresh(this.party)
    return closed
  }

  /** @brief 对话、地图和自定义界面公用的剧情条件检查。 */
  allows(condition: Gate) {
    return this.progress.allows(condition)
  }

  /** @brief 向剧情写入标记与计数。适用于小游戏或自定义战斗的结算。 */
  record(change: Pick<Event, 'add' | 'set' | 'clear'>) {
    const { add, set, clear } = change
    this.progress.apply({ add, set, clear })
    this.field.refresh(this.party)
  }

  /** @internal 通过剧情拦截器后与另一笔同步交易同时提交。首条完成通知里已能看见两边结果。 */
  claimFlag(flag: string, credit: () => boolean) {
    if (!flag || this.has(flag)) return false
    let accepted = false
    this.progress.apply({ set: flag }, undefined, (action) => {
      if (accepted || action.set !== flag || this.has(flag)) return false
      accepted = credit()
      return accepted
    })
    if (accepted) this.field.refresh(this.party)
    return accepted
  }

  /** @brief 读取整数剧情变量，默认值为零。 */
  value(name: string): number {
    return this.progress.variables.get(name) ?? 0
  }

  /** @brief 查询对话或战斗获得的进度标记。 */
  has(flag: string) {
    return this.progress.flags.has(flag)
  }

  /**
   * @brief 推进一次模拟。遭遇优先于对话，对话优先于移动。
   * @param dt 本步的秒数。
   * @param held 持续动作，方向移动，back 加速。
   * @param pressed 新按下的动作，ok 交互或确认，方向选择分支。
   */
  step(dt: number, held: ReadonlySet<string>, pressed: ReadonlySet<string>): void {
    return this.stepping.run(this.events, 'World.step', undefined, () => this.tick(dt, held, pressed))
  }

  private tick(dt: number, held: ReadonlySet<string>, pressed: ReadonlySet<string>): void {
    if (!Number.isFinite(dt) || dt < 0 || this.location.disposed) return
    if (routeActivity(this.events, dt, held, pressed)) return
    const scene = this.scene,
      line = this.lineRevision
    const interrupted = () => scene.disposed || line !== this.lineRevision || !!topActivity(this.events)
    advanceTime(this.events, dt, 'world')
    if (interrupted()) return
    const input = { world: this, dt, held, pressed }
    if (
      this.events.wants('world:input') &&
      this.events.emit('world:input', input, this.room.id).cancelled
    )
      return
    if (!Number.isFinite(input.dt) || input.dt < 0 || interrupted()) return
    this.advance(input.dt, input.held, input.pressed)
    this.field.refresh(this.party)
    if (this.events.wants('world:step')) this.events.emit('world:step', input, this.room.id)
  }

  private advance(dt: number, held: ReadonlySet<string>, pressed: ReadonlySet<string>) {
    if (this.encounter || this.shop) return
    if (this.dialogue) {
      this.narration.step(pressed)
      return
    }
    if (pressed.has('ok')) {
      const npc = this.nearby
      if (npc) {
        this.party.stop()
        this.origin = undefined
        this.narration.interact(npc, 'key', this.progress)
        return
      }
    }
    if (!Number.isFinite(dt) || dt < 0) return
    const pressure = this.events.listening('world:pressure')
    const sample = this.events.listening('world:motion')
    const tiles = this.field.board
    const watch =
      tiles.active && (this.events.listening('tile:enter') || this.events.listening('tile:leave'))
    const control = this.events.listening('world:drive')
    const base = walking(held)
    const idle: ReadonlySet<string> = new Set()
    const steps =
      this.patrols.active || this.party.escorts.active || sample || control || watch || pressure
        ? Math.max(1, Math.ceil(dt * 120))
        : 1
    const delta = dt / steps
    let npcs = this.npcs
    const scene = this.scene
    const interrupted = () => scene.disposed || !!this.script?.active || !!topActivity(this.events)
    let roster = this.patrols
    const pilot = steering(this, () => interrupted() || roster !== this.patrols)
    for (let i = 0; i < steps; i++) {
      const { x, y } = this.hero
      const v = control ? drive(this, delta, held, i ? idle : pressed, base) : base
      if (control) {
        if (scene.disposed || this.script?.active || topActivity(this.events)) return
        npcs = this.npcs
      }
      const room = this.room
      const cross = watch
        ? (from: Point) => {
            tiles.cross(from, this.hero, interrupted)
            return interrupted() || this.room !== room
          }
        : undefined
      const stopped = this.pressure.begin(pressure ? scene : undefined)
      let touched = this.party.move(delta, v, room, npcs, this.progress, cross, stopped)
      if (watch || pressure) {
        if (interrupted()) return
        if (pressure && this.room === room) {
          this.pressure.finish(this, tiles, npcs, delta, interrupted)
          if (interrupted()) return
        }
        npcs = this.npcs
        if (this.room !== room) touched = undefined
      }
      if (this.party.escorts.active) {
        this.party.escorts.step(this, delta, interrupted)
        if (interrupted()) return
        npcs = this.npcs
      }
      roster = this.patrols
      const exit = touched ?? roster.step(delta, this.hero, npcs, this.signal, pilot)
      if (pilot.active) npcs = this.npcs
      if (scene.disposed || this.script?.active || topActivity(this.events)) return
      if (sample) {
        this.events.emit(
          'world:motion',
          { world: this, dt: delta, from: { x, y }, dx: this.hero.x - x, dy: this.hero.y - y },
          this.room.id,
        )
        if (scene.disposed || this.script?.active || topActivity(this.events)) return
        npcs = this.npcs
      }
      if (!exit) continue
      if ('lines' in exit) {
        this.party.stop()
        this.origin = undefined
        this.narration.interact(exit, 'contact', this.progress)
        return
      }
      this.travel(exit.to, exit.spawn, exit.facing ?? this.hero.dir)
      return
    }
  }

  /** @brief 分派一次地图逻辑像素点击。返回 true 表示已消费，宿主不应再追加确认按键。 */
  tap(point: Point) {
    if (
      this.scene.disposed ||
      this.script?.active ||
      topActivity(this.events) ||
      !this.events.wants('world:tap')
    )
      return false
    if (![point.x, point.y].every(Number.isFinite)) return false
    const scene = this.scene,
      revision = this.lineRevision
    const event = this.events.emit(
      'world:tap',
      { world: this, point: { x: point.x, y: point.y } },
      this.room.id,
    )
    return (
      event.cancelled || scene.disposed || revision !== this.lineRevision || !!topActivity(this.events)
    )
  }

  /** @brief 由脚本主动与可见对象交互。距离和按键限制只作用于手动交互。 */
  interact(id: string) {
    const npc = this.npcs.find((n) => n.id === id)
    if (!npc || this.moving === 'leaving' || this.script?.active || this.scene.disposed) return false
    this.party.stop()
    this.origin = undefined
    const ok = this.narration.interact(npc, 'script', this.progress)
    this.field.refresh(this.party)
    return ok
  }

  /**
   * @brief 在空闲时传送整支队伍。校验失败或有未结束事件时保留原场景。
   * @param id 房间 ID，允许与当前房间相同。
   * @param spawn 目标脚底坐标，省略时使用房间出生点。
   * @param facing 入场朝向，默认使用目标房间的配置。
   */
  travel(id: string, spawn?: Point, facing?: Direction) {
    if (this.moving || this.script?.active || this.location.disposed) return false
    const from = this.room.id
    this.moving = 'leaving'
    try {
      return (
        this.events.request(
          'room:before',
          { world: this, from, to: id, spawn: spawn ? { ...spawn } : undefined, facing },
          (_, request) => {
            if (this.location.disposed) return false
            const room = this.objects.room(request.data.to)
            if (!room) return false
            const at = { ...(request.data.spawn ?? room.spawn) }
            const dir = request.data.facing ?? room.facing ?? 'down'
            const field = new Field(room, this.progress, this.boards.get(room.id)!)
            field.refresh()
            if (!validPoint(field.room, at) || !['left', 'right', 'up', 'down'].includes(dir))
              return false
            const before = this.objects
            this.events.emit('room:leave', request.data, from)
            this.location.dispose()
            // 离场监听和清理函数可以向目的地投递物体或切换地形。此后以新队伍占位判断延迟关门。
            this.field =
              before === this.objects
                ? field
                : new Field(this.objects.room(room.id)!, this.progress, this.boards.get(room.id)!)
            this.party = new Party(this.party.followers.length, this.room, this.npcs, at, dir)
            this.field.refresh(this.party)
            this.narration.script = undefined
            this.location = new EventScope(this.events, 'room/' + room.id)
            this.bindings = new SceneSnapshots(this.location)
            this.ready = false
            this.moving = 'entering'
            this.activate('travel', from)
            return true
          },
          from,
        ) ?? false
      )
    } finally {
      this.moving = undefined
    }
  }

  /**
   * @brief 结算当前遭遇，重复调用无效。
   * @param spared 是否所有敌人都被饶恕。
   * @param won 胜利后写入对应标记并继续对话，失败则直接回到探索。
   */
  resume(won: boolean, spared = false, outcomes: Omit<Verdict, 'spared'> = {}): void {
    if (!this.encounter) return
    this.narration.resume(won, { ...outcomes, spared })
    this.patrols.reset()
    this.field.refresh(this.party)
  }

  /** @brief 生成独立存档快照。遭遇中保存时保留请求 ID，具体战斗状态由外部负责。 */
  save(): WorldSave {
    const { x, y, dir } = this.hero
    const conversation = this.script?.save()
    const components = this.snapshots.collect()
    const tiles: TileDelta[] = []
    for (const board of this.boards.values()) board.collect(tiles)
    return {
      ...(components ? { components } : {}),
      ...(tiles.length ? { tiles } : {}),
      version: 1,
      room: this.room.id,
      hero: { x, y, dir },
      trail: this.party.trail.map((p) => ({ ...p })),
      ...(this.party.escorts.active ? { escorts: this.party.escorts.save() } : {}),
      flags: [...this.progress.flags],
      variables: Object.fromEntries(this.progress.variables),
      ...(conversation ? { conversation } : {}),
      ...(conversation && this.origin ? { speaker: structuredClone(this.origin) } : {}),
      ...(!this.objects.empty ? { objects: this.objects.snapshot() } : {}),
      ...(this.patrols.active ? { agents: this.patrols.save() } : {}),
    }
  }

  /**
   * @brief 校验快照并整体替换进度，动画从静止开始。
   * @param value save 的返回值或相应的 JSON 解析结果。
   * @return 恢复成功返回 true。无效数据返回 false，保留原进度。
   */
  restore(value: unknown): boolean {
    try {
      const plan = this.prepareRestore(value)
      if (!plan) return false
      plan.commit()
      this.activate('restore')
      return true
    } catch {
      return false
    }
  }

  /** @internal 在对话、队伍和移动代理全部校验成功前，不改变当前对象。 */
  prepareRestore(value: unknown, staged?: Memory) {
    if (!value || typeof value !== 'object') return false
    const data = value as Partial<WorldSave>
    if (data.version !== 1 || typeof data.room !== 'string') return false
    const components = data.components === undefined ? {} : sceneData(data.components)
    const objects = this.objects.load(data.objects === undefined ? [] : data.objects)
    const source = objects.room(data.room)
    if (!source) return false
    const room = permanent(source)
    const { hero, trail, flags, conversation } = data
    if (!room || !hero || !validPoint(room, hero) || !['up', 'down', 'left', 'right'].includes(hero.dir))
      return false
    if (!Array.isArray(flags) || ![...flags].every((name) => typeof name === 'string')) return false
    if (!Array.isArray(trail) || !trail.length || ![...trail].every((p) => validPoint(room, p)))
      return false
    const variables = data.variables ?? {}
    if (
      data.variables === null ||
      Array.isArray(variables) ||
      typeof variables !== 'object' ||
      !Object.values(variables).every(Number.isSafeInteger)
    )
      return false
    const restored = this.narration.progress(flags, variables, () => staged ?? this.memory)
    let speakers = room.npcs ?? []
    if (data.speaker !== undefined) {
      if (!conversation) return false
      if (data.speaker === 'base') speakers = this.rooms.get(data.room)?.npcs ?? []
      else {
        if (data.speaker.room !== data.room || data.speaker.id !== conversation.npc) return false
        const old = objects.create(data.speaker)
        if (!old.actor) return false
        speakers = [old.actor]
      }
    }
    const script = conversation && Conversation.restore(speakers, restored, conversation)
    if (conversation !== undefined && !script) return false
    if (
      !trail.every(
        (p) =>
          (p.dir === undefined || ['up', 'down', 'left', 'right'].includes(p.dir)) &&
          (p.running === undefined || typeof p.running === 'boolean'),
      )
    )
      return false
    const points = trail.map(({ x, y, dir, running }) => ({
      x,
      y,
      ...(dir ? { dir } : {}),
      ...(running !== undefined ? { running } : {}),
    }))
    const boards = buildBoards(this, this.rooms, this.refreshTiles, data.tiles)
    const field = new Field(source, restored, boards.get(source.id)!)
    if (data.agents !== undefined && !field.patrols.restore(data.agents)) return false
    const party = new Party(this.party.followers.length, room, [], hero, hero.dir, points)
    if (data.escorts !== undefined && !party.escorts.restore(data.escorts, room)) return false
    field.refresh(party)
    return {
      encounter: script?.encounter,
      shop: script?.shop,
      commit: () => {
        this.location.dispose()
        staged = undefined
        this.field = field
        this.boards = boards
        this.party = party
        this.progress = restored
        this.objects = objects
        this.origin = structuredClone(data.speaker)
        this.narration.script = script
        this.narration.serial++
        this.location = new EventScope(this.events, 'room/' + this.room.id)
        this.bindings = new SceneSnapshots(this.location, components)
        this.ready = false
      },
    }
  }
}
