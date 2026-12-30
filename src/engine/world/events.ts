/** @file 地图、剧本和场景钩子。所有目标名都相对当前房间。 */
import type { WorldPick } from '../view/world-camera.ts'
import type { TileBoard, TileChange, TileRequest, TileCrossing } from '../tiles/board.ts'
import type { PlatformJump, PlatformContact } from '../physics/platform.ts'
import type { FollowerRequest, FollowerChange, FollowerMove } from './orders.ts'
import type { NpcChange, NpcRequest } from './itinerary.ts'
import type { NpcDrive, NpcMotion } from './steering.ts'
import type { Pressure } from './pressure.ts'
import type { Drive, Movement } from './drive.ts'
import type { Detection } from './sensors.ts'
import type { Entity } from './objects.ts'
import type { World } from '../world.ts'
import type { Choice, Dialogue, Direction, Event, Line, NPC, Point, Room, Verdict } from './model.ts'
import type { FieldSignal } from './pursuit.ts'
import type { SaveValue } from '../events/memory.ts'

/** @brief 条件函数只根据本次计算的快照求值，恢复存档时同样可用。 */
export interface StoryFacts {
  has: (flag: string) => boolean
  value: (variable: string) => number
  read: (space: string, key: string) => SaveValue | undefined
}

/** @brief 已选取的剧情动作。自动台词、选择、战后结果和手动写入走同一条管线。 */
export interface StoryAction {
  world: World
  event: Event
  npc?: string
  verdict?: Verdict
}

/** @brief 允许在交互前取消、在提交前改选分支。index 为可见下标。 */
export interface DialogueDecision {
  world: World
  npc: string
  line: Line
  index: number
  choice?: Choice
}

/** @brief 房间切换请求，执行前可改目的地、出生点和朝向。 */
export interface Travel {
  world: World
  from: string
  to: string
  spawn?: Point
  facing?: Direction
}

/** @brief 可拦截的探索输入及步长。 */
export interface WorldInput {
  world: World
  dt: number
  held: ReadonlySet<string>
  pressed: ReadonlySet<string>
}

/** @brief 放置、移除或恢复地图对象。instance 在 put 时可被修改。 */
export interface ObjectRequest {
  world: World
  room: string
  id: string
  action: 'put' | 'remove' | 'reset'
  instance?: Entity
}

/** @brief 插件可以在入场时绑定，也可以在运行期间接管已经存在的场景。 */
export interface RoomVisit {
  world: World
  room: Room
  from?: string
  reason: 'start' | 'travel' | 'restore' | 'attach'
}

