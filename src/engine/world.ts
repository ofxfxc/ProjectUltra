/** @file 探索引擎入口。仅接受经过归一化的动作，独立于 DOM、绘图和战斗实现。 */
import { Conversation, type Cursor } from './world/dialogue.ts'
import { nearest, Party, walkable } from './world/motion.ts'
import type { Actor, Direction, NPC, Point, Room } from './world/model.ts'

export type {
  Actor,
  Choice,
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
  trail: Point[]
  flags: string[]
  conversation?: Cursor
}

function validPoint(room: Room, point: Point) {
  return !!point && Number.isFinite(point.x) && Number.isFinite(point.y) && walkable(room, point)
}

/** @brief 在房间中移动队伍、推进对话、请求遭遇。关卡数据由调用者提供。 */
export class World {
  private readonly rooms = new Map<string, Room>()
  private current: Room
  private party: Party
  private flags = new Set<string>()
  private script?: Conversation

  /**
   * @brief 从首个房间开始，预先校验标识、出口指向和出生位置。
   * @param rooms 房间列表，运行期间请保持内容不变。
   * @param followerCount 跟随主角的队员人数，默认零人。
   */
  constructor(rooms: readonly Room[], followerCount = 0) {
    if (!rooms.length) throw Error('至少需要一个房间')
    if (!Number.isSafeInteger(followerCount) || followerCount < 0)
      throw RangeError('队员人数必须为非负整数')
    for (const room of rooms) {
      if (this.rooms.has(room.id)) throw Error('重复的房间 ID ' + room.id)
      const ids = room.npcs?.map((n) => n.id) ?? []
      if (new Set(ids).size !== ids.length) throw Error('房间中有重复的 NPC ID ' + room.id)
      if (!validPoint(room, room.spawn)) throw Error('出生点越界或被遮挡 ' + room.id)
      this.rooms.set(room.id, room)
    }
    for (const room of rooms) {
      for (const exit of room.exits ?? []) {
        const destination = this.rooms.get(exit.to)
        if (!destination) throw Error('找不到目标房间 ' + exit.to)
        if (exit.spawn && !validPoint(destination, exit.spawn)) throw Error('出口落点无效 ' + exit.to)
      }
    }
    this.current = rooms[0]
    this.party = new Party(followerCount, this.current.spawn)
  }

  /** @brief 当前房间及其静态关卡数据。 */
  get room() {
    return this.current
  }

  /** @brief 主角的脚底坐标、朝向和动画时间。 */
  get hero(): Readonly<Actor> {
    return this.party.hero
  }

  /** @brief 跟随队伍，索引零的角色距离主角最近。 */
  get followers(): readonly Readonly<Actor>[] {
    return this.party.followers
  }

  /** @brief 当前可见的交互对象，也参与移动碰撞。 */
  get npcs(): readonly NPC[] {
    return (
      this.room.npcs?.filter(
        (n) => (!n.requires || this.has(n.requires)) && (!n.hiddenBy || !this.has(n.hiddenBy)),
      ) ?? []
    )
  }

  /** @brief 最近的可交互对象，交互距离为 68 像素。 */
  get nearby() {
    return nearest(this.room, this.hero, this.npcs)
  }

  /** @brief 正在显示的台词和选项，未显示时返回 undefined。 */
  get dialogue() {
    return this.script?.dialogue
  }

  /** @brief 外部战斗模块应处理的遭遇 ID，结束后调用 resume。 */
  get encounter() {
    return this.script?.encounter
  }

  /** @brief 查询对话或战斗获得的进度标记。 */
  has(flag: string) {
    return this.flags.has(flag)
  }

  /**
   * @brief 推进一次模拟。遭遇优先于对话，对话优先于移动。
   * @param dt 本步的秒数。
   * @param held 持续动作，方向移动，back 加速。
   * @param pressed 新按下的动作，ok 交互或确认，方向选择分支。
   */
  step(dt: number, held: ReadonlySet<string>, pressed: ReadonlySet<string>): void {
    if (this.encounter) return
    if (this.dialogue) {
      this.script?.step(pressed)
      return
    }
    if (pressed.has('ok')) {
      const npc = this.nearby
      if (npc) {
        this.party.stop()
        this.script = new Conversation(npc, this.flags)
        return
      }
    }
    const exit = this.party.move(dt, held, this.room, this.npcs, this.flags)
    if (!exit) return
    this.current = this.rooms.get(exit.to)!
    this.party = new Party(this.followers.length, exit.spawn ?? this.room.spawn, this.hero.dir)
    this.script = undefined
  }

  /**
   * @brief 结算当前遭遇，重复调用无效。
   * @param won 胜利后写入对应标记并继续对话，失败则直接回到探索。
   */
  resume(won: boolean): void {
    this.script?.resume(won)
  }

  /** @brief 生成独立存档快照。遭遇中保存时保留请求 ID，具体战斗状态由外部负责。 */
  save(): WorldSave {
    const { x, y, dir } = this.hero
    const conversation = this.script?.save()
    return {
      version: 1,
      room: this.room.id,
      hero: { x, y, dir },
      trail: this.party.trail.map((p) => ({ ...p })),
      flags: [...this.flags],
      ...(conversation ? { conversation } : {}),
    }
  }

  /**
   * @brief 校验快照并整体替换进度，动画从静止开始。
   * @param value save 的返回值或相应的 JSON 解析结果。
   * @return 恢复成功返回 true。无效数据返回 false，保留原进度。
   */
  restore(value: unknown): boolean {
    if (!value || typeof value !== 'object') return false
    const data = value as Partial<WorldSave>
    if (data.version !== 1 || typeof data.room !== 'string') return false
    const room = this.rooms.get(data.room)
    const { hero, trail, flags, conversation } = data
    if (!room || !hero || !validPoint(room, hero) || !['up', 'down', 'left', 'right'].includes(hero.dir))
      return false
    if (!Array.isArray(flags) || !flags.every((name) => typeof name === 'string')) return false
    if (!Array.isArray(trail) || !trail.length || !trail.every((p) => validPoint(room, p))) return false
    const restored = new Set(flags)
    const script = conversation && Conversation.restore(room.npcs ?? [], restored, conversation)
    if (conversation !== undefined && !script) return false
    const points = trail.map(({ x, y }) => ({ x, y }))
    this.party = new Party(this.followers.length, hero, hero.dir, points)
    this.current = room
    this.flags = restored
    this.script = script
    return true
  }
}