/** @brief 地图、场景、剧情控制和追击的内置事件。 */
export interface WorldEvents {
  /** @brief 逐个可见移动角色设定临时目标或暂停本步。 */
  'npc:drive': NpcDrive
  /** @brief 移动角色完成子步。可以检查抵达、受阻与接触。 */
  'npc:motion': NpcMotion
  /** @brief 一段新路线或控制命令生效前，允许重写或取消。 */
  'npc:order': NpcRequest
  /** @brief 临时路线的接受、状态变化与到点通知。point 与 cue 对应刚刚抵达的点。 */
  'npc:state': NpcChange
  /** @brief 整批改格前可重写 edits 或取消。目标为房间。 */
  'tile:before': TileRequest
  /** @brief 格子、地形与巡逻路径已同步更新。目标为房间。 */
  'tile:change': { world: World; board: TileBoard; changes: readonly TileChange[] }
  /** @brief 主角移动进入格子。目标为图层。 */
  'tile:enter': TileCrossing
  /** @brief 主角移动离开格子。目标为图层。 */
  'tile:leave': TileCrossing
  /** @brief 空闲地图上的点击。point 为逻辑屏幕像素。取消后不再补发确认键。 */
  'world:tap': { world: World; point: Point }
  /** @brief 已算出点击的可见物体与地面坐标。可重定向 object 或取消后续响应。 */
  'world:pick': WorldPick
  /** @brief 可修改横版起跳力度或取消跳跃。 */
  'platform:jump': PlatformJump
  /** @brief 立足或离开平台、实体地形和边界。 */
  'platform:contact': PlatformContact
  /** @brief 放置、移除或还原对象之前。放置时可修改 instance，保留原目标。 */
  'object:before': ObjectRequest
  /** @brief 地图对象变更已生效。before 和 after 给出变更前后的定义。 */
  'object:change': ObjectRequest & { before?: NPC; after?: NPC }
  /** @brief 直接订阅后，在地图碰撞前替换本子步的速度和朝向。取消则停留原地，巡逻仍进行。 */
  'world:drive': Drive
  /** @brief 显式监听后，在每个移动子步采样队伍、实际位移和巡逻者。 */
  'world:motion': Movement
  /** @brief 离队、停步或归队前改写或取消指令。 */
  'follower:order': FollowerRequest
  /** @brief 接受新指令、受阻、重新起步、抵达或归队时通知。 */
  'follower:state': FollowerChange
  /** @brief 正在独立行走的队员本子步的真实位移，含受阻与抵达。 */
  'follower:motion': FollowerMove
  /** @brief 显式订阅后，在主角向障碍施压、持续推压和停止时按轴通知。目标是障碍物 ID。 */
  'world:pressure': Pressure
  /** @brief 持续感知达到指定时长。scope 随本次相遇结束。 */
  'sense:enter': Detection
  /** @brief 目标仍在感知范围内。派发间隔由观察规则指定。 */
  'sense:stay': Detection
  /** @brief 观察者失去目标或目标实例更换。通知后释放本次相遇的作用域。 */
  'sense:leave': Detection
  /** @brief 地图处理按键前。可替换按键集合和步长或跳过本步。 */
  'world:input': WorldInput
  /** @brief 地图输入处理和场地刷新完成。 */
  'world:step': WorldInput
  /** @brief 换房前。可改目的地、落脚点和朝向，或保留原场景。 */
  'room:before': Travel
  /** @brief 目的地已通过校验，旧房间的作用域尚未释放。 */
  'room:leave': Travel
  /** @brief 初次入场、换房或读档后，当前房间已激活。 */
  'room:enter': RoomVisit & { reason: 'start' | 'travel' | 'restore' }
  /** @brief 按键、接触或脚本发起互动，尚未打开剧本。 */
  'npc:before': { world: World; npc: NPC; source: 'key' | 'contact' | 'script' }
  /** @brief 巡逻对象发来状态变化或追逐信号。 */
  'npc:signal': { world: World; npc: NPC; signal: FieldSignal }
  /** @brief 互动已接受。首句和自动事件即将执行。 */
  'npc:interact': { world: World; npc: NPC; source: 'key' | 'contact' | 'script' }
  /** @brief 当前可见台词和分支就绪。 */
  'dialogue:line': { world: World; npc: string; line: Dialogue }
  /** @brief 对话光标换到了另一个可见选项。 */
  'dialogue:focus': { world: World; npc: string; index: number }
  /** @brief 提交台词或分支之前。改 index 可选择其他可见选项。 */
  'dialogue:before': DialogueDecision
  /** @brief 当前选择已接受。剧情可能正在等待战斗或商店返回。 */
  'dialogue:commit': DialogueDecision
  /** @brief 本次剧本已结束。可以交给下一个对象继续发言。 */
  'dialogue:end': { world: World; npc: string }
  /** @brief 剧情效果落地前，允许替换或撤销单个 event。 */
  'script:before': StoryAction
  /** @brief 剧情动作、信号和自定函数已处理。 */
  'script:after': StoryAction
  /** @brief 剧本进入商店，等待购物结束。 */
  'shop:open': { world: World; id: string }
  /** @brief 商店已关闭，即将显示后续剧情。 */
  'shop:close': { world: World; id: string }
  /** @brief 播放器准备启动过场。可拦截本次演出。 */
  'scene:start': { world: World; id: string }
  /** @brief 时间轴走到轨道起点。可取消该提示音。重绘、定位和跳过不会补发。 */
  'scene:cue': { world: World; id: string; index: number; cue: string; at: number; sound?: string }
  /** @brief 过场结束或跳过。可检查 skipped。 */
  'scene:end': { world: World; id: string; skipped: boolean }
}
